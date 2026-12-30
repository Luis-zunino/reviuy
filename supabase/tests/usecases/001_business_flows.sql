-- =============================================================================
-- CASOS DE USO REALES (pgTAP) — Flujos de negocio completos
-- =============================================================================
-- Complementa a rls/001_rls_policies.sql, que valida ESTRUCTURA (existencia de
-- policies, grants y triggers). Este archivo valida COMPORTAMIENTO: ejecuta los
-- RPCs reales como usuarios simulados y comprueba el resultado de negocio de
-- punta a punta. Es la red de seguridad para detectar regresiones al tocar
-- migraciones.
--
-- MECÁNICA
--   - Usuario simulado: `set_config('request.jwt.claims', ...)` + `set local
--     role authenticated`. Es lo que lee auth.uid().
--   - Los RPC son SECURITY DEFINER, así que escriben correctamente; las lecturas
--     de tablas base (SELECT está revocado a authenticated por diseño) se hacen
--     con pg_temp.q(), un helper SECURITY DEFINER del owner.
--   - pg_temp.clear_rl() limpia el rate limit del usuario. Es necesario porque
--     create_review valida el rate limit ANTES de los campos, así que incluso
--     una validación fallida consume cupo (comportamiento real, ver nota abajo).
--   - Todo corre en una transacción con ROLLBACK: no deja datos ni requiere
--     limpieza, y no colisiona entre ejecuciones.
--
-- CONVENCIONES QUE REFLEJAN EL COMPORTAMIENTO REAL (no "como debería ser").
-- Si una deja de ser cierta, es un cambio de comportamiento que hay que decidir
-- explícitamente, no un test que haya que arreglar:
--   - Los mensajes de error varían entre RPCs análogos; se compara el literal.
--   - delete_review_safe enmascara sus errores internos con
--     'Error al eliminar reseña' (EXCEPTION WHEN OTHERS externo).
--   - update_review usa COALESCE(param, actual): NULL significa "no tocar", así
--     que no se puede limpiar un campo opcional. Excepción: apartment_number, que
--     se borra con ''.
--   - Los contadores de rating/review_count de una inmobiliaria se recalculan
--     por trigger, no en vivo.
--   - create_review devuelve un tipo compuesto (create_review_result), por eso
--     se accede con .success/.error; el resto de RPCs devuelven json y se
--     accede con ->>'campo'.
-- =============================================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap;

SELECT plan(146);

-- =============================================================================
-- HELPERS
-- =============================================================================
-- Evalúa un SELECT como owner. Necesario porque el SELECT sobre las tablas base
-- está revocado a authenticated (endurecimiento S2/S3); las vistas _public sí
-- son legibles y se consultan directamente.
CREATE OR REPLACE FUNCTION pg_temp.q(p_sql text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp AS $f$
DECLARE v text;
BEGIN
  EXECUTE p_sql INTO v;
  RETURN v;
END;
$f$;

-- Instala un usuario simulado como rol autenticado.
CREATE OR REPLACE FUNCTION pg_temp.as_user(p_uid uuid)
RETURNS void LANGUAGE plpgsql AS $f$
BEGIN
  PERFORM set_config('request.jwt.claims',
    json_build_object('sub', p_uid::text, 'role', 'authenticated')::text, true);
  EXECUTE 'set local role authenticated';
END;
$f$;

-- Instala el rol de servicio (para moderación y limpieza).
CREATE OR REPLACE FUNCTION pg_temp.as_service()
RETURNS void LANGUAGE plpgsql AS $f$
BEGIN
  PERFORM set_config('request.jwt.claims', '{"role":"service_role"}', true);
  EXECUTE 'set local role service_role';
END;
$f$;

CREATE OR REPLACE FUNCTION pg_temp.as_anon()
RETURNS void LANGUAGE plpgsql AS $f$
BEGIN
  PERFORM set_config('request.jwt.claims', '{"role":"anon"}', true);
  EXECUTE 'set local role anon';
END;
$f$;

CREATE OR REPLACE FUNCTION pg_temp.as_owner()
RETURNS void LANGUAGE plpgsql AS $f$
BEGIN
  EXECUTE 'reset role';
END;
$f$;

-- Reinicia el rate limit de un usuario. Necesario entre secciones porque
-- create_review consume cupo incluso cuando la validación posterior falla.
CREATE OR REPLACE FUNCTION pg_temp.clear_rl(p_uid uuid DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp AS $f$
BEGIN
  IF p_uid IS NULL THEN
    DELETE FROM public.rate_limits;
  ELSE
    DELETE FROM public.rate_limits WHERE user_id = p_uid;
  END IF;
END;
$f$;

-- UUIDs fijos de los tres usuarios de prueba:
--   A = 11111111-...  autor de todo
--   B = 22222222-...  tercero que interactúa
--   C = 33333333-...  usuario sin actividad, para probar aislamiento

-- Fixture: 3 usuarios de auth. Necesarios porque las FKs de reviews/real_estates
-- apuntan a auth.users.
SELECT pg_temp.as_owner();
INSERT INTO auth.users (id, aud, role, email, encrypted_password, email_confirmed_at,
                        raw_app_meta_data, raw_user_meta_data)
VALUES
  ('11111111-1111-1111-1111-111111111111', 'authenticated', 'authenticated',
   'usecase-a@reviuy.qa', extensions.crypt('TestPassword123!', gen_salt('bf', 10)),
   now(), '{"provider":"email","providers":["email"]}'::jsonb
     || jsonb_build_object('terms_version', public.current_terms_version()),
   '{}'::jsonb),
  ('22222222-2222-2222-2222-222222222222', 'authenticated', 'authenticated',
   'usecase-b@reviuy.qa', extensions.crypt('TestPassword123!', gen_salt('bf', 10)),
   now(), '{"provider":"email","providers":["email"]}'::jsonb
     || jsonb_build_object('terms_version', public.current_terms_version()),
   '{}'::jsonb),
  ('33333333-3333-3333-3333-333333333333', 'authenticated', 'authenticated',
   'usecase-c@reviuy.qa', extensions.crypt('TestPassword123!', gen_salt('bf', 10)),
   now(), '{"provider":"email","providers":["email"]}'::jsonb
     || jsonb_build_object('terms_version', public.current_terms_version()),
   '{}'::jsonb);

-- =============================================================================
-- 1. CREATE_REVIEW — happy path
-- =============================================================================
SELECT pg_temp.as_user('11111111-1111-1111-1111-111111111111');
SELECT pg_temp.clear_rl();

SELECT is(
  (SELECT (public.create_review(
      p_title => 'Depto luminoso', p_description => 'Excelente para vivir',
      p_rating => 5, p_address_text => 'Av. Libertador 1234',
      p_address_osm_id => 'R100001', p_latitude => -34.90, p_longitude => -56.16,
      p_property_type => 'apartment', p_apartment_number => 'A',
      p_zone_rating => 4)).success),
  true, 'create_review (A): crea review de apartamento');

SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.create_review(
      p_title => 'Depto con rooms', p_description => 'Tres dormitorios',
      p_rating => 4, p_address_text => 'Av. Libertador 2222',
      p_address_osm_id => 'R100002', p_latitude => -34.90, p_longitude => -56.16,
      p_property_type => 'apartment', p_apartment_number => 'B',
      p_review_rooms => '[{"name":"Sala"},{"name":"Cocina"}]'::jsonb)).success),
  true, 'create_review (A): crea review con habitaciones');

-- =============================================================================
-- 2. CREATE_REVIEW — validaciones
--    El rate limit se evalúa antes que los campos, así que se limpia entre
--    casos para aislar cada validación.
-- =============================================================================
SELECT is(
  (SELECT (public.create_review(
      p_title => '', p_description => 'x', p_rating => 5,
      p_address_text => 'a', p_address_osm_id => 'N1',
      p_latitude => 0, p_longitude => 0)).error),
  'El título es obligatorio', 'create_review: rechaza título vacío');

SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.create_review(
      p_title => 'x', p_description => '', p_rating => 5,
      p_address_text => 'a', p_address_osm_id => 'N1',
      p_latitude => 0, p_longitude => 0)).error),
  'La descripción es obligatoria', 'create_review: rechaza descripción vacía');

SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.create_review(
      p_title => 'x', p_description => 'y', p_rating => 9,
      p_address_text => 'a', p_address_osm_id => 'N1',
      p_latitude => 0, p_longitude => 0)).error),
  'El rating debe estar entre 1 y 5', 'create_review: rechaza rating fuera de rango');

SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.create_review(
      p_title => 'x', p_description => 'y', p_rating => 5,
      p_address_text => 'a', p_address_osm_id => 'N1',
      p_latitude => 0, p_longitude => 0, p_property_type => 'castle')).error),
  'property_type inválido', 'create_review: rechaza property_type inválido');

SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.create_review(
      p_title => 'x', p_description => 'y', p_rating => 5,
      p_address_text => 'a', p_address_osm_id => 'N1',
      p_latitude => 0, p_longitude => 0, p_zone_rating => 8)).error),
  'zone_rating debe estar entre 1 y 5', 'create_review: rechaza zone_rating inválido');

SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.create_review(
      p_title => 'x', p_description => 'y', p_rating => 5,
      p_address_text => 'a', p_address_osm_id => 'N1',
      p_latitude => 0, p_longitude => 0,
      p_real_estate_id => '99999999-9999-9999-9999-999999999999')).error),
  'La inmobiliaria no existe o fue eliminada',
  'create_review: rechaza inmobiliaria inexistente');

SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.create_review(
      p_title => repeat('a', 201), p_description => 'y', p_rating => 5,
      p_address_text => 'a', p_address_osm_id => 'N1',
      p_latitude => 0, p_longitude => 0)).error),
  'El título supera los 200 caracteres', 'create_review: rechaza título > 200 chars');

-- =============================================================================
-- 3. CREATE_REVIEW — reglas de unicidad por tipo de propiedad
--    house/room: 1 por dirección (ignora apartamento).
--    apartment/NULL: 1 por dirección + apartamento.
-- =============================================================================
SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.create_review(
      p_title => 'Duplicada', p_description => 'y', p_rating => 4,
      p_address_text => 'Av. Libertador 1234', p_address_osm_id => 'R100001',
      p_latitude => -34.9, p_longitude => -56.16,
      p_property_type => 'apartment', p_apartment_number => 'A')).error),
  'Ya has publicado una reseña para este apartamento en esta dirección.',
  'create_review: bloquea 2ª review del mismo apartamento');

SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.create_review(
      p_title => 'Otro piso', p_description => 'y', p_rating => 4,
      p_address_text => 'Av. Libertador 1234', p_address_osm_id => 'R100001',
      p_latitude => -34.9, p_longitude => -56.16,
      p_property_type => 'apartment', p_apartment_number => 'B')).success),
  true, 'create_review: permite 2º apartamento en la misma dirección');

SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.create_review(
      p_title => 'La casa', p_description => 'y', p_rating => 4,
      p_address_text => 'Av. Italia 555', p_address_osm_id => 'R200001',
      p_latitude => -34.9, p_longitude => -56.16,
      p_property_type => 'house', p_apartment_number => 'X')).success),
  true, 'create_review: 1ª review de tipo house');

SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.create_review(
      p_title => 'La casa otra vez', p_description => 'y', p_rating => 4,
      p_address_text => 'Av. Italia 555', p_address_osm_id => 'R200001',
      p_latitude => -34.9, p_longitude => -56.16,
      p_property_type => 'house', p_apartment_number => 'Y')).error),
  'Ya has publicado una reseña para esta dirección. Solo puedes escribir una reseña por propiedad.',
  'create_review: house ignora apartment_number y bloquea duplicado');

SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.create_review(
      p_title => 'Apto en la casa', p_description => 'y', p_rating => 4,
      p_address_text => 'Av. Italia 555', p_address_osm_id => 'R200001',
      p_latitude => -34.9, p_longitude => -56.16,
      p_property_type => 'apartment', p_apartment_number => 'Z')).error),
  'Ya has publicado una reseña para este apartamento en esta dirección.',
  'create_review: una review house previa bloquea un apartment en la misma dirección');

-- Las casas no manejan apartamento: no se guarda ni se expone en la API pública.
SELECT pg_temp.as_owner();
SELECT is(
  (SELECT apartment_number::text FROM public.reviews
   WHERE address_osm_id = 'R200001' LIMIT 1),
  NULL::text, 'create_review: house no guarda apartment_number');

SELECT throws_ok(
  $sql$UPDATE public.reviews SET apartment_number = 'X' WHERE address_osm_id = 'R200001'$sql$,
  '23514', NULL, 'reviews: la tabla rechaza apartment_number en casas');

SELECT pg_temp.as_user('11111111-1111-1111-1111-111111111111');
SELECT public.update_review(
  p_review_id => (SELECT id FROM public.reviews_public WHERE address_osm_id = 'R200001' LIMIT 1),
  p_apartment_number => 'X');
SELECT pg_temp.as_owner();
SELECT is(
  (SELECT apartment_number::text FROM public.reviews
   WHERE address_osm_id = 'R200001' LIMIT 1),
  NULL::text, 'update_review: house limpia/ignora apartment_number');

SELECT pg_temp.as_user('11111111-1111-1111-1111-111111111111');
SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.create_review(
      p_title => 'Habitación', p_description => 'x', p_rating => 4,
      p_address_text => 'Calle Cuarto 1', p_address_osm_id => 'R200002',
      p_latitude => -34.9, p_longitude => -56.16,
      p_property_type => 'room', p_apartment_number => '4B')).success),
  true, 'create_review: crea habitación');
SELECT pg_temp.as_owner();
SELECT is(
  (SELECT apartment_number::text FROM public.reviews
   WHERE address_osm_id = 'R200002' LIMIT 1),
  NULL::text, 'create_review: room no guarda apartment_number');

-- =============================================================================
-- 4. UPDATE_REVIEW — permisos, validación y COALESCE
-- =============================================================================
SELECT pg_temp.as_user('22222222-2222-2222-2222-222222222222');
SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.update_review(
      p_review_id => (SELECT id FROM public.reviews_public
                       WHERE address_osm_id = 'R100001' AND apartment_number = 'A' LIMIT 1),
      p_title => ' hackeado'))->>'error'),
  'No tienes permisos para editar esta reseña',
  'update_review (B): no puede editar una review ajena');

SELECT pg_temp.as_user('11111111-1111-1111-1111-111111111111');
SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.update_review(
      p_review_id => (SELECT id FROM public.reviews_public
                       WHERE address_osm_id = 'R100001' AND apartment_number = 'A' LIMIT 1),
      p_title => 'Titulo editado'))->>'success'),
  'true', 'update_review (A): edita su propia review');

SELECT is(
  (SELECT title FROM public.reviews_public
   WHERE address_osm_id = 'R100001' AND apartment_number = 'A' LIMIT 1),
  'Titulo editado', 'update_review: el título nuevo es visible en la vista pública');

SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.update_review(
      p_review_id => (SELECT id FROM public.reviews_public
                       WHERE address_osm_id = 'R100001' AND apartment_number = 'A' LIMIT 1),
      p_title => ''))->>'error'),
  'El título no puede estar vacío', 'update_review: rechaza título vacío');

SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.update_review(
      p_review_id => '99999999-9999-9999-9999-999999999999',
      p_title => 'x'))->>'error'),
  'La reseña no existe', 'update_review: rechaza review inexistente');

-- COALESCE: NULL significa "no tocar", por lo que el rating se conserva.
SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.update_review(
      p_review_id => (SELECT id FROM public.reviews_public
                       WHERE address_osm_id = 'R100001' AND apartment_number = 'A' LIMIT 1),
      p_rating => NULL, p_description => 'Otra descripcion'))->>'success'),
  'true', 'update_review: p_rating NULL no rompe la operacion');

SELECT is(
  (SELECT rating FROM public.reviews_public
   WHERE address_osm_id = 'R100001' AND apartment_number = 'A' LIMIT 1),
  5, 'update_review: COALESCE conserva el rating previo cuando se pasa NULL');

-- La auditoría registra creación y edición.
SELECT is(
  (SELECT pg_temp.q($$SELECT count(*)::int FROM public.review_audit a
      JOIN public.reviews r ON r.id = a.review_id
      WHERE r.address_osm_id = 'R100001' AND a.change_type = 'create'$$)),
  '2', 'review_audit: registra las 2 creaciones de R100001');

SELECT is(
  (SELECT pg_temp.q($$SELECT count(*)::int FROM public.review_audit a
      JOIN public.reviews r ON r.id = a.review_id
      WHERE r.address_osm_id = 'R100001' AND a.change_type = 'update'$$)),
  '2', 'review_audit: registra las 2 ediciones de R100001');

-- =============================================================================
-- 5. VOTOS — ownership, tipo válido, toggle like -> dislike -> off
-- =============================================================================
SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.vote_review(
      p_review_id => (SELECT id FROM public.reviews_public WHERE address_osm_id = 'R100002' LIMIT 1),
      p_vote_type => 'like'))->>'error'),
  'No puedes votar tu propia reseña',
  'vote_review (A): no puede votar su propia review');

SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.vote_review(
      p_review_id => (SELECT id FROM public.reviews_public WHERE address_osm_id = 'R100002' LIMIT 1),
      p_vote_type => 'neutral'))->>'error'),
  'Tipo de voto inválido. Use like o dislike',
  'vote_review: rechaza tipo de voto inválido');

SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.vote_review(
      p_review_id => '99999999-9999-9999-9999-999999999999',
      p_vote_type => 'like'))->>'error'),
  'La reseña no existe o fue eliminada',
  'vote_review: rechaza review inexistente');

SELECT pg_temp.as_user('22222222-2222-2222-2222-222222222222');
SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.vote_review(
      p_review_id => (SELECT id FROM public.reviews_public WHERE address_osm_id = 'R100002' LIMIT 1),
      p_vote_type => 'like'))->>'action'),
  'inserted', 'vote_review (B): registra like por primera vez');

SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.vote_review(
      p_review_id => (SELECT id FROM public.reviews_public WHERE address_osm_id = 'R100002' LIMIT 1),
      p_vote_type => 'dislike'))->>'action'),
  'updated', 'vote_review (B): cambia like -> dislike');

SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.vote_review(
      p_review_id => (SELECT id FROM public.reviews_public WHERE address_osm_id = 'R100002' LIMIT 1),
      p_vote_type => 'dislike'))->>'action'),
  'deleted', 'vote_review (B): repetir dislike elimina el voto (toggle)');

SELECT is(
  (SELECT (public.get_review_vote_counts(
      p_review_id => (SELECT id FROM public.reviews_public WHERE address_osm_id = 'R100002' LIMIT 1))).likes_count),
  0::bigint, 'get_review_vote_counts: 0 likes tras el toggle');

-- =============================================================================
-- 6. REPORTES
-- =============================================================================
SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.report_review(
      p_review_id => (SELECT id FROM public.reviews_public WHERE address_osm_id = 'R100002' LIMIT 1),
      p_reason => ''))->>'error'),
  'La razón del reporte es obligatoria', 'report_review: rechaza razón vacía');

SELECT pg_temp.as_user('22222222-2222-2222-2222-222222222222');
SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.report_review(
      p_review_id => (SELECT id FROM public.reviews_public WHERE address_osm_id = 'R100002' LIMIT 1),
      p_reason => 'spam'))->>'success'),
  'true', 'report_review (B): reporta una review ajena');

SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.report_review(
      p_review_id => (SELECT id FROM public.reviews_public WHERE address_osm_id = 'R100002' LIMIT 1),
      p_reason => 'spam'))->>'error'),
  'Ya has reportado esta reseña anteriormente',
  'report_review: bloquea el reporte duplicado');

SELECT is(
  public.has_user_reported_review(
    (SELECT id FROM public.reviews_public WHERE address_osm_id = 'R100002' LIMIT 1)),
  true, 'has_user_reported_review (B): true tras reportar');

-- A no puede reportar la review de la que es autor (R100002 es suya).
-- El check de propiedad va antes del de duplicado, así que gana sobre el
-- reporte previo de B.
SELECT pg_temp.as_user('11111111-1111-1111-1111-111111111111');
SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.report_review(
      p_review_id => (SELECT id FROM public.reviews_public WHERE address_osm_id = 'R100002' LIMIT 1),
      p_reason => 'spam'))->>'error'),
  'No puedes reportar tu propia reseña',
  'report_review (A): no puede reportar su propia review');

-- =============================================================================
-- 7. FAVORITOS
-- =============================================================================
SELECT pg_temp.as_user('11111111-1111-1111-1111-111111111111');
SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.toggle_favorite_review(
      p_review_id => (SELECT id FROM public.reviews_public WHERE address_osm_id = 'R100002' LIMIT 1))->>'error')),
  'No puedes favoritar tu propia reseña',
  'toggle_favorite_review (A): no puede favoritar su propia review');

SELECT pg_temp.as_user('22222222-2222-2222-2222-222222222222');
SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.toggle_favorite_review(
      p_review_id => (SELECT id FROM public.reviews_public WHERE address_osm_id = 'R100002' LIMIT 1))->>'is_favorite')),
  'true', 'toggle_favorite_review (B): agrega a favoritos');

SELECT is(
  public.is_review_favorite(
    (SELECT id FROM public.reviews_public WHERE address_osm_id = 'R100002' LIMIT 1)),
  true, 'is_review_favorite (B): true tras agregar');

SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.toggle_favorite_review(
      p_review_id => (SELECT id FROM public.reviews_public WHERE address_osm_id = 'R100002' LIMIT 1))->>'is_favorite')),
  'false', 'toggle_favorite_review (B): el segundo toggle quita el favorito');

SELECT is(
  public.is_review_favorite(
    (SELECT id FROM public.reviews_public WHERE address_osm_id = 'R100002' LIMIT 1)),
  false, 'is_review_favorite (B): false tras quitar');

-- =============================================================================
-- 8. INMOBILIARIAS — create, vote, favorite, report
-- =============================================================================
SELECT pg_temp.as_user('11111111-1111-1111-1111-111111111111');
SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.create_real_estate(
      p_name => 'Inmobiliaria Usecase Uno', p_description => 'Sucursal central'))->>'success'),
  'true', 'create_real_estate (A): crea inmobiliaria');

SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.create_real_estate(
      p_name => 'inmobiliaria usecase uno', p_description => 'Mismo nombre'))->>'error'),
  'Ya existe una inmobiliaria con ese nombre',
  'create_real_estate: el nombre duplicado se compara sin distinguir mayúsculas');

SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.create_real_estate(p_name => ''))->>'error'),
  'El nombre es obligatorio', 'create_real_estate: rechaza nombre vacío');

SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.vote_real_estate(
      p_real_estate_id => (SELECT id FROM public.real_estates_public
                            WHERE name = 'Inmobiliaria Usecase Uno'),
      p_vote_type => 'like'))->>'error'),
  'No puedes votar tu propia inmobiliaria',
  'vote_real_estate (A): no puede votar su propia inmobiliaria');

SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.toggle_favorite_real_estate(
      p_real_estate_id => (SELECT id FROM public.real_estates_public
                            WHERE name = 'Inmobiliaria Usecase Uno'))).error),
  'No puedes favoritar tu propia inmobiliaria',
  'toggle_favorite_real_estate (A): no puede favoritar su propia inmobiliaria');

SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.report_real_estate(
      p_real_estate_id => (SELECT id FROM public.real_estates_public
                            WHERE name = 'Inmobiliaria Usecase Uno'),
      p_reason => 'spam'))->>'error'),
  'No puedes reportar tu propia inmobiliaria',
  'report_real_estate (A): no puede reportar su propia inmobiliaria');

SELECT pg_temp.as_user('22222222-2222-2222-2222-222222222222');
SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.vote_real_estate(
      p_real_estate_id => (SELECT id FROM public.real_estates_public
                            WHERE name = 'Inmobiliaria Usecase Uno'),
      p_vote_type => 'like'))->>'success'),
  'true', 'vote_real_estate (B): vota una inmobiliaria ajena');

SELECT is(
  (SELECT (public.get_real_estate_vote_counts(
      p_real_estate_id => (SELECT id FROM public.real_estates_public
                            WHERE name = 'Inmobiliaria Usecase Uno'))).likes_count),
  1::bigint, 'get_real_estate_vote_counts: refleja el like de B');

SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.toggle_favorite_real_estate(
      p_real_estate_id => (SELECT id FROM public.real_estates_public
                            WHERE name = 'Inmobiliaria Usecase Uno'))).is_favorite),
  'true', 'toggle_favorite_real_estate (B): agrega a favoritos');

SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.report_real_estate(
      p_real_estate_id => (SELECT id FROM public.real_estates_public
                            WHERE name = 'Inmobiliaria Usecase Uno'),
      p_reason => 'falso'))->>'success'),
  'true', 'report_real_estate (B): reporta una inmobiliaria ajena');

-- =============================================================================
-- 9. REVIEWS DE INMOBILIARIA — create, duplicado, rating por trigger, vote
-- =============================================================================
SELECT pg_temp.as_user('11111111-1111-1111-1111-111111111111');
SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.create_real_estate_review(
      p_real_estate_id => (SELECT id FROM public.real_estates_public
                            WHERE name = 'Inmobiliaria Usecase Uno'),
      p_title => 'Mala atencion', p_description => 'Me trataron mal', p_rating => 2))->>'success'),
  'true', 'create_real_estate_review (A): crea review de inmobiliaria');

SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.create_real_estate_review(
      p_real_estate_id => (SELECT id FROM public.real_estates_public
                            WHERE name = 'Inmobiliaria Usecase Uno'),
      p_title => 'Duplicada', p_description => 'Otra vez', p_rating => 4))->>'error'),
  'Ya has escrito una reseña para esta inmobiliaria',
  'create_real_estate_review: bloquea la 2ª review del mismo usuario e inmobiliaria');

-- El trigger recalcula rating y review_count de la inmobiliaria.
SELECT is(
  (SELECT rating FROM public.real_estates_public WHERE name = 'Inmobiliaria Usecase Uno'),
  2.0, 'trigger: el rating promedio de la inmobiliaria queda en 2');

SELECT is(
  (SELECT review_count FROM public.real_estates_public WHERE name = 'Inmobiliaria Usecase Uno'),
  1, 'trigger: review_count de la inmobiliaria queda en 1');

SELECT pg_temp.as_user('22222222-2222-2222-2222-222222222222');
SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.create_real_estate_review(
      p_real_estate_id => (SELECT id FROM public.real_estates_public
                            WHERE name = 'Inmobiliaria Usecase Uno'),
      p_title => 'Buena atencion', p_description => 'Todo bien', p_rating => 4))->>'success'),
  'true', 'create_real_estate_review (B): un 2º usuario reviewa la misma inmobiliaria');

SELECT is(
  (SELECT rating FROM public.real_estates_public WHERE name = 'Inmobiliaria Usecase Uno'),
  3.0, 'trigger: el rating promedio sube a 3 con la 2ª review (rating=4)');

SELECT pg_temp.as_user('11111111-1111-1111-1111-111111111111');
SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.vote_real_estate_review(
      p_real_estate_review_id => (SELECT id FROM public.real_estate_reviews_public
                                    WHERE title = 'Buena atencion'),
      p_vote_type => 'like'))->>'success'),
  'true', 'vote_real_estate_review (A): vota una review de inmobiliaria ajena');

SELECT is(
  (SELECT (public.get_real_estate_review_vote_counts(
      p_real_estate_review_id => (SELECT id FROM public.real_estate_reviews_public
                                    WHERE title = 'Buena atencion'))).likes_count),
  1::bigint, 'get_real_estate_review_vote_counts: refleja el like');

-- =============================================================================
-- 10. MODERACIÓN (service_role)
-- =============================================================================
SELECT pg_temp.as_user('22222222-2222-2222-2222-222222222222');
SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.report_real_estate_review(
      p_real_estate_review_id => (SELECT id FROM public.real_estate_reviews_public
                                    WHERE title = 'Mala atencion'),
      p_reason => 'abuso'))->>'success'),
  'true', 'report_real_estate_review (B): reporta una review de inmobiliaria ajena');

-- Un usuario autenticado no tiene EXECUTE: el grant fue revocado.
SELECT throws_ok(
  $fn$SELECT public.moderate_reports(
      p_report_id => (SELECT id FROM public.real_estate_review_reports LIMIT 1),
      p_target_type => 'real_estate_review', p_status => 'resolved')$fn$,
  '42501', NULL,
  'moderate_reports: bloqueado para un usuario autenticado');

SELECT pg_temp.as_service();
SELECT is(
  (public.moderate_reports(
      p_report_id => (SELECT id FROM public.real_estate_review_reports LIMIT 1),
      p_target_type => 'real_estate_review', p_status => 'resolved'))->>'success',
  'true', 'moderate_reports (service_role): modera el reporte');

SELECT is(
  (SELECT pg_temp.q($$SELECT status FROM public.real_estate_review_reports LIMIT 1$$)),
  'resolved', 'moderate_reports: el nuevo status queda persistido');

-- =============================================================================
-- 10b. IMÁGENES DE RESEÑA — único DML directo por REST, validado por la BD
--      (path atado al review_id, url terminada en ese path, tope de 5, RLS)
-- =============================================================================
SELECT pg_temp.as_user('11111111-1111-1111-1111-111111111111');
SELECT lives_ok(
  $sql$INSERT INTO public.review_images (review_id, url, path, "order")
    SELECT id, 'https://cdn.example.com/reviews/R100002/' || id || '/1.jpg',
           'reviews/R100002/' || id || '/1.jpg', 0
    FROM public.reviews_public WHERE address_osm_id = 'R100002'$sql$,
  'review_images (A): inserta una imagen válida en su review');

SELECT throws_ok(
  $sql$INSERT INTO public.review_images (review_id, url, path, "order")
    SELECT id, 'https://cdn.example.com/reviews/R100002/otra-review/x.jpg',
           'reviews/R100002/otra-review/x.jpg', 1
    FROM public.reviews_public WHERE address_osm_id = 'R100002'$sql$,
  '23514',
  'new row for relation "review_images" violates check constraint "review_images_path_format"',
  'review_images: rechaza un path que no contiene el review_id de la fila');

SELECT throws_ok(
  $sql$INSERT INTO public.review_images (review_id, url, path, "order")
    SELECT id, 'https://cdn.example.com/otra-cosa.jpg',
           'reviews/R100002/' || id || '/2.jpg', 1
    FROM public.reviews_public WHERE address_osm_id = 'R100002'$sql$,
  '23514',
  'new row for relation "review_images" violates check constraint "review_images_url_matches_path"',
  'review_images: rechaza una url que no termina en el path');

SELECT lives_ok(
  $sql$INSERT INTO public.review_images (review_id, url, path, "order")
    SELECT r.id, 'https://cdn.example.com/reviews/R100002/' || r.id || '/' || g || '.jpg',
           'reviews/R100002/' || r.id || '/' || g || '.jpg', g - 1
    FROM public.reviews_public r CROSS JOIN generate_series(2, 5) g
    WHERE r.address_osm_id = 'R100002'$sql$,
  'review_images (A): completa el tope de 5 imágenes');

SELECT throws_ok(
  $sql$INSERT INTO public.review_images (review_id, url, path, "order")
    SELECT id, 'https://cdn.example.com/reviews/R100002/' || id || '/6.jpg',
           'reviews/R100002/' || id || '/6.jpg', 4
    FROM public.reviews_public WHERE address_osm_id = 'R100002'$sql$,
  '23514', 'Máximo 5 imágenes por reseña',
  'review_images: la 6ª imagen viola el tope de 5 por reseña');

SELECT pg_temp.as_user('22222222-2222-2222-2222-222222222222');
SELECT throws_ok(
  $sql$INSERT INTO public.review_images (review_id, url, path, "order")
    SELECT id, 'https://cdn.example.com/reviews/R100001/' || id || '/1.jpg',
           'reviews/R100001/' || id || '/1.jpg', 0
    FROM public.reviews_public
    WHERE address_osm_id = 'R100001' AND apartment_number = 'A'$sql$,
  '42501',
  'new row violates row-level security policy for table "review_images"',
  'review_images (B): no puede agregar imágenes a una review ajena');

-- =============================================================================
-- 11. SOFT DELETE de review de dirección
-- =============================================================================
SELECT pg_temp.as_user('11111111-1111-1111-1111-111111111111');
SELECT is(
  (public.delete_review_safe(
      (SELECT id FROM public.reviews_public WHERE address_osm_id = 'R100002' LIMIT 1))),
  true, 'delete_review_safe (A): soft-delete de su propia review');

-- La fila persiste en la tabla, pero desaparece de la vista pública.
SELECT is(
  (SELECT pg_temp.q($$SELECT count(*)::int FROM public.reviews WHERE address_osm_id = 'R100002'$$)),
  '1', 'delete_review_safe: la fila sigue existiendo en la tabla (soft delete)');

SELECT is(
  (SELECT count(*)::int FROM public.reviews_public WHERE address_osm_id = 'R100002'),
  0, 'delete_review_safe: reviews_public ya no la expone');

SELECT is(
  (SELECT pg_temp.q($$SELECT count(*)::int FROM public.review_deletions d
      JOIN public.reviews r ON r.id = d.review_id WHERE r.address_osm_id = 'R100002'$$)),
  '1', 'delete_review_safe: registra la eliminación en review_deletions');

SELECT is(
  (SELECT pg_temp.q($$SELECT count(*)::int FROM public.review_images i
      JOIN public.reviews r ON r.id = i.review_id WHERE r.address_osm_id = 'R100002'$$)),
  '0', 'delete_review_safe: elimina las filas de review_images de la review');

-- B no puede borrar la review de A; el error interno está enmascarado.
SELECT pg_temp.as_user('22222222-2222-2222-2222-222222222222');
SELECT throws_ok(
  $fn$SELECT public.delete_review_safe(
      (SELECT id FROM public.reviews_public WHERE address_osm_id = 'R100001' LIMIT 1))$fn$,
  'P0001', 'Error al eliminar reseña',
  'delete_review_safe (B): no puede borrar una review ajena (mensaje enmascarado)');

-- =============================================================================
-- 12. SOFT DELETE de review de inmobiliaria
-- =============================================================================
SELECT is(
  (public.delete_real_estate_review_safe(
      (SELECT id FROM public.real_estate_reviews_public
        WHERE title = 'Buena atencion')))->>'success',
  'true', 'delete_real_estate_review_safe (B): soft-delete de su review');

SELECT is(
  (SELECT count(*)::int FROM public.real_estate_reviews_public WHERE title = 'Buena atencion'),
  0, 'delete_real_estate_review_safe: desaparece de la vista pública');

-- El trigger recalcula el promedio tras el borrado lógico.
SELECT is(
  (SELECT review_count FROM public.real_estates_public WHERE name = 'Inmobiliaria Usecase Uno'),
  1, 'trigger: review_count vuelve a 1 tras el soft-delete');

-- =============================================================================
-- 13. AISLAMIENTO Y LECTURA — is_mine, listados, vistas sin identidad
-- =============================================================================
SELECT pg_temp.as_user('11111111-1111-1111-1111-111111111111');
SELECT is(
  (SELECT is_mine FROM public.reviews_public
   WHERE address_osm_id = 'R100001' AND apartment_number = 'A' LIMIT 1),
  true, 'reviews_public: is_mine=true para el autor (A)');

SELECT is(
  (SELECT count(*)::int FROM public.get_reviews_by_current_user()),
  (SELECT count(*)::int FROM public.reviews_public WHERE is_mine),
  'get_reviews_by_current_user (A): devuelve exactamente sus reviews activas');

SELECT pg_temp.as_user('33333333-3333-3333-3333-333333333333');
SELECT is(
  (SELECT is_mine FROM public.reviews_public
   WHERE address_osm_id = 'R100001' AND apartment_number = 'A' LIMIT 1),
  false, 'reviews_public: is_mine=false para un tercero (C)');

SELECT is(
  (SELECT count(*)::int FROM public.get_reviews_by_current_user()),
  0, 'get_reviews_by_current_user (C): vacío para un usuario sin reviews');

-- Favoritos: B quitó el suyo, y C nunca vio los de B.
SELECT pg_temp.as_user('22222222-2222-2222-2222-222222222222');
SELECT is(
  (SELECT count(*)::int FROM public.get_favorite_reviews_by_current_user()),
  0, 'get_favorite_reviews_by_current_user (B): vacío tras quitar el favorito');

SELECT pg_temp.as_user('33333333-3333-3333-3333-333333333333');
SELECT is(
  (SELECT count(*)::int FROM public.get_favorite_reviews_by_current_user()),
  0, 'get_favorite_reviews_by_current_user (C): no ve los favoritos de B');

-- La vista con votos agrega contadores y sigue filtrando las reviews eliminadas.
SELECT is(
  (SELECT count(*)::int FROM public.reviews_with_votes_public
   WHERE address_osm_id = 'R100001'),
  2, 'reviews_with_votes_public: 2 reviews activas en R100001');

SELECT is(
  (SELECT count(*)::int FROM information_schema.columns
   WHERE table_name = 'reviews_with_votes_public'
     AND column_name IN ('user_id','created_by','deleted_by','reported_by_user_id')),
  0, 'reviews_with_votes_public: no expone columnas de identidad');

-- =============================================================================
-- 14. TRIGGERS updated_at (regresión de la migración M6)
--     review_votes y real_estate_review_votes Incorporan la columna
--     updated_at con DEFAULT now() y un trigger BEFORE UPDATE que la refresca
--     sólo cuando la fila cambia de verdad (NEW IS DISTINCT FROM OLD).
--     Dentro de una transacción now() es constante, así que el valor por sí
--     solo no prueba que el trigger corra. Por eso la prueba escribe un
--     centinela: el discriminador es doble — con trigger lo sobrescribe con
--     now() y el UPDATE pasa; sin trigger el centinela queda por debajo de
--     created_at y review_votes_check (updated_at >= created_at) rechaza la
--     fila, así que el UPDATE también falla.
-- =============================================================================
SELECT pg_temp.as_user('11111111-1111-1111-1111-111111111111');
SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.create_review(
      p_title => 'Review para triggers', p_description => 'Fixture de updated_at',
      p_rating => 4, p_address_text => 'Calle Trigger', p_address_osm_id => 'R300001',
      p_latitude => -34.9, p_longitude => -56.16,
      p_property_type => 'apartment', p_apartment_number => 'A')).success),
  true, 'fixture: review creada para probar los triggers updated_at');

SELECT pg_temp.as_user('22222222-2222-2222-2222-222222222222');
SELECT is(
  (SELECT (public.vote_review(
      p_review_id => (SELECT id FROM public.reviews_public WHERE address_osm_id = 'R300001' LIMIT 1),
      p_vote_type => 'like'))->>'action'),
  'inserted', 'fixture: voto de B sobre R300001');

-- El DEFAULT now() deja la columna poblada desde el INSERT.
SELECT is(
  (SELECT updated_at FROM public.review_votes
    WHERE review_id = (SELECT id FROM public.reviews_public
                         WHERE address_osm_id = 'R300001' LIMIT 1)),
  now(), 'review_votes: updated_at se puebla con now() al insertar');

SELECT pg_temp.as_owner();
UPDATE public.review_votes
   SET vote_type = 'dislike', updated_at = '2000-01-01T00:00:00Z'::timestamptz
 WHERE review_id = (SELECT id FROM public.reviews_public
                      WHERE address_osm_id = 'R300001' LIMIT 1);

-- Control: el UPDATE realmente modificó la fila.
SELECT is(
  (SELECT vote_type FROM public.review_votes
    WHERE review_id = (SELECT id FROM public.reviews_public
                         WHERE address_osm_id = 'R300001' LIMIT 1)),
  'dislike', 'review_votes: el UPDATE de control sí cambió la fila');

-- Si el trigger corrió, pisa el centinela del 2000 y deja now().
SELECT is(
  (SELECT updated_at FROM public.review_votes
    WHERE review_id = (SELECT id FROM public.reviews_public
                         WHERE address_osm_id = 'R300001' LIMIT 1)),
  now(), 'review_votes: el trigger updated_at pisa el centinela al cambiar la fila');

-- Una actualización que no cambia nada no debe tocar la marca.
SELECT is(
  (SELECT updated_at FROM public.review_votes
    WHERE review_id = (SELECT id FROM public.reviews_public
                         WHERE address_osm_id = 'R300001' LIMIT 1)),
  now(), 'review_votes: una actualización sin cambios deja updated_at intacto');

-- El mismo contrato debe cumplirse en real_estate_review_votes.
SELECT pg_temp.as_user('11111111-1111-1111-1111-111111111111');
SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.create_real_estate(
      p_name => 'Inmobiliaria Triggers', p_description => 'Fixture de updated_at'))->>'success'),
  'true', 'fixture: inmobiliaria creada para probar los triggers updated_at');

SELECT is(
  (SELECT (public.create_real_estate_review(
      p_real_estate_id => (SELECT id FROM public.real_estates_public
                            WHERE name = 'Inmobiliaria Triggers'),
      p_title => 'Review trigger', p_description => 'Para el trigger',
      p_rating => 5))->>'success'),
  'true', 'fixture: review de inmobiliaria para probar los triggers updated_at');

SELECT pg_temp.as_user('22222222-2222-2222-2222-222222222222');
SELECT is(
  (SELECT (public.vote_real_estate_review(
      p_real_estate_review_id => (SELECT id FROM public.real_estate_reviews_public
                                    WHERE title = 'Review trigger'),
      p_vote_type => 'like'))->>'success'),
  'true', 'fixture: voto de B sobre la review de inmobiliaria');

SELECT is(
  (SELECT updated_at FROM public.real_estate_review_votes
    WHERE real_estate_review_id = (SELECT id FROM public.real_estate_reviews_public
                                    WHERE title = 'Review trigger')),
  now(), 'real_estate_review_votes: updated_at se puebla con now() al insertar');

SELECT pg_temp.as_owner();
UPDATE public.real_estate_review_votes
   SET vote_type = 'dislike', updated_at = '2000-01-01T00:00:00Z'::timestamptz
 WHERE real_estate_review_id = (SELECT id FROM public.real_estate_reviews_public
                                  WHERE title = 'Review trigger');

SELECT is(
  (SELECT updated_at FROM public.real_estate_review_votes
    WHERE real_estate_review_id = (SELECT id FROM public.real_estate_reviews_public
                                    WHERE title = 'Review trigger')),
  now(), 'real_estate_review_votes: el trigger updated_at pisa el centinela');

-- =============================================================================
-- 15. RATE LIMIT de create_review (5 por 10 min)
-- =============================================================================
SELECT pg_temp.as_user('11111111-1111-1111-1111-111111111111');
SELECT pg_temp.clear_rl();
DO $do$
DECLARE
  i int;
BEGIN
  -- 5 direcciones distintas: el límite es por usuario, no por dirección.
  FOR i IN 1..5 LOOP
    PERFORM public.create_review(
      p_title => 'RL ' || i, p_description => 'test de rate limit',
      p_rating => 3, p_address_text => 'Calle RL', p_address_osm_id => 'R9000' || i,
      p_latitude => -34.9, p_longitude => -56.16,
      p_property_type => 'apartment', p_apartment_number => 'A');
  END LOOP;
END;
$do$;

SELECT is(
  (SELECT (public.create_review(
      p_title => 'RL Overflow', p_description => 'ya excedio el cupo',
      p_rating => 3, p_address_text => 'Calle RL', p_address_osm_id => 'R99999',
      p_latitude => -34.9, p_longitude => -56.16)).error),
  'Demasiadas reseñas. Intenta más tarde.',
  'rate limit: create_review bloquea tras agotar el cupo de 5/10min');

-- =============================================================================
-- 15b. HARDENING (auditoría D2/D3/D4)
-- =============================================================================
SELECT pg_temp.as_user('33333333-3333-3333-3333-333333333333');
SELECT pg_temp.clear_rl();

-- D2: un error interno (room_type inválido → CHECK de review_rooms) revierte la
-- reseña pero NO el contador de rate limit; antes se podía evadir forzando errores.
SELECT is(
  (SELECT (public.create_review(
      p_title => 'Con room invalido', p_description => 'y', p_rating => 3,
      p_address_text => 'Calle D2', p_address_osm_id => 'N7770001',
      p_latitude => -34.9, p_longitude => -56.16,
      p_review_rooms => '[{"room_type":"castle"}]'::jsonb)).error),
  'Error interno del servidor',
  'create_review: un error interno devuelve el mensaje genérico');

SELECT is(
  (SELECT pg_temp.q($$SELECT count(*)::int FROM public.reviews WHERE address_osm_id = 'N7770001'$$)),
  '0', 'create_review: el error interno no deja la reseña persistida');

SELECT is(
  (SELECT pg_temp.q($$SELECT coalesce(sum(request_count), 0)::int FROM public.rate_limits
      WHERE user_id = '33333333-3333-3333-3333-333333333333' AND endpoint = 'create_review'$$)),
  '1', 'rate limit: el contador persiste aunque la RPC termine en error interno');

-- D3: address_osm_id se normaliza (trim + mayúsculas) y se valida el formato,
-- así variantes de la misma dirección no evaden la unicidad.
SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.create_review(
      p_title => 'Casa D3', p_description => 'y', p_rating => 3,
      p_address_text => 'Calle D3', p_address_osm_id => 'W5550001',
      p_latitude => -34.9, p_longitude => -56.16, p_property_type => 'house')).success),
  true, 'create_review: crea la house de referencia para D3');

SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.create_review(
      p_title => 'Casa D3 bis', p_description => 'y', p_rating => 3,
      p_address_text => 'Calle D3', p_address_osm_id => ' w5550001 ',
      p_latitude => -34.9, p_longitude => -56.16, p_property_type => 'house')).error),
  'Ya has publicado una reseña para esta dirección. Solo puedes escribir una reseña por propiedad.',
  'create_review: el osm_id con espacios/minúsculas se normaliza y bloquea el duplicado');

SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.create_review(
      p_title => 'Casa D3 ter', p_description => 'y', p_rating => 3,
      p_address_text => 'Calle D3', p_address_osm_id => 'W05550001',
      p_latitude => -34.9, p_longitude => -56.16, p_property_type => 'house')).error),
  'El OSM ID de la dirección no es válido',
  'create_review: rechaza osm_id con formato inválido (ceros a la izquierda)');

-- D4: la descripción del reporte se valida contra el VARCHAR(500) de la tabla
-- con un mensaje explícito (antes caía en "Error interno del servidor").
SELECT pg_temp.clear_rl();
SELECT is(
  (public.report_review(
      (SELECT id FROM public.reviews_public
        WHERE address_osm_id = 'R100001' AND apartment_number = 'A' LIMIT 1),
      'Spam', repeat('x', 501)))->>'error',
  'El motivo admite hasta 200 caracteres y la descripción hasta 500',
  'report_review: rechaza descripción > 500 con mensaje explícito');

-- =============================================================================
-- 16. LECTURA ANÓNIMA
-- =============================================================================
SELECT pg_temp.as_anon();
SELECT is(
  (SELECT count(*)::int FROM public.get_reviews_paginated(10, 0)) >= 0,
  true, 'get_reviews_paginated: accesible para anon');

-- Búsquedas de explorar (D1): mismo resultado que filtrar la vista pública
SELECT ok(
  (SELECT count(*) FROM public.search_reviews_by_address('libertador'))
    = (SELECT count(*) FROM public.reviews_public WHERE address_text ILIKE '%libertador%')
  AND (SELECT count(*) FROM public.search_reviews_by_address('libertador')) > 0,
  'search_reviews_by_address (anon): devuelve las reseñas activas que coinciden');

SELECT is(
  (SELECT count(*)::int FROM public.search_reviews_by_address('%')),
  0, 'search_reviews_by_address: los comodines del usuario se buscan literal');

SELECT ok(
  (SELECT count(*) FROM public.search_reviews_nearby(-34.90, -56.16, 0.01, 100))
    = (SELECT count(*) FROM public.reviews_public
       WHERE latitude BETWEEN -34.91 AND -34.89 AND longitude BETWEEN -56.17 AND -56.15)
  AND (SELECT count(*) FROM public.search_reviews_nearby(-34.90, -56.16, 0.01, 100)) > 0,
  'search_reviews_nearby (anon): devuelve las reseñas activas del bounding box');

SELECT is(
  (SELECT (public.get_review_vote_counts(
      p_review_id => (SELECT id FROM public.reviews_public
                        WHERE address_osm_id = 'R100001' LIMIT 1))).likes_count >= 0),
  true, 'get_review_vote_counts: accesible para anon');

SELECT throws_ok(
  $fn$SELECT public.create_review(
      p_title => 'anon', p_description => 'x', p_rating => 3,
      p_address_text => 'a', p_address_osm_id => 'N1',
      p_latitude => 0, p_longitude => 0)$fn$,
  '42501', NULL, 'create_review: bloqueado para anon');

-- =============================================================================
-- 17. APARTAMENTO — opcional: si se escribe se publica, y el autor puede borrarlo
-- =============================================================================
SELECT pg_temp.as_user('11111111-1111-1111-1111-111111111111');
SELECT pg_temp.clear_rl();
-- Dos reseñas en el mismo edificio: al anonimizarlas quedan ambas sin apartamento
-- y no deben chocar con el índice único.
DO $do$
DECLARE v_apt text;
BEGIN
  FOREACH v_apt IN ARRAY ARRAY['P1', 'P2'] LOOP
    PERFORM public.create_review(
      p_title => 'Privacidad ' || v_apt, p_description => 'fixture', p_rating => 4,
      p_address_text => 'Calle Privada', p_address_osm_id => 'R700001',
      p_latitude => -34.9, p_longitude => -56.16,
      p_property_type => 'apartment', p_apartment_number => v_apt);
  END LOOP;
END;
$do$;

SELECT pg_temp.as_anon();
SELECT is(
  (SELECT string_agg(apartment_number, ',' ORDER BY apartment_number)
   FROM public.reviews_with_votes_public WHERE address_osm_id = 'R700001'),
  'P1,P2', 'apartamento: si el autor lo escribe, es público');

SELECT pg_temp.as_user('11111111-1111-1111-1111-111111111111');
SELECT public.update_review(
  p_review_id => (SELECT id FROM public.reviews_public WHERE title = 'Privacidad P1'),
  p_description => 'editada');
SELECT is(
  (SELECT apartment_number::text FROM public.reviews_public WHERE title = 'Privacidad P1'),
  'P1', 'update_review: p_apartment_number NULL conserva el apartamento');

SELECT public.update_review(
  p_review_id => (SELECT id FROM public.reviews_public WHERE title = 'Privacidad P1'),
  p_apartment_number => ' ');
SELECT pg_temp.as_anon();
SELECT is(
  (SELECT apartment_number::text FROM public.reviews_public WHERE title = 'Privacidad P1'),
  NULL::text, 'update_review: p_apartment_number vacío borra el apartamento y deja de ser público');

SELECT is(
  pg_temp.q($$SELECT count(*) FROM public.review_audit
              WHERE old_data ? 'apartment_number' OR new_data ? 'apartment_number'$$),
  '0', 'review_audit: nunca guarda el apartamento');

-- Normalización del apartamento y chequeo de duplicados con sus parámetros.
SELECT pg_temp.as_user('11111111-1111-1111-1111-111111111111');
SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.create_review(
      p_title => 'Apartamento P3', p_description => 'fixture', p_rating => 4,
      p_address_text => 'Calle Privada 2', p_address_osm_id => 'R700002',
      p_latitude => -34.9, p_longitude => -56.16,
      p_property_type => 'apartment', p_apartment_number => ' P3 ')).success),
  true, 'create_review: acepta apartamento con espacios y lo recorta');
SELECT is(
  (SELECT apartment_number::text FROM public.reviews_public WHERE title = 'Apartamento P3'),
  'P3', 'create_review: guarda el apartamento sin espacios');

SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.create_review(
      p_title => 'Apartamento P3 duplicado', p_description => 'fixture', p_rating => 4,
      p_address_text => 'Calle Privada 2', p_address_osm_id => 'R700002',
      p_latitude => -34.9, p_longitude => -56.16,
      p_property_type => 'apartment', p_apartment_number => 'P3')).error),
  'Ya has publicado una reseña para este apartamento en esta dirección.',
  'create_review: bloquea duplicado tras recortar espacios');

SELECT is(
  public.check_user_review_for_address('R700001', 'apartment', ' P2 ')::text,
  (SELECT id::text FROM public.reviews_public WHERE title = 'Privacidad P2'),
  'check_user_review_for_address: trimea el apartamento');
SELECT is(
  public.check_user_review_for_address('R700001', 'apartment', ' ')::text,
  (SELECT id::text FROM public.reviews_public WHERE title = 'Privacidad P1'),
  'check_user_review_for_address: vacío equivale a general');

-- El apartamento es público: no admite teléfonos ni documentos.
SELECT pg_temp.clear_rl();
SELECT is(
  (SELECT (public.create_review(
      p_title => 'Con teléfono', p_description => 'fixture', p_rating => 4,
      p_address_text => 'Calle Privada 3', p_address_osm_id => 'R700003',
      p_latitude => -34.9, p_longitude => -56.16,
      p_property_type => 'apartment', p_apartment_number => '099 123456')).error),
  'El número de apartamento no puede ser un teléfono o documento',
  'create_review: rechaza un teléfono como apartamento');
SELECT is(
  public.update_review(
    p_review_id => (SELECT id FROM public.reviews_public WHERE title = 'Apartamento P3'),
    p_apartment_number => '2400 1234') ->> 'error',
  'El número de apartamento no puede ser un teléfono o documento',
  'update_review: rechaza un teléfono como apartamento');

-- Borrado de cuenta (lo ejecuta el service role, sin usuario en el JWT)
SELECT set_config('request.jwt.claims', '{"role":"service_role"}', true);
SELECT pg_temp.as_owner();
UPDATE public.reviews SET apartment_number = 'P1' WHERE title = 'Privacidad P1';
-- Simular un snapshot histórico anterior al fix (antes copiaba apartment_number).
INSERT INTO public.review_audit (review_id, old_data, new_data, changed_by, change_type)
SELECT id,
       jsonb_build_object('apartment_number', 'P1'),
       jsonb_build_object('apartment_number', 'P1'),
       '11111111-1111-1111-1111-111111111111',
       'update'
FROM public.reviews WHERE title = 'Privacidad P1';
SELECT lives_ok(
  $sql$DELETE FROM auth.users WHERE id = '11111111-1111-1111-1111-111111111111'$sql$,
  'borrar cuenta: funciona con dos reseñas en el mismo edificio');

SELECT results_eq(
  $sql$SELECT count(*)::int, count(user_id)::int, count(apartment_number)::int
       FROM public.reviews WHERE address_osm_id = 'R700001'$sql$,
  'VALUES (2, 0, 0)', 'borrar cuenta: conserva las reseñas sin autor ni apartamento');

SELECT is(
  (SELECT count(*)::int FROM public.review_audit
   WHERE old_data ? 'apartment_number' OR new_data ? 'apartment_number'),
  0,
  'borrar cuenta: limpia apartment_number de la auditoría histórica');

-- =============================================================================
-- 18. FILTRO DE CONTENIDO — las RPC lo aplican aunque no se use la app
-- =============================================================================
SELECT pg_temp.as_owner();
SELECT is(
  (SELECT count(*)::int FROM unnest(ARRAY[
     '091234567', '99123456', '24001234', '+598 91234567', '(091) 234-5678',
     '091-234-567', '1.234.567-8', '1234567', 'AA123456', 'Son unos BOLUDOS',
     '099 12 34 56', '09.123.45.67', '+598 99 12 34 56', 'nombre@correo.com', 'putas'
   ]) t WHERE public.text_validation_error('Texto ' || t || ' fin') IS NOT NULL),
  15, 'text_validation_error: detecta teléfonos, documentos, correos e insultos');

SELECT is(
  (SELECT count(*)::int FROM unnest(ARRAY[
     'Alquiler de $ 25.000 en 2024', 'Av. 18 de Julio 1234 apto 302', 'Mala reputación',
     'Disputa por 45000 pesos', 'Fui del 2021 al 2023', 'Entre 2021-2022', 'Entre $ 25.000 - 30.000',
     'Apto 09, piso 9', '', NULL
   ]) t WHERE public.text_validation_error(t) IS NOT NULL),
  0, 'text_validation_error: no marca precios, años, direcciones ni palabras que contienen otras');

SELECT is(
  has_function_privilege('authenticated', 'public.text_validation_error(text)', 'EXECUTE'),
  false, 'text_validation_error: interna, sin EXECUTE para clientes');
SELECT is(
  has_function_privilege('authenticated', 'public.contact_data_error(text)', 'EXECUTE'),
  false, 'contact_data_error: interna, sin EXECUTE para clientes');

SELECT pg_temp.as_user('22222222-2222-2222-2222-222222222222');
SELECT pg_temp.clear_rl();
SELECT is(
  (public.create_review(
      p_title => 'Buena zona', p_description => 'Llamame al 091234567', p_rating => 4,
      p_address_text => 'Calle Filtro', p_address_osm_id => 'R800001',
      p_latitude => -34.9, p_longitude => -56.16)).error,
  'El texto contiene números telefónicos', 'create_review: rechaza teléfonos');

SELECT is(
  (public.create_review(
      p_title => 'Buena zona', p_description => 'Muy linda', p_rating => 4,
      p_address_text => 'Calle Filtro', p_address_osm_id => 'R800001',
      p_latitude => -34.9, p_longitude => -56.16,
      p_real_estate_experience => 'El dueño es 1.234.567-8')).error,
  'El texto contiene números de documento',
  'create_review: filtra también la experiencia con la inmobiliaria');

SELECT public.create_review(
  p_title => 'Filtro ok', p_description => 'Muy linda', p_rating => 4,
  p_address_text => 'Calle Filtro', p_address_osm_id => 'R800001',
  p_latitude => -34.9, p_longitude => -56.16);
SELECT is(
  public.update_review(
    p_review_id => (SELECT id FROM public.reviews_public WHERE title = 'Filtro ok'),
    p_title => 'Una mierda')->>'error',
  'El texto contiene lenguaje inapropiado', 'update_review: rechaza insultos');

-- Apartamento y dirección también son públicos.
SELECT is(
  (public.create_review(
      p_title => 'Filtro apto', p_description => 'Muy linda', p_rating => 4,
      p_address_text => 'Calle Filtro 2', p_address_osm_id => 'R800002',
      p_latitude => -34.9, p_longitude => -56.16,
      p_property_type => 'apartment', p_apartment_number => 'puta')).error,
  'El texto contiene lenguaje inapropiado', 'create_review: rechaza insultos en el apartamento');
SELECT is(
  (public.create_review(
      p_title => 'Filtro dirección', p_description => 'Muy linda', p_rating => 4,
      p_address_text => 'Llamar al 091234567', p_address_osm_id => 'R800002',
      p_latitude => -34.9, p_longitude => -56.16)).error,
  'El texto contiene números telefónicos', 'create_review: rechaza teléfonos en la dirección');
SELECT is(
  public.update_review(
    p_review_id => (SELECT id FROM public.reviews_public WHERE title = 'Filtro ok'),
    p_property_type => 'apartment', p_apartment_number => 'puta')->>'error',
  'El texto contiene lenguaje inapropiado', 'update_review: rechaza insultos en el apartamento');
SELECT is(
  public.update_review(
    p_review_id => (SELECT id FROM public.reviews_public WHERE title = 'Filtro ok'),
    p_address_text => 'nombre@correo.com')->>'error',
  'El texto contiene correos electrónicos', 'update_review: rechaza correos en la dirección');
SELECT is(
  public.update_review(
    p_review_id => (SELECT id FROM public.reviews_public WHERE title = 'Filtro ok'),
    p_address_text => '1234, Concha, Centro, Montevideo, 11200, Uruguay')->>'success',
  'true', 'update_review: acepta calles reales que coinciden con la lista de insultos');
SELECT pg_temp.clear_rl();
SELECT is(
  (public.create_review(
      p_title => 'Filtro apto ok', p_description => 'Muy linda', p_rating => 4,
      p_address_text => 'Calle Filtro 2', p_address_osm_id => 'R800002',
      p_latitude => -34.9, p_longitude => -56.16,
      p_property_type => 'apartment', p_apartment_number => 'T2-1204')).success,
  true, 'create_review: acepta un apartamento normal');

SELECT is(
  public.create_real_estate(p_name => 'Inmobiliaria 24001234')->>'error',
  'El texto contiene números telefónicos', 'create_real_estate: rechaza teléfonos en el nombre');

SELECT public.create_real_estate(p_name => 'Inmobiliaria Filtro');
SELECT is(
  public.create_real_estate_review(
    p_real_estate_id => (SELECT id FROM public.real_estates_public WHERE name = 'Inmobiliaria Filtro'),
    p_title => 'Atención', p_description => 'Llamar al 099123456', p_rating => 2)->>'error',
  'El texto contiene números telefónicos', 'create_real_estate_review: rechaza teléfonos');

SELECT is(
  public.create_real_estate_review(
    p_real_estate_id => (SELECT id FROM public.real_estates_public WHERE name = 'Inmobiliaria Filtro'),
    p_title => 'Atención filtro', p_description => 'Correcta', p_rating => 4)->>'success',
  'true', 'create_real_estate_review: acepta texto válido');
SELECT is(
  public.update_real_estate_review(
    p_review_id => (SELECT id FROM public.real_estate_reviews_public WHERE title = 'Atención filtro'),
    p_description => 'Son unos boludo')->>'error',
  'El texto contiene lenguaje inapropiado', 'update_real_estate_review: rechaza insultos');

-- =============================================================================
-- FIN
-- =============================================================================
SELECT * FROM finish();
ROLLBACK;

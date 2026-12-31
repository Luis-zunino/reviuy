-- Historial y exigencia de los términos (sección 019 de la migración 001).
BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap;

SELECT plan(24);

CREATE OR REPLACE FUNCTION pg_temp.as_user(p_uid uuid)
RETURNS void LANGUAGE plpgsql AS $f$
BEGIN
  PERFORM set_config('request.jwt.claims',
    json_build_object('sub', p_uid::text, 'role', 'authenticated')::text, true);
  EXECUTE 'set local role authenticated';
END;
$f$;

CREATE OR REPLACE FUNCTION pg_temp.as_owner()
RETURNS void LANGUAGE plpgsql AS $f$
BEGIN
  EXECUTE 'reset role';
  PERFORM set_config('request.jwt.claims', '', true);
END;
$f$;

-- A aceptó; B solo tiene la marca editable por el usuario; C quedó en una versión vieja.
INSERT INTO auth.users (id, email, raw_app_meta_data, raw_user_meta_data) VALUES
  ('a0000000-0000-0000-0000-000000000001', 'terms-a@example.com',
   jsonb_build_object('terms_version', public.current_terms_version()), '{}'),
  ('b0000000-0000-0000-0000-000000000002', 'terms-b@example.com',
   '{}', jsonb_build_object('terms_version', public.current_terms_version())),
  ('c0000000-0000-0000-0000-000000000003', 'terms-c@example.com',
   '{"terms_version":"v1"}', '{}');

INSERT INTO public.reviews
  (id, user_id, title, description, rating, address_text, address_osm_id, latitude, longitude, property_type)
VALUES
  ('a1000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001',
   'Resena de A', 'Descripcion suficientemente larga', 4, 'Calle Uno 1', 'W910001', -34.9, -56.1, 'house'),
  ('b1000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000002',
   'Resena de B', 'Descripcion suficientemente larga', 4, 'Calle Dos 2', 'W910002', -34.9, -56.1, 'house');
INSERT INTO public.real_estates (id, name, description, created_by) VALUES
  ('a2000000-0000-0000-0000-000000000001', 'Inmobiliaria Terminos', 'Descripcion',
   'a0000000-0000-0000-0000-000000000001');
INSERT INTO public.real_estate_reviews (id, user_id, real_estate_id, title, description, rating) VALUES
  ('b3000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000002',
   'a2000000-0000-0000-0000-000000000001', 'Resena de B', 'Descripcion suficientemente larga', 4);

-- Historial ------------------------------------------------------------------
SELECT results_eq(
  $$SELECT user_id::text, terms_version FROM public.terms_acceptances
    WHERE user_id::text ~ '^[abc]0000000-0000-0000-0000-00000000000[123]$' ORDER BY 1$$,
  $$VALUES ('a0000000-0000-0000-0000-000000000001', public.current_terms_version()),
           ('c0000000-0000-0000-0000-000000000003', 'v1')$$,
  'firmar en app_metadata guarda el historial; user_metadata no cuenta');

UPDATE public.terms_acceptances SET accepted_at = '2026-01-01'
WHERE user_id = 'a0000000-0000-0000-0000-000000000001';
UPDATE auth.users SET raw_app_meta_data = raw_app_meta_data || '{"provider":"google"}'
WHERE id = 'a0000000-0000-0000-0000-000000000001';
SELECT is(
  (SELECT accepted_at FROM public.terms_acceptances
   WHERE user_id = 'a0000000-0000-0000-0000-000000000001'),
  '2026-01-01'::timestamptz, 'otro cambio de app_metadata no pisa la fecha original');

SELECT lives_ok(
  $$UPDATE auth.users SET raw_app_meta_data = '{"terms_version":"cualquier cosa"}'
    WHERE id = 'b0000000-0000-0000-0000-000000000002'$$,
  'una version con otro formato no rompe el login');
SELECT is(
  (SELECT count(*) FROM public.terms_acceptances
   WHERE user_id = 'b0000000-0000-0000-0000-000000000002'), 0::bigint, 'y no cuenta como aceptada');

SELECT pg_temp.as_user('b0000000-0000-0000-0000-000000000002');
SELECT throws_ok(
  $$INSERT INTO public.terms_acceptances (user_id, terms_version)
    VALUES ('b0000000-0000-0000-0000-000000000002', 'v2')$$,
  '42501', NULL, 'el usuario no puede firmar por su cuenta');
SELECT throws_ok($$SELECT * FROM public.terms_acceptances$$, '42501', NULL,
  'el usuario no puede leer el historial');

-- Exigencia ------------------------------------------------------------------
SELECT throws_ok(
  $$INSERT INTO public.review_images (review_id, url, path, "order")
    VALUES ('b1000000-0000-0000-0000-000000000002', 'https://cdn.example.com/1.webp',
      'reviews/W910002/b1000000-0000-0000-0000-000000000002/1.webp', 0)$$,
  '42501', 'Debés aceptar los términos vigentes para continuar.',
  'sin aceptar no puede escribir directo en una tabla por REST');
SELECT isnt(
  (SELECT public.report_review('a1000000-0000-0000-0000-000000000001', 'spam')->>'success'),
  'true', 'sin aceptar no puede reportar por RPC');
SELECT isnt(
  (SELECT (public.create_review(
      p_title => 'Depto luminoso', p_description => 'Excelente para vivir',
      p_rating => 5, p_address_text => 'Av. Libertador 1234',
      p_address_osm_id => 'R910003', p_latitude => -34.90, p_longitude => -56.16,
      p_property_type => 'house')).success),
  true, 'sin aceptar no puede publicar por RPC');
SELECT pg_temp.as_owner();
SELECT is((SELECT count(*) FROM public.review_reports
  WHERE reported_by_user_id = 'b0000000-0000-0000-0000-000000000002'), 0::bigint,
  'el reporte no se guardo');
SELECT is((SELECT count(*) FROM public.reviews WHERE address_osm_id = 'R910003'), 0::bigint,
  'la resena no se guardo');

SELECT pg_temp.as_user('c0000000-0000-0000-0000-000000000003');
SELECT isnt(
  (SELECT public.report_review('a1000000-0000-0000-0000-000000000001', 'spam')->>'success'),
  'true', 'una version vieja no alcanza');

-- Borrar lo propio sigue permitido -------------------------------------------
SELECT pg_temp.as_user('b0000000-0000-0000-0000-000000000002');
SELECT lives_ok($$SELECT public.delete_review_safe('b1000000-0000-0000-0000-000000000002')$$,
  'sin aceptar puede borrar su resena');
SELECT lives_ok($$SELECT public.delete_real_estate_review_safe('b3000000-0000-0000-0000-000000000002')$$,
  'sin aceptar puede borrar su resena de inmobiliaria');
SELECT pg_temp.as_owner();
SELECT isnt((SELECT deleted_at FROM public.reviews
  WHERE id = 'b1000000-0000-0000-0000-000000000002'), NULL, 'la resena quedo borrada');
SELECT isnt((SELECT deleted_at FROM public.real_estate_reviews
  WHERE id = 'b3000000-0000-0000-0000-000000000002'), NULL,
  'la resena de inmobiliaria quedo borrada');

-- Aceptar habilita -----------------------------------------------------------
UPDATE auth.users
SET raw_app_meta_data = jsonb_build_object('terms_version', public.current_terms_version())
WHERE id = 'b0000000-0000-0000-0000-000000000002';
SELECT pg_temp.as_user('b0000000-0000-0000-0000-000000000002');
SELECT is(
  (SELECT public.report_review('a1000000-0000-0000-0000-000000000001', 'spam')->>'success'),
  'true', 'despues de aceptar puede reportar, sin renovar el token');
SELECT is(
  (SELECT (public.create_review(
      p_title => 'Depto luminoso', p_description => 'Excelente para vivir',
      p_rating => 5, p_address_text => 'Av. Libertador 1234',
      p_address_osm_id => 'R910003', p_latitude => -34.90, p_longitude => -56.16,
      p_property_type => 'house')).success),
  true, 'despues de aceptar puede publicar');

-- La app puede firmar una version nueva antes de que se actualice la base.
SELECT pg_temp.as_owner();
DELETE FROM public.terms_acceptances WHERE user_id = 'c0000000-0000-0000-0000-000000000003';
UPDATE auth.users SET raw_app_meta_data = '{"terms_version":"v10"}'
WHERE id = 'c0000000-0000-0000-0000-000000000003';
SELECT pg_temp.as_user('c0000000-0000-0000-0000-000000000003');
SELECT is(
  (SELECT public.report_review('a1000000-0000-0000-0000-000000000001', 'spam')->>'success'),
  'true', 'una version posterior a la exigida tambien vale');

-- Todas las tablas donde authenticated crea contenido tienen el control.
SELECT pg_temp.as_owner();
SELECT is(
  (SELECT count(*) FROM pg_trigger
   WHERE tgname = 'require_current_terms_trigger' AND NOT tgisinternal), 13::bigint,
  'el control esta en las 13 tablas de contenido');
SELECT is_empty(
  $$SELECT c.relname FROM pg_class c
    WHERE c.relnamespace = 'public'::regnamespace AND c.relkind = 'r'
      AND has_table_privilege('authenticated', c.oid, 'INSERT')
      AND NOT EXISTS (SELECT 1 FROM pg_trigger t
        WHERE t.tgrelid = c.oid AND t.tgname = 'require_current_terms_trigger')$$,
  'authenticated no puede insertar en ninguna tabla sin el control');

-- Borrado de cuenta ----------------------------------------------------------
SELECT lives_ok(
  $$DELETE FROM auth.users WHERE id = 'b0000000-0000-0000-0000-000000000002'$$,
  'el borrado de cuenta sigue funcionando');
SELECT is((SELECT count(*) FROM public.terms_acceptances
  WHERE user_id = 'b0000000-0000-0000-0000-000000000002'), 0::bigint,
  'el historial se borra con la cuenta');
SELECT is((SELECT user_id FROM public.reviews WHERE address_osm_id = 'R910003'), NULL,
  'la resena queda anonima');

SELECT * FROM finish();
ROLLBACK;

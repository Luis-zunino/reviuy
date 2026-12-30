-- Cola de borrado de imágenes de R2 (migración 002).
BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap;

SELECT plan(20);

INSERT INTO auth.users (id, email, raw_app_meta_data)
SELECT u.id::uuid, u.email, jsonb_build_object('terms_version', public.current_terms_version())
FROM (VALUES
  ('33333333-3333-3333-3333-333333333333', 'fotos-a@example.com'),
  ('44444444-4444-4444-4444-444444444444', 'fotos-b@example.com')
) AS u (id, email);

INSERT INTO public.reviews
  (id, user_id, title, description, rating, address_text, address_osm_id, latitude, longitude, property_type)
VALUES
  ('aaaaaaaa-0000-0000-0000-000000000001', '33333333-3333-3333-3333-333333333333',
   'Resena con fotos', 'Descripcion suficientemente larga', 4, 'Calle Uno 1', 'W900001', -34.9, -56.1, 'house'),
  ('aaaaaaaa-0000-0000-0000-000000000002', '44444444-4444-4444-4444-444444444444',
   'Resena de otra persona', 'Descripcion suficientemente larga', 4, 'Calle Dos 2', 'W900002', -34.9, -56.1, 'house');

-- El servidor reserva el path antes de subir; guardar la fila cancela la reserva.
INSERT INTO public.storage_deletions (path, is_reservation, not_before) VALUES
  ('reviews/W900001/aaaaaaaa-0000-0000-0000-000000000001/1.webp', true, now() + interval '1 hour'),
  ('reviews/W900001/aaaaaaaa-0000-0000-0000-000000000001/huerfana.webp', true, now() + interval '1 hour');

INSERT INTO public.review_images (review_id, url, path, "order")
SELECT r.id, 'https://cdn.example.com/' || p.path, p.path, g - 1
FROM public.reviews r
CROSS JOIN generate_series(1, 2) g
CROSS JOIN LATERAL (
  SELECT 'reviews/' || r.address_osm_id || '/' || r.id || '/' || g || '.webp' AS path
) p
WHERE r.address_osm_id IN ('W900001', 'W900002');

SELECT results_eq(
  $$SELECT path FROM public.storage_deletions$$,
  $$VALUES ('reviews/W900001/aaaaaaaa-0000-0000-0000-000000000001/huerfana.webp')$$,
  'guardar la foto cancela su reserva; la subida sin fila sigue programada');
DELETE FROM public.storage_deletions;

SELECT ok(NOT has_table_privilege('anon', 'public.storage_deletions', 'SELECT')
  AND NOT has_table_privilege('authenticated', 'public.storage_deletions', 'SELECT'),
  'storage_deletions: no es legible por anon ni authenticated');
SELECT ok(NOT has_table_privilege('authenticated', 'public.storage_deletions', 'INSERT'),
  'storage_deletions: authenticated no puede encolar paths arbitrarios');

-- El dueño borra una foto por REST, como hace la app.
SELECT set_config('request.jwt.claims',
  '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
DELETE FROM public.review_images WHERE path LIKE 'reviews/W90000%/1.webp';

-- Una foto borrada no se puede volver a publicar mientras su archivo siga en R2.
PREPARE reinsertar AS INSERT INTO public.review_images (review_id, url, path, "order")
  SELECT 'aaaaaaaa-0000-0000-0000-000000000001', 'https://cdn.example.com/' || path, path, 0
  FROM (SELECT 'reviews/W900001/aaaaaaaa-0000-0000-0000-000000000001/1.webp' AS path) p;
SELECT throws_ok('reinsertar', 'P0001', 'La imagen está pendiente de borrado.',
  'review_images: no se puede reinsertar una foto con borrado pendiente');
RESET ROLE;
UPDATE public.storage_deletions SET not_before = now() + interval '1 hour'
WHERE path = 'reviews/W900001/aaaaaaaa-0000-0000-0000-000000000001/1.webp';
SET LOCAL ROLE authenticated;
SELECT throws_ok('reinsertar', 'P0001', 'La imagen está pendiente de borrado.',
  'review_images: tampoco si el cron postergó el borrado tras un fallo');

-- La cuota se consume antes de subir el archivo.
SELECT is((SELECT count(*)::int FROM generate_series(1, 30)
  WHERE public.consume_review_image_upload_quota()), 30, 'cuota de subida: permite 30 por hora');
SELECT is(public.consume_review_image_upload_quota(), false, 'cuota de subida: rechaza la siguiente');
SELECT ok(NOT has_function_privilege('anon', 'public.consume_review_image_upload_quota()', 'EXECUTE'),
  'cuota de subida: anon no puede ejecutarla');

-- Paths que romperían el borrado en R2 o la cola.
SELECT throws_ok(
  format($sql$INSERT INTO public.review_images (review_id, url, path, "order")
    VALUES ('aaaaaaaa-0000-0000-0000-000000000001', %L, %L, 2)$sql$,
    'https://cdn.example.com/' || p.path, p.path),
  '23514', NULL, 'review_images: rechaza el nombre ' || p.label)
FROM (VALUES
  ('con comillas y coma', 'reviews/W900001/aaaaaaaa-0000-0000-0000-000000000001/a",b'),
  ('con espacios', 'reviews/W900001/aaaaaaaa-0000-0000-0000-000000000001/a b.webp'),
  ('demasiado largo', 'reviews/W900001/aaaaaaaa-0000-0000-0000-000000000001/' || repeat('x', 101))
) AS p(label, path);
SELECT lives_ok(
  $sql$INSERT INTO public.review_images (review_id, url, path, "order")
    SELECT 'aaaaaaaa-0000-0000-0000-000000000001', 'https://cdn.example.com/' || path, path, 2
    FROM (SELECT 'reviews/W900001/aaaaaaaa-0000-0000-0000-000000000001/1766500000000-'
      || gen_random_uuid() || '.webp' AS path) p$sql$,
  'review_images: acepta el nombre que genera la app');
DELETE FROM public.review_images WHERE path ~ '/1766500000000-';

-- Insertar y borrar en bucle no puede llenar la cola.
SELECT throws_ok($sql$
  DO $do$
  DECLARE v_path text;
  BEGIN
    FOR i IN 1..40 LOOP
      v_path := 'reviews/W900001/aaaaaaaa-0000-0000-0000-000000000001/bucle-' || i || '.webp';
      INSERT INTO public.review_images (review_id, url, path, "order")
      VALUES ('aaaaaaaa-0000-0000-0000-000000000001', 'https://cdn.example.com/' || v_path, v_path, 3);
      DELETE FROM public.review_images WHERE path = v_path;
    END LOOP;
  END $do$ $sql$,
  'P0001', 'Demasiadas imágenes. Intenta más tarde.',
  'review_images: limita las inserciones por usuario');
RESET ROLE;

SELECT results_eq(
  $$SELECT path FROM public.storage_deletions WHERE path !~ '/1766500000000-'$$,
  $$VALUES ('reviews/W900001/aaaaaaaa-0000-0000-0000-000000000001/1.webp')$$,
  'borrar una foto encola solo la propia (RLS filtra la ajena)');

DELETE FROM public.storage_deletions WHERE path ~ '/1766500000000-';

-- Si el path ya estaba programado a futuro, borrar la foto lo vuelve inmediato.
INSERT INTO public.storage_deletions (path, not_before)
VALUES ('reviews/W900002/aaaaaaaa-0000-0000-0000-000000000002/2.webp', now() + interval '1 day');
DELETE FROM public.review_images WHERE path = 'reviews/W900002/aaaaaaaa-0000-0000-0000-000000000002/2.webp';
SELECT ok((SELECT not_before <= now() FROM public.storage_deletions
  WHERE path = 'reviews/W900002/aaaaaaaa-0000-0000-0000-000000000002/2.webp'),
  'borrar una foto adelanta un borrado programado');
DELETE FROM public.storage_deletions WHERE path LIKE 'reviews/W900002/%';

SELECT ok(has_table_privilege('service_role', 'public.storage_deletions', 'SELECT, INSERT, UPDATE, DELETE'),
  'storage_deletions: service_role puede reservar y vaciar la cola');

DELETE FROM auth.users WHERE id = '33333333-3333-3333-3333-333333333333';

SELECT is((SELECT count(*)::int FROM public.reviews WHERE address_osm_id = 'W900001'), 1,
  'borrar la cuenta conserva la reseña anónima');
SELECT is((SELECT count(*)::int FROM public.review_images i JOIN public.reviews r ON r.id = i.review_id
  WHERE r.address_osm_id = 'W900001'), 0, 'borrar la cuenta elimina sus fotos');
SELECT is((SELECT count(*)::int FROM public.storage_deletions), 2,
  'borrar la cuenta encola sus fotos restantes');
SELECT is((SELECT count(*)::int FROM public.review_images i JOIN public.reviews r ON r.id = i.review_id
  WHERE r.address_osm_id = 'W900002'), 1, 'las fotos de otras personas no se tocan');

SELECT * FROM finish();
ROLLBACK;

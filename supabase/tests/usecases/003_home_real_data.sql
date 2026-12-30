-- Datos reales de la home (sección HOME de la migración 001).
BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap;

SELECT plan(19);

-- Barrio y departamento: formatos reales de Nominatim
SELECT is(
  (SELECT concat_ws('|', z.zone, z.region) FROM public.address_zone(c.address) z),
  c.expected,
  'address_zone: ' || c.label)
FROM (VALUES
  ('Bulevar España, Pocitos, Montevideo, 11311, Uruguay', 'Pocitos|Montevideo', 'calle, barrio y departamento'),
  ('1234,1236,1240, Avenida 18 de Julio, Centro, Montevideo, 11100, Uruguay', 'Centro|Montevideo', 'lista de números de puerta'),
  ('Gorlero, Punta Del Este, Maldonado, 20100, Uruguay', 'Punta Del Este|Maldonado', 'localidad del interior'),
  ('Avenida Giannattasio, San José de Carrasco, Ciudad de la Costa, Municipio de Ciudad de la Costa, Canelones, 15002, Uruguay',
   'Ciudad de la Costa|Canelones', 'ignora el municipio'),
  ('1234, Avenida Italia, Montevideo, 11400, Uruguay', '', 'sin barrio no toma la calle'),
  ('Edificio Sur, 1234, Avenida Italia, Montevideo, Uruguay', '', 'con edificio y sin barrio no toma la calle'),
  ('Calle Falsa 123', '', 'texto libre'),
  (NULL, '', 'NULL')
) AS c (address, expected, label);

INSERT INTO auth.users (id, email)
SELECT ('55555555-5555-5555-5555-55555555555' || n)::uuid, 'home-' || n || '@example.com'
FROM generate_series(1, 3) n;

-- El resto del archivo cuenta sobre estos datos y nada más; el ROLLBACK lo deshace.
UPDATE public.reviews SET deleted_at = now() WHERE deleted_at IS NULL;
UPDATE public.real_estates SET deleted_at = now() WHERE deleted_at IS NULL;
UPDATE public.real_estate_reviews SET deleted_at = now() WHERE deleted_at IS NULL;

SELECT results_eq(
  'SELECT * FROM public.get_home_stats()',
  'VALUES (0::bigint, 0::bigint, 0::bigint)',
  'get_home_stats: con la base vacía devuelve ceros');
SELECT is_empty('SELECT * FROM public.get_featured_reviews()', 'get_featured_reviews: vacío sin reseñas');
SELECT is_empty('SELECT * FROM public.get_top_review_zones()', 'get_top_review_zones: vacío sin reseñas');

INSERT INTO public.reviews
  (id, user_id, title, description, rating, zone_rating, address_text, address_osm_id, latitude, longitude, property_type, apartment_number, created_at, updated_at, deleted_at)
SELECT ('bbbbbbbb-0000-0000-0000-00000000000' || n)::uuid,
  ('55555555-5555-5555-5555-55555555555' || u)::uuid,
  t, 'Descripcion suficientemente larga', 4, zr, addr, osm, -34.9, -56.1, 'apartment', apt,
  now() - make_interval(days => n), now(), del
FROM (VALUES
  (1, 1, 'Pocitos nueva',   5,    'Bulevar España, Pocitos, Montevideo, 11311, Uruguay', 'W800001', '101', NULL::timestamptz),
  (2, 2, 'Pocitos votada',  4,    'Bulevar España, Pocitos, Montevideo, 11311, Uruguay', 'W800001', '102', NULL),
  (3, 3, 'Centro rechazada', NULL, 'San José, Centro, Montevideo, 11100, Uruguay',       'W800002', NULL, NULL),
  (4, 1, 'Sin barrio',      1,    'Calle Falsa 123',                                     'W800003', NULL, NULL),
  (5, 2, 'Borrada',         1,    'San José, Centro, Montevideo, 11100, Uruguay',        'W800004', NULL, now())
) AS d (n, u, t, zr, addr, osm, apt, del);

INSERT INTO public.review_votes (review_id, user_id, vote_type) VALUES
  ('bbbbbbbb-0000-0000-0000-000000000002', '55555555-5555-5555-5555-555555555551', 'like'),
  ('bbbbbbbb-0000-0000-0000-000000000003', '55555555-5555-5555-5555-555555555551', 'dislike'),
  ('bbbbbbbb-0000-0000-0000-000000000005', '55555555-5555-5555-5555-555555555551', 'like');

INSERT INTO public.real_estates (id, name, created_by) VALUES
  ('cccccccc-0000-0000-0000-000000000001', 'Inmobiliaria Home Test', '55555555-5555-5555-5555-555555555551');
INSERT INTO public.real_estate_reviews (real_estate_id, user_id, title, description, rating) VALUES
  ('cccccccc-0000-0000-0000-000000000001', '55555555-5555-5555-5555-555555555552', 'Buen trato', 'Descripcion suficientemente larga', 4);

-- Como la ve un visitante sin sesión
SET LOCAL ROLE anon;

SELECT results_eq(
  'SELECT * FROM public.get_home_stats()',
  'VALUES (5::bigint, 3::bigint, 1::bigint)',
  'get_home_stats: suma reseñas de propiedades e inmobiliarias, sin borradas ni direcciones repetidas');

SELECT results_eq(
  'SELECT title, likes, zone FROM public.get_featured_reviews()',
  $$VALUES ('Pocitos votada', 1::bigint, 'Pocitos'), ('Pocitos nueva', 0::bigint, 'Pocitos'), ('Sin barrio', 0::bigint, NULL)$$,
  'get_featured_reviews: por votos y fecha, sin borradas ni con saldo negativo');

SELECT is((SELECT count(*) FROM public.get_featured_reviews(1)), 1::bigint, 'get_featured_reviews: respeta el límite');

SELECT results_eq(
  'SELECT * FROM public.get_top_review_zones()',
  $$VALUES ('Pocitos', 'Montevideo', 2::bigint, 4.5, 'Pocitos nueva'),
           ('Centro', 'Montevideo', 1::bigint, NULL::numeric, 'Centro rechazada')$$,
  'get_top_review_zones: agrupa por barrio y tolera zonas sin calificación');

SELECT is((SELECT count(*) FROM public.get_top_review_zones(1)), 1::bigint, 'get_top_review_zones: respeta el límite');

SELECT throws_ok(
  $$SELECT * FROM public.address_zone('x')$$, '42501', NULL,
  'address_zone: es interna, anon no puede ejecutarla');

-- La dirección no filtra insultos: no deben llegar a la home como si fueran un barrio
RESET ROLE;
UPDATE public.reviews SET address_text = 'x, Son unos putos ladrones, Montevideo'
WHERE id = 'bbbbbbbb-0000-0000-0000-000000000004';
SET LOCAL ROLE anon;

SELECT results_eq(
  $$SELECT zone, region FROM public.get_featured_reviews() WHERE title = 'Sin barrio'$$,
  $$VALUES (NULL::text, NULL::text)$$,
  'get_featured_reviews: con insultos en el barrio muestra la reseña sin barrio');

SELECT results_eq(
  'SELECT zone FROM public.get_top_review_zones()',
  $$VALUES ('Pocitos'), ('Centro')$$,
  'get_top_review_zones: omite barrios con insultos');

SELECT * FROM finish();
ROLLBACK;

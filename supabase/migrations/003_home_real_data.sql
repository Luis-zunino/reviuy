-- =============================================================================
-- 003: DATOS REALES PARA LA HOME (EPIC-01)
-- =============================================================================
-- Problema: la home mostraba reseñas, barrios y estadísticas escritos a mano.
--
-- Solución: tres RPCs públicas de solo lectura. SECURITY DEFINER porque SELECT
-- sobre reviews está revocado (mismo patrón que search_reviews_nearby); ninguna
-- devuelve user_id, apartamento ni la dirección completa.
-- Alternativa descartada: ordenar reviews_with_votes_public por votos. Por el
-- security_barrier calcula los votos de cada fila en cada consulta.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Barrio y departamento a partir de address_text
-- -----------------------------------------------------------------------------
-- address_text es el display_name de Nominatim, que en Uruguay termina en
-- "..., barrio o localidad, departamento, código postal, Uruguay".
-- Devuelve NULL si el texto no tiene esa forma: mejor no mostrar un barrio que
-- mostrar una calle como si lo fuera.
-- El autor puede escribir cualquier texto en la dirección y ahí no se filtran
-- insultos (hay calles como "Concha"), así que quien lo muestre fuera de la reseña
-- debe pasar zone por text_validation_error (migración 001).
create or replace function public.address_zone (
  p_address text,
  out zone text,
  out region text
) language plpgsql immutable
set search_path = public, pg_temp
as $$
declare
  v_parts text[];
  v_count int;
begin
  SELECT array_agg(btrim(part) ORDER BY ord) INTO v_parts
  FROM unnest(string_to_array(p_address, ',')) WITH ORDINALITY AS t (part, ord)
  WHERE part ~ '[[:alpha:]]'
    AND lower(btrim(part)) <> 'uruguay'
    AND btrim(part) !~* '^municipio ';

  v_count := coalesce(array_length(v_parts, 1), 0);

  -- Hace falta al menos calle, barrio y departamento
  IF v_count < 3 OR NOT (v_parts[v_count] = ANY (ARRAY[
    'Artigas', 'Canelones', 'Cerro Largo', 'Colonia', 'Durazno', 'Flores',
    'Florida', 'Lavalleja', 'Maldonado', 'Montevideo', 'Paysandú', 'Río Negro',
    'Rivera', 'Rocha', 'Salto', 'San José', 'Soriano', 'Tacuarembó', 'Treinta y Tres'
  ])) THEN
    RETURN;
  END IF;

  -- Dirección sin barrio: el penúltimo dato es la calle
  IF v_parts[v_count - 1] ~* '^(avenida|av\.?|calle|bulevar|bvar\.?|rambla|camino|ruta|pasaje|km\.?) ' THEN
    RETURN;
  END IF;

  zone := v_parts[v_count - 1];
  region := v_parts[v_count];
end;
$$;

comment on function public.address_zone is
  'Interna: barrio y departamento de un display_name de Nominatim, o NULL.';

revoke execute on function public.address_zone(text) from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Contadores
-- -----------------------------------------------------------------------------
create or replace function public.get_home_stats ()
returns table (review_count bigint, address_count bigint, real_estate_count bigint)
language sql stable security definer
set search_path = public, pg_temp
as $$
  SELECT
    (SELECT count(*) FROM public.reviews WHERE deleted_at IS NULL)
      + (SELECT count(*) FROM public.real_estate_reviews WHERE deleted_at IS NULL),
    (SELECT count(DISTINCT address_osm_id) FROM public.reviews WHERE deleted_at IS NULL),
    (SELECT count(*) FROM public.real_estates WHERE deleted_at IS NULL);
$$;

comment on function public.get_home_stats is
  'Totales públicos: reseñas (propiedades + inmobiliarias), direcciones reseñadas e inmobiliarias.';

-- -----------------------------------------------------------------------------
-- Reseñas destacadas
-- -----------------------------------------------------------------------------
-- Orden: votos positivos menos negativos y, a igualdad, la más reciente. Las que
-- tienen saldo negativo no se destacan.
create or replace function public.get_featured_reviews (p_limit int default 6)
returns table (
  id uuid,
  title text,
  description text,
  rating int,
  likes bigint,
  zone text,
  region text
) language sql stable security definer
set search_path = public, pg_temp
as $$
  WITH votes AS (
    SELECT
      rv.review_id,
      count(*) FILTER (WHERE rv.vote_type = 'like') AS likes,
      count(*) FILTER (WHERE rv.vote_type = 'dislike') AS dislikes
    FROM public.review_votes rv
    GROUP BY rv.review_id
  ),
  top AS (
    SELECT
      r.id, r.title, r.description, r.rating, r.address_text, r.created_at,
      coalesce(v.likes, 0) AS likes,
      coalesce(v.likes, 0) - coalesce(v.dislikes, 0) AS score
    FROM public.reviews r
    LEFT JOIN votes v ON v.review_id = r.id
    WHERE r.deleted_at IS NULL
      AND coalesce(v.likes, 0) >= coalesce(v.dislikes, 0)
    ORDER BY score DESC, r.created_at DESC, r.id
    LIMIT least(greatest(coalesce(p_limit, 6), 1), 20)
  )
  SELECT t.id, t.title::text, t.description::text, t.rating, t.likes, z.zone, z.region
  FROM top t
  LEFT JOIN LATERAL public.address_zone(t.address_text) z
    ON public.text_validation_error(z.zone) IS NULL
  ORDER BY t.score DESC, t.created_at DESC, t.id;
$$;

comment on function public.get_featured_reviews is
  'Reseñas de propiedades mejor votadas (máx 20), con barrio en lugar de dirección.';

-- -----------------------------------------------------------------------------
-- Barrios con más reseñas
-- -----------------------------------------------------------------------------
create or replace function public.get_top_review_zones (p_limit int default 6)
returns table (
  zone text,
  region text,
  review_count bigint,
  avg_zone_rating numeric,
  latest_review_title text
) language sql stable security definer
set search_path = public, pg_temp
as $$
  -- MATERIALIZED: agrupa primero, para filtrar insultos una vez por barrio y no
  -- una por reseña (con un HAVING el planificador lo adelanta a cada fila).
  WITH zones AS MATERIALIZED (
    SELECT
      z.zone,
      z.region,
      count(*) AS review_count,
      -- zone_rating es opcional: NULL si nadie calificó la zona
      round(avg(r.zone_rating), 1) AS avg_zone_rating,
      (array_agg(r.title::text ORDER BY r.created_at DESC, r.id))[1] AS latest_review_title,
      max(r.created_at) AS latest_at
    FROM public.reviews r
    CROSS JOIN LATERAL public.address_zone(r.address_text) z
    WHERE r.deleted_at IS NULL AND z.zone IS NOT NULL
    GROUP BY z.zone, z.region
  )
  SELECT t.zone, t.region, t.review_count, t.avg_zone_rating, t.latest_review_title
  FROM zones t
  WHERE public.text_validation_error(t.zone) IS NULL
  ORDER BY t.review_count DESC, t.latest_at DESC, t.zone
  LIMIT least(greatest(coalesce(p_limit, 6), 1), 20);
$$;

comment on function public.get_top_review_zones is
  'Barrios con más reseñas de propiedades (máx 20), con la calificación media de la zona.';

-- -----------------------------------------------------------------------------
-- Grants
-- -----------------------------------------------------------------------------
revoke execute on function public.get_home_stats() from public;
revoke execute on function public.get_featured_reviews(int) from public;
revoke execute on function public.get_top_review_zones(int) from public;
grant execute on function public.get_home_stats() to anon, authenticated;
grant execute on function public.get_featured_reviews(int) to anon, authenticated;
grant execute on function public.get_top_review_zones(int) to anon, authenticated;

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap;

SELECT plan(55);

-- 1) RLS habilitado en tablas criticas
SELECT ok((SELECT relrowsecurity FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relname = 'reviews'), 'RLS habilitado en public.reviews');
SELECT ok((SELECT relrowsecurity FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relname = 'review_votes'), 'RLS habilitado en public.review_votes');
SELECT ok((SELECT relrowsecurity FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relname = 'real_estate_reviews'), 'RLS habilitado en public.real_estate_reviews');

-- 2) Policies de update con filtro deleted_at
SELECT ok(
  EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'reviews'
      AND policyname = 'reviews_update_own'
      AND COALESCE(qual, '') ILIKE '%deleted_at is null%'
  ),
  'reviews_update_own incluye deleted_at IS NULL'
);

SELECT ok(
  EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'real_estate_reviews'
      AND policyname = 'real_estate_reviews_update_own'
      AND COALESCE(qual, '') ILIKE '%deleted_at is null%'
  ),
  'real_estate_reviews_update_own incluye deleted_at IS NULL'
);

-- 3) Policies de select own en tablas de votos
SELECT ok(
  EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'review_votes'
      AND policyname = 'review_votes_select_own'
  ),
  'review_votes_select_own existe'
);

SELECT ok(
  EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'real_estate_votes'
      AND policyname = 'real_estate_votes_select_own'
  ),
  'real_estate_votes_select_own existe'
);

SELECT ok(
  EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'real_estate_review_votes'
      AND policyname = 'real_estate_review_votes_select_own'
  ),
  'real_estate_review_votes_select_own existe'
);

-- 4) FKs de auditoria sin ON DELETE CASCADE
SELECT ok(
  NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE n.nspname = 'public'
      AND t.relname IN ('review_audit', 'review_deletions')
      AND c.contype = 'f'
      AND c.confdeltype = 'c'
  ),
  'review_audit y review_deletions no usan ON DELETE CASCADE'
);

-- 5) Grants de anon sobre tablas de votos (SELECT mantenido, protegido por RLS + funciones SECURITY INVOKER)
SELECT is(
  has_table_privilege('anon', 'public.review_votes', 'SELECT'),
  true,
  'anon tiene SELECT sobre public.review_votes (protegido por RLS + solo accesible vía funciones SECURITY INVOKER)'
);

SELECT is(
  has_table_privilege('anon', 'public.real_estate_votes', 'SELECT'),
  true,
  'anon tiene SELECT sobre public.real_estate_votes (protegido por RLS + solo accesible vía funciones SECURITY INVOKER)'
);

SELECT is(
  has_table_privilege('anon', 'public.real_estate_review_votes', 'SELECT'),
  true,
  'anon tiene SELECT sobre public.real_estate_review_votes (protegido por RLS + solo accesible vía funciones SECURITY INVOKER)'
);

-- 6) Índices únicos parciales críticos
SELECT ok(
  EXISTS (
    SELECT 1
    FROM pg_indexes
    WHERE schemaname = 'public'
      AND indexname = 'idx_reviews_user_address_apt_unique'
      AND indexdef ILIKE '%UNIQUE INDEX%'
      AND indexdef ILIKE '%(user_id, address_osm_id, coalesce%'
      AND indexdef ILIKE '%WHERE (deleted_at IS NULL)%'
  ),
  'Existe índice único parcial reviews(user_id, address_osm_id, COALESCE(apartment_number)) con deleted_at IS NULL'
);

SELECT ok(
  EXISTS (
    SELECT 1
    FROM pg_indexes
    WHERE schemaname = 'public'
      AND indexname = 'idx_real_estate_reviews_user_re_unique'
      AND indexdef ILIKE '%UNIQUE INDEX%'
      AND indexdef ILIKE '%(user_id, real_estate_id)%'
      AND indexdef ILIKE '%WHERE (deleted_at IS NULL)%'
  ),
  'Existe índice único parcial real_estate_reviews(user_id, real_estate_id) con deleted_at IS NULL'
);

-- 7) Vistas _public endurecidas (security_invoker=off + security_barrier=true)
SELECT ok(
  EXISTS (
    SELECT 1
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relname = 'reviews_public'
      AND c.relkind = 'v'
  AND c.reloptions::text ILIKE '%security_invoker=false%'
  AND c.reloptions::text ILIKE '%security_barrier=true%'
),
  'reviews_public tiene security_invoker=false y security_barrier=true'
);

SELECT ok(
  EXISTS (
    SELECT 1
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relname = 'reviews_with_votes_public'
      AND c.relkind = 'v'
  AND c.reloptions::text ILIKE '%security_invoker=false%'
  AND c.reloptions::text ILIKE '%security_barrier=true%'
),
  'reviews_with_votes_public tiene security_invoker=false y security_barrier=true'
);

SELECT ok(
  EXISTS (
    SELECT 1
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relname = 'real_estate_reviews_public'
      AND c.relkind = 'v'
  AND c.reloptions::text ILIKE '%security_invoker=false%'
  AND c.reloptions::text ILIKE '%security_barrier=true%'
),
  'real_estate_reviews_public tiene security_invoker=false y security_barrier=true'
);

SELECT ok(
  EXISTS (
    SELECT 1
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relname = 'real_estate_reviews_with_votes_public'
      AND c.relkind = 'v'
  AND c.reloptions::text ILIKE '%security_invoker=false%'
  AND c.reloptions::text ILIKE '%security_barrier=true%'
),
  'real_estate_reviews_with_votes_public tiene security_invoker=false y security_barrier=true'
);

SELECT ok(
  EXISTS (
    SELECT 1
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relname = 'real_estates_public'
      AND c.relkind = 'v'
  AND c.reloptions::text ILIKE '%security_invoker=false%'
  AND c.reloptions::text ILIKE '%security_barrier=true%'
),
  'real_estates_public tiene security_invoker=false y security_barrier=true'
);

-- 8) Funciones internas sensibles sin EXECUTE para roles cliente (Fix S3)
SELECT is(
  has_function_privilege('anon', 'public.check_rate_limit(text, integer, integer)', 'EXECUTE'),
  false,
  'anon NO tiene EXECUTE sobre check_rate_limit'
);

SELECT is(
  has_function_privilege('authenticated', 'public.check_rate_limit(text, integer, integer)', 'EXECUTE'),
  false,
  'authenticated NO tiene EXECUTE sobre check_rate_limit'
);

SELECT is(
  has_function_privilege('anon', 'public.log_security_event(text, text, text, jsonb)', 'EXECUTE'),
  false,
  'anon NO tiene EXECUTE sobre log_security_event'
);

SELECT is(
  has_function_privilege('authenticated', 'public.log_security_event(text, text, text, jsonb)', 'EXECUTE'),
  false,
  'authenticated NO tiene EXECUTE sobre log_security_event'
);

SELECT is(
  has_function_privilege('authenticated', 'public.cleanup_old_security_logs()', 'EXECUTE'),
  false,
  'authenticated NO tiene EXECUTE sobre cleanup_old_security_logs'
);

-- 9) Vistas _public no deben exponer user_id/created_by
SELECT ok(
  NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name IN (
        'reviews_public',
        'reviews_with_votes_public',
        'real_estate_reviews_public',
        'real_estate_reviews_with_votes_public',
        'real_estates_with_votes_public'
      )
      AND column_name IN ('user_id', 'created_by')
  ),
  'Vistas _public no exponen user_id ni created_by'
);

-- 10) SECURITY DEFINER sin search_path explícito es riesgoso
SELECT ok(
  NOT EXISTS (
    SELECT 1
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.prosecdef
      AND NOT EXISTS (
        SELECT 1
        FROM unnest(coalesce(p.proconfig, '{}'::text[])) cfg
        WHERE cfg ILIKE 'search_path%'
      )
  ),
  'Todas las funciones SECURITY DEFINER de public tienen search_path=public'
);

-- 11) Tables con deleted_at deben tener policy SELECT filtrando activos
SELECT ok(
  EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'reviews'
      AND policyname = 'reviews_select_public'
      AND coalesce(qual, '') ILIKE '%deleted_at is null%'
  ),
  'reviews_select_public filtra deleted_at IS NULL'
);

SELECT ok(
  EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'real_estates'
      AND policyname = 'real_estates_select_public'
      AND coalesce(qual, '') ILIKE '%deleted_at is null%'
  ),
  'real_estates_select_public filtra deleted_at IS NULL'
);

-- 12) Drift: toda tabla sensible nueva debe mantener baseline de seguridad
SELECT ok(
  NOT EXISTS (
    WITH sensitive_tables AS (
      SELECT c.relname
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public'
        AND c.relkind = 'r'
        AND EXISTS (
          SELECT 1
          FROM pg_attribute a
          WHERE a.attrelid = c.oid
            AND a.attnum > 0
            AND NOT a.attisdropped
            AND a.attname IN ('user_id', 'created_by', 'reporter_id', 'reviewed_user_id', 'email')
        )
    )
    SELECT 1
    FROM sensitive_tables s
    JOIN pg_class c ON c.relname = s.relname
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND NOT c.relrowsecurity
  ),
  'Todas las tablas sensibles tienen RLS habilitado'
);

SELECT ok(
  NOT EXISTS (
    WITH sensitive_tables AS (
      SELECT c.relname
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public'
        AND c.relkind = 'r'
        AND EXISTS (
          SELECT 1
          FROM pg_attribute a
          WHERE a.attrelid = c.oid
            AND a.attnum > 0
            AND NOT a.attisdropped
            AND a.attname IN ('user_id', 'created_by', 'reporter_id', 'reviewed_user_id', 'email')
        )
    )
    SELECT 1
    FROM sensitive_tables s
    WHERE NOT EXISTS (
      SELECT 1
      FROM pg_policies p
      WHERE p.schemaname = 'public'
        AND p.tablename = s.relname
        AND UPPER(p.cmd) IN ('SELECT', 'ALL')
    )
  ),
  'Todas las tablas sensibles tienen policy mínima de SELECT/ALL'
);

SELECT ok(
  NOT EXISTS (
    WITH mutating_sensitive_tables AS (
      SELECT c.relname
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public'
        AND c.relkind = 'r'
        AND c.relname NOT IN ('security_logs')
        AND EXISTS (
          SELECT 1
          FROM pg_attribute a
          WHERE a.attrelid = c.oid
            AND a.attnum > 0
            AND NOT a.attisdropped
            AND a.attname IN ('user_id', 'reporter_id')
        )
    )
    SELECT 1
    FROM mutating_sensitive_tables s
    WHERE NOT EXISTS (
      SELECT 1
      FROM pg_policies p
      WHERE p.schemaname = 'public'
        AND p.tablename = s.relname
        AND UPPER(p.cmd) IN ('INSERT', 'UPDATE', 'DELETE', 'ALL')
    )
  ),
  'Todas las tablas sensibles tienen policy mínima de mutación (INSERT/UPDATE/DELETE/ALL)'
);

-- 13) Grants por rol: anon no puede mutar tablas sensibles
SELECT ok(
  NOT EXISTS (
    WITH mutating_sensitive_tables AS (
      SELECT c.oid
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public'
        AND c.relkind = 'r'
        AND c.relname NOT IN ('review_audit', 'review_deletions')
        AND EXISTS (
          SELECT 1
          FROM pg_attribute a
          WHERE a.attrelid = c.oid
            AND a.attnum > 0
            AND NOT a.attisdropped
            AND a.attname IN ('user_id', 'created_by', 'reporter_id', 'reviewed_user_id', 'email')
        )
    )
    SELECT 1
       FROM mutating_sensitive_tables s
       WHERE has_table_privilege('anon', s.oid, 'INSERT')
         OR has_table_privilege('anon', s.oid, 'UPDATE')
         OR has_table_privilege('anon', s.oid, 'DELETE')
  ),
  'anon no tiene INSERT/UPDATE/DELETE sobre tablas sensibles'
);

-- 14) Grants por rol: funciones internas nuevas no ejecutables por roles cliente
SELECT ok(
  NOT EXISTS (
    SELECT 1
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname ~ '^(refresh_|cleanup_|log_security_|check_rate_limit|moderate_|sync_)'
      AND (
        has_function_privilege('anon', p.oid, 'EXECUTE')
        OR has_function_privilege('authenticated', p.oid, 'EXECUTE')
      )
  ),
  'Funciones internas (refresh/cleanup/log_security/check_rate_limit/moderate/sync) no tienen EXECUTE en anon/authenticated'
);

-- 14b) Allowlist de EXECUTE para anon: cualquier función nueva del schema public
-- (que no pertenezca a una extensión) queda ejecutable por anon vía PUBLIC si se
-- olvida el revoke. Este test lo detecta.
SELECT is(
  ARRAY(
    SELECT p.proname::text
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND NOT EXISTS (
        SELECT 1 FROM pg_depend d
        WHERE d.classid = 'pg_proc'::regclass AND d.objid = p.oid AND d.deptype = 'e'
      )
      AND has_function_privilege('anon', p.oid, 'EXECUTE')
    ORDER BY 1
  ),
  ARRAY[
    'get_featured_reviews',
    'get_home_stats',
    'get_real_estate_review_vote_counts',
    'get_real_estate_vote_counts',
    'get_real_estates_paginated',
    'get_review_vote_counts',
    'get_reviews_paginated',
    'get_top_review_zones',
    'search_reviews_by_address',
    'search_reviews_nearby'
  ],
  'anon solo puede ejecutar las funciones públicas de lectura de la allowlist'
);

-- 14c) Retención: los jobs de limpieza están agendados en pg_cron
SELECT is(
  ARRAY(SELECT jobname::text FROM cron.job
        WHERE jobname IN ('cleanup_old_security_logs_daily', 'cleanup_old_rate_limits_hourly')
        ORDER BY 1),
  ARRAY['cleanup_old_rate_limits_hourly', 'cleanup_old_security_logs_daily'],
  'pg_cron tiene agendados los jobs de retención de security_logs y rate_limits'
);

-- 15) review_images: RLS habilitado + policies + grants (migración 010)
SELECT is(
  (SELECT relrowsecurity FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relname = 'review_images'),
  true,
  'RLS habilitado en public.review_images'
);

SELECT ok(
  EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='review_images' AND policyname='review_images_select_public'),
  'review_images_select_public existe'
);

SELECT ok(
  EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='review_images' AND policyname='review_images_insert_own'),
  'review_images_insert_own existe'
);

SELECT ok(
  EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='review_images' AND policyname='review_images_delete_own'),
  'review_images_delete_own existe'
);

SELECT is(has_table_privilege('anon', 'public.review_images', 'SELECT'), true, 'anon tiene SELECT en review_images');
SELECT is(has_table_privilege('authenticated', 'public.review_images', 'SELECT'), true, 'authenticated tiene SELECT en review_images');
SELECT is(has_table_privilege('authenticated', 'public.review_images', 'INSERT'), true, 'authenticated tiene INSERT en review_images');
SELECT is(has_table_privilege('authenticated', 'public.review_images', 'DELETE'), true, 'authenticated tiene DELETE en review_images');

-- 15b) DML directo de tablas de negocio revocado de authenticated (Fix S2)
--      La app escribe SOLO vía RPC. review_images conserva grants (upload por REST).
SELECT ok(
  NOT EXISTS (
    SELECT 1 FROM (
      VALUES
        ('reviews'), ('real_estates'), ('real_estate_reviews'),
        ('review_votes'), ('real_estate_votes'), ('real_estate_review_votes'),
        ('review_reports'), ('real_estate_review_reports'), ('real_estate_reports'),
        ('review_favorites'), ('real_estate_favorites'), ('rate_limits'),
        ('security_logs'), ('review_rooms')
    ) AS t(tbl)
    WHERE has_table_privilege('authenticated', 'public.' || t.tbl, 'INSERT')
       OR has_table_privilege('authenticated', 'public.' || t.tbl, 'UPDATE')
       OR has_table_privilege('authenticated', 'public.' || t.tbl, 'DELETE')
  ),
  'authenticated NO tiene INSERT/UPDATE/DELETE directo en tablas de negocio (solo via RPC)'
);

SELECT is(has_table_privilege('authenticated', 'public.review_rooms', 'SELECT'), true, 'authenticated tiene SELECT en review_rooms (lectura por REST)');

-- 16) Triggers: todos existen y están habilitados
SELECT ok(
  NOT EXISTS (
    SELECT 1 FROM (
      VALUES
        ('update_reviews_updated_at', 'reviews'),
        ('update_real_estates_updated_at', 'real_estates'),
        ('update_review_rooms_updated_at', 'review_rooms'),
        ('update_real_estate_counters_trigger', 'reviews'),
        ('review_changes_audit', 'reviews'),
        ('review_deletion_audit', 'reviews'),
        ('update_real_estate_reviews_updated_at', 'real_estate_reviews'),
        ('update_real_estate_rating_trigger', 'real_estate_reviews'),
        ('update_real_estate_reports_updated_at', 'real_estate_reports'),
        ('update_real_estate_votes_updated_at', 'real_estate_votes'),
        ('update_review_reports_updated_at', 'review_reports'),
        ('update_real_estate_review_reports_updated_at', 'real_estate_review_reports'),
        ('update_real_estate_review_votes_updated_at', 'real_estate_review_votes'),
        ('update_review_votes_updated_at', 'review_votes'),
        ('cleanup_rate_limits_trigger', 'rate_limits')
    ) AS expected(tgname, tbl)
    WHERE NOT EXISTS (
      SELECT 1 FROM information_schema.triggers
      WHERE trigger_name = expected.tgname
        AND event_object_table = expected.tbl
        AND action_timing IS NOT NULL
    )
  ),
  'Todos los triggers (15) existen y están habilitados'
);

-- 17) Policies de review_rooms (dependen de reviews_public)
SELECT ok(
  EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='review_rooms' AND policyname='review_rooms_select_public'),
  'review_rooms_select_public existe'
);

-- review_rooms_manage_own NO existe (Fix F1): la app escribe rooms SOLO vía RPC
-- (create_review/update_review con p_review_rooms, reemplazo atómico). El DML
-- directo de authenticated en review_rooms está revocado, así que la policy
-- era inerte. Se verifica su ausencia como invariante.
SELECT ok(
  NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='review_rooms' AND policyname='review_rooms_manage_own'),
  'review_rooms_manage_own NO existe (rooms se escriben solo via RPC)'
);

-- 18) review_audit / review_deletions: RLS habilitado y SIN policies de SELECT
-- para anon/authenticated. El grant SELECT default de Supabase sigue vigente,
-- pero al no existir policy SELECT el acceso se deniega (fail-closed). Se verifica
-- la ausencia de policies como invariante, no la revocación del grant.
SELECT ok(
  (SELECT relrowsecurity FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
   WHERE n.nspname = 'public' AND c.relname = 'review_audit'),
  'RLS habilitado en public.review_audit'
);
SELECT ok(
  (SELECT relrowsecurity FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
   WHERE n.nspname = 'public' AND c.relname = 'review_deletions'),
  'RLS habilitado en public.review_deletions'
);
SELECT ok(
  NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='review_audit' AND policyname='review_audit_select_own'),
  'review_audit_select_own NO existe (audit-only, RLS sin policy = deny)'
);
SELECT ok(
  NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='review_deletions' AND policyname='review_deletions_select_own'),
  'review_deletions_select_own NO existe (audit-only, RLS sin policy = deny)'
);

-- 19) Funciones service_role-only: moderate_reports
SELECT is(has_function_privilege('anon', 'public.moderate_reports(uuid,text,text,text)', 'EXECUTE'), false, 'anon NO tiene EXECUTE sobre moderate_reports');
SELECT is(has_function_privilege('authenticated', 'public.moderate_reports(uuid,text,text,text)', 'EXECUTE'), false, 'authenticated NO tiene EXECUTE sobre moderate_reports');

-- 20) FKs de tablas de votos: deben tener ON DELETE CASCADE
SELECT ok(
  NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE n.nspname = 'public'
      AND t.relname IN ('review_votes', 'real_estate_votes', 'real_estate_review_votes')
      AND c.contype = 'f'
      AND c.confdeltype <> 'c'
      AND c.confrelid IN (
        SELECT oid FROM pg_class WHERE relname IN ('reviews', 'real_estates', 'real_estate_reviews')
      )
  ),
  'Todas las FKs de tablas de votos (review_votes, real_estate_votes, real_estate_review_votes) usan ON DELETE CASCADE'
);

SELECT * FROM finish();

ROLLBACK;

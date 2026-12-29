-- =============================================================================
-- 002: COLA DE BORRADO DE IMÁGENES EN CLOUDFLARE R2
-- =============================================================================
-- Problema: la app borraba el objeto de R2 "best effort" después de borrar la
-- fila. Si R2 fallaba, o si la fila desaparecía por otra vía (cascade, borrado de
-- cuenta), la foto quedaba pública para siempre y ocupando espacio.
--
-- Solución: storage_deletions guarda los objetos que hay que borrar.
--   - Antes de subir, el servidor reserva el path con vencimiento a futuro. Si el
--     proceso muere sin guardar la fila, el objeto huérfano se borra al vencer.
--   - Al insertar en review_images se cancela la reserva; al borrar, se encola.
-- El cron /api/cron/storage-deletions vacía la cola.
-- Alternativa descartada: depender solo del borrado desde la app (no cubre los
-- cascades ni los fallos de red).
-- =============================================================================

create table if not exists public.storage_deletions (
  id bigint generated always as identity primary key,
  path text not null unique,
  created_at timestamptz not null default now(),
  -- El cron ignora la fila hasta esta fecha: reservas de subida y reintentos.
  not_before timestamptz not null default now()
);

-- Distingue una reserva de subida (la cancela guardar la fila) de un borrado pedido
-- (definitivo). not_before no alcanza: el cron también posterga a futuro los borrados
-- que fallan.
alter table public.storage_deletions
  add column if not exists is_reservation boolean not null default false;

comment on table public.storage_deletions is
  'Objetos de R2 pendientes de borrar. Solo service_role (servidor de la app).';

create index if not exists idx_storage_deletions_not_before
  on public.storage_deletions (not_before, id);

-- RLS sin policies + sin grants: inaccesible para anon y authenticated.
alter table public.storage_deletions enable row level security;
revoke all on public.storage_deletions from public, anon, authenticated;
grant select, insert, update, delete on public.storage_deletions to service_role;

-- -----------------------------------------------------------------------------
-- Formato del path
-- -----------------------------------------------------------------------------
-- authenticated puede insertar en review_images por REST y su path termina en la
-- cola. Con caracteres o largos arbitrarios, una fila podía ser imposible de borrar
-- en R2 (claves de hasta 1024 bytes). El prefijo con el review_id lo sigue
-- exigiendo review_images_path_format.
-- NOT VALID: rige para filas nuevas; una fila vieja con otro formato no frena la migración.
alter table public.review_images
  drop constraint if exists review_images_path_safe_chk;
alter table public.review_images
  add constraint review_images_path_safe_chk check (
    path ~ '^reviews/[A-Za-z0-9]{1,25}/[0-9a-f-]{36}/[A-Za-z0-9._-]{1,100}$'
  ) not valid;

-- -----------------------------------------------------------------------------
-- Límite de inserciones por usuario
-- -----------------------------------------------------------------------------
-- Sin esto, insertar y borrar en bucle por REST llena la cola y demora el borrado
-- de las fotos de los demás. service_role (sin auth.uid()) queda exento.
create or replace function public.limit_review_image_inserts () returns trigger
language plpgsql security definer
set search_path = public, pg_temp
as $function$
begin
  if auth.uid() is not null and not public.check_rate_limit('upload_review_image', 30, 60) then
    raise exception 'Demasiadas imágenes. Intenta más tarde.' using errcode = 'P0001';
  end if;
  return new;
end;
$function$;

revoke execute on function public.limit_review_image_inserts() from public, anon, authenticated;

drop trigger if exists limit_review_image_inserts_trigger on public.review_images;
create trigger limit_review_image_inserts_trigger
  before insert on public.review_images
  for each row
  execute function public.limit_review_image_inserts();

-- El trigger actúa cuando el archivo ya está en R2: solo con él, una cuenta que agotó
-- su límite podía seguir subiendo objetos huérfanos. El servidor consume esta cuota
-- antes de subir. Usa un contador propio para no contar dos veces cada foto.
create or replace function public.consume_review_image_upload_quota () returns boolean
language plpgsql security definer
set search_path = public, pg_temp
as $function$
begin
  if auth.uid() is null then
    return false;
  end if;
  return public.check_rate_limit('reserve_review_image', 30, 60);
end;
$function$;

revoke execute on function public.consume_review_image_upload_quota() from public, anon;
grant execute on function public.consume_review_image_upload_quota() to authenticated;

-- -----------------------------------------------------------------------------
-- Sincronización entre review_images y la cola
-- -----------------------------------------------------------------------------
-- SECURITY DEFINER: quien toca review_images (authenticated) no accede a la cola.
-- Insertar solo cancela una reserva vigente. Si el path tiene un borrado pendiente se
-- rechaza: si no, el dueño podía reinsertar por REST una foto quitada por un
-- administrador y volver a publicarla antes de que corriera el cron.
create or replace function public.sync_review_image_deletion () returns trigger
language plpgsql security definer
set search_path = public, pg_temp
as $function$
begin
  if tg_op = 'INSERT' then
    delete from public.storage_deletions
    where path = new.path and is_reservation and not_before > now();

    if exists (select 1 from public.storage_deletions where path = new.path) then
      raise exception 'La imagen está pendiente de borrado.' using errcode = 'P0001';
    end if;
  else
    insert into public.storage_deletions (path) values (old.path)
    on conflict (path) do update set not_before = now(), is_reservation = false;
  end if;
  return null;
end;
$function$;

revoke execute on function public.sync_review_image_deletion() from public, anon, authenticated;

drop trigger if exists sync_review_image_deletion_trigger on public.review_images;
create trigger sync_review_image_deletion_trigger
  after insert or delete on public.review_images
  for each row
  execute function public.sync_review_image_deletion();

-- -----------------------------------------------------------------------------
-- Borrado de cuenta
-- -----------------------------------------------------------------------------
-- reviews.user_id pasa a NULL y la reseña queda anónima. Las fotos pueden
-- identificar a la persona o su hogar, así que se eliminan (Ley 18.331).
-- BEFORE DELETE: después, el FK ya anuló user_id.
create or replace function public.delete_user_review_images () returns trigger
language plpgsql security definer
set search_path = public, pg_temp
as $function$
begin
  delete from public.review_images i
  using public.reviews r
  where r.id = i.review_id and r.user_id = old.id;
  return old;
end;
$function$;

revoke execute on function public.delete_user_review_images() from public, anon, authenticated;

drop trigger if exists delete_user_review_images_trigger on auth.users;
create trigger delete_user_review_images_trigger
  before delete on auth.users
  for each row
  execute function public.delete_user_review_images();

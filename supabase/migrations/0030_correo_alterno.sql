-- Formato de la escuela: ID, Nombre, Correo personal, Correo institucional.
-- Se guarda un segundo correo para que el estudiante se vincule con cualquiera de los dos.
alter table public.class_students
  add column alt_email text check (alt_email is null or (char_length(alt_email) <= 200 and alt_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'));
create index class_students_alt_email_idx on public.class_students (lower(alt_email)) where alt_email is not null;
create index if not exists class_students_email_idx on public.class_students (lower(email)) where email is not null;

create or replace function public.claim_invitations()
returns integer language plpgsql security definer set search_path = '' as $$
declare
  my_email text;
  n integer;
begin
  if auth.uid() is null or private.is_anonymous_user() then return 0; end if;
  select lower(email) into my_email from auth.users where id = auth.uid() and email_confirmed_at is not null;
  if my_email is null then return 0; end if;
  update public.class_students s
     set user_id = auth.uid(), status = 'active', joined_at = coalesce(s.joined_at, now())
   where (lower(s.email) = my_email or lower(s.alt_email) = my_email) and s.user_id is null
     and not exists (select 1 from public.class_students x where x.class_id = s.class_id and x.user_id = auth.uid());
  get diagnostics n = row_count;
  if n > 0 then
    update public.organizers set role = 'student' where id = auth.uid() and role is null;
  end if;
  return n;
end $$;

create or replace function public.join_class(code text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  c public.classes;
  me public.organizers;
  my_email text;
  existing uuid;
  first_n text;
  last_n text;
begin
  if auth.uid() is null or private.is_anonymous_user() then raise exception 'Inicia sesión para unirte'; end if;
  select * into c from public.classes where join_code = upper(trim(code));
  if not found then raise exception 'El código de grupo no existe'; end if;
  if c.archived_at is not null or not c.join_enabled then raise exception 'Este grupo no está aceptando estudiantes'; end if;
  if private.owns_class(c.id) then raise exception 'Eres docente de este grupo'; end if;
  select * into me from public.organizers where id = auth.uid();
  select lower(email) into my_email from auth.users where id = auth.uid();

  select id into existing from public.class_students where class_id = c.id and user_id = auth.uid();
  if existing is not null then return c.id; end if;

  update public.class_students set user_id = auth.uid(), status = 'active', joined_at = now()
   where id = (
     select id from public.class_students
      where class_id = c.id and user_id is null
        and (lower(email) = my_email or lower(alt_email) = my_email)
      order by (lower(email) = my_email) desc nulls last
      limit 1)
   returning id into existing;

  if existing is null then
    first_n := split_part(coalesce(nullif(trim(me.full_name), ''), split_part(my_email, '@', 1)), ' ', 1);
    last_n := trim(substr(coalesce(nullif(trim(me.full_name), ''), ''), char_length(first_n) + 1));
    insert into public.class_students (class_id, user_id, first_name, last_name, email, status, joined_at)
    values (c.id, auth.uid(), left(first_n, 80), left(last_n, 120), my_email, 'active', now());
  end if;
  update public.organizers set role = 'student' where id = auth.uid() and role is null;
  return c.id;
end $$;

revoke execute on function public.claim_invitations(), public.join_class(text) from public, anon;
grant execute on function public.claim_invitations(), public.join_class(text) to authenticated;

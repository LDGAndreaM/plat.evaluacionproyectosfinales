-- =============================================================
-- Google Classroom: los estudiantes entregan en Classroom y el docente
-- califica en EvalúaQR. Solo se guardan enlaces (los archivos siguen en Drive).
-- =============================================================

-- Grupo vinculado a una clase de Classroom
alter table public.classes
  add column if not exists classroom_course_id text check (classroom_course_id is null or classroom_course_id ~ '^[0-9]{1,30}$'),
  add column if not exists classroom_course_name text check (char_length(classroom_course_name) <= 200),
  add column if not exists classroom_course_url text check (
    classroom_course_url is null or (length(classroom_course_url) <= 500 and classroom_course_url ~ '^https://classroom\.google\.com/')
  );

-- Actividades que vienen de Classroom
alter table public.activities
  add column if not exists submit_in text not null default 'evaluaqr' check (submit_in in ('evaluaqr', 'classroom')),
  add column if not exists classroom_coursework_id text check (classroom_coursework_id is null or classroom_coursework_id ~ '^[0-9]{1,30}$'),
  add column if not exists classroom_url text check (
    classroom_url is null or (length(classroom_url) <= 500 and classroom_url ~ '^https://classroom\.google\.com/')
  );
create unique index if not exists activities_classroom_work_uidx
  on public.activities (class_id, classroom_coursework_id) where classroom_coursework_id is not null;

-- Entregas copiadas de Classroom (solo enlaces)
alter table public.activity_submissions
  add column if not exists source text not null default 'evaluaqr' check (source in ('evaluaqr', 'classroom')),
  add column if not exists classroom_submission_id text check (classroom_submission_id is null or char_length(classroom_submission_id) <= 100),
  add column if not exists classroom_attachments jsonb not null default '[]'::jsonb check (
    jsonb_typeof(classroom_attachments) = 'array' and octet_length(classroom_attachments::text) < 20000
  );
create unique index if not exists activity_submissions_classroom_uidx
  on public.activity_submissions (activity_id, student_id) where source = 'classroom';

-- En una actividad de Classroom nadie entrega desde EvalúaQR (solo la sincronización del docente).
create or replace function private.block_classroom_submissions()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.source <> 'classroom'
     and exists (select 1 from public.activities a where a.id = new.activity_id and a.submit_in = 'classroom') then
    raise exception 'Esta actividad se entrega en Google Classroom.' using errcode = 'P0001';
  end if;
  return new;
end $$;

drop trigger if exists activity_submissions_block_classroom on public.activity_submissions;
create trigger activity_submissions_block_classroom
  before insert on public.activity_submissions
  for each row execute function private.block_classroom_submissions();

-- Copiar las entregas de Classroom de una actividad (solo el docente del grupo).
-- rows: [{ email, classroom_id, turned_in (bool), submitted_at, late, attachments: [{ title, url, type }] }]
create or replace function public.sync_classroom_submissions(aid uuid, rows jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  a public.activities;
  r jsonb;
  st uuid;
  atts jsonb;
  att jsonb;
  clean jsonb;
  synced int := 0;
  removed int := 0;
  unmatched jsonb := '[]'::jsonb;
  existing public.activity_submissions;
begin
  select * into a from public.activities where id = aid;
  if not found or not private.owns_class(a.class_id) then raise exception 'No tienes acceso a esta actividad'; end if;
  if a.submit_in <> 'classroom' then raise exception 'Esta actividad no viene de Classroom'; end if;
  if jsonb_typeof(rows) <> 'array' or jsonb_array_length(rows) > 500 then raise exception 'Datos no válidos'; end if;

  for r in select * from jsonb_array_elements(rows) loop
    select s.id into st from public.class_students s
     where s.class_id = a.class_id
       and (lower(s.email) = lower(r ->> 'email') or lower(coalesce(s.alt_email, '')) = lower(r ->> 'email'))
     order by (lower(s.email) = lower(r ->> 'email')) desc
     limit 1;
    if st is null then
      if coalesce((r ->> 'turned_in')::boolean, false) then
        unmatched := unmatched || jsonb_build_array(left(coalesce(r ->> 'email', ''), 200));
      end if;
      continue;
    end if;

    select * into existing from public.activity_submissions
     where activity_id = aid and student_id = st and source = 'classroom';

    if not coalesce((r ->> 'turned_in')::boolean, false) then
      -- El estudiante retiró su entrega: se borra si aún no se calificó
      if existing.id is not null and existing.status <> 'graded' then
        delete from public.activity_submissions where id = existing.id;
        removed := removed + 1;
      end if;
      continue;
    end if;

    clean := '[]'::jsonb;
    atts := case when jsonb_typeof(r -> 'attachments') = 'array' then r -> 'attachments' else '[]'::jsonb end;
    for att in select * from jsonb_array_elements(atts) limit 20 loop
      if coalesce(att ->> 'url', '') ~* '^https://' then
        clean := clean || jsonb_build_array(jsonb_build_object(
          'title', left(coalesce(nullif(att ->> 'title', ''), 'Archivo'), 200),
          'url', left(att ->> 'url', 1000),
          'type', left(coalesce(att ->> 'type', 'link'), 20)));
      end if;
    end loop;

    if existing.id is null then
      insert into public.activity_submissions
        (activity_id, class_id, student_id, attempt, submitted_at, is_late, source, classroom_submission_id, classroom_attachments)
      values (aid, a.class_id, st, 1,
              coalesce((r ->> 'submitted_at')::timestamptz, now()),
              coalesce((r ->> 'late')::boolean, false),
              'classroom', left(r ->> 'classroom_id', 100), clean);
    else
      update public.activity_submissions set
        submitted_at = coalesce((r ->> 'submitted_at')::timestamptz, submitted_at),
        is_late = coalesce((r ->> 'late')::boolean, is_late),
        classroom_submission_id = left(r ->> 'classroom_id', 100),
        classroom_attachments = clean,
        -- Si la había devuelto para corrección y la volvió a entregar, queda por calificar
        status = case when status = 'returned' then 'submitted' else status end
      where id = existing.id;
    end if;
    synced := synced + 1;
  end loop;

  return jsonb_build_object('synced', synced, 'removed', removed, 'unmatched', unmatched);
end $$;

revoke execute on function public.sync_classroom_submissions(uuid, jsonb) from public, anon;
grant execute on function public.sync_classroom_submissions(uuid, jsonb) to authenticated;

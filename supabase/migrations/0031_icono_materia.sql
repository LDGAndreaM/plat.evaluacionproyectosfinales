-- Ícono o foto de cada grupo/materia
alter table public.classes
  add column icon text check (icon is null or icon ~ '^[a-z0-9-]{1,40}$'),
  add column image_url text check (image_url is null or (char_length(image_url) <= 500 and image_url ~ '^https://'));

-- Fotos de los grupos (lectura pública, nombres no adivinables; cada docente escribe solo en su carpeta)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('class-images', 'class-images', true, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

create policy "class-images: docente sube" on storage.objects for insert to authenticated
  with check (bucket_id = 'class-images' and not private.is_anonymous_user()
              and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "class-images: docente lista" on storage.objects for select to authenticated
  using (bucket_id = 'class-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "class-images: docente elimina" on storage.objects for delete to authenticated
  using (bucket_id = 'class-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- El estudiante también ve el ícono o la foto
drop function if exists public.my_classes();
create function public.my_classes()
returns table (id uuid, name text, subject text, period text, grade text, description text, schedule jsonb, color text,
               teacher_id uuid, teacher text, teacher_email text, archived boolean, joined_at timestamptz,
               icon text, image_url text)
language sql stable security definer set search_path = '' as $$
  select c.id, c.name, c.subject, c.period, c.grade, c.description, c.schedule, c.color, c.owner_id, o.full_name, o.email,
         c.archived_at is not null, s.joined_at, c.icon, c.image_url
  from public.class_students s
  join public.classes c on c.id = s.class_id
  join public.organizers o on o.id = c.owner_id
  where s.user_id = auth.uid() and s.status = 'active'
  order by c.archived_at nulls first, c.name;
$$;
revoke execute on function public.my_classes() from public, anon;
grant execute on function public.my_classes() to authenticated;

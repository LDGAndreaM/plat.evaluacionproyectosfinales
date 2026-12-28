-- Cuándo se envió el correo de invitación al estudiante (para no repetirlo y para mostrarlo al docente)
alter table public.class_students add column invite_sent_at timestamptz;

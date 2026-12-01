-- Patch de segurança. Rode UMA vez no SQL Editor do Supabase, depois do schema.sql.
-- Antes de rodar, troque SEU-EMAIL-ADMIN pelo e-mail do usuário admin que você criou.

-- 1) Extensão fora do schema public (aviso "Extension in Public")
create schema if not exists extensions;
alter extension btree_gist set schema extensions;

-- 2) Só quem está na tabela admins pode editar (avisos "RLS Policy Always True")
create table if not exists admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table admins enable row level security;
create policy "admin le o proprio registro" on admins
  for select to authenticated using (user_id = (select auth.uid()));

insert into admins (user_id)
select id from auth.users where email = 'SEU-EMAIL-ADMIN'
on conflict do nothing;

drop policy "admin all settings" on settings;
drop policy "admin all professionals" on professionals;
drop policy "admin all services" on services;
drop policy "admin all prof_services" on professional_services;
drop policy "admin all work_hours" on work_hours;
drop policy "admin all appointments" on appointments;

create policy "admin all settings" on settings for all to authenticated
  using (exists (select 1 from admins where user_id = (select auth.uid())))
  with check (exists (select 1 from admins where user_id = (select auth.uid())));
create policy "admin all professionals" on professionals for all to authenticated
  using (exists (select 1 from admins where user_id = (select auth.uid())))
  with check (exists (select 1 from admins where user_id = (select auth.uid())));
create policy "admin all services" on services for all to authenticated
  using (exists (select 1 from admins where user_id = (select auth.uid())))
  with check (exists (select 1 from admins where user_id = (select auth.uid())));
create policy "admin all prof_services" on professional_services for all to authenticated
  using (exists (select 1 from admins where user_id = (select auth.uid())))
  with check (exists (select 1 from admins where user_id = (select auth.uid())));
create policy "admin all work_hours" on work_hours for all to authenticated
  using (exists (select 1 from admins where user_id = (select auth.uid())))
  with check (exists (select 1 from admins where user_id = (select auth.uid())));
create policy "admin all appointments" on appointments for all to authenticated
  using (exists (select 1 from admins where user_id = (select auth.uid())))
  with check (exists (select 1 from admins where user_id = (select auth.uid())));

-- 3) O término do agendamento passa a ser calculado pelo banco (duração do serviço),
--    e o serviço precisa estar ativo e ser feito por aquele profissional.
--    Sem isso, alguém mal-intencionado poderia mandar um término absurdo e bloquear a agenda.
create or replace function appointments_before_insert()
returns trigger language plpgsql set search_path = public as $$
declare dur int;
begin
  select s.duration_min into dur
  from services s
  join professional_services ps on ps.service_id = s.id
  where s.id = new.service_id
    and ps.professional_id = new.professional_id
    and s.active;
  if dur is null then
    raise exception 'servico indisponivel para este profissional';
  end if;
  new.ends_at := new.starts_at + make_interval(mins => dur);
  return new;
end $$;

create trigger trg_appointments_before_insert
  before insert on appointments
  for each row execute function appointments_before_insert();

-- Acesso dos funcionários. Rode UMA vez no SQL Editor do Supabase, depois do schema.sql e do patch-seguranca.sql.
--
-- Como funciona:
--  * O administrador cria o usuário do funcionário em Authentication > Users (e-mail + senha).
--  * No painel /admin, aba "Acessos", o administrador liga aquele e-mail a um profissional.
--  * O funcionário entra em /funcionarios e vê só a agenda do próprio profissional
--    (pode confirmar e cancelar; não consegue mudar horário, serviço nem dados do cliente).

-- 1) Quem é quem: liga um usuário do Supabase Auth a um profissional
create table if not exists staff (
  user_id uuid primary key references auth.users(id) on delete cascade,
  professional_id uuid not null references professionals(id) on delete cascade,
  email text,
  created_at timestamptz not null default now()
);
create index if not exists staff_professional_idx on staff (professional_id);

alter table staff enable row level security;
revoke all on staff from anon;

-- o funcionário lê só o próprio registro; o admin lê todos
create policy "staff le o proprio registro ou admin" on staff
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or exists (select 1 from admins where user_id = (select auth.uid()))
  );
create policy "admin insere staff" on staff
  for insert to authenticated
  with check (exists (select 1 from admins where user_id = (select auth.uid())));
create policy "admin altera staff" on staff
  for update to authenticated
  using (exists (select 1 from admins where user_id = (select auth.uid())))
  with check (exists (select 1 from admins where user_id = (select auth.uid())));
create policy "admin remove staff" on staff
  for delete to authenticated
  using (exists (select 1 from admins where user_id = (select auth.uid())));

-- 2) O funcionário enxerga e atualiza só os agendamentos do próprio profissional
create policy "staff ve os proprios agendamentos" on appointments
  for select to authenticated
  using (professional_id in (select professional_id from staff where user_id = (select auth.uid())));

create policy "staff atualiza os proprios agendamentos" on appointments
  for update to authenticated
  using (professional_id in (select professional_id from staff where user_id = (select auth.uid())))
  with check (professional_id in (select professional_id from staff where user_id = (select auth.uid())));

-- 3) Funcionário só pode mudar o STATUS (confirmar/cancelar). Horário, serviço e dados
--    do cliente ficam travados. Administrador e o SQL Editor continuam livres.
create or replace function appointments_before_update()
returns trigger language plpgsql set search_path = public as $$
begin
  if (select auth.uid()) is null
     or exists (select 1 from admins where user_id = (select auth.uid())) then
    return new;
  end if;
  if (new.professional_id, new.service_id, new.customer_name, new.customer_phone, new.starts_at, new.ends_at)
     is distinct from
     (old.professional_id, old.service_id, old.customer_name, old.customer_phone, old.starts_at, old.ends_at) then
    raise exception 'funcionario so pode alterar o status do agendamento';
  end if;
  return new;
end $$;

create trigger trg_appointments_before_update
  before update on appointments
  for each row execute function appointments_before_update();

-- 4) Atalho para o painel admin: liga um e-mail já cadastrado no Auth a um profissional.
--    Só administradores conseguem usar (a própria função confere).
create or replace function link_staff(p_email text, p_professional uuid)
returns void language plpgsql security definer set search_path = public, auth as $$
declare uid uuid;
begin
  if not exists (select 1 from admins where user_id = (select auth.uid())) then
    raise exception 'apenas administradores' using errcode = '42501';
  end if;
  select id into uid from auth.users where lower(email) = lower(trim(p_email));
  if uid is null then
    raise exception 'usuario nao encontrado' using errcode = 'P0002';
  end if;
  insert into staff (user_id, professional_id, email)
  values (uid, p_professional, lower(trim(p_email)))
  on conflict (user_id) do update
    set professional_id = excluded.professional_id, email = excluded.email;
end $$;

revoke execute on function link_staff(text, uuid) from public, anon;
grant execute on function link_staff(text, uuid) to authenticated;

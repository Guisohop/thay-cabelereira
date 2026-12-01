-- Rode este arquivo inteiro no SQL Editor do Supabase.
create extension if not exists btree_gist;

create table settings (
  id int primary key default 1 check (id = 1),
  shop_name text not null default 'Thaynna Almeida',
  whatsapp text not null default '5541999999999', -- DDI+DDD+número, só dígitos
  slot_step_min int not null default 30,
  max_days_ahead int not null default 30
);
insert into settings default values;

create table professionals (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  active boolean not null default true
);

create table services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  duration_min int not null check (duration_min > 0),
  price numeric(10,2) not null default 0,
  active boolean not null default true
);

-- Quais serviços cada profissional faz
create table professional_services (
  professional_id uuid references professionals(id) on delete cascade,
  service_id uuid references services(id) on delete cascade,
  primary key (professional_id, service_id)
);

-- weekday: 0 = domingo ... 6 = sábado
create table work_hours (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references professionals(id) on delete cascade,
  weekday int not null check (weekday between 0 and 6),
  start_time time not null,
  end_time time not null,
  check (end_time > start_time)
);

create table appointments (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references professionals(id),
  service_id uuid not null references services(id),
  customer_name text not null,
  customer_phone text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'pending' check (status in ('pending','confirmed','cancelled')),
  created_at timestamptz not null default now(),
  check (ends_at > starts_at),
  -- impede dois agendamentos sobrepostos para o mesmo profissional
  constraint no_overlap exclude using gist (
    professional_id with =,
    tstzrange(starts_at, ends_at) with &&
  ) where (status <> 'cancelled')
);

-- Horários ocupados (sem expor dados de clientes)
create or replace function busy_slots(p_professional uuid, p_from timestamptz, p_to timestamptz)
returns table (starts_at timestamptz, ends_at timestamptz)
language sql security definer set search_path = public as $$
  select a.starts_at, a.ends_at from appointments a
  where a.professional_id = p_professional
    and a.status <> 'cancelled'
    and a.starts_at < p_to and a.ends_at > p_from;
$$;
grant execute on function busy_slots(uuid, timestamptz, timestamptz) to anon, authenticated;

-- RLS
alter table settings enable row level security;
alter table professionals enable row level security;
alter table services enable row level security;
alter table professional_services enable row level security;
alter table work_hours enable row level security;
alter table appointments enable row level security;

-- Leitura pública do catálogo
create policy "public read settings" on settings for select using (true);
create policy "public read professionals" on professionals for select using (active);
create policy "public read services" on services for select using (active);
create policy "public read prof_services" on professional_services for select using (true);
create policy "public read work_hours" on work_hours for select using (true);

-- Cliente anônimo só pode CRIAR agendamento pendente
create policy "public insert appointments" on appointments
  for insert to anon, authenticated
  with check (status = 'pending' and starts_at > now());

-- Admin (usuário logado) pode tudo
create policy "admin all settings" on settings for all to authenticated using (true) with check (true);
create policy "admin all professionals" on professionals for all to authenticated using (true) with check (true);
create policy "admin all services" on services for all to authenticated using (true) with check (true);
create policy "admin all prof_services" on professional_services for all to authenticated using (true) with check (true);
create policy "admin all work_hours" on work_hours for all to authenticated using (true) with check (true);
create policy "admin all appointments" on appointments for all to authenticated using (true) with check (true);

-- Dados de exemplo (apague se quiser)
with p as (insert into professionals (name) values ('Thaynna Almeida') returning id),
     s as (insert into services (name, duration_min, price) values
            ('Corte feminino', 60, 90), ('Escova', 45, 60), ('Hidratação', 60, 110),
            ('Coloração', 120, 220), ('Mechas / luzes', 180, 380) returning id)
insert into professional_services select p.id, s.id from p, s;

insert into work_hours (professional_id, weekday, start_time, end_time)
select p.id, d, '09:00', case when d = 6 then '17:00' else '19:00' end::time from professionals p, generate_series(2,6) d;

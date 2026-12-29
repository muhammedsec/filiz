-- Filiz — initial schema, RLS policies and seed data
-- Safe to review: creates 3 tables, public read for catalog/reviews,
-- insert-only forms for adoption requests and reviews.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.plants (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  latin_name text not null,
  short_description text not null,
  care_label text not null,
  care_level text not null check (care_level in ('kolay', 'orta')),
  price_try integer not null check (price_try >= 0),
  light text not null check (light in ('az', 'orta', 'bol')),
  water text not null check (water in ('az', 'orta', 'duzenli')),
  pet_safe boolean not null default false,
  tags text[] not null default '{}',
  image_key text not null,
  care_tip text not null,
  stock integer not null default 0 check (stock >= 0),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  plant_id uuid references public.plants(id) on delete set null,
  author_name text not null check (char_length(trim(author_name)) between 2 and 60),
  city text not null check (char_length(trim(city)) between 2 and 40),
  rating smallint not null check (rating between 1 and 5),
  body text not null check (char_length(trim(body)) between 10 and 600),
  created_at timestamptz not null default now()
);

create table if not exists public.adoption_requests (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(trim(full_name)) between 2 and 80),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  city text not null check (char_length(trim(city)) between 2 and 40),
  plant_id uuid references public.plants(id) on delete set null,
  plant_name text not null,
  note text check (note is null or char_length(note) <= 1000),
  status text not null default 'yeni' check (status in ('yeni', 'iletildi', 'tamamlandi', 'iptal')),
  created_at timestamptz not null default now()
);

create index if not exists reviews_created_at_idx on public.reviews (created_at desc);
create index if not exists adoption_requests_created_at_idx on public.adoption_requests (created_at desc);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.plants enable row level security;
alter table public.reviews enable row level security;
alter table public.adoption_requests enable row level security;

drop policy if exists "Bitkiler herkese açık" on public.plants;
create policy "Bitkiler herkese açık"
  on public.plants for select
  to anon, authenticated
  using (true);

drop policy if exists "Yorumlar herkese açık" on public.reviews;
create policy "Yorumlar herkese açık"
  on public.reviews for select
  to anon, authenticated
  using (true);

drop policy if exists "Herkes yorum ekleyebilir" on public.reviews;
create policy "Herkes yorum ekleyebilir"
  on public.reviews for insert
  to anon, authenticated
  with check (
    rating between 1 and 5
    and char_length(trim(author_name)) between 2 and 60
    and char_length(trim(city)) between 2 and 40
    and char_length(trim(body)) between 10 and 600
  );

drop policy if exists "Herkes sahiplenme talebi oluşturabilir" on public.adoption_requests;
create policy "Herkes sahiplenme talebi oluşturabilir"
  on public.adoption_requests for insert
  to anon, authenticated
  with check (
    status = 'yeni'
    and char_length(trim(full_name)) between 2 and 80
    and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
    and char_length(trim(city)) between 2 and 40
    and (note is null or char_length(note) <= 1000)
  );

-- No select policy on adoption_requests: submitted contact details stay private.
-- The API only exposes aggregate counts through filiz_stats().

-- ---------------------------------------------------------------------------
-- Privileges
-- ---------------------------------------------------------------------------

grant select on public.plants to anon, authenticated;
grant select, insert on public.reviews to anon, authenticated;
grant insert on public.adoption_requests to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Aggregate stats (no personal data exposed)
-- ---------------------------------------------------------------------------

create or replace function public.filiz_stats()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'plant_count', (select count(*) from public.plants),
    'review_count', (select count(*) from public.reviews),
    'avg_rating', coalesce((select round(avg(rating)::numeric, 1) from public.reviews), 0),
    'adoption_count', 1240 + (select count(*) from public.adoption_requests)
  );
$$;

revoke all on function public.filiz_stats() from public;
grant execute on function public.filiz_stats() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Seed: catalog
-- ---------------------------------------------------------------------------

insert into public.plants
  (slug, name, latin_name, short_description, care_label, care_level, price_try, light, water, pet_safe, tags, image_key, care_tip, stock, sort_order)
values
  (
    'monstera-deliciosa',
    'Monstera Deliciosa',
    'Monstera deliciosa',
    'Geniş yapraklarıyla evine hacim katan, dayanıklı bir klasik.',
    'Kolay',
    'kolay',
    649,
    'orta',
    'orta',
    false,
    array['kolay'],
    'image_2',
    'Parlak ama dolaylı ışığı sever. Toprağın üst 2–3 cm''i kuruyunca sula.',
    12,
    1
  ),
  (
    'baris-cicegi',
    'Barış Çiçeği',
    'Spathiphyllum',
    'Beyaz çiçekleriyle sakinleştiren, az ışıkta bile mutlu olan bir dost.',
    'Kolay',
    'kolay',
    389,
    'az',
    'orta',
    false,
    array['kolay', 'az-isik'],
    'image_3',
    'Az ışıkta bile yaşar. Yaprakları hafifçe salınca su ister.',
    15,
    2
  ),
  (
    'pasa-kilici',
    'Paşa Kılıcı',
    'Sansevieria trifasciata',
    'Unutulmayı affeden, dimdik duran, bakımı en kolay başlangıç.',
    'Çok kolay',
    'kolay',
    329,
    'az',
    'az',
    false,
    array['kolay', 'az-isik'],
    'image_4',
    'Suyu değil, unutulmayı sever. Toprak tamamen kuruyunca sula; ayda bir çoğu zaman yeter.',
    20,
    3
  ),
  (
    'kurdele-cicegi',
    'Kurdele Çiçeği',
    'Chlorophytum comosum',
    'Çizgili yapraklarıyla neşeli, kedi ve köpekler için güvenli.',
    'Kolay',
    'kolay',
    349,
    'az',
    'orta',
    true,
    array['kolay', 'evcil-dostu', 'az-isik'],
    'image_5',
    'Kedi ve köpekler için güvenli. Az ışıkta mutlu olur, toprağı hafif nemli tut.',
    18,
    4
  ),
  (
    'difenbahya',
    'Difenbahya',
    'Dieffenbachia seguine',
    'Geniş ve desenli yapraklarıyla iddialı; biraz daha ilgi ister.',
    'Orta',
    'orta',
    429,
    'orta',
    'duzenli',
    false,
    array['orta', 'az-isik'],
    'image_6',
    'Geniş yaprakları nemi sever. Toprağı hafif nemli tut, doğrudan güneşten koru.',
    8,
    5
  ),
  (
    'sukulent-uclusu',
    'Sukulent Üçlüsü',
    'Echeveria & Haworthia',
    'Üç minik sukulent, bol ışık ve çok az suyla mutlu.',
    'Kolay',
    'kolay',
    249,
    'bol',
    'az',
    true,
    array['kolay', 'evcil-dostu'],
    'image_7',
    'Bol ışık, çok az su. Saksı toprağı tamamen kurudukça sula.',
    25,
    6
  )
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------------
-- Seed: reviews
-- ---------------------------------------------------------------------------

insert into public.reviews (plant_id, author_name, city, rating, body, created_at)
select
  p.id,
  'Zeynep',
  'İstanbul',
  5,
  'Daha önce her bitkiyi kuruturdum. Paşa Kılıcı ile gelen tek sayfalık bakım kartı o kadar netti ki üç aydır yeni filiz bile verdi.',
  now() - interval '1 day'
from public.plants p
where p.slug = 'pasa-kilici'
  and not exists (
    select 1 from public.reviews r where r.author_name = 'Zeynep' and r.city = 'İstanbul'
  );

insert into public.reviews (plant_id, author_name, city, rating, body, created_at)
select
  p.id,
  'Mert',
  'İzmir',
  5,
  'Kedim olduğu için hep çekiniyordum. Kurdele Çiçeği sapasağlam paketlenmiş şekilde geldi, salonun havası bir anda değişti.',
  now() - interval '2 days'
from public.plants p
where p.slug = 'kurdele-cicegi'
  and not exists (
    select 1 from public.reviews r where r.author_name = 'Mert' and r.city = 'İzmir'
  );

insert into public.reviews (plant_id, author_name, city, rating, body, created_at)
select
  p.id,
  'Elif',
  'Ankara',
  5,
  'Monstera Deliciosa ertesi gün kapımdaydı. Toprağı dökülmemiş, yaprakları tertemizdi. İlk ev bitkim için en doğru başlangıç oldu.',
  now() - interval '3 days'
from public.plants p
where p.slug = 'monstera-deliciosa'
  and not exists (
    select 1 from public.reviews r where r.author_name = 'Elif' and r.city = 'Ankara'
  );

-- Abhinav Momos Palace - Supabase Database Schema
-- Run this SQL in your Supabase Dashboard -> SQL Editor

create extension if not exists "pgcrypto";

-- Initial admin setup:
-- 1. Create the owner in Supabase Dashboard -> Authentication -> Users.
-- 2. Copy that user's UUID and run:
-- insert into public.admin_users (user_id, role, email)
-- values ('OWNER-AUTH-UUID', 'owner', 'owner@example.com')
-- on conflict (user_id) do update set role = excluded.role, email = excluded.email;

-- 1. Categories table
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  filter_group text not null default 'momos' check (filter_group in ('best-sellers', 'momos', 'snacks', 'combos')),
  description text,
  image_url text,
  is_enabled boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 2. Menu items table
create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete cascade,
  name text not null,
  description text,
  price numeric(10, 2),
  half_price numeric(10, 2),
  full_price numeric(10, 2),
  serving_note text,
  combo_includes text[],
  image_url text,
  is_vegetarian boolean not null default true,
  is_best_seller boolean not null default false,
  is_available boolean not null default true,
  is_combo boolean not null default false,
  tag_label text,
  offer_label text,
  offer_price numeric(10, 2),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint menu_items_has_price check (
    price is not null or (half_price is not null and full_price is not null)
  )
);

alter table public.menu_items add column if not exists offer_label text;
alter table public.menu_items add column if not exists offer_price numeric(10, 2);
alter table public.menu_items add column if not exists is_vegetarian boolean not null default true;

-- 3. Restaurant settings (single row id = 1)
create table if not exists public.restaurant_settings (
  id integer primary key default 1 check (id = 1),
  restaurant_name text not null default 'ABHINAV MOMOS PALACE',
  tagline text not null default 'FEEL YOUR FOOD',
  greeting text not null default 'राम राम जी',
  phone text not null default '9311966576',
  whatsapp_number text not null default '919311966576',
  address text not null default '',
  google_maps_url text not null default '',
  instagram_url text not null default '',
  facebook_url text not null default '',
  opening_hours text not null default '',
  logo_url text,
  cover_image_url text,
  updated_at timestamptz not null default now()
);

alter table public.categories add column if not exists image_url text;
alter table public.categories add column if not exists is_enabled boolean not null default true;
alter table public.restaurant_settings add column if not exists logo_url text;
alter table public.restaurant_settings add column if not exists cover_image_url text;

-- Explicit admin allowlist. Create the Auth user first, then insert this mapping.
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'admin' check (role in ('admin', 'owner')),
  email text,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = auth.uid()
      and role in ('admin', 'owner')
  );
$$;

grant execute on function public.is_admin() to authenticated;

create table if not exists public.admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  admin_user_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  details jsonb,
  created_at timestamptz not null default now()
);

alter table public.admin_audit_log enable row level security;

create or replace view public.admin_profiles as
select user_id, role, email, created_at
from public.admin_users;

create or replace view public.audit_logs as
select id, admin_user_id, action, entity_type, entity_id, details, created_at
from public.admin_audit_log;

-- Auto-update updated_at timestamp
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_menu_items_updated_at on public.menu_items;
create trigger trg_menu_items_updated_at
  before update on public.menu_items
  for each row execute function public.set_updated_at();

drop trigger if exists trg_settings_updated_at on public.restaurant_settings;
create trigger trg_settings_updated_at
  before update on public.restaurant_settings
  for each row execute function public.set_updated_at();

-- Enable Row Level Security (RLS)
alter table public.categories enable row level security;
alter table public.menu_items enable row level security;
alter table public.restaurant_settings enable row level security;

-- Public read access for customers scanning the QR menu (no login required)
drop policy if exists "Public can read categories" on public.categories;
create policy "Public can read enabled categories"
  on public.categories for select
  using (coalesce(is_enabled, true));

drop policy if exists "Public can read menu items" on public.menu_items;
create policy "Public can read menu items including unavailable"
  on public.menu_items for select
  using (true);

drop policy if exists "Public can read restaurant settings" on public.restaurant_settings;
create policy "Public can read restaurant settings"
  on public.restaurant_settings for select
  using (true);

-- Authenticated admin users can manage categories, menu items, and settings
-- Note: Disable public signups in Supabase Auth -> Providers -> Email
-- and create only your restaurant owner account manually in Supabase Dashboard.
drop policy if exists "Authenticated admins can manage categories" on public.categories;
create policy "Authorized admins can manage categories"
  on public.categories for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Authenticated admins can manage menu items" on public.menu_items;
create policy "Authorized admins can manage menu items"
  on public.menu_items for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Authenticated admins can update settings" on public.restaurant_settings;
create policy "Authorized admins can update settings"
  on public.restaurant_settings for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can read own allowlist row" on public.admin_users;
create policy "Admins can read own allowlist row"
  on public.admin_users for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "Authorized admins can read audit log" on public.admin_audit_log;
create policy "Authorized admins can read audit log"
  on public.admin_audit_log for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Authorized admins can insert audit log" on public.admin_audit_log;
create policy "Authorized admins can insert audit log"
  on public.admin_audit_log for insert
  to authenticated
  with check (public.is_admin() and admin_user_id = auth.uid());

-- Storage bucket for food photography uploaded via Admin Dashboard
insert into storage.buckets (id, name, public)
values ('menu-images', 'menu-images', true)
on conflict (id) do nothing;

drop policy if exists "Public can view menu images" on storage.objects;
create policy "Public can view menu images"
  on storage.objects for select
  using (bucket_id = 'menu-images');

drop policy if exists "Authenticated admins can upload menu images" on storage.objects;
create policy "Authorized admins can upload menu images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'menu-images' and public.is_admin());

drop policy if exists "Authenticated admins can update menu images" on storage.objects;
create policy "Authorized admins can update menu images"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'menu-images' and public.is_admin())
  with check (bucket_id = 'menu-images' and public.is_admin());

drop policy if exists "Authenticated admins can delete menu images" on storage.objects;
create policy "Authorized admins can delete menu images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'menu-images' and public.is_admin());

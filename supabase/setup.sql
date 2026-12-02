-- ============================================================
-- PAVANI MNP — Database setup
-- Paste this whole file into Supabase -> SQL Editor -> New query -> Run.
-- Safe to run more than once.
-- ============================================================

create extension if not exists "pgcrypto";

-- ---------- PROFILES (one row per login user; role decides admin) ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  role text not null default 'user' check (role in ('user','admin')),
  created_at timestamptz not null default now()
);

-- Helper: is the current logged-in user an admin?
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

-- New sign-ups are always plain users. Admin role can only be granted by you in the SQL editor.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, role) values (new.id, new.email, 'user')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- CATEGORIES ----------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  parent_id uuid references public.categories(id) on delete set null,
  description text,
  image_url text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- ---------- AFFILIATE NETWORKS ----------
create table if not exists public.affiliate_networks (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.affiliate_networks (name, slug) values
  ('Amazon Associates','amazon'),
  ('Flipkart Affiliate','flipkart'),
  ('eBay Partner Network','ebay'),
  ('Other Network','other'),
  ('Custom Link','custom')
on conflict (slug) do nothing;

-- ---------- PRODUCTS ----------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  images text[] not null default '{}',
  category_id uuid references public.categories(id) on delete set null,
  subcategory text,
  brand text,
  original_price numeric(12,2) check (original_price is null or original_price >= 0),
  current_price numeric(12,2) check (current_price is null or current_price >= 0),
  currency text not null default 'INR',
  discount_percent numeric(5,2) check (discount_percent is null or (discount_percent >= 0 and discount_percent <= 100)),
  countries text[] not null default '{}',
  affiliate_network_id uuid references public.affiliate_networks(id) on delete set null,
  affiliate_url text,
  destination_url text,
  status text not null default 'draft' check (status in ('draft','published')),
  is_featured boolean not null default false,
  is_trending boolean not null default false,
  is_todays_pick boolean not null default false,
  tags text[] not null default '{}',
  seo_title text,
  seo_description text,
  publish_date timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint affiliate_url_is_http check (affiliate_url is null or affiliate_url ~* '^https?://'),
  constraint destination_url_is_http check (destination_url is null or destination_url ~* '^https?://')
);

create index if not exists products_status_idx on public.products (status, publish_date desc);
create index if not exists products_category_idx on public.products (category_id);
create index if not exists products_featured_idx on public.products (is_featured) where is_featured;
create index if not exists products_trending_idx on public.products (is_trending) where is_trending;
create index if not exists products_tags_idx on public.products using gin (tags);

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists products_touch on public.products;
create trigger products_touch before update on public.products
  for each row execute function public.touch_updated_at();

-- ---------- AFFILIATE CLICKS ----------
create table if not exists public.affiliate_clicks (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete set null,
  product_name text,
  category_id uuid references public.categories(id) on delete set null,
  affiliate_network text,
  link_identifier text,
  country text,
  clicked_at timestamptz not null default now()
);

create index if not exists clicks_time_idx on public.affiliate_clicks (clicked_at desc);
create index if not exists clicks_product_idx on public.affiliate_clicks (product_id);

-- ---------- WEBSITE SETTINGS (single row of key/value pairs) ----------
create table if not exists public.website_settings (
  key text primary key,
  value text,
  updated_at timestamptz not null default now()
);

insert into public.website_settings (key, value) values
  ('site_name','PAVANI MNP'),
  ('tagline','Discover More. Choose Better.'),
  ('contact_email',''),
  ('newsletter_enabled','false')
on conflict (key) do nothing;

-- ---------- NEWSLETTER SUBSCRIBERS (consent based) ----------
create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  consent boolean not null default false check (consent = true),
  created_at timestamptz not null default now()
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.affiliate_networks enable row level security;
alter table public.products enable row level security;
alter table public.affiliate_clicks enable row level security;
alter table public.website_settings enable row level security;
alter table public.newsletter_subscribers enable row level security;

-- profiles: a user can read only their own row; nobody can change roles from the website
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select using (id = auth.uid() or public.is_admin());

-- categories: public read, admin write
drop policy if exists "categories_read" on public.categories;
create policy "categories_read" on public.categories for select using (true);
drop policy if exists "categories_admin_write" on public.categories;
create policy "categories_admin_write" on public.categories
  for all using (public.is_admin()) with check (public.is_admin());

-- affiliate networks: public read, admin write
drop policy if exists "networks_read" on public.affiliate_networks;
create policy "networks_read" on public.affiliate_networks for select using (true);
drop policy if exists "networks_admin_write" on public.affiliate_networks;
create policy "networks_admin_write" on public.affiliate_networks
  for all using (public.is_admin()) with check (public.is_admin());

-- products: public sees only published (and already-due) products; admin sees and edits everything
drop policy if exists "products_public_read" on public.products;
create policy "products_public_read" on public.products
  for select using (
    (status = 'published' and (publish_date is null or publish_date <= now()))
    or public.is_admin()
  );
drop policy if exists "products_admin_write" on public.products;
create policy "products_admin_write" on public.products
  for all using (public.is_admin()) with check (public.is_admin());

-- clicks: anyone may record a click (insert only); only admin may read them
drop policy if exists "clicks_insert_any" on public.affiliate_clicks;
create policy "clicks_insert_any" on public.affiliate_clicks
  for insert with check (true);
drop policy if exists "clicks_admin_read" on public.affiliate_clicks;
create policy "clicks_admin_read" on public.affiliate_clicks
  for select using (public.is_admin());

-- settings: public read (only non-secret values are stored here), admin write
drop policy if exists "settings_read" on public.website_settings;
create policy "settings_read" on public.website_settings for select using (true);
drop policy if exists "settings_admin_write" on public.website_settings;
create policy "settings_admin_write" on public.website_settings
  for all using (public.is_admin()) with check (public.is_admin());

-- newsletter: anyone may subscribe with consent; only admin may read or delete
drop policy if exists "newsletter_insert" on public.newsletter_subscribers;
create policy "newsletter_insert" on public.newsletter_subscribers
  for insert with check (consent = true);
drop policy if exists "newsletter_admin_read" on public.newsletter_subscribers;
create policy "newsletter_admin_read" on public.newsletter_subscribers
  for select using (public.is_admin());
drop policy if exists "newsletter_admin_delete" on public.newsletter_subscribers;
create policy "newsletter_admin_delete" on public.newsletter_subscribers
  for delete using (public.is_admin());

-- ============================================================
-- STORAGE: public bucket for product images; only admin can upload/change
-- ============================================================
insert into storage.buckets (id, name, public)
values ('product-images','product-images', true)
on conflict (id) do nothing;

drop policy if exists "images_public_read" on storage.objects;
create policy "images_public_read" on storage.objects
  for select using (bucket_id = 'product-images');
drop policy if exists "images_admin_insert" on storage.objects;
create policy "images_admin_insert" on storage.objects
  for insert with check (bucket_id = 'product-images' and public.is_admin());
drop policy if exists "images_admin_update" on storage.objects;
create policy "images_admin_update" on storage.objects
  for update using (bucket_id = 'product-images' and public.is_admin());
drop policy if exists "images_admin_delete" on storage.objects;
create policy "images_admin_delete" on storage.objects
  for delete using (bucket_id = 'product-images' and public.is_admin());

-- ============================================================
-- AFTER you create your own login (Authentication -> Users -> Add user),
-- run this ONE line separately, with YOUR email, to make yourself admin:
--
--   update public.profiles set role = 'admin' where email = 'YOUR-EMAIL@example.com';
-- ============================================================

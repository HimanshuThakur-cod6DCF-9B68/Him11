-- Supabase schema, storage bucket, grants, and RLS policies for Himanshu Thakur Portfolio CMS.
-- REQUIRED SETUP BEFORE RUNNING THIS SQL:
--   1. Invite your admin account in Supabase Authentication -> Users.
--   2. Replace every occurrence of REPLACE_WITH_ADMIN_EMAIL below with that exact email.
--   3. Disable public sign-ups ("Allow new users to sign up" = OFF).
-- The policies below match the authenticated JWT email, so other signed-in accounts
-- cannot edit the portfolio, view inquiries, or upload/delete media.

-- 1. Portfolio Content Table (single-row JSON store matching data/cms-content.json)
create table if not exists public.portfolio_content (
  id text primary key,
  content jsonb not null,
  updated_at timestamptz not null default now()
);

grant usage on schema public to anon, authenticated;
grant select on public.portfolio_content to anon, authenticated;
grant insert, update on public.portfolio_content to authenticated;

alter table public.portfolio_content enable row level security;

drop policy if exists "Public can read portfolio content" on public.portfolio_content;
create policy "Public can read portfolio content"
  on public.portfolio_content
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Admin can insert portfolio content" on public.portfolio_content;
create policy "Admin can insert portfolio content"
  on public.portfolio_content
  for insert
  to authenticated
  with check (
    id = 'site'
    and lower(coalesce((select auth.jwt()->>'email'), '')) = lower('REPLACE_WITH_ADMIN_EMAIL')
  );

drop policy if exists "Admin can update portfolio content" on public.portfolio_content;
create policy "Admin can update portfolio content"
  on public.portfolio_content
  for update
  to authenticated
  using (
    id = 'site'
    and lower(coalesce((select auth.jwt()->>'email'), '')) = lower('REPLACE_WITH_ADMIN_EMAIL')
  )
  with check (
    id = 'site'
    and lower(coalesce((select auth.jwt()->>'email'), '')) = lower('REPLACE_WITH_ADMIN_EMAIL')
  );

-- 2. Visitor Inquiries Table (Brand / Creator contact submissions)
create table if not exists public.inquiries (
  id text primary key,
  kind text not null default '',
  subject text not null default '',
  name text not null,
  email text not null,
  message text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists inquiries_created_at_idx on public.inquiries (created_at desc);

grant insert on public.inquiries to anon, authenticated;
grant select, delete on public.inquiries to authenticated;

alter table public.inquiries enable row level security;

drop policy if exists "Public can submit inquiries" on public.inquiries;
create policy "Public can submit inquiries"
  on public.inquiries
  for insert
  to anon, authenticated
  with check (char_length(trim(name)) > 0 and char_length(trim(email)) > 0);

drop policy if exists "Admin can read inquiries" on public.inquiries;
create policy "Admin can read inquiries"
  on public.inquiries
  for select
  to authenticated
  using (lower(coalesce((select auth.jwt()->>'email'), '')) = lower('REPLACE_WITH_ADMIN_EMAIL'));

drop policy if exists "Admin can delete inquiries" on public.inquiries;
create policy "Admin can delete inquiries"
  on public.inquiries
  for delete
  to authenticated
  using (lower(coalesce((select auth.jwt()->>'email'), '')) = lower('REPLACE_WITH_ADMIN_EMAIL'));

-- 3. Public Media Bucket for CMS image, video, and audio uploads (50 MB per-file limit)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portfolio-media', 'portfolio-media', true, 52428800, array['image/*', 'video/*', 'audio/*'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view portfolio media" on storage.objects;
create policy "Public can view portfolio media"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'portfolio-media');

drop policy if exists "Admin can upload portfolio media" on storage.objects;
create policy "Admin can upload portfolio media"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'portfolio-media'
    and lower(coalesce((select auth.jwt()->>'email'), '')) = lower('REPLACE_WITH_ADMIN_EMAIL')
  );

drop policy if exists "Admin can update portfolio media" on storage.objects;
create policy "Admin can update portfolio media"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'portfolio-media'
    and lower(coalesce((select auth.jwt()->>'email'), '')) = lower('REPLACE_WITH_ADMIN_EMAIL')
  )
  with check (
    bucket_id = 'portfolio-media'
    and lower(coalesce((select auth.jwt()->>'email'), '')) = lower('REPLACE_WITH_ADMIN_EMAIL')
  );

drop policy if exists "Admin can delete portfolio media" on storage.objects;
create policy "Admin can delete portfolio media"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'portfolio-media'
    and lower(coalesce((select auth.jwt()->>'email'), '')) = lower('REPLACE_WITH_ADMIN_EMAIL')
  );

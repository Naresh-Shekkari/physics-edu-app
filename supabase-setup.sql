-- Run this SQL in your Supabase Project -> SQL Editor
-- 1. Table for Physics PDF Materials
create table if not exists public.materials (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  topic text not null,
  exam text not null,
  tier text not null default 'free',
  pdf_url text not null,
  file_path text,
  summary text,
  created_at timestamptz default now()
);

-- 2. Table for Student Logins
create table if not exists public.students (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  contact text not null,
  exam text,
  created_at timestamptz default now()
);

-- 3. Enable Row Level Security with open read/insert for initial stage
alter table public.materials enable row level security;
alter table public.students enable row level security;

create policy "Public read materials" on public.materials for select using (true);
create policy "Public insert materials" on public.materials for insert with check (true);
create policy "Public delete materials" on public.materials for delete using (true);
create policy "Public insert students" on public.students for insert with check (true);

-- 4. Create a Public Storage Bucket named 'pdfs' in Supabase Dashboard -> Storage
-- (Set bucket to Public so students can view PDFs directly)

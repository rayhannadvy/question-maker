-- BD Exam Paper Studio — Supabase Postgres Schema
-- Run this once in your Supabase Project -> SQL Editor -> New Query

create extension if not exists pgcrypto;

-- 1. Teacher accounts, school profiles, and active draft (Data Hold)
create table if not exists public.studio_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password_hash text not null,
  password_salt text not null,
  profile jsonb not null default '{}'::jsonb,
  active_draft jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Reusable School / Madrasah Profile Templates (header, Bismillah, watermark, style)
create table if not exists public.studio_profile_templates (
  id text primary key,
  user_id uuid not null references public.studio_users(id) on delete cascade,
  name text not null,
  language text not null default 'bn',
  header jsonb not null,
  style jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_profile_templates_user_id
  on public.studio_profile_templates (user_id, created_at desc);

-- 3. Saved Exam Papers (Data Hold library)
create table if not exists public.studio_saved_papers (
  id text primary key,
  user_id uuid not null references public.studio_users(id) on delete cascade,
  title text not null,
  paper jsonb not null,
  updated_at timestamptz not null default now()
);

create index if not exists idx_saved_papers_user_id
  on public.studio_saved_papers (user_id, updated_at desc);

-- 4. Custom Full-Paper Templates saved by teachers
create table if not exists public.studio_custom_templates (
  id text primary key,
  user_id uuid not null references public.studio_users(id) on delete cascade,
  name text not null,
  description text not null default '',
  paper jsonb not null,
  saved_at timestamptz not null default now()
);

create index if not exists idx_custom_templates_user_id
  on public.studio_custom_templates (user_id, saved_at desc);

-- Enable Row Level Security (RLS) so public anon keys cannot query sensitive tables directly.
-- Next.js server routes access these tables securely with SUPABASE_SERVICE_ROLE_KEY.
alter table public.studio_users enable row level security;
alter table public.studio_profile_templates enable row level security;
alter table public.studio_saved_papers enable row level security;
alter table public.studio_custom_templates enable row level security;

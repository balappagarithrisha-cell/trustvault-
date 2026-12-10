-- TrustVault Supabase Schema, RLS Policies, Append-Only Audit Log & Private Storage
-- Run this migration in the Supabase SQL Editor before starting the app.

create extension if not exists pgcrypto;

-- ============================================================================
-- 1. PROFILES
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text not null unique,
  department text not null default 'General',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name, email, department)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), split_part(new.email, '@', 1)),
    new.email,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'department'), ''), 'General')
  )
  on conflict (id) do update
    set email = excluded.email,
        name = coalesce(nullif(trim(excluded.name), ''), public.profiles.name);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

drop policy if exists "profiles_select_authenticated" on public.profiles;
create policy "profiles_select_authenticated"
  on public.profiles
  for select
  to authenticated
  using (true);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- ============================================================================
-- 2. DOCUMENTS
-- ============================================================================
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  kind text not null check (kind in ('pdf', 'doc', 'sheet', 'image', 'text')),
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 52428800),
  storage_path text not null unique,
  fingerprint text not null,
  pages integer,
  uploaded_at timestamptz not null default now()
);

create index if not exists documents_owner_idx on public.documents (owner_id, uploaded_at desc);

alter table public.documents enable row level security;

-- ============================================================================
-- 3. SHARES
-- ============================================================================
create table if not exists public.shares (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  grantee uuid not null references public.profiles(id) on delete cascade,
  permission text not null check (permission in ('view', 'download')),
  shared_at timestamptz not null default now(),
  revoked_at timestamptz
);

create unique index if not exists shares_active_unique_idx
  on public.shares (document_id, grantee)
  where revoked_at is null;

create index if not exists shares_grantee_idx on public.shares (grantee, shared_at desc);
create index if not exists shares_document_idx on public.shares (document_id);

alter table public.shares enable row level security;

create or replace function public.prevent_self_share()
returns trigger
language plpgsql
as $$
declare
  v_owner_id uuid;
begin
  select owner_id into v_owner_id
  from public.documents
  where id = new.document_id;

  if v_owner_id = new.grantee then
    raise exception 'Cannot share a document with its owner';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_self_share on public.shares;
create trigger trg_prevent_self_share
  before insert or update on public.shares
  for each row execute function public.prevent_self_share();

-- ============================================================================
-- RLS HELPERS & POLICIES FOR DOCUMENTS & SHARES
-- ============================================================================
create or replace function public.is_document_owner(p_doc_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.documents d
    where d.id = p_doc_id and d.owner_id = p_user_id
  );
$$;

create or replace function public.has_active_share(p_doc_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.shares s
    where s.document_id = p_doc_id
      and s.grantee = p_user_id
      and s.revoked_at is null
  );
$$;

drop policy if exists "documents_select_owner_or_grantee" on public.documents;
create policy "documents_select_owner_or_grantee"
  on public.documents
  for select
  to authenticated
  using (
    owner_id = auth.uid()
    or public.has_active_share(id, auth.uid())
  );

drop policy if exists "documents_insert_owner" on public.documents;
create policy "documents_insert_owner"
  on public.documents
  for insert
  to authenticated
  with check (owner_id = auth.uid());

drop policy if exists "documents_update_owner" on public.documents;
create policy "documents_update_owner"
  on public.documents
  for update
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop policy if exists "documents_delete_owner" on public.documents;
create policy "documents_delete_owner"
  on public.documents
  for delete
  to authenticated
  using (owner_id = auth.uid());

drop policy if exists "shares_select_owner_or_grantee" on public.shares;
create policy "shares_select_owner_or_grantee"
  on public.shares
  for select
  to authenticated
  using (
    grantee = auth.uid()
    or public.is_document_owner(document_id, auth.uid())
  );

drop policy if exists "shares_insert_owner_only" on public.shares;
create policy "shares_insert_owner_only"
  on public.shares
  for insert
  to authenticated
  with check (public.is_document_owner(document_id, auth.uid()));

drop policy if exists "shares_update_owner_only" on public.shares;
create policy "shares_update_owner_only"
  on public.shares
  for update
  to authenticated
  using (public.is_document_owner(document_id, auth.uid()))
  with check (public.is_document_owner(document_id, auth.uid()));

drop policy if exists "shares_delete_owner_only" on public.shares;
create policy "shares_delete_owner_only"
  on public.shares
  for delete
  to authenticated
  using (public.is_document_owner(document_id, auth.uid()));

-- ============================================================================
-- 4. AUDIT LOG (Strictly append-only: INSERT only, no UPDATE or DELETE)
-- ============================================================================
create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  actor_id uuid references public.profiles(id) on delete restrict,
  actor_email text,
  action text not null check (
    action in ('login', 'upload', 'share', 'revoke', 'view', 'download', 'delete', 'access')
  ),
  document_id uuid,
  document_name text,
  result text not null check (result in ('allowed', 'denied')),
  metadata jsonb not null default '{}'::jsonb
);

create index if not exists audit_log_created_idx on public.audit_log (created_at desc);
create index if not exists audit_log_document_idx on public.audit_log (document_id, created_at desc);
create index if not exists audit_log_actor_idx on public.audit_log (actor_id, created_at desc);

alter table public.audit_log enable row level security;

revoke insert, update, delete, truncate on public.audit_log from anon, authenticated;
revoke update, delete, truncate on public.audit_log from service_role;

create or replace function public.prevent_audit_log_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'audit_log is append-only; % is not permitted', tg_op;
end;
$$;

drop trigger if exists trg_audit_log_no_update on public.audit_log;
create trigger trg_audit_log_no_update
  before update on public.audit_log
  for each row execute function public.prevent_audit_log_mutation();

drop trigger if exists trg_audit_log_no_delete on public.audit_log;
create trigger trg_audit_log_no_delete
  before delete on public.audit_log
  for each row execute function public.prevent_audit_log_mutation();

drop policy if exists "audit_log_select_owner_or_actor" on public.audit_log;
create policy "audit_log_select_owner_or_actor"
  on public.audit_log
  for select
  to authenticated
  using (
    actor_id = auth.uid()
    or (document_id is not null and public.is_document_owner(document_id, auth.uid()))
  );

-- ============================================================================
-- 5. PRIVATE STORAGE BUCKET (No public URLs, no direct client access)
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit)
values ('documents', 'documents', false, 52428800)
on conflict (id) do update
  set public = false,
      file_size_limit = 52428800;

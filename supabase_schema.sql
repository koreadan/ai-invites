-- =========================================================
-- AI Invite Hub · Supabase schema
-- Run this once in Supabase → SQL Editor → New query → Run.
-- Safe to re-run: tables, indexes, policies and seeds are idempotent.
-- =========================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------
-- Table
-- ---------------------------------------------------------
create table if not exists public.invites (
  id          uuid primary key default gen_random_uuid(),
  service     text not null check (service in ('pickle','muse','vooy','keyring','pally','instinct','cue')),
  kind        text not null check (kind in ('link','code')),
  value       text not null check (char_length(value) between 3 and 500),
  code        text check (code is null or char_length(code) <= 80),
  note        text check (note is null or char_length(note) <= 140),
  remaining   integer check (remaining is null or remaining between 0 and 500),
  claims      integer not null default 0 check (claims >= 0),
  reports     integer not null default 0 check (reports >= 0),
  status      text not null default 'active' check (status in ('active','used','hidden')),
  created_at  timestamptz not null default now(),
  value_key   text generated always as (lower(btrim(value))) stored
);

create unique index if not exists invites_value_key_uidx on public.invites (value_key);
create index if not exists invites_service_idx on public.invites (service, status);

-- ---------------------------------------------------------
-- Row Level Security
-- Visitors may read active invites and add new ones.
-- They cannot update, delete or read hidden/used rows directly;
-- claiming and reporting go through the functions below.
-- ---------------------------------------------------------
alter table public.invites enable row level security;

drop policy if exists invites_public_read on public.invites;
create policy invites_public_read on public.invites
  for select to anon, authenticated
  using (status = 'active');

drop policy if exists invites_public_insert on public.invites;
create policy invites_public_insert on public.invites
  for insert to anon, authenticated
  with check (
    status = 'active'
    and claims = 0
    and reports = 0
    and char_length(value) between 3 and 500
  );

-- No update/delete policies on purpose.

-- ---------------------------------------------------------
-- Functions (SECURITY DEFINER: the only way rows change)
-- ---------------------------------------------------------
create or replace function public.claim_invite(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare r public.invites;
begin
  update public.invites
     set claims = claims + 1,
         remaining = case when remaining is null then null else greatest(remaining - 1, 0) end,
         status = case
                    when remaining is not null and remaining - 1 <= 0 then 'used'
                    else status
                  end
   where id = p_id
     and status = 'active'
     and (remaining is null or remaining > 0)
  returning * into r;

  if r.id is null then
    return jsonb_build_object('ok', false);
  end if;

  return jsonb_build_object(
    'ok', true, 'remaining', r.remaining, 'claims', r.claims, 'status', r.status
  );
end;
$$;

create or replace function public.release_invite(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare r public.invites;
begin
  update public.invites
     set claims = greatest(claims - 1, 0),
         remaining = case when remaining is null then null else least(remaining + 1, 500) end,
         status = 'active'
   where id = p_id
  returning * into r;

  if r.id is null then
    return jsonb_build_object('ok', false);
  end if;

  return jsonb_build_object(
    'ok', true, 'remaining', r.remaining, 'claims', r.claims, 'status', r.status
  );
end;
$$;

-- Two independent "used up" reports hide an invite.
create or replace function public.report_invite(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare r public.invites;
begin
  update public.invites
     set reports = reports + 1,
         status = case when reports + 1 >= 2 then 'used' else status end
   where id = p_id
     and status = 'active'
  returning * into r;

  if r.id is null then
    return jsonb_build_object('ok', false);
  end if;

  return jsonb_build_object('ok', true, 'reports', r.reports, 'status', r.status);
end;
$$;

revoke all on function public.claim_invite(uuid)   from public;
revoke all on function public.release_invite(uuid) from public;
revoke all on function public.report_invite(uuid)  from public;
grant execute on function public.claim_invite(uuid)   to anon, authenticated;
grant execute on function public.release_invite(uuid) to anon, authenticated;
grant execute on function public.report_invite(uuid)  to anon, authenticated;

-- ---------------------------------------------------------
-- Starter pool
-- ---------------------------------------------------------
insert into public.invites (service, kind, value, code, note, remaining)
values
  ('pickle', 'link',
   'https://pickle.com/i/3BZLMBZQ6PVX',
   '3BZLMBZQ6PVX',
   '가입을 마치면 양쪽에 전체 초기화 티켓', null),

  ('pickle', 'link',
   'https://pickle.com/i/TCKZFJ4VWNPK',
   'TCKZFJ4VWNPK',
   '가입을 마치면 양쪽에 전체 초기화 티켓', null),

  ('pickle', 'link',
   'https://pickle.com/i/95KM6VMZVLMZ',
   '95KM6VMZVLMZ',
   '가입을 마치면 양쪽에 전체 초기화 티켓', null),

  ('pickle', 'link',
   'https://pickle.com/i/4K9XNW4VQDXS',
   '4K9XNW4VQDXS',
   '가입을 마치면 양쪽에 전체 초기화 티켓', null),

  ('muse', 'code',
   'FH0H7S',
   'FH0H7S',
   '가입 후 48시간 안에 설정에서 입력 · 양쪽 10억 토큰', null),

  ('vooy', 'link',
   'https://link.vooy.com/invite?invite_code=VY-486G-C8KC&fallback_desktop=https%3A%2F%2Fapp.vooy.com%2Finvite%2FVY-486G-C8KC',
   'VY-486G-C8KC',
   '1인 3장 · 링크로 설치하면 초대장이 바로 열려요', null),

  ('keyring', 'link',
   'https://agentic.shopport.ai/keyring/VSHVPDEK?share_id=64917740-ac3f-4a8e-98b2-cfdae057fff0&share_channel=copy',
   'VSHVPDEK',
   '링크를 열고 번호를 남기면 순차 초대 문자', null),

  ('pally', 'link',
   'https://pally.com/r/CD109980D3-07C31D2F5C',
   'CD109980D3-07C31D2F5C',
   '아이메시지·왓츠앱·텔레그램 · 사용량 리셋', null),

  ('instinct', 'link',
   'https://app.instinct.com/invite?t=wyl7f7uiz3ynphy3ii5ni5re5a&preview=imessage',
   null,
   '아이메시지·왓츠앱·SMS · 초대 수량이 남아 있을 때만 열립니다', null),

  ('cue', 'code',
   '9YUHL',
   '9YUHL',
   '앱 설치 후 로그인하고 코드 입력 · 얼리 액세스 Plus 포함', null)
on conflict (value_key) do nothing;

-- ---------------------------------------------------------
-- Optional: keep rows tidy
--   update public.invites set status = 'hidden' where id = '...';
--   select service, kind, value, remaining, claims, reports, status from public.invites order by created_at;
-- ---------------------------------------------------------

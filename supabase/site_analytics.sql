-- =============================================================================
-- Site analytics: page views, button clicks, and the numbers Admin → Analytics shows
-- Run once in the Supabase SQL editor; safe to run again.
--
--   * site_page_views: one row per page shown. visitor_id is an anonymous id
--     kept in the visitor's browser; session_id groups one visit (ends after
--     30 idle minutes). Country/city come from Vercel's IP-location headers;
--     the IP address itself is never stored.
--   * site_events: button and link clicks (Download CV, Say hello, socials,
--     live app / source links, contact form sent, Ask questions).
--   * Both tables are closed to the public. The site writes through
--     /api/track with the service-role key; the admin reads through
--     site_analytics(days), which only the admin account may call.
-- =============================================================================
begin;

create table if not exists public.site_page_views (
  id          uuid primary key,
  visitor_id  uuid not null,
  session_id  uuid not null,
  path        text not null check (left(path, 1) = '/' and length(path) <= 200),
  referrer    text check (length(referrer) <= 100),
  country     text check (length(country) <= 2),
  city        text check (length(city) <= 80),
  device      text not null default 'desktop' check (device in ('mobile', 'tablet', 'desktop')),
  browser     text check (length(browser) <= 30),
  os          text check (length(os) <= 30),
  duration_ms integer not null default 0 check (duration_ms between 0 and 1800000),
  created_at  timestamptz not null default now()
);
create index if not exists site_page_views_created_at_idx on public.site_page_views (created_at);
create index if not exists site_page_views_session_idx on public.site_page_views (session_id);
create index if not exists site_page_views_visitor_idx on public.site_page_views (visitor_id);

create table if not exists public.site_events (
  id          bigint generated always as identity primary key,
  visitor_id  uuid not null,
  session_id  uuid not null,
  name        text not null check (name ~ '^[a-z0-9_]{1,40}$'),
  label       text check (length(label) <= 120),
  path        text check (length(path) <= 200),
  country     text check (length(country) <= 2),
  created_at  timestamptz not null default now()
);
create index if not exists site_events_created_at_idx on public.site_events (created_at);
create index if not exists site_events_session_idx on public.site_events (session_id);

alter table public.site_page_views enable row level security;
alter table public.site_events enable row level security;
revoke all on public.site_page_views from anon, authenticated;
revoke all on public.site_events from anon, authenticated;

-- -----------------------------------------------------------------------------
-- site_analytics(days): every number Admin → Analytics shows, as one JSON
-- document. Days are Lagos dates. "prev" is the same-length window before,
-- for the up/down change on each headline number.
-- -----------------------------------------------------------------------------
create or replace function public.site_analytics(p_days integer default 30)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_days  integer := least(greatest(coalesce(p_days, 30), 1), 365);
  v_today date := (now() at time zone 'Africa/Lagos')::date;
  v_from  date := v_today - (v_days - 1);
  v_since timestamptz := (v_from::timestamp) at time zone 'Africa/Lagos';
  v_prev  timestamptz := ((v_from - v_days)::timestamp) at time zone 'Africa/Lagos';
  v_out   jsonb;
begin
  if (select auth.jwt() ->> 'email') is distinct from 'eyitayobembe@gmail.com' then
    raise exception using errcode = 'P0001', message = 'Only the admin can see analytics.';
  end if;

  with
  pv as (select * from public.site_page_views where created_at >= v_since),
  ev as (select * from public.site_events where created_at >= v_since),
  sess as (
    select p.session_id, min(p.created_at) as started, count(*) as views,
           sum(p.duration_ms) as duration_ms,
           exists (select 1 from public.site_events e where e.session_id = p.session_id) as acted
    from public.site_page_views p
    where p.created_at >= v_prev
    group by p.session_id
  ),
  cur_sess as (select * from sess where started >= v_since),
  prev_sess as (select * from sess where started < v_since),
  first_seen as (
    select visitor_id, min(created_at) as first_at from public.site_page_views group by visitor_id
  ),
  entries as (
    select distinct on (session_id) session_id, path
    from pv order by session_id, created_at
  ),
  days as (
    select d::date as day from generate_series(v_from, v_today, interval '1 day') d
  ),
  daily as (
    select (created_at at time zone 'Africa/Lagos')::date as day,
           count(*) as views, count(distinct visitor_id) as visitors
    from pv group by 1
  )
  select jsonb_build_object(
    'generatedAt', now(),
    'days', v_days,
    'totals', jsonb_build_object(
      'visitors',    (select count(distinct visitor_id) from pv),
      'pageViews',   (select count(*) from pv),
      'sessions',    (select count(*) from cur_sess),
      'bounceRate',  (select round(100.0 * count(*) filter (where views = 1 and not acted) / nullif(count(*), 0), 1) from cur_sess),
      'avgSessionMs',(select round(avg(duration_ms)) from cur_sess),
      'pagesPerSession', (select round(avg(views), 2) from cur_sess),
      'clicks',      (select count(*) from ev)
    ),
    'prev', jsonb_build_object(
      'visitors',    (select count(distinct visitor_id) from public.site_page_views where created_at >= v_prev and created_at < v_since),
      'pageViews',   (select count(*) from public.site_page_views where created_at >= v_prev and created_at < v_since),
      'sessions',    (select count(*) from prev_sess),
      'bounceRate',  (select round(100.0 * count(*) filter (where views = 1 and not acted) / nullif(count(*), 0), 1) from prev_sess),
      'avgSessionMs',(select round(avg(duration_ms)) from prev_sess),
      'clicks',      (select count(*) from public.site_events where created_at >= v_prev and created_at < v_since)
    ),
    'allTime', jsonb_build_object(
      'visitors',  (select count(distinct visitor_id) from public.site_page_views),
      'pageViews', (select count(*) from public.site_page_views),
      'since',     (select min(created_at) from public.site_page_views)
    ),
    'newVsReturning', jsonb_build_object(
      'new',       (select count(distinct pv.visitor_id) from pv join first_seen f using (visitor_id) where f.first_at >= v_since),
      'returning', (select count(distinct pv.visitor_id) from pv join first_seen f using (visitor_id) where f.first_at < v_since)
    ),
    'daily', (select jsonb_agg(jsonb_build_object('day', d.day, 'views', coalesce(x.views, 0), 'visitors', coalesce(x.visitors, 0)) order by d.day)
              from days d left join daily x on x.day = d.day),
    'hourly', (select jsonb_agg(jsonb_build_object('hour', h, 'views', coalesce(n, 0)) order by h)
               from generate_series(0, 23) h
               left join (select extract(hour from created_at at time zone 'Africa/Lagos')::int as hr, count(*) as n from pv group by 1) x on x.hr = h),
    'topPages', coalesce((select jsonb_agg(t order by t.views desc) from (
                  select path, count(*) as views, count(distinct visitor_id) as visitors,
                         round(avg(nullif(duration_ms, 0))) as "avgMs"
                  from pv group by path order by 2 desc limit 15) t), '[]'::jsonb),
    'entryPages', coalesce((select jsonb_agg(t order by t.sessions desc) from (
                  select path, count(*) as sessions from entries group by path order by 2 desc limit 8) t), '[]'::jsonb),
    'countries', coalesce((select jsonb_agg(t order by t.visitors desc) from (
                  select coalesce(country, '??') as country, count(distinct visitor_id) as visitors, count(*) as views
                  from pv group by 1 order by 2 desc limit 20) t), '[]'::jsonb),
    'cities', coalesce((select jsonb_agg(t order by t.visitors desc) from (
                  select city, country, count(distinct visitor_id) as visitors
                  from pv where city is not null group by 1, 2 order by 3 desc limit 10) t), '[]'::jsonb),
    'referrers', coalesce((select jsonb_agg(t order by t.visitors desc) from (
                  select coalesce(referrer, 'Direct') as source, count(distinct visitor_id) as visitors
                  from pv where id in (select distinct on (session_id) id from pv order by session_id, created_at)
                  group by 1 order by 2 desc limit 10) t), '[]'::jsonb),
    'devices', coalesce((select jsonb_agg(t order by t.visitors desc) from (
                  select device, count(distinct visitor_id) as visitors from pv group by 1) t), '[]'::jsonb),
    'browsers', coalesce((select jsonb_agg(t order by t.visitors desc) from (
                  select coalesce(browser, 'Other') as browser, count(distinct visitor_id) as visitors from pv group by 1 order by 2 desc limit 6) t), '[]'::jsonb),
    'os', coalesce((select jsonb_agg(t order by t.visitors desc) from (
                  select coalesce(os, 'Other') as os, count(distinct visitor_id) as visitors from pv group by 1 order by 2 desc limit 6) t), '[]'::jsonb),
    'clicks', coalesce((select jsonb_agg(t order by t.clicks desc) from (
                  select name, label, count(*) as clicks, count(distinct visitor_id) as visitors
                  from ev group by 1, 2 order by 3 desc limit 25) t), '[]'::jsonb),
    'recent', coalesce((select jsonb_agg(t order by t.at desc) from (
                  (select created_at as at, 'view' as kind, path as what, country, city from public.site_page_views order by created_at desc limit 20)
                  union all
                  (select created_at, 'click', name || coalesce(': ' || label, ''), country, null from public.site_events order by created_at desc limit 20)
                  order by 1 desc limit 20) t), '[]'::jsonb)
  ) into v_out;

  return v_out;
end;
$$;

revoke all on function public.site_analytics(integer) from public, anon;
grant execute on function public.site_analytics(integer) to authenticated;
commit;

-- Check after running (as the admin, from the app): select public.site_analytics(30);

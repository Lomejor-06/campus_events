-- ============================================================================
--  LASUSTECH Campus Events — complete database schema
--
--  ONE idempotent script. It is safe to run:
--    • on a brand-new Supabase project (creates everything), and
--    • on a project that already has the earlier schema (upgrades it in place).
--  Running it again later is harmless.
--
--  Hosted Supabase:  Dashboard → SQL Editor → paste this whole file → Run.
--  Local Supabase:   applied automatically by `npx supabase start` / `db reset`.
-- ============================================================================


-- ----------------------------------------------------------------------------
-- 1. TABLES
-- ----------------------------------------------------------------------------

create table if not exists public.departments (
  id          serial primary key,
  name        text not null,
  code        text not null unique,
  college     text not null,
  created_at  timestamptz default now()
);

create table if not exists public.profiles (
  id                  uuid primary key references auth.users on delete cascade,
  email               text unique not null,
  full_name           text,
  role                text default 'student',
  matric_number       text,
  staff_id            text,
  phone               text,
  department_id       int8,
  preferred_language  text default 'en',
  is_active           boolean default true,
  is_superadmin       boolean default false,
  created_at          timestamptz default now(),
  updated_at          timestamptz default now()
);
alter table public.profiles add column if not exists matric_number      text;
alter table public.profiles add column if not exists staff_id           text;
alter table public.profiles add column if not exists phone              text;
alter table public.profiles add column if not exists department_id      int8;
alter table public.profiles add column if not exists preferred_language text default 'en';
alter table public.profiles add column if not exists is_active          boolean default true;
alter table public.profiles add column if not exists is_superadmin      boolean default false;
alter table public.profiles add column if not exists updated_at         timestamptz default now();

alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check (role in ('student', 'pending_lecturer', 'staff', 'admin'));

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_department_id_fkey') then
    alter table public.profiles
      add constraint profiles_department_id_fkey foreign key (department_id)
      references public.departments (id) on delete set null not valid;
  end if;
end $$;

create table if not exists public.categories (
  id          uuid default gen_random_uuid() primary key,
  name        text not null,
  color       text,
  icon        text,
  created_at  timestamptz default now()
);
alter table public.categories add column if not exists slug       text;
alter table public.categories add column if not exists sort_order int default 100;
create unique index if not exists categories_slug_key on public.categories (slug);

create table if not exists public.venues (
  id          uuid default gen_random_uuid() primary key,
  name        text not null unique,
  location    text,
  capacity    int not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz default now()
);

create table if not exists public.events (
  id                  uuid default gen_random_uuid() primary key,
  title               text not null,
  description         text,
  start_date          timestamptz not null,
  end_date            timestamptz not null,
  venue               text,
  max_attendees       int8 default 0,
  status              text default 'published',
  image_url           text,
  category_id         uuid references public.categories (id) on delete set null,
  created_by          uuid,
  registration_count  int8 default 0,
  created_at          timestamptz default now(),
  updated_at          timestamptz default now()
);
alter table public.events add column if not exists department_id         int8 references public.departments (id) on delete set null;
alter table public.events add column if not exists venue_id              uuid references public.venues (id) on delete set null;
alter table public.events add column if not exists registration_deadline timestamptz;
alter table public.events add column if not exists registration_open     boolean not null default true;
alter table public.events add column if not exists audience              text not null default 'everyone';
alter table public.events add column if not exists organizer_name        text;

-- Deleting an organiser keeps their events (only ownership is cleared).
alter table public.events drop constraint if exists events_created_by_fkey;
alter table public.events add constraint events_created_by_fkey
  foreign key (created_by) references public.profiles (id) on delete set null;

alter table public.events drop constraint if exists events_status_check;
alter table public.events add constraint events_status_check
  check (status in ('draft', 'published', 'cancelled', 'completed'));
alter table public.events drop constraint if exists events_audience_check;
alter table public.events add constraint events_audience_check
  check (audience in ('everyone', 'department'));
-- Older data: events saved with the end before the start (usually the wrong
-- end day). Move the end onto the start day, or one hour after the start, so
-- these rows pass the date check below whenever they are updated.
do $$
begin
  perform set_config('campus.internal_update', 'on', true);
  update public.events
     set end_date = end_date + (date_trunc('day', start_date at time zone 'Africa/Lagos')
                                - date_trunc('day', end_date at time zone 'Africa/Lagos'))
   where end_date < start_date;
  update public.events
     set end_date = start_date + interval '1 hour'
   where end_date < start_date;
  perform set_config('campus.internal_update', 'off', true);
end $$;

alter table public.events drop constraint if exists events_dates_check;
alter table public.events add constraint events_dates_check
  check (end_date >= start_date) not valid;
alter table public.events drop constraint if exists events_capacity_check;
alter table public.events add constraint events_capacity_check
  check (max_attendees >= 0) not valid;

create table if not exists public.registrations (
  id          uuid default gen_random_uuid() primary key,
  event_id    uuid references public.events (id) on delete cascade,
  user_id     uuid references public.profiles (id) on delete cascade,
  created_at  timestamptz default now(),
  unique (event_id, user_id)
);
alter table public.registrations add column if not exists ticket_code   text;
alter table public.registrations add column if not exists checked_in_at timestamptz;
alter table public.registrations add column if not exists checked_in_by uuid;

create table if not exists public.saved_events (
  id          uuid default gen_random_uuid() primary key,
  user_id     uuid references public.profiles (id) on delete cascade,
  event_id    uuid references public.events (id) on delete cascade,
  created_at  timestamptz default now(),
  unique (user_id, event_id)
);

create table if not exists public.notifications (
  id          uuid default gen_random_uuid() primary key,
  user_id     uuid references public.profiles (id) on delete cascade,
  title       text not null,
  message     text not null,
  event_id    uuid references public.events (id) on delete cascade,
  read        boolean default false,
  created_at  timestamptz default now()
);
-- `type` + `data` let the app show each notification in the reader's language.
alter table public.notifications add column if not exists type text not null default 'general';
alter table public.notifications add column if not exists data jsonb not null default '{}'::jsonb;

create index if not exists events_start_date_idx        on public.events (start_date);
create index if not exists events_status_idx            on public.events (status);
create index if not exists events_created_by_idx        on public.events (created_by);
create index if not exists events_category_idx          on public.events (category_id);
create index if not exists events_department_idx        on public.events (department_id);
create index if not exists events_venue_idx             on public.events (venue_id);
create index if not exists registrations_user_idx       on public.registrations (user_id);
create index if not exists registrations_event_idx      on public.registrations (event_id);
create index if not exists saved_events_user_idx        on public.saved_events (user_id);
create index if not exists notifications_user_idx       on public.notifications (user_id, read, created_at desc);
create index if not exists profiles_role_idx            on public.profiles (role);
create index if not exists profiles_department_idx      on public.profiles (department_id);


-- ----------------------------------------------------------------------------
-- 2. HELPER FUNCTIONS
-- ----------------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and coalesce(is_active, true)
  );
$$;

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('staff', 'admin') and coalesce(is_active, true)
  );
$$;

create or replace function public.owns_event(p_event_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.events where id = p_event_id and created_by = auth.uid());
$$;

-- Short, readable ticket codes such as LST-7K3Q9P (no 0/O/1/I to avoid mix-ups).
create or replace function public.generate_ticket_code()
returns text language plpgsql volatile security definer set search_path = public as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code text;
begin
  loop
    code := 'LST-';
    for i in 1..6 loop
      code := code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.registrations where ticket_code = code);
  end loop;
  return code;
end $$;

-- Keeps events.registration_count equal to the real number of registrations.
create or replace function public.refresh_registration_count(p_event_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform set_config('campus.internal_update', 'on', true);
  update public.events e
     set registration_count = (select count(*) from public.registrations r where r.event_id = e.id)
   where e.id = p_event_id;
  perform set_config('campus.internal_update', 'off', true);
end $$;

-- Older app versions called these after registering. They now just recount,
-- so calling them can never make the number wrong.
create or replace function public.increment_registration(row_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.refresh_registration_count(row_id);
end $$;

create or replace function public.decrement_registration(row_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.refresh_registration_count(row_id);
end $$;


-- ----------------------------------------------------------------------------
-- 3. PROFILE TRIGGERS
-- ----------------------------------------------------------------------------

-- Creates the profile row whenever someone signs up (works with or without
-- e-mail confirmation). People may only request "student" or
-- "pending_lecturer"; every other role is granted by an administrator.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  meta            jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  requested_role  text  := coalesce(meta ->> 'role', 'student');
  dept            int8;
begin
  if requested_role not in ('student', 'pending_lecturer') then
    requested_role := 'student';
  end if;

  begin
    dept := nullif(meta ->> 'department_id', '')::int8;
  exception when others then
    dept := null;
  end;
  if dept is not null and not exists (select 1 from public.departments where id = dept) then
    dept := null;
  end if;

  insert into public.profiles (
    id, email, full_name, role, matric_number, staff_id, phone,
    department_id, preferred_language, is_active
  ) values (
    new.id,
    new.email,
    coalesce(nullif(trim(meta ->> 'full_name'), ''), split_part(new.email, '@', 1)),
    requested_role,
    nullif(trim(meta ->> 'matric_number'), ''),
    nullif(trim(meta ->> 'staff_id'), ''),
    nullif(trim(meta ->> 'phone'), ''),
    dept,
    coalesce(nullif(meta ->> 'preferred_language', ''), 'en'),
    requested_role <> 'pending_lecturer'
  )
  on conflict do nothing;

  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Stops people from promoting themselves. Only administrators may change
-- roles or account status, and the super-admin account is protected.
create or replace function public.protect_profile_fields()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.id := old.id;
  new.email := old.email;
  new.created_at := old.created_at;
  new.updated_at := now();

  -- SQL editor / service role (no signed-in user): trusted.
  if auth.uid() is null then
    return new;
  end if;

  if not public.is_admin() then
    if new.role is distinct from old.role
       or new.is_active is distinct from old.is_active
       or new.is_superadmin is distinct from old.is_superadmin then
      raise exception 'Only administrators can change roles or account status.'
        using errcode = '42501';
    end if;
    return new;
  end if;

  if new.is_superadmin is distinct from old.is_superadmin then
    raise exception 'The super-admin flag can only be changed from the database console.'
      using errcode = '42501';
  end if;
  if old.is_superadmin and (new.role is distinct from old.role or new.is_active is distinct from old.is_active) then
    raise exception 'The super-admin account is protected.' using errcode = '42501';
  end if;
  if old.id = auth.uid() and (new.role is distinct from old.role or new.is_active = false) then
    raise exception 'You cannot change your own role or deactivate your own account.'
      using errcode = '42501';
  end if;
  return new;
end $$;

drop trigger if exists protect_profile_fields on public.profiles;
create trigger protect_profile_fields
  before update on public.profiles
  for each row execute function public.protect_profile_fields();

-- Notifications driven by profile changes (new lecturer waiting, approval).
create or replace function public.profiles_after_write()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' and new.role = 'pending_lecturer' then
    insert into public.notifications (user_id, title, message, type, data)
    select a.id,
           'New lecturer awaiting approval',
           coalesce(new.full_name, new.email) || ' (' || new.email || ') registered as a lecturer and is waiting for approval.',
           'lecturer_pending',
           jsonb_build_object('name', coalesce(new.full_name, new.email), 'email', new.email)
      from public.profiles a
     where a.role = 'admin' and coalesce(a.is_active, true);
  end if;

  if tg_op = 'UPDATE' then
    if old.role = 'pending_lecturer' and new.role in ('staff', 'admin') then
      insert into public.notifications (user_id, title, message, type, data)
      values (new.id, 'Your lecturer account is approved',
              'You can now create and manage campus events.',
              'lecturer_approved', '{}'::jsonb);
    end if;
    if new.full_name is distinct from old.full_name then
      perform set_config('campus.internal_update', 'on', true);
      update public.events set organizer_name = new.full_name where created_by = new.id;
      perform set_config('campus.internal_update', 'off', true);
    end if;
  end if;
  return null;
end $$;

drop trigger if exists on_pending_lecturer_notify_admins on public.profiles;
drop function if exists public.notify_admins_on_pending_lecturer();
drop trigger if exists profiles_after_write on public.profiles;
create trigger profiles_after_write
  after insert or update on public.profiles
  for each row execute function public.profiles_after_write();


-- ----------------------------------------------------------------------------
-- 4. EVENT TRIGGERS — validation, venue clash check, notifications
-- ----------------------------------------------------------------------------

create or replace function public.events_before_write()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_name  text;
  clash   record;
begin
  -- Internal recount of registrations: let it through untouched.
  if tg_op = 'UPDATE' and coalesce(current_setting('campus.internal_update', true), 'off') = 'on' then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.registration_count := 0;
    new.created_at := now();
    if new.created_by is not null then
      select full_name into new.organizer_name from public.profiles where id = new.created_by;
    end if;
  else
    new.created_by := old.created_by;
    new.created_at := old.created_at;
    new.registration_count := old.registration_count;
  end if;
  new.updated_at := now();

  if new.end_date < new.start_date then
    raise exception 'END_BEFORE_START' using hint = 'The event must end after it starts.';
  end if;
  if new.registration_deadline is not null and new.registration_deadline > new.end_date then
    new.registration_deadline := new.end_date;
  end if;
  if new.audience = 'department' and new.department_id is null then
    raise exception 'DEPARTMENT_REQUIRED' using hint = 'Choose a department for a department-only event.';
  end if;

  if new.venue_id is not null then
    select name into v_name from public.venues where id = new.venue_id;
    if v_name is not null then
      new.venue := v_name;
    end if;
  end if;

  -- No double booking: two published events cannot share a venue at the same time.
  if new.status = 'published' and new.venue_id is not null then
    select e.id, e.title, e.start_date, e.end_date into clash
      from public.events e
     where e.venue_id = new.venue_id
       and e.status = 'published'
       and e.id <> new.id
       and tstzrange(e.start_date, e.end_date, '[)') && tstzrange(new.start_date, new.end_date, '[)')
     order by e.start_date
     limit 1;
    if found then
      raise exception 'VENUE_CONFLICT'
        using detail = clash.title, hint = clash.id::text;
    end if;
  end if;

  return new;
end $$;

drop trigger if exists events_before_write on public.events;
create trigger events_before_write
  before insert or update on public.events
  for each row execute function public.events_before_write();

create or replace function public.events_after_write()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and coalesce(current_setting('campus.internal_update', true), 'off') = 'on' then
    return null;
  end if;

  -- Newly published → tell the students it is meant for.
  if (tg_op = 'INSERT' and new.status = 'published')
     or (tg_op = 'UPDATE' and old.status = 'draft' and new.status = 'published') then
    insert into public.notifications (user_id, title, message, event_id, type, data)
    select p.id,
           'New event: ' || new.title,
           coalesce(new.organizer_name, 'An organiser') || ' published "' || new.title || '".',
           new.id,
           'event_published',
           jsonb_build_object('event_title', new.title, 'organizer', new.organizer_name,
                              'start_date', new.start_date, 'venue', new.venue)
      from public.profiles p
     where p.role = 'student'
       and coalesce(p.is_active, true)
       and (new.department_id is null or p.department_id = new.department_id)
       and p.id is distinct from new.created_by;
  end if;

  if tg_op = 'UPDATE' and new.status = 'cancelled' and old.status <> 'cancelled' then
    insert into public.notifications (user_id, title, message, event_id, type, data)
    select r.user_id,
           'Event cancelled: ' || new.title,
           '"' || new.title || '" has been cancelled by the organiser.',
           new.id,
           'event_cancelled',
           jsonb_build_object('event_title', new.title)
      from public.registrations r
     where r.event_id = new.id;
  end if;

  if tg_op = 'UPDATE' and new.status = 'published' and old.status = 'published'
     and (new.start_date <> old.start_date or new.end_date <> old.end_date
          or new.venue is distinct from old.venue) then
    insert into public.notifications (user_id, title, message, event_id, type, data)
    select r.user_id,
           'Event updated: ' || new.title,
           'The time or venue of "' || new.title || '" has changed. Please check the details.',
           new.id,
           'event_updated',
           jsonb_build_object('event_title', new.title, 'start_date', new.start_date, 'venue', new.venue)
      from public.registrations r
     where r.event_id = new.id;
  end if;

  return null;
end $$;

drop trigger if exists on_new_event_notify_students on public.events;
drop function if exists public.notify_students_on_new_event();
drop trigger if exists events_after_write on public.events;
create trigger events_after_write
  after insert or update on public.events
  for each row execute function public.events_after_write();


-- ----------------------------------------------------------------------------
-- 5. REGISTRATION TRIGGERS — capacity, deadlines, tickets, counts
-- ----------------------------------------------------------------------------

create or replace function public.registrations_before_insert()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  ev     public.events%rowtype;
  me     public.profiles%rowtype;
  taken  int;
begin
  -- Lock the event row so two people cannot take the last seat at once.
  select * into ev from public.events where id = new.event_id for update;
  if not found then
    raise exception 'EVENT_NOT_FOUND';
  end if;

  new.ticket_code := public.generate_ticket_code();
  new.checked_in_at := null;
  new.checked_in_by := null;
  new.created_at := coalesce(new.created_at, now());

  -- Rows written from the SQL editor or seed scripts skip the app rules.
  if auth.uid() is null then
    return new;
  end if;

  select * into me from public.profiles where id = new.user_id;
  if not found or not coalesce(me.is_active, true) then
    raise exception 'ACCOUNT_INACTIVE';
  end if;
  if ev.status <> 'published' or not ev.registration_open
     or now() > coalesce(ev.registration_deadline, ev.start_date) then
    raise exception 'REGISTRATION_CLOSED';
  end if;
  if ev.audience = 'department' and me.role = 'student'
     and ev.department_id is not null and me.department_id is distinct from ev.department_id then
    raise exception 'DEPARTMENT_ONLY';
  end if;
  if coalesce(ev.max_attendees, 0) > 0 then
    select count(*) into taken from public.registrations where event_id = new.event_id;
    if taken >= ev.max_attendees then
      raise exception 'EVENT_FULL';
    end if;
  end if;
  new.created_at := now();
  return new;
end $$;

create or replace function public.registrations_before_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.event_id := old.event_id;
  new.user_id := old.user_id;
  new.created_at := old.created_at;
  if old.ticket_code is not null then
    new.ticket_code := old.ticket_code;
  end if;
  if new.checked_in_at is null then
    new.checked_in_by := null;
  elsif old.checked_in_at is null then
    new.checked_in_by := auth.uid();
  else
    new.checked_in_at := old.checked_in_at;
    new.checked_in_by := old.checked_in_by;
  end if;
  return new;
end $$;

create or replace function public.registrations_before_delete()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  starts timestamptz;
begin
  if auth.uid() is not null and auth.uid() = old.user_id then
    select start_date into starts from public.events where id = old.event_id;
    if starts is not null and starts <= now() then
      raise exception 'TOO_LATE_TO_CANCEL';
    end if;
  end if;
  return old;
end $$;

create or replace function public.registrations_after_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.refresh_registration_count(coalesce(new.event_id, old.event_id));

  if tg_op = 'INSERT' and auth.uid() is not null then
    insert into public.notifications (user_id, title, message, event_id, type, data)
    select new.user_id,
           'Registration confirmed',
           'You are registered for "' || e.title || '". Your ticket code is ' || new.ticket_code || '.',
           e.id,
           'registration_confirmed',
           jsonb_build_object('event_title', e.title, 'ticket_code', new.ticket_code,
                              'start_date', e.start_date, 'venue', e.venue)
      from public.events e
     where e.id = new.event_id;
  end if;
  return null;
end $$;

-- Give tickets to registrations made before tickets existed.
update public.registrations
   set ticket_code = public.generate_ticket_code()
 where ticket_code is null;
create unique index if not exists registrations_ticket_code_key on public.registrations (ticket_code);

drop trigger if exists registrations_before_insert on public.registrations;
create trigger registrations_before_insert
  before insert on public.registrations
  for each row execute function public.registrations_before_insert();

drop trigger if exists registrations_before_update on public.registrations;
create trigger registrations_before_update
  before update on public.registrations
  for each row execute function public.registrations_before_update();

drop trigger if exists registrations_before_delete on public.registrations;
create trigger registrations_before_delete
  before delete on public.registrations
  for each row execute function public.registrations_before_delete();

drop trigger if exists registrations_after_change on public.registrations;
create trigger registrations_after_change
  after insert or delete on public.registrations
  for each row execute function public.registrations_after_change();


-- ----------------------------------------------------------------------------
-- 6. ROW LEVEL SECURITY — who can see and change what
-- ----------------------------------------------------------------------------

alter table public.profiles       enable row level security;
alter table public.departments    enable row level security;
alter table public.categories     enable row level security;
alter table public.venues         enable row level security;
alter table public.events         enable row level security;
alter table public.registrations  enable row level security;
alter table public.saved_events   enable row level security;
alter table public.notifications  enable row level security;

-- Start from a clean slate (removes the older, looser policies).
do $$
declare
  pol record;
begin
  for pol in
    select policyname, tablename from pg_policies
     where schemaname = 'public'
       and tablename in ('profiles', 'departments', 'categories', 'venues', 'events',
                         'registrations', 'saved_events', 'notifications')
  loop
    execute format('drop policy if exists %I on public.%I', pol.policyname, pol.tablename);
  end loop;
end $$;

-- Profiles: you see yourself; admins see everyone; organisers see the people
-- registered for their events.
create policy profiles_select on public.profiles for select to authenticated using (
  id = (select auth.uid())
  or public.is_admin()
  or exists (
    select 1 from public.registrations r
      join public.events e on e.id = r.event_id
     where r.user_id = profiles.id and e.created_by = (select auth.uid())
  )
);
create policy profiles_insert_self on public.profiles for insert to authenticated with check (
  id = (select auth.uid())
  and role in ('student', 'pending_lecturer')
  and coalesce(is_superadmin, false) = false
);
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid()) or public.is_admin())
  with check (id = (select auth.uid()) or public.is_admin());
create policy profiles_delete on public.profiles for delete to authenticated
  using (public.is_admin() and not coalesce(is_superadmin, false) and id <> (select auth.uid()));

-- Reference data: readable by all, managed by admins.
create policy departments_read on public.departments for select using (true);
create policy departments_admin on public.departments for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy categories_read on public.categories for select using (true);
create policy categories_admin on public.categories for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy venues_read on public.venues for select using (true);
create policy venues_admin on public.venues for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Events: drafts are private to their organiser (and admins).
create policy events_read on public.events for select using (
  status <> 'draft' or created_by = (select auth.uid()) or public.is_admin()
);
create policy events_insert on public.events for insert to authenticated
  with check (public.is_staff() and created_by = (select auth.uid()));
create policy events_update on public.events for update to authenticated
  using (created_by = (select auth.uid()) or public.is_admin())
  with check (created_by = (select auth.uid()) or public.is_admin());
create policy events_delete on public.events for delete to authenticated
  using (created_by = (select auth.uid()) or public.is_admin());

-- Registrations: yours, plus organisers/admins for their events.
create policy registrations_read on public.registrations for select to authenticated using (
  user_id = (select auth.uid()) or public.is_admin() or public.owns_event(event_id)
);
create policy registrations_insert on public.registrations for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy registrations_update on public.registrations for update to authenticated
  using (public.is_admin() or public.owns_event(event_id))
  with check (public.is_admin() or public.owns_event(event_id));
create policy registrations_delete on public.registrations for delete to authenticated using (
  user_id = (select auth.uid()) or public.is_admin() or public.owns_event(event_id)
);

create policy saved_events_own on public.saved_events for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Notifications are only written by the database itself (triggers/functions).
create policy notifications_read_own on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy notifications_update_own on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy notifications_delete_own on public.notifications for delete to authenticated
  using (user_id = (select auth.uid()));


-- ----------------------------------------------------------------------------
-- 7. APP FUNCTIONS (called from the website)
-- ----------------------------------------------------------------------------

-- Events already booked at a venue during a time window (scheduling helper).
create or replace function public.get_venue_conflicts(
  p_venue_id uuid, p_start timestamptz, p_end timestamptz, p_exclude_event uuid default null
)
returns table (id uuid, title text, start_date timestamptz, end_date timestamptz, organizer_name text)
language sql stable security definer set search_path = public as $$
  select e.id, e.title, e.start_date, e.end_date, e.organizer_name
    from public.events e
   where e.venue_id = p_venue_id
     and e.status = 'published'
     and (p_exclude_event is null or e.id <> p_exclude_event)
     and tstzrange(e.start_date, e.end_date, '[)') && tstzrange(p_start, p_end, '[)')
   order by e.start_date;
$$;

-- Door check-in by ticket code (organiser of the event or an admin).
create or replace function public.check_in_ticket(p_event_id uuid, p_code text)
returns table (registration_id uuid, full_name text, ticket_code text,
               checked_in_at timestamptz, already_checked_in boolean)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare
  reg      public.registrations%rowtype;
  was_in   boolean;
begin
  if not (public.is_admin() or public.owns_event(p_event_id)) then
    raise exception 'NOT_ALLOWED' using errcode = '42501';
  end if;

  select * into reg
    from public.registrations r
   where r.event_id = p_event_id and upper(r.ticket_code) = upper(trim(p_code));
  if not found then
    raise exception 'TICKET_NOT_FOUND';
  end if;

  was_in := reg.checked_in_at is not null;
  if not was_in then
    update public.registrations r
       set checked_in_at = now()
     where r.id = reg.id
    returning r.checked_in_at into reg.checked_in_at;
  end if;

  return query
    select reg.id, p.full_name, reg.ticket_code, reg.checked_in_at, was_in
      from public.profiles p
     where p.id = reg.user_id;
end $$;

-- Remove an account completely (login + profile). Admins only.
create or replace function public.admin_delete_user(p_user_id uuid)
returns void language plpgsql security definer set search_path = public, auth as $$
begin
  if not public.is_admin() then
    raise exception 'NOT_ALLOWED' using errcode = '42501';
  end if;
  if p_user_id = auth.uid() then
    raise exception 'CANNOT_DELETE_SELF';
  end if;
  if exists (select 1 from public.profiles where id = p_user_id and is_superadmin) then
    raise exception 'SUPERADMIN_PROTECTED';
  end if;
  delete from auth.users where id = p_user_id;
  delete from public.profiles where id = p_user_id;
end $$;

-- Send an announcement to a group of users. Admins only.
create or replace function public.admin_broadcast(
  p_title text, p_message text, p_audience text default 'all', p_department_id int8 default null
)
returns integer language plpgsql security definer set search_path = public as $$
declare
  sent integer;
begin
  if not public.is_admin() then
    raise exception 'NOT_ALLOWED' using errcode = '42501';
  end if;
  if coalesce(trim(p_title), '') = '' or coalesce(trim(p_message), '') = '' then
    raise exception 'EMPTY_MESSAGE';
  end if;

  insert into public.notifications (user_id, title, message, type, data)
  select p.id, trim(p_title), trim(p_message), 'announcement',
         jsonb_build_object('audience', p_audience)
    from public.profiles p
   where coalesce(p.is_active, true)
     and p.role <> 'pending_lecturer'
     and (p_audience = 'all'
          or (p_audience = 'students' and p.role = 'student')
          or (p_audience = 'staff' and p.role in ('staff', 'admin'))
          or (p_audience = 'department' and p.department_id = p_department_id));
  get diagnostics sent = row_count;
  return sent;
end $$;

-- Everything the admin dashboard needs, in one call.
create or replace function public.admin_stats()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  result jsonb;
begin
  if not public.is_admin() then
    raise exception 'NOT_ALLOWED' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'users', (
      select jsonb_build_object(
        'total', count(*),
        'students', count(*) filter (where role = 'student'),
        'staff', count(*) filter (where role = 'staff'),
        'admins', count(*) filter (where role = 'admin'),
        'pending', count(*) filter (where role = 'pending_lecturer'),
        'inactive', count(*) filter (where not coalesce(is_active, true)))
      from public.profiles),
    'events', (
      select jsonb_build_object(
        'total', count(*),
        'published', count(*) filter (where status = 'published'),
        'draft', count(*) filter (where status = 'draft'),
        'cancelled', count(*) filter (where status = 'cancelled'),
        'upcoming', count(*) filter (where status = 'published' and start_date > now()),
        'past', count(*) filter (where end_date < now()))
      from public.events),
    'registrations', (
      select jsonb_build_object(
        'total', count(*),
        'checked_in', count(*) filter (where checked_in_at is not null),
        'last_7_days', count(*) filter (where created_at > now() - interval '7 days'))
      from public.registrations),
    'by_category', (
      select coalesce(jsonb_agg(x order by x.events desc, x.name), '[]'::jsonb)
        from (
          select c.id, c.name, c.slug, c.color, count(e.id) as events,
                 coalesce(sum(e.registration_count), 0) as registrations
            from public.categories c
            left join public.events e on e.category_id = c.id
           group by c.id
        ) x),
    'by_month', (
      select coalesce(jsonb_agg(x order by x.month), '[]'::jsonb)
        from (
          select to_char(date_trunc('month', r.created_at), 'YYYY-MM') as month,
                 count(*) as registrations
            from public.registrations r
           where r.created_at > date_trunc('month', now()) - interval '5 months'
           group by 1
        ) x),
    'top_events', (
      select coalesce(jsonb_agg(x), '[]'::jsonb)
        from (
          select e.id, e.title, e.start_date, e.registration_count, e.max_attendees, e.status
            from public.events e
           order by e.registration_count desc, e.start_date desc
           limit 5
        ) x)
  ) into result;
  return result;
end $$;


-- ----------------------------------------------------------------------------
-- 8. PERMISSIONS FOR THE WEB APP (rows are still filtered by the policies)
-- ----------------------------------------------------------------------------

grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to anon, authenticated;
grant insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on all functions in schema public to anon, authenticated;


-- ----------------------------------------------------------------------------
-- 9. FILE STORAGE — event banner images
-- ----------------------------------------------------------------------------

do $$
begin
  if to_regclass('storage.buckets') is null then
    return;
  end if;

  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('event-images', 'event-images', true, 5242880,
          array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
  on conflict (id) do nothing;

  execute 'drop policy if exists event_images_read on storage.objects';
  execute 'create policy event_images_read on storage.objects for select
             using (bucket_id = ''event-images'')';

  execute 'drop policy if exists event_images_upload on storage.objects';
  execute 'create policy event_images_upload on storage.objects for insert to authenticated
             with check (bucket_id = ''event-images'' and public.is_staff()
                         and (storage.foldername(name))[1] = (select auth.uid())::text)';

  execute 'drop policy if exists event_images_update on storage.objects';
  execute 'create policy event_images_update on storage.objects for update to authenticated
             using (bucket_id = ''event-images''
                    and ((storage.foldername(name))[1] = (select auth.uid())::text or public.is_admin()))';

  execute 'drop policy if exists event_images_delete on storage.objects';
  execute 'create policy event_images_delete on storage.objects for delete to authenticated
             using (bucket_id = ''event-images''
                    and ((storage.foldername(name))[1] = (select auth.uid())::text or public.is_admin()))';
exception when insufficient_privilege then
  -- Never block the rest of the upgrade over image storage.
  raise warning 'Event image storage was not set up: %', sqlerrm;
end $$;


-- ----------------------------------------------------------------------------
-- 10. LIVE NOTIFICATIONS (Supabase Realtime)
-- ----------------------------------------------------------------------------

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
        where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications'
     ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end $$;


-- ----------------------------------------------------------------------------
-- 11. REFERENCE DATA
-- ----------------------------------------------------------------------------

insert into public.departments (id, name, code, college) values
  -- College of Engineering and Technology
  (1,  'Agricultural and Biosystems Engineering', 'ABE', 'College of Engineering and Technology'),
  (2,  'Chemical Engineering', 'CHE', 'College of Engineering and Technology'),
  (3,  'Civil and Construction Engineering', 'CVE', 'College of Engineering and Technology'),
  (4,  'Computer Engineering', 'CPE', 'College of Engineering and Technology'),
  (5,  'Electrical/Electronics Engineering', 'EEE', 'College of Engineering and Technology'),
  (6,  'Mechanical Engineering', 'MEE', 'College of Engineering and Technology'),
  (7,  'Mechatronics Engineering', 'MCE', 'College of Engineering and Technology'),
  (8,  'Biotechnology and Food Technology', 'BFT', 'College of Engineering and Technology'),
  -- College of Basic Sciences
  (9,  'Botany', 'BOT', 'College of Basic Sciences'),
  (10, 'Chemistry / Industrial Chemistry', 'CHM', 'College of Basic Sciences'),
  (11, 'Computer Science', 'CSC', 'College of Basic Sciences'),
  (12, 'Mathematics / Industrial Mathematics', 'MTH', 'College of Basic Sciences'),
  (13, 'Microbiology', 'MCB', 'College of Basic Sciences'),
  (14, 'Physics with Electronics', 'PHY', 'College of Basic Sciences'),
  (15, 'Statistics', 'STA', 'College of Basic Sciences'),
  (16, 'Zoology', 'ZOO', 'College of Basic Sciences'),
  -- College of Applied Social Sciences
  (17, 'Accounting', 'ACC', 'College of Applied Social Sciences'),
  (18, 'Actuarial Science', 'ACS', 'College of Applied Social Sciences'),
  (19, 'Banking and Finance', 'BFN', 'College of Applied Social Sciences'),
  (20, 'Business Administration', 'BUS', 'College of Applied Social Sciences'),
  (21, 'Economics', 'ECO', 'College of Applied Social Sciences'),
  (22, 'Insurance', 'INS', 'College of Applied Social Sciences'),
  (23, 'Marketing', 'MKT', 'College of Applied Social Sciences'),
  (24, 'Mass Communication', 'MAC', 'College of Applied Social Sciences'),
  (25, 'Office and Information Technology', 'OIT', 'College of Applied Social Sciences'),
  (26, 'Tourism and Hospitality Management', 'THM', 'College of Applied Social Sciences'),
  -- College of Environmental Design and Technology
  (27, 'Architecture', 'ARC', 'College of Environmental Design and Technology'),
  (28, 'Art and Industrial Design', 'AID', 'College of Environmental Design and Technology'),
  (29, 'Building Technology', 'BLD', 'College of Environmental Design and Technology'),
  (30, 'Estate Management and Valuation', 'EMV', 'College of Environmental Design and Technology'),
  (31, 'Quantity Surveying', 'QSV', 'College of Environmental Design and Technology'),
  (32, 'Urban and Regional Planning', 'URP', 'College of Environmental Design and Technology'),
  -- College of Agriculture
  (33, 'Agricultural Economics and Farm Management', 'AEM', 'College of Agriculture'),
  (34, 'Agricultural Extension and Rural Development', 'AER', 'College of Agriculture'),
  (35, 'Animal Breeding and Genetics', 'ABG', 'College of Agriculture'),
  (36, 'Animal Production', 'ANP', 'College of Agriculture'),
  (37, 'Aquaculture and Fisheries Management', 'AFM', 'College of Agriculture'),
  (38, 'Crop Production', 'CRP', 'College of Agriculture'),
  (39, 'Horticulture and Landscape Management', 'HLM', 'College of Agriculture')
on conflict do nothing;

select setval('public.departments_id_seq', greatest((select max(id) from public.departments), 39), true);

-- The first version of the app had five categories without a slug. Match them
-- to the standard list below so nothing is listed twice (events keep them).
with standard (old_name, slug, name, color, icon, sort_order) as (
  values ('academic',       'academic',     'Academic & Lectures',     '#01499d', 'bi-mortarboard',  10),
         ('technology',     'technology',   'Technology & Innovation', '#4338ca', 'bi-cpu',          50),
         ('arts & culture', 'cultural',     'Culture & Arts',          '#be123c', 'bi-palette',      70),
         ('sports',         'sports',       'Sports & Fitness',        '#15803d', 'bi-trophy',       80),
         ('social',         'student-life', 'Student Union & Social',  '#c2410c', 'bi-balloon',     120)
), matched as (
  select distinct on (s.slug) c.id, s.slug, s.name, s.color, s.icon, s.sort_order
    from public.categories c
    join standard s on lower(trim(c.name)) = s.old_name
   where c.slug is null
     and not exists (select 1 from public.categories x where x.slug = s.slug)
   order by s.slug, c.created_at, c.id
)
update public.categories c
   set slug = m.slug, name = m.name, color = m.color, icon = m.icon, sort_order = m.sort_order
  from matched m
 where c.id = m.id;

insert into public.categories (slug, name, color, icon, sort_order) values
  ('academic',     'Academic & Lectures',          '#01499d', 'bi-mortarboard',        10),
  ('seminar',      'Seminars & Workshops',         '#0f766e', 'bi-easel2',             20),
  ('conference',   'Conferences & Symposia',       '#1d4ed8', 'bi-people',             30),
  ('ceremony',     'Ceremonies & Convocation',     '#9a6b00', 'bi-award',              40),
  ('technology',   'Technology & Innovation',      '#4338ca', 'bi-cpu',                50),
  ('career',       'Career & Entrepreneurship',    '#b45309', 'bi-briefcase',          60),
  ('cultural',     'Culture & Arts',               '#be123c', 'bi-palette',            70),
  ('sports',       'Sports & Fitness',             '#15803d', 'bi-trophy',             80),
  ('religious',    'Faith & Fellowship',           '#6d28d9', 'bi-heart',              90),
  ('health',       'Health & Wellness',            '#0e7490', 'bi-heart-pulse',       100),
  ('community',    'Community Service',            '#4d7c0f', 'bi-hand-thumbs-up',    110),
  ('student-life', 'Student Union & Social',       '#c2410c', 'bi-balloon',           120)
on conflict (slug) do nothing;

-- Starter venues. Rename or add your real halls in Admin → Settings.
insert into public.venues (name, location) values
  ('Main Auditorium',               'Main Campus, Ikorodu'),
  ('Multipurpose Hall',             'Main Campus, Ikorodu'),
  ('University Library Hall',       'University Library'),
  ('ICT Centre',                    'ICT Building'),
  ('Engineering Lecture Theatre',   'College of Engineering and Technology'),
  ('Sciences Lecture Theatre',      'College of Basic Sciences'),
  ('Senate Chamber',                'Senate Building'),
  ('Students'' Union Building',     'Main Campus, Ikorodu'),
  ('Sports Complex',                'Main Campus, Ikorodu')
on conflict (name) do nothing;


-- ----------------------------------------------------------------------------
-- 12. BACK-FILL OLDER DATA
-- ----------------------------------------------------------------------------

-- Logins from the first version of the app that have no profile row (a
-- sign-up that failed, or a user the old admin page removed). Each gets a
-- switched-off student profile, so an administrator sees it under Users and
-- decides: switch it on, or delete it.
insert into public.profiles (id, email, full_name, role, preferred_language, is_active, created_at)
select u.id,
       u.email,
       coalesce(nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''), split_part(u.email, '@', 1)),
       'student',
       'en',
       false,
       coalesce(u.created_at, now())
  from auth.users u
 where u.email is not null
   and not exists (select 1 from public.profiles p where p.id = u.id)
on conflict do nothing;

do $$
declare
  ev record;
begin
  perform set_config('campus.internal_update', 'on', true);
  update public.events e
     set organizer_name = p.full_name
    from public.profiles p
   where p.id = e.created_by
     and e.organizer_name is null;
  perform set_config('campus.internal_update', 'off', true);

  for ev in select id from public.events loop
    perform public.refresh_registration_count(ev.id);
  end loop;
end $$;

notify pgrst, 'reload schema';

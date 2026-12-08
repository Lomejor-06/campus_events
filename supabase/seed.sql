-- ============================================================================
--  LOCAL DEMO DATA — only used by the local database (`npx supabase start`
--  or `npx supabase db reset`). Never run this on the live project.
--
--  Demo accounts (all use the password:  Campus@2026)
--    admin@lasustech.test        Super administrator
--    f.adesina@lasustech.test    Lecturer — Computer Science
--    c.obi@lasustech.test        Lecturer — Computer Engineering
--    a.bello@lasustech.test      Lecturer awaiting approval (cannot log in yet)
--    student@lasustech.test      Student — Computer Science
--    c.eze@lasustech.test        Student — Mass Communication
--    m.abdullahi@lasustech.test  Student — Computer Engineering
--    b.okafor@lasustech.test     Student — Accounting
--  All names are fictional.
-- ============================================================================

-- Local date/time helper: day offset from today + a time, in Lagos time.
create or replace function public._seed_at(day_offset int, t time)
returns timestamptz language sql as $$
  select ((date_trunc('day', now() at time zone 'Africa/Lagos') + make_interval(days => day_offset)) + t)
         at time zone 'Africa/Lagos';
$$;

-- ---------------------------------------------------------------- accounts
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change,
  email_change_token_current, phone_change, phone_change_token, reauthentication_token
)
select '00000000-0000-0000-0000-000000000000', u.id::uuid, 'authenticated', 'authenticated', u.email,
       extensions.crypt('Campus@2026', extensions.gen_salt('bf')), now(),
       '{"provider":"email","providers":["email"]}'::jsonb, u.meta::jsonb,
       now() - make_interval(days => u.age_days), now(),
       '', '', '', '', '', '', '', ''
  from (values
    ('11111111-1111-4111-8111-111111111111', 'admin@lasustech.test',
     '{"full_name":"Portal Administrator","preferred_language":"en"}', 120),
    ('22222222-2222-4222-8222-222222222201', 'f.adesina@lasustech.test',
     '{"full_name":"Dr. Funmilayo Adesina","role":"pending_lecturer","staff_id":"LST/STF/0142","department_id":"11","phone":"+234 803 000 0142","preferred_language":"yo"}', 90),
    ('22222222-2222-4222-8222-222222222202', 'c.obi@lasustech.test',
     '{"full_name":"Engr. Chukwuemeka Obi","role":"pending_lecturer","staff_id":"LST/STF/0219","department_id":"4","preferred_language":"ig"}', 80),
    ('33333333-3333-4333-8333-333333333301', 'student@lasustech.test',
     '{"full_name":"Tolulope Adeyemi","matric_number":"CSC/2022/045","department_id":"11","phone":"+234 812 000 0045","preferred_language":"en"}', 60),
    ('33333333-3333-4333-8333-333333333302', 'c.eze@lasustech.test',
     '{"full_name":"Chiamaka Eze","matric_number":"MAC/2023/017","department_id":"24","preferred_language":"ig"}', 45),
    ('33333333-3333-4333-8333-333333333303', 'm.abdullahi@lasustech.test',
     '{"full_name":"Musa Abdullahi","matric_number":"CPE/2021/112","department_id":"4","preferred_language":"ha"}', 40),
    ('33333333-3333-4333-8333-333333333304', 'b.okafor@lasustech.test',
     '{"full_name":"Blessing Okafor","matric_number":"ACC/2022/078","department_id":"17","preferred_language":"pcm"}', 30)
  ) as u(id, email, meta, age_days);

-- Promote the administrator and approve the two lecturers.
update public.profiles set role = 'admin', is_active = true, is_superadmin = true
 where email = 'admin@lasustech.test';
update public.profiles set role = 'staff', is_active = true
 where email in ('f.adesina@lasustech.test', 'c.obi@lasustech.test');

-- A lecturer who is still waiting for approval (admins get a notification).
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change,
  email_change_token_current, phone_change, phone_change_token, reauthentication_token
) values (
  '00000000-0000-0000-0000-000000000000', '22222222-2222-4222-8222-222222222203', 'authenticated',
  'authenticated', 'a.bello@lasustech.test', extensions.crypt('Campus@2026', extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{"full_name":"Mr. Abdullahi Bello","role":"pending_lecturer","staff_id":"LST/STF/0307","department_id":"24","preferred_language":"ha"}'::jsonb,
  now() - interval '1 day', now(), '', '', '', '', '', '', '', ''
);

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id, u.id::text,
       jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
       'email', now(), u.created_at, now()
  from auth.users u
 where u.email like '%@lasustech.test';

-- ------------------------------------------------------------------ events
insert into public.events (
  id, title, description, start_date, end_date, venue, venue_id, max_attendees, status, image_url,
  category_id, department_id, audience, created_by, registration_deadline
)
select e.id::uuid, e.title, e.description,
       public._seed_at(e.day_offset, e.starts::time),
       public._seed_at(e.day_offset, e.ends::time),
       e.venue_name,
       (select v.id from public.venues v where v.name = e.venue_name),
       e.max_attendees, e.status, e.image_url,
       (select c.id from public.categories c where c.slug = e.category),
       e.department_id, e.audience, e.created_by::uuid, null
  from (values
    ('e0000000-0000-4000-8000-000000000001', 'Matriculation Ceremony for New Students',
     E'The University formally welcomes the new set of students into the LASUSTECH community.\n\nThe ceremony includes the matriculation oath, an address by the Vice-Chancellor and a briefing on academic regulations. Parents and guardians are welcome. Please arrive 45 minutes early for seating.',
     6, '10:00', '14:00', 'Main Auditorium', null, 1500, 'published', null, 'ceremony', null, 'everyone', '11111111-1111-4111-8111-111111111111'),
    ('e0000000-0000-4000-8000-000000000002', 'AI & Machine Learning Bootcamp',
     E'A full-day, hands-on introduction to artificial intelligence for beginners.\n\nYou will train your first machine-learning model with Python, learn how large language models work and see real projects built by LASUSTECH students. Bring a laptop with Python installed. Certificates will be issued to everyone who completes the exercises.',
     3, '09:00', '16:00', 'ICT Centre', null, 60, 'published', null, 'technology', 11, 'everyone', '22222222-2222-4222-8222-222222222201'),
    ('e0000000-0000-4000-8000-000000000003', 'Final Year Project Defence Workshop',
     E'How to prepare and present your final year project with confidence.\n\nTopics: structuring chapters one to five, preparing slides, answering panel questions and common mistakes to avoid. This workshop is for final year Computer Science students.',
     9, '11:00', '13:00', 'Sciences Lecture Theatre', null, 120, 'published', null, 'academic', 11, 'department', '22222222-2222-4222-8222-222222222201'),
    ('e0000000-0000-4000-8000-000000000004', 'Cultural Day: Celebrating Nigeria''s Heritage',
     E'Music, dance, food and fashion from every corner of Nigeria.\n\nStudent associations will showcase traditional attire, drumming, poetry and dishes from Yoruba, Igbo, Hausa, Edo, Tiv, Efik and many more cultures. Come dressed in your traditional outfit — prizes for the best-dressed students!',
     14, '12:00', '18:00', 'Multipurpose Hall', null, 0, 'published', '/images/events/cultural-day.webp', 'cultural', null, 'everyone', '11111111-1111-4111-8111-111111111111'),
    ('e0000000-0000-4000-8000-000000000005', 'Startup Pitch Night: Lagos Founders',
     E'Student founders pitch their ideas to a panel of Lagos investors and entrepreneurs.\n\nTeams have five minutes to pitch and three minutes for questions. The best three teams win mentorship and seed funding support. Everyone is welcome to watch and network.',
     18, '17:00', '20:00', 'Students'' Union Building', null, 150, 'published', null, 'career', null, 'everyone', '22222222-2222-4222-8222-222222222202'),
    ('e0000000-0000-4000-8000-000000000006', 'Inter-College Football Final',
     E'The final match of this season''s inter-college football tournament: College of Engineering and Technology versus College of Applied Social Sciences.\n\nCome and support your college!',
     21, '16:00', '18:00', 'Sports Complex', null, 0, 'published', null, 'sports', null, 'everyone', '11111111-1111-4111-8111-111111111111'),
    ('e0000000-0000-4000-8000-000000000007', 'Renewable Energy Systems Seminar',
     E'Solar, wind and battery storage for Nigerian homes and industries.\n\nGuest engineers will share real installation case studies from Lagos and explain career paths in the renewable energy sector.',
     11, '10:00', '12:30', 'Engineering Lecture Theatre', null, 200, 'published', null, 'seminar', 4, 'everyone', '22222222-2222-4222-8222-222222222202'),
    ('e0000000-0000-4000-8000-000000000008', 'Health Awareness Week: Free Screening',
     E'Free blood pressure, blood sugar and eye screening for students and staff.\n\nHealth workers will also give short talks on mental health, nutrition and staying healthy during exams.',
     5, '09:00', '15:00', 'University Health Centre', 'none', 0, 'published', null, 'health', null, 'everyone', '11111111-1111-4111-8111-111111111111'),
    ('e0000000-0000-4000-8000-000000000009', 'Inaugural Lecture: Engineering Lagos''s Future',
     E'An inaugural lecture on how engineering and technology can solve Lagos''s housing, transport and flooding challenges.\n\nAll staff and students are invited. A reception follows the lecture.',
     25, '14:00', '16:00', 'Senate Chamber', null, 300, 'published', null, 'conference', null, 'everyone', '11111111-1111-4111-8111-111111111111'),
    ('e0000000-0000-4000-8000-000000000010', 'Campus Clean-Up & Tree Planting',
     E'Join volunteers to clean up the campus and plant 200 trees around the hostels and lecture halls.\n\nGloves, tools and refreshments will be provided. Wear comfortable clothes.',
     8, '07:30', '10:30', 'Main Gate Assembly Point', 'none', 80, 'published', null, 'community', null, 'everyone', '22222222-2222-4222-8222-222222222202'),
    ('e0000000-0000-4000-8000-000000000011', 'Interfaith Peace Dialogue',
     E'Student fellowships and Muslim student associations come together to discuss peace, respect and unity on campus.',
     4, '15:00', '17:00', 'Senate Chamber', null, 200, 'published', null, 'religious', null, 'everyone', '11111111-1111-4111-8111-111111111111'),
    ('e0000000-0000-4000-8000-000000000012', 'Data Science Hands-on Lab (Limited Seats)',
     E'A small-group lab session on cleaning and visualising real Nigerian datasets with Python and pandas. Seats are limited to keep the session practical.',
     7, '13:00', '16:00', 'ICT Centre', null, 3, 'published', null, 'technology', 11, 'everyone', '22222222-2222-4222-8222-222222222201'),
    ('e0000000-0000-4000-8000-000000000013', 'Cybersecurity Awareness Talk',
     E'How to protect your accounts, phone and money from scams, phishing and hackers.',
     -10, '10:00', '12:00', 'ICT Centre', null, 100, 'published', null, 'technology', 11, 'everyone', '22222222-2222-4222-8222-222222222201'),
    ('e0000000-0000-4000-8000-000000000014', 'Freshers'' Orientation Week Opening',
     E'Opening session of orientation week for new students: campus tour, student services and meet-the-dean sessions.',
     -30, '09:00', '13:00', 'Main Auditorium', null, 0, 'published', null, 'student-life', null, 'everyone', '11111111-1111-4111-8111-111111111111'),
    ('e0000000-0000-4000-8000-000000000015', 'Departmental Dinner & Awards',
     E'An evening of dinner and awards for outstanding students and staff of the department.',
     12, '18:00', '22:00', 'Multipurpose Hall', null, 250, 'cancelled', null, 'student-life', 11, 'department', '22222222-2222-4222-8222-222222222201'),
    ('e0000000-0000-4000-8000-000000000016', 'Research Methods Masterclass',
     E'Draft: a masterclass on research design, data collection and academic writing for postgraduate students.',
     30, '10:00', '13:00', 'Sciences Lecture Theatre', null, 80, 'draft', null, 'academic', 11, 'everyone', '22222222-2222-4222-8222-222222222201')
  ) as e(id, title, description, day_offset, starts, ends, venue_name, venue_kind, max_attendees, status,
         image_url, category, department_id, audience, created_by)
 order by e.day_offset;

-- ----------------------------------------------------------- registrations
insert into public.registrations (event_id, user_id, created_at)
select r.event_id::uuid, r.user_id::uuid, now() - make_interval(days => r.days_ago)
  from (values
    ('e0000000-0000-4000-8000-000000000002', '33333333-3333-4333-8333-333333333301', 2),
    ('e0000000-0000-4000-8000-000000000002', '33333333-3333-4333-8333-333333333303', 1),
    ('e0000000-0000-4000-8000-000000000003', '33333333-3333-4333-8333-333333333301', 1),
    ('e0000000-0000-4000-8000-000000000004', '33333333-3333-4333-8333-333333333301', 3),
    ('e0000000-0000-4000-8000-000000000004', '33333333-3333-4333-8333-333333333302', 4),
    ('e0000000-0000-4000-8000-000000000004', '33333333-3333-4333-8333-333333333304', 2),
    ('e0000000-0000-4000-8000-000000000005', '33333333-3333-4333-8333-333333333304', 1),
    ('e0000000-0000-4000-8000-000000000007', '33333333-3333-4333-8333-333333333303', 2),
    ('e0000000-0000-4000-8000-000000000012', '33333333-3333-4333-8333-333333333302', 5),
    ('e0000000-0000-4000-8000-000000000012', '33333333-3333-4333-8333-333333333303', 4),
    ('e0000000-0000-4000-8000-000000000012', '33333333-3333-4333-8333-333333333304', 3),
    ('e0000000-0000-4000-8000-000000000013', '33333333-3333-4333-8333-333333333301', 15),
    ('e0000000-0000-4000-8000-000000000013', '33333333-3333-4333-8333-333333333302', 14),
    ('e0000000-0000-4000-8000-000000000013', '33333333-3333-4333-8333-333333333303', 13),
    ('e0000000-0000-4000-8000-000000000014', '33333333-3333-4333-8333-333333333301', 35),
    ('e0000000-0000-4000-8000-000000000014', '33333333-3333-4333-8333-333333333302', 34),
    ('e0000000-0000-4000-8000-000000000014', '33333333-3333-4333-8333-333333333304', 33),
    ('e0000000-0000-4000-8000-000000000015', '33333333-3333-4333-8333-333333333301', 6)
  ) as r(event_id, user_id, days_ago);

-- Past events: most attendees were checked in at the door.
update public.registrations
   set checked_in_at = (select e.start_date + interval '20 minutes' from public.events e where e.id = registrations.event_id)
 where event_id in ('e0000000-0000-4000-8000-000000000013', 'e0000000-0000-4000-8000-000000000014')
   and user_id <> '33333333-3333-4333-8333-333333333302';

insert into public.saved_events (user_id, event_id) values
  ('33333333-3333-4333-8333-333333333301', 'e0000000-0000-4000-8000-000000000005'),
  ('33333333-3333-4333-8333-333333333301', 'e0000000-0000-4000-8000-000000000009');

-- ----------------------------------------------------------- notifications
-- Older "new event" notices created while seeding are marked as read…
update public.notifications set read = true, created_at = now() - interval '3 days';

-- …and a few fresh ones are left unread for the demo.
insert into public.notifications (user_id, title, message, event_id, type, data, read, created_at)
values
  ('33333333-3333-4333-8333-333333333301', 'Welcome to LASUSTECH Events',
   'Browse campus events, register in one click and keep your tickets on your phone.',
   null, 'announcement', '{"audience":"all"}', false, now() - interval '2 hours'),
  ('33333333-3333-4333-8333-333333333301', 'Registration confirmed',
   'You are registered for "AI & Machine Learning Bootcamp".',
   'e0000000-0000-4000-8000-000000000002', 'registration_confirmed',
   jsonb_build_object('event_title', 'AI & Machine Learning Bootcamp',
                      'ticket_code', (select ticket_code from public.registrations
                                       where event_id = 'e0000000-0000-4000-8000-000000000002'
                                         and user_id = '33333333-3333-4333-8333-333333333301')),
   false, now() - interval '1 day'),
  ('33333333-3333-4333-8333-333333333301', 'Event cancelled: Departmental Dinner & Awards',
   '"Departmental Dinner & Awards" has been cancelled by the organiser.',
   'e0000000-0000-4000-8000-000000000015', 'event_cancelled',
   '{"event_title":"Departmental Dinner & Awards"}', false, now() - interval '5 hours');

drop function public._seed_at(int, time);

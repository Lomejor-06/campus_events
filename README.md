# LASUSTECH Campus Events

A multilingual campus event management system for **Lagos State University of Science and Technology (LASUSTECH)**, Ikorodu.
Students find events, register and get a QR ticket. Lecturers publish events and check people in at the door. Administrators approve lecturers, send announcements and keep the reference data in order.

The whole interface is available in **English and 18 Nigerian languages**: Naijá (Nigerian Pidgin), Yorùbá, Igbo and Hausa, plus Ẹ̀dó, Efịk, Fulfulde, Gungbe (Egun), Ibibio, Igala, Izon (Ijaw), Jju, Kanuri, Nupe, Obolo, Tiv, Tyap and Urhobo.

Live site: <https://multilingual-campus-events-management.vercel.app>

> Built as a final-year project for the B.Sc. in Computer Science at LASUSTECH.

---

## What it does

| Who | What they can do |
| --- | --- |
| **Visitors** | Browse and search events, filter by category, department and date, view the calendar, read event details. |
| **Students** | Register (the database checks capacity, deadline and department-only events), cancel, keep QR tickets, save events, get notifications, add events to Google Calendar or download an `.ics` file. |
| **Lecturers / staff** | Sign up and wait for approval. Create, edit, publish, cancel or delete events, with a live check that the venue is free. See attendees, check people in by ticket code or QR scan, export the list to CSV. |
| **Administrators** | Dashboard with live figures and charts, approve or reject lecturers, change roles, deactivate or delete accounts, see every event, send announcements to everyone, students, staff or one department, and manage categories, venues and departments. |

Other details:

- Times are always shown in Lagos time (WAT), and dates use the month and day names of the chosen language.
- Each user's language choice is saved to their profile and follows them to any device.
- Notifications arrive live (Supabase Realtime).
- The design uses the official LASUSTECH colours (royal blue, navy and gold) and works on phones.

## Built with

- **Front end:** React 19, TypeScript, Vite 7, Bootstrap 5 (Sass), Bootstrap Icons, React Router 7, FullCalendar 6, i18next
- **Back end:** Supabase (PostgreSQL, Auth, Storage, Realtime)
- **Hosting:** Vercel

---

## Run it on your computer

You need:

- **Node.js 22.18 or newer**
- **Docker Desktop**, running, for the local database

Then, in PowerShell from the project folder:

```powershell
npm install
npm run db:start
Copy-Item .env.example .env.local
npm run db:status
```

Open `.env.local` and paste in the `API_URL` and `ANON_KEY` values that `npm run db:status` printed. Then start the app:

```powershell
npm run dev
```

The app opens at <http://localhost:5173>.

The first `npm run db:start` downloads the Supabase containers, so it takes a few minutes. It also creates all the tables and loads demo data from `supabase/seed.sql`.

**Demo accounts:** the list of test logins (an admin, lecturers and students) is at the top of [`supabase/seed.sql`](supabase/seed.sql). They exist only in the local database.

### Local addresses

| What | Address |
| --- | --- |
| The app | <http://localhost:5173> |
| Supabase Studio (view and edit the data) | <http://127.0.0.1:55423> |
| Mailpit (catches every email the app sends, such as password resets) | <http://127.0.0.1:55424> |

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the app with live reload |
| `npm run build` | Type-check and build for production into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Check the code with ESLint |
| `npm run check:i18n` | Check every translation against English |
| `npm run db:start` | Start the local database (Docker) |
| `npm run db:stop` | Stop the local database |
| `npm run db:reset` | Wipe the local database and rebuild it from the migration and demo data |
| `npm run db:status` | Show the local addresses and keys |

---

## Put it online (Supabase + Vercel)

1. **Database.** In the [Supabase dashboard](https://supabase.com/dashboard), open your project, go to **SQL Editor**, paste the whole of
   [`supabase/migrations/20261205000000_campus_events_schema.sql`](supabase/migrations/20261205000000_campus_events_schema.sql) and click **Run**.
   It works on an empty project and also upgrades a project that has the older schema, without losing data. Running it twice does no harm.
   Do this **before** deploying the new front end, because the new pages need the new tables and functions.
   Never run `supabase/seed.sql` on the live project.
2. **Login links.** In **Authentication → URL Configuration**, set **Site URL** to your live address (for example `https://multilingual-campus-events-management.vercel.app`) and add `https://multilingual-campus-events-management.vercel.app/**` to **Redirect URLs**. Password-reset and confirmation emails use these.
3. **Vercel.** In the Vercel project, go to **Settings → Environment Variables** and add `VITE_SUPABASE_URL` (the project URL) and `VITE_SUPABASE_ANON_KEY` (the anon or publishable key). Both are shown by the **Connect** button at the top of the Supabase dashboard. You can also add `VITE_CONTACT_EMAIL` and `VITE_CONTACT_PHONE`. Then redeploy.
4. **First administrator.** Register on the live site, then run this in the Supabase SQL Editor with your own email:

   ```sql
   update public.profiles
      set role = 'admin', is_superadmin = true
    where email = 'you@example.com';
   ```

   The super-admin account cannot be demoted, deactivated or deleted from inside the app.

---

## How it is built

```
src/
  components/   layout (header, footer, language switcher), event cards and tables, auth guards, UI (modal, dropdown, states)
  contexts/     signed-in user, live notifications, toast messages
  i18n/         i18next setup, the list of languages, date formatting, and one file per language in locales/
  lib/          Supabase client, Lagos-time helpers, error messages, CSV and .ics export, small hooks
  pages/        public pages, auth/, account/ (tickets, saved, notifications, profile), organiser/, admin/
  services/     every database call, grouped by topic
  styles/       theme.scss: the LASUSTECH design system on top of Bootstrap
supabase/
  migrations/   the complete database schema (tables, security rules, functions, triggers)
  seed.sql      demo data for the local database only
scripts/
  check-translations.mjs
```

**Security lives in the database, not just the screen.** Every table has row-level security, so each request is checked on the server whoever sends it:

- People cannot promote themselves or change their own account status.
- Registration is accepted only if the event is published, not full, before its deadline, and open to the student's department. The registration count is kept by the database.
- Only the organiser or an administrator can see an event's attendees or check people in.
- A venue cannot be double-booked by two published events.
- Drafts are visible only to their organiser and administrators.
- Notifications are created by database triggers and secure functions, not by the browser.

**Roles:** `student`, `pending_lecturer` (waiting for approval), `staff` (approved lecturer or staff) and `admin`.

## Translations

Each language is one file in [`src/i18n/locales/`](src/i18n/locales/). `en.ts` is the master, and every other file must have exactly the same keys; TypeScript reports any key that is missing or extra.
Only English is part of the main download. Every other language is its own small file, fetched the first time someone picks it.
After editing a translation, run:

```powershell
npm run check:i18n
```

It checks that every `{{placeholder}}` matches English, that nothing is left empty, and that every file is in the language list.

To add a language:

1. Copy `en.ts` to a new file named with its language code (for example `idu.ts` for Idoma) and translate it.
2. Add the code to `LanguageCode` in `src/types/index.ts` and to the list in `src/i18n/languages.ts` (set `draft: true` until a native speaker has checked it).
3. Run `npm run check:i18n` and `npm run build`. The new file is picked up automatically.

The Yorùbá, Igbo, Hausa and Pidgin texts were written by the project team.
The other 14 languages are **drafts**, marked “Draft” in the app. They will contain mistakes until native speakers check them.

- **Fully translated:** Fulfulde, Kanuri, Nupe, Efịk, Ibibio and Gungbe.
- **Partly translated:** Igala, Tyap, Jju, Obolo, Tiv and Ẹ̀dó. Menus, buttons and short words are translated; longer text stays in English rather than being guessed.
- **Waiting for a translator:** Urhobo and Izon. They are listed so speakers can help, but almost all text is still in English.

The drafts were first translated with AI help. Where Wikipedia’s volunteer translators have already translated interface words into a language (Efịk, Fulfulde, Gungbe, Ibibio, Igala, Jju, Kanuri, Nupe, Obolo and Tyap), those words were used. To approve a language after checking, remove `draft: true` for it in `src/i18n/languages.ts`. Corrections from native speakers are welcome.

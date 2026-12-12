// Shapes of the rows the app reads from the database.
// Source of truth: supabase/migrations/20261205000000_campus_events_schema.sql

export type Role = 'student' | 'pending_lecturer' | 'staff' | 'admin';
export type EventStatus = 'draft' | 'published' | 'cancelled' | 'completed';
export type Audience = 'everyone' | 'department';
/** Codes follow ISO 639 (two letters where one exists, otherwise three). */
export type LanguageCode =
  | 'en' | 'pcm' | 'yo' | 'ig' | 'ha'
  | 'ann' | 'bin' | 'efi' | 'ff' | 'guw' | 'ibb' | 'igl' | 'ijc' | 'kaj' | 'kcg' | 'knc' | 'nup' | 'tiv' | 'urh';

export interface Department {
  id: number;
  name: string;
  code: string;
  college: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string | null;
  color: string | null;
  icon: string | null;
  sort_order: number | null;
}

export interface Venue {
  id: string;
  name: string;
  location: string | null;
  capacity: number;
  is_active: boolean;
}

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  role: Role;
  matric_number: string | null;
  staff_id: string | null;
  phone: string | null;
  department_id: number | null;
  preferred_language: string | null;
  is_active: boolean | null;
  is_superadmin: boolean | null;
  created_at: string;
  updated_at: string | null;
  department?: Pick<Department, 'id' | 'name' | 'code' | 'college'> | null;
}

export interface CampusEvent {
  id: string;
  title: string;
  description: string | null;
  start_date: string;
  end_date: string;
  venue: string | null;
  venue_id: string | null;
  max_attendees: number | null;
  status: EventStatus;
  image_url: string | null;
  category_id: string | null;
  created_by: string | null;
  registration_count: number | null;
  created_at: string;
  updated_at: string | null;
  department_id: number | null;
  registration_deadline: string | null;
  registration_open: boolean;
  audience: Audience;
  organizer_name: string | null;
  category?: Pick<Category, 'id' | 'name' | 'slug' | 'color' | 'icon'> | null;
  department?: Pick<Department, 'id' | 'name' | 'code'> | null;
  venue_info?: Pick<Venue, 'id' | 'name' | 'location' | 'capacity'> | null;
}

export interface Registration {
  id: string;
  event_id: string;
  user_id: string;
  created_at: string;
  ticket_code: string | null;
  checked_in_at: string | null;
  checked_in_by: string | null;
  event?: CampusEvent | null;
  profile?: (Pick<Profile, 'id' | 'full_name' | 'email' | 'matric_number' | 'staff_id' | 'phone' | 'role'> & {
    department?: Pick<Department, 'name' | 'code'> | null;
  }) | null;
}

export interface SavedEvent {
  id: string;
  user_id: string;
  event_id: string;
  created_at: string;
  event?: CampusEvent | null;
}

export type NotificationType =
  | 'general'
  | 'announcement'
  | 'event_published'
  | 'event_cancelled'
  | 'event_updated'
  | 'registration_confirmed'
  | 'lecturer_pending'
  | 'lecturer_approved';

export interface AppNotification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  event_id: string | null;
  read: boolean;
  created_at: string;
  type: NotificationType | string;
  data: Record<string, unknown>;
}

export interface CheckInResult {
  registration_id: string;
  full_name: string | null;
  ticket_code: string;
  checked_in_at: string;
  already_checked_in: boolean;
}

export interface VenueConflict {
  id: string;
  title: string;
  start_date: string;
  end_date: string;
  organizer_name: string | null;
}

export interface AdminStats {
  users: { total: number; students: number; staff: number; admins: number; pending: number; inactive: number };
  events: { total: number; published: number; draft: number; cancelled: number; upcoming: number; past: number };
  registrations: { total: number; checked_in: number; last_7_days: number };
  by_category: { id: string; name: string; slug: string | null; color: string | null; events: number; registrations: number }[];
  by_month: { month: string; registrations: number }[];
  top_events: { id: string; title: string; start_date: string; registration_count: number; max_attendees: number | null; status: EventStatus }[];
}

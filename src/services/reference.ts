import { supabase } from '../lib/supabase';
import type { Category, Department, Venue } from '../types';

// Departments, categories and venues rarely change, so they are loaded once
// per visit and shared by every page.
let departments: Promise<Department[]> | null = null;
let categories: Promise<Category[]> | null = null;
let venues: Promise<Venue[]> | null = null;

export function getDepartments(): Promise<Department[]> {
  departments ??= (async () => {
    const { data, error } = await supabase.from('departments').select('id, name, code, college').order('college').order('name');
    if (error) {
      departments = null;
      throw error;
    }
    return data as Department[];
  })();
  return departments;
}

export function getCategories(): Promise<Category[]> {
  categories ??= (async () => {
    const { data, error } = await supabase
      .from('categories')
      .select('id, name, slug, color, icon, sort_order')
      .order('sort_order', { ascending: true, nullsFirst: false })
      .order('name');
    if (error) {
      categories = null;
      throw error;
    }
    return data as Category[];
  })();
  return categories;
}

export function getVenues(): Promise<Venue[]> {
  venues ??= (async () => {
    const { data, error } = await supabase.from('venues').select('id, name, location, capacity, is_active').order('name');
    if (error) {
      venues = null;
      throw error;
    }
    return data as Venue[];
  })();
  return venues;
}

/** Call after an administrator edits reference data. */
export function invalidateReferenceData() {
  departments = null;
  categories = null;
  venues = null;
}

/** Departments grouped by college, for <optgroup> lists. */
export function groupByCollege(list: Department[]): [string, Department[]][] {
  const groups = new Map<string, Department[]>();
  for (const d of list) {
    const group = groups.get(d.college) ?? [];
    group.push(d);
    groups.set(d.college, group);
  }
  return [...groups.entries()];
}

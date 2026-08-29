import { JournalEntry, UserProfile, WeeklyReflectionSummary, GoalPlan } from '../types';
import { INITIAL_JOURNAL_ENTRIES, INITIAL_USER_PROFILE, INITIAL_WEEKLY_SUMMARY, INITIAL_GOAL_PLANS } from '../data/sampleEntries';

const STORAGE_KEYS = {
  ENTRIES: 'mindfulecho_entries_v1',
  USER: 'mindfulecho_user_v1',
  WEEKLY: 'mindfulecho_weekly_v1',
  GOALS: 'mindfulecho_goals_v1',
};

// Strict Undefined-Stripping (Zero-Crash Payload Hygiene)
export function stripUndefined<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj, (key, value) => {
    return value === undefined ? null : value;
  }));
}

export function loadUserEntries(userId: string = INITIAL_USER_PROFILE.uid): JournalEntry[] {
  try {
    const raw = localStorage.getItem(`${STORAGE_KEYS.ENTRIES}_${userId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (err) {
    console.error('Error loading entries from localStorage:', err);
  }
  // Initialize with rich sample entries
  saveUserEntries(userId, INITIAL_JOURNAL_ENTRIES);
  return INITIAL_JOURNAL_ENTRIES;
}

export const getStoredEntries = (userId?: string) => loadUserEntries(userId);

export function saveUserEntries(userId: string, entries: JournalEntry[]): void {
  try {
    const cleanPayload = stripUndefined(entries);
    localStorage.setItem(`${STORAGE_KEYS.ENTRIES}_${userId}`, JSON.stringify(cleanPayload));
  } catch (err) {
    console.error('Error saving entries to localStorage:', err);
  }
}

export const saveStoredEntries = (entries: JournalEntry[], userId: string = INITIAL_USER_PROFILE.uid) => saveUserEntries(userId, entries);

export function loadUserProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.USER);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (err) {
    console.error('Error loading user profile:', err);
  }
  saveUserProfile(INITIAL_USER_PROFILE);
  return INITIAL_USER_PROFILE;
}

export const getStoredUserProfile = () => loadUserProfile();

export function saveUserProfile(user: UserProfile): void {
  try {
    const cleanUser = stripUndefined(user);
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(cleanUser));
  } catch (err) {
    console.error('Error saving user profile:', err);
  }
}

export const saveStoredUserProfile = (user: UserProfile) => saveUserProfile(user);

export function loadWeeklySummary(userId: string = INITIAL_USER_PROFILE.uid): WeeklyReflectionSummary | null {
  try {
    const raw = localStorage.getItem(`${STORAGE_KEYS.WEEKLY}_${userId}`);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (err) {
    console.error('Error loading weekly summary:', err);
  }
  return INITIAL_WEEKLY_SUMMARY;
}

export const getStoredWeeklySummary = (userId?: string) => loadWeeklySummary(userId);

export function saveWeeklySummary(userId: string, summary: WeeklyReflectionSummary): void {
  try {
    const cleanSummary = stripUndefined(summary);
    localStorage.setItem(`${STORAGE_KEYS.WEEKLY}_${userId}`, JSON.stringify(cleanSummary));
  } catch (err) {
    console.error('Error saving weekly summary:', err);
  }
}

export const saveStoredWeeklySummary = (summary: WeeklyReflectionSummary, userId: string = INITIAL_USER_PROFILE.uid) => saveWeeklySummary(userId, summary);

export function loadUserGoals(userId: string = INITIAL_USER_PROFILE.uid): GoalPlan[] {
  try {
    const raw = localStorage.getItem(`${STORAGE_KEYS.GOALS}_${userId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (err) {
    console.error('Error loading goals from localStorage:', err);
  }
  saveUserGoals(userId, INITIAL_GOAL_PLANS);
  return INITIAL_GOAL_PLANS;
}

export const getStoredGoals = (userId?: string) => loadUserGoals(userId);

export function saveUserGoals(userId: string, goals: GoalPlan[]): void {
  try {
    const cleanPayload = stripUndefined(goals);
    localStorage.setItem(`${STORAGE_KEYS.GOALS}_${userId}`, JSON.stringify(cleanPayload));
  } catch (err) {
    console.error('Error saving goals to localStorage:', err);
  }
}

export const saveStoredGoals = (goals: GoalPlan[], userId: string = INITIAL_USER_PROFILE.uid) => saveUserGoals(userId, goals);

export function resetToSampleData(userId: string = INITIAL_USER_PROFILE.uid): void {
  saveUserEntries(userId, INITIAL_JOURNAL_ENTRIES);
  saveUserProfile(INITIAL_USER_PROFILE);
  saveWeeklySummary(userId, INITIAL_WEEKLY_SUMMARY);
  saveUserGoals(userId, INITIAL_GOAL_PLANS);
}


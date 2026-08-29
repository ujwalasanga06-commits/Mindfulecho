import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut, 
  signInAnonymously, 
  onAuthStateChanged,
  User as FirebaseUser 
} from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  getDoc, 
  setDoc, 
  deleteDoc,
  collection, 
  getDocs, 
  query, 
  orderBy 
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { JournalEntry, UserProfile, WeeklyReflectionSummary, GoalPlan } from '../types';
import { stripUndefined } from './storageService';

// Initialize Firebase App
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Initialize Auth & Firestore
export const auth = getAuth(app);
export const db = firebaseConfig.firestoreDatabaseId
  ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
  : getFirestore(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account'
});

/**
 * Sign In with Google via Popup
 */
export async function signInWithGoogle(): Promise<FirebaseUser> {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error: any) {
    console.error('Google Sign-In Error:', error);
    throw error;
  }
}

/**
 * Sign In Anonymously (Guest Mode)
 */
export async function signInAsGuest(): Promise<FirebaseUser> {
  try {
    const result = await signInAnonymously(auth);
    return result.user;
  } catch (error: any) {
    console.error('Guest Sign-In Error:', error);
    throw error;
  }
}

/**
 * Sign Out
 */
export async function logOut(): Promise<void> {
  try {
    await signOut(auth);
  } catch (error: any) {
    console.error('Sign Out Error:', error);
    throw error;
  }
}

/**
 * Listen to Authentication State Changes
 */
export function subscribeToAuth(callback: (user: FirebaseUser | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}

// -------------------------------------------------------------
// FIRESTORE OWNER-BOUND PERSISTENCE HELPERS
// (Enforces strict user data isolation /users/{userId}/...)
// -------------------------------------------------------------

/**
 * Save or Update a Journal Entry in Firestore
 */
export async function saveEntryToCloud(userId: string, entry: JournalEntry): Promise<void> {
  if (!userId) return;
  try {
    const cleanEntry = stripUndefined(entry);
    const entryRef = doc(db, 'users', userId, 'entries', entry.id);
    await setDoc(entryRef, cleanEntry, { merge: true });
  } catch (error) {
    console.error('Firestore saveEntry Error:', error);
    throw error;
  }
}

/**
 * Delete a Journal Entry from Firestore
 */
export async function deleteEntryFromCloud(userId: string, entryId: string): Promise<void> {
  if (!userId) return;
  try {
    const entryRef = doc(db, 'users', userId, 'entries', entryId);
    await deleteDoc(entryRef);
  } catch (error) {
    console.error('Firestore deleteEntry Error:', error);
    throw error;
  }
}

/**
 * Load all Journal Entries for the authenticated user from Firestore
 */
export async function loadEntriesFromCloud(userId: string): Promise<JournalEntry[]> {
  if (!userId) return [];
  try {
    const entriesCol = collection(db, 'users', userId, 'entries');
    const q = query(entriesCol, orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    
    if (snapshot.empty) {
      return [];
    }
    
    return snapshot.docs.map(doc => doc.data() as JournalEntry);
  } catch (error) {
    console.error('Firestore loadEntries Error:', error);
    return [];
  }
}

/**
 * Save User Profile in Firestore
 */
export async function saveUserProfileToCloud(user: UserProfile): Promise<void> {
  if (!user.uid) return;
  try {
    const cleanUser = stripUndefined(user);
    const userRef = doc(db, 'users', user.uid);
    await setDoc(userRef, cleanUser, { merge: true });
  } catch (error) {
    console.error('Firestore saveUserProfile Error:', error);
    throw error;
  }
}

/**
 * Load User Profile from Firestore
 */
export async function loadUserProfileFromCloud(userId: string): Promise<UserProfile | null> {
  if (!userId) return null;
  try {
    const userRef = doc(db, 'users', userId);
    const snapshot = await getDoc(userRef);
    if (snapshot.exists()) {
      return snapshot.data() as UserProfile;
    }
    return null;
  } catch (error) {
    console.error('Firestore loadUserProfile Error:', error);
    return null;
  }
}

/**
 * Save Weekly Reflection Summary to Firestore
 */
export async function saveWeeklySummaryToCloud(userId: string, summary: WeeklyReflectionSummary): Promise<void> {
  if (!userId) return;
  try {
    const cleanSummary = stripUndefined(summary);
    const summaryRef = doc(db, 'users', userId, 'summaries', summary.id);
    await setDoc(summaryRef, cleanSummary, { merge: true });
  } catch (error) {
    console.error('Firestore saveWeeklySummary Error:', error);
    throw error;
  }
}

/**
 * Load Latest Weekly Summary from Firestore
 */
export async function loadWeeklySummaryFromCloud(userId: string): Promise<WeeklyReflectionSummary | null> {
  if (!userId) return null;
  try {
    const summariesCol = collection(db, 'users', userId, 'summaries');
    const q = query(summariesCol, orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    if (!snapshot.empty) {
      return snapshot.docs[0].data() as WeeklyReflectionSummary;
    }
    return null;
  } catch (error) {
    console.error('Firestore loadWeeklySummary Error:', error);
    return null;
  }
}

/**
 * Save or Update a Goal Plan in Firestore
 */
export async function saveGoalPlanToCloud(userId: string, goal: GoalPlan): Promise<void> {
  if (!userId) return;
  try {
    const cleanGoal = stripUndefined(goal);
    const goalRef = doc(db, 'users', userId, 'goals', goal.id);
    await setDoc(goalRef, cleanGoal, { merge: true });
  } catch (error) {
    console.error('Firestore saveGoalPlan Error:', error);
    throw error;
  }
}

/**
 * Load all Goal Plans for the user from Firestore
 */
export async function loadGoalPlansFromCloud(userId: string): Promise<GoalPlan[]> {
  if (!userId) return [];
  try {
    const goalsCol = collection(db, 'users', userId, 'goals');
    const q = query(goalsCol, orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    if (snapshot.empty) {
      return [];
    }
    return snapshot.docs.map(doc => doc.data() as GoalPlan);
  } catch (error) {
    console.error('Firestore loadGoalPlans Error:', error);
    return [];
  }
}

/**
 * Delete a Goal Plan from Firestore
 */
export async function deleteGoalPlanFromCloud(userId: string, goalId: string): Promise<void> {
  if (!userId) return;
  try {
    const goalRef = doc(db, 'users', userId, 'goals', goalId);
    await deleteDoc(goalRef);
  } catch (error) {
    console.error('Firestore deleteGoalPlan Error:', error);
    throw error;
  }
}


import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged,
  User,
  GoogleAuthProvider,
  signInWithPopup,
} from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  doc,
  setDoc,
  getDoc,
  collection,
  getDocs,
  Firestore,
} from 'firebase/firestore';
import { AppState, FirebaseCloudConfig } from '../types';

export const DEFAULT_FIREBASE_CONFIG: FirebaseCloudConfig = {
  apiKey: 'AIzaSyDGe7qwELr0SCUGkGefC6NcwZg0efKBe-k',
  authDomain: 'control-academico-mep.firebaseapp.com',
  projectId: 'control-academico-mep',
  storageBucket: 'control-academico-mep.firebasestorage.app',
  messagingSenderId: '538603884365',
  appId: '1:538603884365:web:92e2811bd1c5326c353104',
};

let currentApp: FirebaseApp | null = null;
let currentDb: Firestore | null = null;

export function getOrInitFirebase(customConfig?: FirebaseCloudConfig): {
  app: FirebaseApp | null;
  auth: ReturnType<typeof getAuth> | null;
  db: Firestore | null;
} {
  const config = customConfig || DEFAULT_FIREBASE_CONFIG;
  if (!config || !config.apiKey || !config.projectId) {
    return { app: null, auth: null, db: null };
  }

  try {
    if (!getApps().length) {
      currentApp = initializeApp(config);
      try {
        currentDb = initializeFirestore(currentApp, {
          localCache: persistentLocalCache({
            tabManager: persistentMultipleTabManager(),
          }),
        });
      } catch {
        currentDb = getFirestore(currentApp);
      }
    } else {
      currentApp = getApp();
      if (!currentDb) {
        currentDb = getFirestore(currentApp);
      }
    }
    const auth = getAuth(currentApp);
    return { app: currentApp, auth, db: currentDb };
  } catch (err) {
    console.warn('Firebase init warning:', err);
    return { app: null, auth: null, db: null };
  }
}

export async function loginWithEmail(email: string, pass: string): Promise<User> {
  const { auth } = getOrInitFirebase();
  if (!auth) throw new Error('Firebase no está configurado.');
  const creds = await signInWithEmailAndPassword(auth, email, pass);
  return creds.user;
}

export async function registerWithEmail(
  email: string,
  pass: string,
  displayName?: string
): Promise<User> {
  const { auth } = getOrInitFirebase();
  if (!auth) throw new Error('Firebase no está configurado.');
  const creds = await createUserWithEmailAndPassword(auth, email, pass);
  if (displayName && displayName.trim()) {
    await updateProfile(creds.user, { displayName: displayName.trim() });
  }
  return creds.user;
}

export async function resetPasswordEmail(email: string): Promise<void> {
  const { auth } = getOrInitFirebase();
  if (!auth) throw new Error('Firebase no está configurado.');
  await sendPasswordResetEmail(auth, email);
}

export async function loginWithGoogle(): Promise<User> {
  const { auth } = getOrInitFirebase();
  if (!auth) throw new Error('Firebase no está configurado.');
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const creds = await signInWithPopup(auth, provider);
  return creds.user;
}

export async function logoutFirebase(): Promise<void> {
  const { auth } = getOrInitFirebase();
  if (auth) {
    await signOut(auth);
  }
}

export function subscribeToAuthChanges(callback: (user: User | null) => void): () => void {
  const { auth } = getOrInitFirebase();
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

export function createEmptyAppState(): AppState {
  const currentYear = String(new Date().getFullYear());
  return {
    courses: [],
    students: [],
    activities: [],
    grades: [],
    attendanceRecords: [],
    activeCourseId: null,
    activePeriodNumber: 1,
    academicYears: [currentYear],
    closedYears: [],
  };
}

export interface TeacherProfileInfo {
  teacherName?: string;
  teacherEmail?: string;
}

export async function saveUserDataToFirestore(
  uid: string,
  state: AppState,
  profile?: TeacherProfileInfo
): Promise<void> {
  const { db } = getOrInitFirebase();
  if (!db) return;
  const userDocRef = doc(db, 'teachers', uid);
  // Firestore rejects `undefined` properties; strip them cleanly
  const cleanState = JSON.parse(JSON.stringify(state));
  const payload: Record<string, any> = {
    ...cleanState,
    updatedAt: new Date().toISOString(),
  };
  if (profile?.teacherName) payload.teacherName = profile.teacherName;
  if (profile?.teacherEmail) payload.teacherEmail = profile.teacherEmail;

  await setDoc(userDocRef, payload, { merge: true });
}

export interface AdminTeacherWorkspace {
  uid: string;
  teacherName: string;
  teacherEmail: string;
  updatedAt?: string;
  state: AppState;
}

function normalizeFirestoreData(data: Record<string, any>): AppState {
  const courses = Array.isArray(data.courses) ? data.courses : [];
  const activities = Array.isArray(data.activities)
    ? data.activities.filter((a: any) => a.categoryId !== 'cat-asistencia')
    : [];
  const grades = Array.isArray(data.grades)
    ? data.grades.filter((g: any) => activities.some((a: any) => a.id === g.activityId))
    : [];

  const courseYears = courses.map((c: any) => c.academicYear || '2026');
  const savedYears = Array.isArray(data.academicYears) ? data.academicYears : [];
  const mergedYears = Array.from(new Set(['2026', ...courseYears, ...savedYears])).sort();

  return {
    courses,
    students: Array.isArray(data.students) ? data.students : [],
    activities,
    grades,
    attendanceRecords: Array.isArray(data.attendanceRecords) ? data.attendanceRecords : [],
    activeCourseId: data.activeCourseId || (courses[0] ? courses[0].id : null),
    activePeriodNumber: data.activePeriodNumber || 1,
    academicYears: mergedYears,
    closedYears: Array.isArray(data.closedYears) ? data.closedYears : [],
  };
}

export async function loadUserDataFromFirestore(uid: string): Promise<AppState | null> {
  const { db } = getOrInitFirebase();
  if (!db) return null;
  const userDocRef = doc(db, 'teachers', uid);
  const snap = await getDoc(userDocRef);
  if (snap.exists()) {
    return normalizeFirestoreData(snap.data());
  }
  return null;
}

export async function checkIsAdmin(uid: string): Promise<boolean> {
  const { db } = getOrInitFirebase();
  if (!db || !uid) return false;
  try {
    const adminDocRef = doc(db, 'admins', uid);
    const snap = await getDoc(adminDocRef);
    return snap.exists();
  } catch {
    return false;
  }
}

export async function loadAllTeachersForAdmin(): Promise<AdminTeacherWorkspace[]> {
  const { db } = getOrInitFirebase();
  if (!db) return [];
  const teachersRef = collection(db, 'teachers');
  const snapshot = await getDocs(teachersRef);
  return snapshot.docs.map((docSnap) => {
    const data = docSnap.data();
    return {
      uid: docSnap.id,
      teacherName:
        typeof data.teacherName === 'string' && data.teacherName.trim()
          ? data.teacherName.trim()
          : data.teacherEmail?.split('@')[0] || 'Docente sin nombre',
      teacherEmail: typeof data.teacherEmail === 'string' ? data.teacherEmail : '',
      updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : undefined,
      state: normalizeFirestoreData(data),
    };
  });
}

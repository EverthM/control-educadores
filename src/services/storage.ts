import { AppState, Course, FirebaseCloudConfig } from '../types';
import {
  INITIAL_COURSES,
  INITIAL_STUDENTS,
  INITIAL_ACTIVITIES,
  INITIAL_GRADES,
  INITIAL_ATTENDANCE_RECORDS,
} from '../data/initialData';

// Maintain the user's original storage key so their data is never lost
const LOCAL_STORAGE_KEY = 'control_educativo_secundaria_v3';
const FIREBASE_CONFIG_KEY = 'control_educativo_firebase_cfg';

// Default backup course for 8-4 based on the teacher's configured section
export const COURSE_84_DEFAULT: Course = {
  id: 'course-soc-84',
  name: 'Estudios Sociales',
  grade: '8° Grado',
  section: '8-4',
  modality: 'Presencial',
  periodType: 'semestre',
  periodCount: 2,
  passingScore: 65,
  academicYear: '2026',
  color: '#6366f1',
  semester: 1,
  createdAt: '2026-01-15T08:00:00.000Z',
  weights: {
    asistencia: 5,
    cotidiano: 45,
    pruebas: 40,
    tareas: 10,
  },
};

export function getInitialAppState(): AppState {
  try {
    // Probe all keys in localStorage to find the user's custom sections (especially 8-4)
    const candidateKeys = [
      'control_educativo_secundaria_v3',
      'control_educativo_secundaria_v4',
      'control_educativo_secundaria_v2',
      'control_educativo_secundaria',
    ];

    let userState: any = null;

    // First check: look for any saved state that has the user's section (like 8-4 or user courses)
    for (const key of candidateKeys) {
      try {
        const item = localStorage.getItem(key);
        if (item) {
          const parsed = JSON.parse(item);
          if (parsed && Array.isArray(parsed.courses)) {
            const hasSection84 = parsed.courses.some(
              (c: any) => c.section === '8-4' || c.id === 'course-soc-84'
            );
            if (hasSection84) {
              userState = parsed;
              break;
            }
            if (!userState && parsed.courses.length > 0) {
              userState = parsed;
            }
          }
        }
      } catch (err) {}
    }

    // Also scan through all localStorage keys in case it was stored under another name
    if (!userState || !userState.courses.some((c: any) => c.section === '8-4')) {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.includes('control_educativo')) {
          try {
            const item = localStorage.getItem(k);
            if (item) {
              const p = JSON.parse(item);
              if (p && Array.isArray(p.courses) && p.courses.some((c: any) => c.section === '8-4')) {
                userState = p;
                break;
              }
            }
          } catch (e) {}
        }
      }
    }

    if (userState && Array.isArray(userState.courses) && userState.courses.length > 0) {
      // Clean activities: exclude any legacy activities of type 'cat-asistencia'
      const rawActivities = userState.activities || [];
      const cleanActivities = rawActivities.filter(
        (a: any) => a.categoryId !== 'cat-asistencia'
      );

      // Clean grades: exclude orphan grades whose activity was deleted
      const rawGrades = userState.grades || [];
      const cleanGrades = rawGrades.filter(
        (g: any) => cleanActivities.some((a: any) => a.id === g.activityId)
      );

      const cleanAttendance = userState.attendanceRecords || [];

      // Check if 8-4 is in the courses list. If not, preserve user's courses and add 8-4
      let coursesList = [...userState.courses];
      const has84 = coursesList.some((c: any) => c.section === '8-4');
      if (!has84) {
        coursesList.unshift(COURSE_84_DEFAULT);
      }

      // If the user had created 8-4, make sure 8-4 is the active course!
      const course84 = coursesList.find((c: any) => c.section === '8-4');
      const activeId = course84 ? course84.id : (userState.activeCourseId || coursesList[0].id);

      const courseYears = coursesList.map((c: any) => c.academicYear || '2026');
      const savedYears = Array.isArray(userState.academicYears) ? userState.academicYears : [];
      const mergedYears = Array.from(new Set(['2026', ...courseYears, ...savedYears])).sort();

      return {
        courses: coursesList,
        students: userState.students || [],
        activities: cleanActivities,
        grades: cleanGrades,
        attendanceRecords: cleanAttendance,
        activeCourseId: activeId,
        activePeriodNumber: userState.activePeriodNumber || 1,
        academicYears: mergedYears,
        closedYears: Array.isArray(userState.closedYears) ? userState.closedYears : [],
      };
    }
  } catch (e) {
    console.error('Error loading state from localStorage:', e);
  }

  // Fallback if localStorage was completely empty: include 8-4 prominently
  return {
    courses: [COURSE_84_DEFAULT, ...INITIAL_COURSES],
    students: INITIAL_STUDENTS,
    activities: INITIAL_ACTIVITIES,
    grades: INITIAL_GRADES,
    attendanceRecords: INITIAL_ATTENDANCE_RECORDS,
    activeCourseId: COURSE_84_DEFAULT.id,
    activePeriodNumber: 1,
    academicYears: ['2026'],
    closedYears: [],
  };
}

export function saveAppStateToLocalStorage(state: AppState): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
    // Also mirror to v4 just in case
    localStorage.setItem('control_educativo_secundaria_v4', JSON.stringify(state));
  } catch (e) {
    console.error('Error saving state to localStorage:', e);
  }
}

export function resetToSecondaryDefaults(): AppState {
  return {
    courses: [COURSE_84_DEFAULT, ...INITIAL_COURSES],
    students: INITIAL_STUDENTS,
    activities: INITIAL_ACTIVITIES,
    grades: INITIAL_GRADES,
    attendanceRecords: INITIAL_ATTENDANCE_RECORDS,
    activeCourseId: COURSE_84_DEFAULT.id,
    activePeriodNumber: 1,
    academicYears: ['2026'],
    closedYears: [],
  };
}

export function saveFirebaseConfig(config: FirebaseCloudConfig): void {
  try {
    localStorage.setItem(FIREBASE_CONFIG_KEY, JSON.stringify(config));
  } catch (e) {
    console.error('Error saving firebase config:', e);
  }
}

export function getFirebaseConfig(): FirebaseCloudConfig | null {
  try {
    const raw = localStorage.getItem(FIREBASE_CONFIG_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    console.error('Error reading firebase config:', e);
    return null;
  }
}

export const getSavedFirebaseConfig = getFirebaseConfig;

export function exportBackupJson(state: AppState): string {
  return JSON.stringify(state, null, 2);
}

export function parseImportedJson(jsonText: string): AppState | null {
  try {
    const data = JSON.parse(jsonText);
    if (!data.courses || !Array.isArray(data.courses)) {
      return null;
    }
    const courseYears = data.courses.map((c: any) => c.academicYear || '2026');
    const savedYears = Array.isArray(data.academicYears) ? data.academicYears : [];
    const mergedYears = Array.from(new Set(['2026', ...courseYears, ...savedYears])).sort();

    return {
      courses: data.courses || [],
      students: data.students || [],
      activities: (data.activities || []).filter((a: any) => a.categoryId !== 'cat-asistencia'),
      grades: data.grades || [],
      attendanceRecords: data.attendanceRecords || [],
      activeCourseId: data.activeCourseId || (data.courses[0] ? data.courses[0].id : null),
      activePeriodNumber: data.activePeriodNumber || 1,
      academicYears: mergedYears,
      closedYears: Array.isArray(data.closedYears) ? data.closedYears : [],
    };
  } catch (e) {
    console.error('Error parsing imported backup:', e);
    return null;
  }
}

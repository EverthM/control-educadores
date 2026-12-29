export interface EvaluationCategory {
  id: 'cat-asistencia' | 'cat-cotidiano' | 'cat-pruebas' | 'cat-tareas' | 'cat-proyecto' | string;
  name: string;
  weight: number; // Porcentaje
  color: string;
  description?: string;
}

export type PeriodType = 'semestre';

export type EducationLevel = 'primaria' | 'secundaria';

export interface SectionEvaluationWeights {
  asistencia: number; // %
  cotidiano: number;  // %
  pruebas: number;    // %
  tareas: number;     // %
  proyecto?: number;  // % (opcional, para materias que evalúan proyecto)
}

export interface Course {
  id: string;
  name: string;          // Asignatura (e.g. "Matemáticas")
  grade: string;         // e.g. "7° Grado" o "3° Grado"
  section: string;       // e.g. "7-1", "3-1"
  level?: EducationLevel; // 'primaria' (1°-6°) o 'secundaria' (7°-12°)
  modality?: string;     // e.g. "Presencial", "Jornada Mañana"
  periodType: PeriodType;
  periodCount: number;   // 2 para Semestre
  weights: SectionEvaluationWeights;
  passingScore: number;  // e.g. 60 o 70
  academicYear: string;  // e.g. "2026"
  color: string;
  createdAt: string;
  semester?: 1 | 2; // 1 = 1° Semestre, 2 = 2° Semestre
  startDate?: string; // YYYY-MM-DD
  endDate?: string;   // YYYY-MM-DD
}

export function getCourseLevel(course: Pick<Course, 'level' | 'grade'>): EducationLevel {
  if (course.level === 'primaria' || course.level === 'secundaria') {
    return course.level;
  }
  const num = parseInt((course.grade || '').replace(/\D/g, ''), 10);
  if (!isNaN(num) && num >= 1 && num <= 6) {
    return 'primaria';
  }
  return 'secundaria';
}

export interface Student {
  id: string;
  courseId: string;
  firstName: string;
  lastName: string;
  code?: string;         // Carnet o código personal
  email?: string;
  phone?: string;
  notes?: string;
  createdAt?: string;
}

export interface Activity {
  id: string;
  courseId: string;
  periodNumber: number;  // 1, 2, 3, 4
  categoryId: 'cat-asistencia' | 'cat-cotidiano' | 'cat-pruebas' | 'cat-tareas' | string;
  title: string;
  percentageValue: number; // Porcentaje que vale esta actividad (ej. 10% del 45% de Cotidiano)
  maxScore: number;      // e.g. 100, 20, 10
  date?: string;
  description?: string;
  createdAt: string;
}

export interface Grade {
  id: string;
  studentId: string;
  activityId: string;
  score: number;
  comment?: string;
  updatedAt: string;
}

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';

export interface AttendanceRecord {
  id: string;
  courseId: string;
  studentId: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  note?: string;
  periodNumber?: number; // 1 o 2 (Semestre)
}

export interface FirebaseCloudConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

export interface AppState {
  courses: Course[];
  students: Student[];
  activities: Activity[];
  grades: Grade[];
  attendanceRecords: AttendanceRecord[];
  activeCourseId: string | null;
  activePeriodNumber: number;
  academicYears?: string[]; // Ciclos escolares disponibles (ej. ['2026', '2027'])
  closedYears?: string[];   // Años cerrados en modo solo lectura (ej. ['2026'])
}

export function buildCategoriesFromWeights(weights: SectionEvaluationWeights): EvaluationCategory[] {
  const categories: EvaluationCategory[] = [
    {
      id: 'cat-asistencia',
      name: 'Asistencia',
      weight: Number(weights.asistencia) || 0,
      color: '#10b981', // Emerald
      description: 'Asistencia y puntualidad a clases',
    },
    {
      id: 'cat-cotidiano',
      name: 'Cotidiano',
      weight: Number(weights.cotidiano) || 0,
      color: '#3b82f6', // Blue
      description: 'Trabajo cotidiano y actividades en el aula',
    },
    {
      id: 'cat-pruebas',
      name: 'Pruebas',
      weight: Number(weights.pruebas) || 0,
      color: '#dc2626', // Red
      description: 'Exámenes, quices y pruebas de conocimiento',
    },
    {
      id: 'cat-tareas',
      name: 'Tareas',
      weight: Number(weights.tareas) || 0,
      color: '#f59e0b', // Amber
      description: 'Tareas cortas y refuerzo para la casa',
    },
  ];

  if ((Number(weights.proyecto) || 0) > 0) {
    categories.push({
      id: 'cat-proyecto',
      name: 'Proyecto',
      weight: Number(weights.proyecto) || 0,
      color: '#7c3aed', // Violet
      description: 'Proyecto de investigación, maqueta o trabajo final',
    });
  }

  return categories;
}

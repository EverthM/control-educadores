import { Course, Student, Activity, Grade, AttendanceRecord } from '../types';

export const INITIAL_COURSES: Course[] = [
  {
    id: 'course-mat-71',
    name: 'Matemáticas',
    grade: '7° Grado',
    section: '7-1',
    modality: 'Presencial',
    periodType: 'semestre',
    periodCount: 2,
    passingScore: 65,
    academicYear: '2026',
    color: '#3b82f6',
    createdAt: '2026-01-15T08:00:00.000Z',
    weights: {
      asistencia: 10,
      cotidiano: 40,
      pruebas: 30,
      tareas: 20,
    },
  },
  {
    id: 'course-mat-72',
    name: 'Matemáticas',
    grade: '7° Grado',
    section: '7-2',
    modality: 'Presencial',
    periodType: 'semestre',
    periodCount: 2,
    passingScore: 65,
    academicYear: '2026',
    color: '#0ea5e9',
    createdAt: '2026-01-15T08:30:00.000Z',
    weights: {
      asistencia: 10,
      cotidiano: 40,
      pruebas: 30,
      tareas: 20,
    },
  },
  {
    id: 'course-mat-81',
    name: 'Álgebra',
    grade: '8° Grado',
    section: '8-1',
    modality: 'Presencial',
    periodType: 'semestre',
    periodCount: 2,
    passingScore: 65,
    academicYear: '2026',
    color: '#10b981',
    createdAt: '2026-01-15T09:00:00.000Z',
    weights: {
      asistencia: 10,
      cotidiano: 45,
      pruebas: 30,
      tareas: 15,
    },
  },
  {
    id: 'course-fis-101',
    name: 'Física',
    grade: '10° Grado',
    section: '10-1',
    modality: 'Presencial',
    periodType: 'semestre',
    periodCount: 2,
    passingScore: 70,
    academicYear: '2026',
    color: '#8b5cf6',
    createdAt: '2026-01-15T10:00:00.000Z',
    weights: {
      asistencia: 5,
      cotidiano: 35,
      pruebas: 45,
      tareas: 15,
    },
  },
  {
    id: 'course-cal-111',
    name: 'Cálculo',
    grade: '11° Grado',
    section: '11-1',
    modality: 'Presencial',
    periodType: 'semestre',
    periodCount: 2,
    passingScore: 70,
    academicYear: '2026',
    color: '#ec4899',
    createdAt: '2026-01-15T10:30:00.000Z',
    weights: {
      asistencia: 5,
      cotidiano: 35,
      pruebas: 45,
      tareas: 15,
    },
  },
];

export const INITIAL_STUDENTS: Student[] = [
  // 7-1
  { id: 'std-71-1', courseId: 'course-mat-71', firstName: 'Sofía Andrea', lastName: 'Gómez Morales', code: 'SEC-71-01', notes: 'Participativa en clase', createdAt: '2026-01-20T10:00:00.000Z' },
  { id: 'std-71-2', courseId: 'course-mat-71', firstName: 'Carlos Daniel', lastName: 'Pérez López', code: 'SEC-71-02', notes: 'Requiere refuerzo en números enteros', createdAt: '2026-01-20T10:00:00.000Z' },
  { id: 'std-71-3', courseId: 'course-mat-71', firstName: 'Lucía Fernanda', lastName: 'Castillo Méndez', code: 'SEC-71-03', notes: '', createdAt: '2026-01-20T10:00:00.000Z' },
  { id: 'std-71-4', courseId: 'course-mat-71', firstName: 'Mateo Alejandro', lastName: 'Rodríguez Solís', code: 'SEC-71-04', notes: 'Excelente desempeño analítico', createdAt: '2026-01-20T10:00:00.000Z' },
  { id: 'std-71-5', courseId: 'course-mat-71', firstName: 'Valentina', lastName: 'Hernández Rivas', code: 'SEC-71-05', notes: '', createdAt: '2026-01-20T10:00:00.000Z' },

  // 7-2
  { id: 'std-72-1', courseId: 'course-mat-72', firstName: 'Alejandro', lastName: 'Mendoza Ruiz', code: 'SEC-72-01', notes: '', createdAt: '2026-01-20T10:00:00.000Z' },
  { id: 'std-72-2', courseId: 'course-mat-72', firstName: 'Mariana', lastName: 'Silva Torres', code: 'SEC-72-02', notes: 'Líder en trabajos grupales', createdAt: '2026-01-20T10:00:00.000Z' },
  { id: 'std-72-3', courseId: 'course-mat-72', firstName: 'Santiago', lastName: 'Paredes Cruz', code: 'SEC-72-03', notes: '', createdAt: '2026-01-20T10:00:00.000Z' },

  // 10-1
  { id: 'std-101-1', courseId: 'course-fis-101', firstName: 'Sebastián', lastName: 'Aguilar Duque', code: 'SEC-101-01', notes: '', createdAt: '2026-01-20T10:00:00.000Z' },
  { id: 'std-101-2', courseId: 'course-fis-101', firstName: 'Isabella', lastName: 'Ramírez Ortiz', code: 'SEC-101-02', notes: 'Destacada en física experimental', createdAt: '2026-01-20T10:00:00.000Z' },

  // 11-1
  { id: 'std-111-1', courseId: 'course-cal-111', firstName: 'Andrés Felipe', lastName: 'Vargas Londoño', code: 'SEC-111-01', notes: 'Preparando prueba de admisión', createdAt: '2026-01-20T10:00:00.000Z' },
  { id: 'std-111-2', courseId: 'course-cal-111', firstName: 'Juliana', lastName: 'Montoya Restrepo', code: 'SEC-111-02', notes: '', createdAt: '2026-01-20T10:00:00.000Z' },
];

export const INITIAL_ACTIVITIES: Activity[] = [
  // 7-1 Periodo 1 (Solo Cotidiano, Pruebas y Tareas — Asistencia no es actividad)
  {
    id: 'act-71-1',
    courseId: 'course-mat-71',
    periodNumber: 1,
    categoryId: 'cat-pruebas',
    title: 'Prueba Corta #1: Operaciones con Enteros',
    percentageValue: 15, // 15% del total de Pruebas (de 30%)
    maxScore: 100,
    date: '2026-02-18',
    description: 'Prueba escrita de ley de signos',
    createdAt: '2026-02-01T10:00:00.000Z',
  },
  {
    id: 'act-71-2',
    courseId: 'course-mat-71',
    periodNumber: 1,
    categoryId: 'cat-cotidiano',
    title: 'Trabajo Cotidiano en Aula: Fracciones',
    percentageValue: 20, // 20% del total de Cotidiano (de 40%)
    maxScore: 100,
    date: '2026-02-10',
    description: 'Resolución de problemas en clase',
    createdAt: '2026-02-01T10:00:00.000Z',
  },
  {
    id: 'act-71-3',
    courseId: 'course-mat-71',
    periodNumber: 1,
    categoryId: 'cat-tareas',
    title: 'Tarea #1: Guía de Ejercicios en Casa',
    percentageValue: 10, // 10% del total de Tareas (de 20%)
    maxScore: 100,
    date: '2026-02-22',
    description: 'Ejercicios 1 a 15 de la página 34',
    createdAt: '2026-02-01T10:00:00.000Z',
  },
];

export const INITIAL_GRADES: Grade[] = [
  { id: 'grd-71-1', studentId: 'std-71-1', activityId: 'act-71-1', score: 92, updatedAt: '2026-02-19T10:00:00.000Z' },
  { id: 'grd-71-2', studentId: 'std-71-1', activityId: 'act-71-2', score: 95, updatedAt: '2026-02-19T10:00:00.000Z' },
  { id: 'grd-71-3', studentId: 'std-71-1', activityId: 'act-71-3', score: 90, updatedAt: '2026-02-19T10:00:00.000Z' },

  { id: 'grd-71-5', studentId: 'std-71-2', activityId: 'act-71-1', score: 58, updatedAt: '2026-02-19T10:00:00.000Z' },
  { id: 'grd-71-6', studentId: 'std-71-2', activityId: 'act-71-2', score: 70, updatedAt: '2026-02-19T10:00:00.000Z' },
  { id: 'grd-71-7', studentId: 'std-71-2', activityId: 'act-71-3', score: 75, updatedAt: '2026-02-19T10:00:00.000Z' },

  { id: 'grd-71-9', studentId: 'std-71-3', activityId: 'act-71-1', score: 85, updatedAt: '2026-02-19T10:00:00.000Z' },
  { id: 'grd-71-10', studentId: 'std-71-3', activityId: 'act-71-2', score: 88, updatedAt: '2026-02-19T10:00:00.000Z' },
  { id: 'grd-71-11', studentId: 'std-71-3', activityId: 'act-71-3', score: 92, updatedAt: '2026-02-19T10:00:00.000Z' },

  { id: 'grd-71-13', studentId: 'std-71-4', activityId: 'act-71-1', score: 98, updatedAt: '2026-02-19T10:00:00.000Z' },
  { id: 'grd-71-14', studentId: 'std-71-4', activityId: 'act-71-2', score: 100, updatedAt: '2026-02-19T10:00:00.000Z' },
  { id: 'grd-71-15', studentId: 'std-71-4', activityId: 'act-71-3', score: 95, updatedAt: '2026-02-19T10:00:00.000Z' },

  { id: 'grd-71-17', studentId: 'std-71-5', activityId: 'act-71-1', score: 62, updatedAt: '2026-02-19T10:00:00.000Z' },
  { id: 'grd-71-18', studentId: 'std-71-5', activityId: 'act-71-2', score: 75, updatedAt: '2026-02-19T10:00:00.000Z' },
  { id: 'grd-71-19', studentId: 'std-71-5', activityId: 'act-71-3', score: 80, updatedAt: '2026-02-19T10:00:00.000Z' },
];

export const INITIAL_ATTENDANCE_RECORDS: AttendanceRecord[] = [
  { id: 'att-71-1-1', courseId: 'course-mat-71', studentId: 'std-71-1', date: '2026-02-18', status: 'present' },
  { id: 'att-71-2-1', courseId: 'course-mat-71', studentId: 'std-71-2', date: '2026-02-18', status: 'present' },
  { id: 'att-71-3-1', courseId: 'course-mat-71', studentId: 'std-71-3', date: '2026-02-18', status: 'present' },
  { id: 'att-71-4-1', courseId: 'course-mat-71', studentId: 'std-71-4', date: '2026-02-18', status: 'present' },
  { id: 'att-71-5-1', courseId: 'course-mat-71', studentId: 'std-71-5', date: '2026-02-18', status: 'late' },
];

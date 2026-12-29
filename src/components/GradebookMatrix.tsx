import React, { useState } from 'react';
import { Course, Student, Activity, Grade, AttendanceRecord, buildCategoriesFromWeights } from '../types';
import {
  Plus,
  Trash2,
  Edit2,
  Filter,
  CheckCircle2,
  AlertCircle,
  Award,
  Calendar,
  ChevronRight,
  TrendingUp,
  Lock,
  UserCheck,
  Clock,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { calculateAttendanceEarned } from '../utils/gradeCalculations';

interface GradebookMatrixProps {
  course: Course;
  students: Student[];
  activities: Activity[];
  grades: Grade[];
  attendanceRecords: AttendanceRecord[];
  periodNumber: number;
  readOnly?: boolean;
  onChangePeriod: (period: number) => void;
  onOpenNewActivity: (defaultCategoryId?: string) => void;
  onEditActivity: (activity: Activity) => void;
  onDeleteActivity: (activityId: string) => void;
  onClearCategoryActivities?: (categoryId: string) => void;
  onSaveGrade: (studentId: string, activityId: string, score: number) => void;
  onOpenStudentDetail: (student: Student) => void;
  onOpenFinalGrades: () => void;
  onOpenAttendance: () => void;
}

export const GradebookMatrix: React.FC<GradebookMatrixProps> = ({
  course,
  students,
  activities,
  grades,
  attendanceRecords,
  periodNumber,
  readOnly = false,
  onChangePeriod,
  onOpenNewActivity,
  onEditActivity,
  onDeleteActivity,
  onClearCategoryActivities,
  onSaveGrade,
  onOpenStudentDetail,
  onOpenFinalGrades,
  onOpenAttendance,
}) => {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'name' | 'code'>('name');

  const categories = buildCategoriesFromWeights(course.weights);

  // Filter activities for this course and period (ignoring Asistencia if it's graded in the attendance module)
  const coursePeriodActivities = activities.filter(
    (a) => a.courseId === course.id && a.periodNumber === periodNumber
  );

  const displayedActivities =
    selectedCategoryId === 'all'
      ? coursePeriodActivities
      : coursePeriodActivities.filter((a) => a.categoryId === selectedCategoryId);

  const courseStudents = students.filter((s) => s.courseId === course.id);
  const courseAttendance = attendanceRecords.filter(
    (a) => a.courseId === course.id && (a.periodNumber ?? 1) === periodNumber
  );
  const recordedDates = Array.from(new Set(courseAttendance.map((a) => a.date))).sort().reverse();

  // Helper to compute assigned percentage per category
  const getCatSummary = (catId: string, weight: number) => {
    if (catId === 'cat-asistencia') {
      return { assigned: weight, remaining: 0, isComplete: true, count: recordedDates.length };
    }
    const catActs = coursePeriodActivities.filter((a) => a.categoryId === catId);
    const assigned = catActs.reduce((sum, a) => sum + (Number(a.percentageValue) || 0), 0);
    const remaining = Math.max(0, Math.round((weight - assigned) * 10) / 10);
    const isComplete = remaining <= 0;
    return { assigned, remaining, isComplete, count: catActs.length };
  };

  // Check if current filtered category is complete
  const selectedCatObj = categories.find((c) => c.id === selectedCategoryId);
  const selectedCatSummary = selectedCatObj
    ? getCatSummary(selectedCatObj.id, selectedCatObj.weight)
    : null;

  // Check if ALL evaluable categories are complete
  const allEvalCategoriesComplete = categories
    .filter((c) => c.id !== 'cat-asistencia')
    .every((c) => getCatSummary(c.id, c.weight).isComplete);

  // Sort students
  const sortedStudents = [...courseStudents].sort((a, b) => {
    if (sortBy === 'name') {
      const nameA = `${a.lastName} ${a.firstName}`.toLowerCase();
      const nameB = `${b.lastName} ${b.firstName}`.toLowerCase();
      return nameA.localeCompare(nameB);
    }
    return (a.code || '').localeCompare(b.code || '');
  });

  const getGradeValue = (studentId: string, activityId: string): string => {
    const g = grades.find((gr) => gr.studentId === studentId && gr.activityId === activityId);
    if (g === undefined || g.score === undefined || isNaN(g.score)) return '';
    return String(g.score);
  };

  const handleScoreChange = (studentId: string, activityId: string, rawVal: string, maxScore: number) => {
    if (rawVal === '') {
      onSaveGrade(studentId, activityId, NaN);
      return;
    }
    const num = parseFloat(rawVal);
    if (isNaN(num)) return;
    const clamped = Math.max(0, Math.min(maxScore, num));
    onSaveGrade(studentId, activityId, clamped);
  };

  const periodLabel = `${periodNumber}° Semestre`;

  return (
    <div className="space-y-5">
      {/* Top Bar with Period Navigation & Quick View Switchers */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-black px-2.5 py-1 rounded-xl bg-indigo-600 text-white text-base">
              {course.section}
            </span>
            <h1 className="text-xl font-bold text-slate-800">
              Registro de Actividades • {course.grade} ({course.name})
            </h1>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold border border-slate-200">
              {periodLabel}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-slate-500">
            <span>Califica aquí las tareas, trabajos cotidianos, pruebas y proyectos de la sección.</span>
            <span>•</span>
            <button
              onClick={onOpenFinalGrades}
              className="text-indigo-600 font-bold hover:underline cursor-pointer flex items-center gap-0.5"
            >
              Ver Sábana de Notas Finales →
            </button>
            <span>•</span>
            <button
              onClick={onOpenAttendance}
              className="text-emerald-600 font-bold hover:underline cursor-pointer flex items-center gap-0.5"
            >
              Pasar Asistencia →
            </button>
          </div>
        </div>

        {/* Indicador de Semestre Activo (sin mezclar con el otro) */}
        <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 font-extrabold text-xs self-start lg:self-center shrink-0 shadow-2xs">
          <Calendar className="w-4 h-4 text-indigo-600" />
          <span>{periodNumber}° Semestre</span>
        </div>
      </div>

      {/* Action / Filter Ribbon */}
      {/* Evaluation Tabs & Actions Bar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 bg-white px-5 py-3 rounded-2xl border border-slate-200/80 shadow-xs">
        {/* Category Tabs: Clean horizontal line without label */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 shrink-0 max-w-full">
          <button
            onClick={() => setSelectedCategoryId('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 whitespace-nowrap ${
              selectedCategoryId === 'all'
                ? 'bg-slate-800 text-white shadow-2xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Todas ({coursePeriodActivities.length})
          </button>

          {categories.map((c) => {
            const isSel = selectedCategoryId === c.id;

            return (
              <button
                key={c.id}
                onClick={() => setSelectedCategoryId(c.id)}
                style={{
                  backgroundColor: isSel ? c.color : `${c.color}15`,
                  color: isSel ? '#ffffff' : c.color,
                }}
                className="px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs shrink-0 whitespace-nowrap"
              >
                <span>{c.name} ({c.weight}%)</span>
              </button>
            );
          })}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 self-end xl:self-center shrink-0">
          <select
            value={sortBy}
            onChange={(e: any) => setSortBy(e.target.value)}
            className="text-xs px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 outline-none"
          >
            <option value="name">Ordenar por Apellidos</option>
            <option value="code">Ordenar por Código</option>
          </select>

          {/* Botón de Vaciar: Únicamente visible dentro de una evaluación específica (NUNCA en 'Todas' ni en solo lectura) */}
          {!readOnly &&
            onClearCategoryActivities &&
            selectedCategoryId !== 'all' &&
            selectedCategoryId !== 'cat-asistencia' &&
            coursePeriodActivities.filter((a) => a.categoryId === selectedCategoryId).length > 0 && (
              <button
                type="button"
                onClick={() => onClearCategoryActivities(selectedCategoryId)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-bold transition-all cursor-pointer shrink-0"
                title={`Eliminar las actividades de ${selectedCatObj?.name} y liberar su porcentaje`}
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                <span>Vaciar {selectedCatObj?.name}</span>
              </button>
            )}

          {readOnly ? (
            <div
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold shrink-0"
              title="Este año escolar está cerrado en modo solo lectura"
            >
              <Lock className="w-3.5 h-3.5 text-amber-600" />
              <span>Solo Lectura</span>
            </div>
          ) : selectedCategoryId === 'cat-asistencia' ? (
            <button
              onClick={onOpenAttendance}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-all cursor-pointer shrink-0"
            >
              <Calendar className="w-4 h-4" />
              Pasar Asistencia Hoy
            </button>
          ) : selectedCatSummary && selectedCatSummary.isComplete ? (
            <div
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-500 text-xs font-bold shrink-0 cursor-not-allowed"
              title="Esta evaluación ya completó el 100% de su porcentaje. Para agregar otra actividad debes editar o eliminar una existente."
            >
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              <span>Rubro Completo ({selectedCatObj?.weight}%)</span>
            </div>
          ) : allEvalCategoriesComplete ? (
            <div
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-500 text-xs font-bold shrink-0 cursor-not-allowed"
              title="Todas las evaluaciones de este periodo ya tienen el 100% de su porcentaje asignado."
            >
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              <span>100% Asignado</span>
            </div>
          ) : (
            <button
              onClick={() => onOpenNewActivity(selectedCategoryId !== 'all' ? selectedCategoryId : undefined)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs transition-all cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>
                {selectedCategoryId !== 'all' && selectedCategoryId !== 'cat-asistencia' && selectedCatObj
                  ? `+ Nueva ${selectedCatObj.name.replace(/s$/, '')}`
                  : '+ Nueva Actividad'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Progreso visual y detalle al estar dentro de una evaluación específica */}
      {selectedCategoryId !== 'all' && selectedCategoryId !== 'cat-asistencia' && selectedCatObj && selectedCatSummary && (
        <div className="bg-white p-4.5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div
              style={{
                backgroundColor: `${selectedCatObj.color}15`,
                color: selectedCatObj.color,
                borderColor: `${selectedCatObj.color}30`,
              }}
              className="w-12 h-12 rounded-2xl border-2 flex flex-col items-center justify-center font-black text-sm shrink-0 shadow-2xs"
            >
              <span>{selectedCatSummary.assigned}%</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-800 text-sm">
                  Progreso de {selectedCatObj.name}
                </h3>
                {selectedCatSummary.isComplete ? (
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" /> 100% Asignado
                  </span>
                ) : (
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200">
                    Faltan {selectedCatSummary.remaining}% por asignar
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Llevas asignado <strong>{selectedCatSummary.assigned}%</strong> de los <strong>{selectedCatObj.weight}%</strong> obligatorios en {selectedCatSummary.count} actividad{selectedCatSummary.count !== 1 ? 'es' : ''}.
              </p>
            </div>
          </div>

          {/* Barra de progreso */}
          <div className="w-full sm:w-56 space-y-1.5 shrink-0 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
            <div className="flex justify-between text-[11px] font-bold text-slate-600">
              <span>Avance de Evaluación</span>
              <span className="text-indigo-600">
                {Math.min(100, Math.round((selectedCatSummary.assigned / selectedCatObj.weight) * 100))}%
              </span>
            </div>
            <div className="w-full h-2.5 bg-slate-200/70 rounded-full overflow-hidden">
              <div
                style={{
                  width: `${Math.min(100, (selectedCatSummary.assigned / selectedCatObj.weight) * 100)}%`,
                  backgroundColor: selectedCatObj.color,
                }}
                className="h-full rounded-full transition-all duration-300"
              />
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          VIEW A: ASISTENCIA TAB SELECTED — SHOW ASISTENCIAS TOMADAS
          ========================================================================= */}
      {selectedCategoryId === 'cat-asistencia' ? (
        <div className="space-y-4">
          {/* Header Card for Asistencia */}
          <div className="bg-white p-5 rounded-2xl border border-emerald-100 bg-emerald-50/20 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold shrink-0">
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-800 text-sm sm:text-base">
                  Asistencias Tomadas • Sección {course.section}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  La asistencia aporta el <strong>{course.weights.asistencia}%</strong> a la nota final. Se calcula automáticamente con cada fecha registrada.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-white border border-emerald-200 text-emerald-700">
                📅 {recordedDates.length} fechas registradas
              </span>
              {!readOnly && (
                <button
                  onClick={onOpenAttendance}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
                >
                  Abrir Control de Asistencia →
                </button>
              )}
            </div>
          </div>

          {/* Table of Students & Recorded Attendance */}
          {courseStudents.length === 0 ? (
            <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center">
              <p className="text-sm text-slate-500">No hay estudiantes en esta sección.</p>
            </div>
          ) : recordedDates.length === 0 ? (
            <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 mx-auto flex items-center justify-center mb-3">
                <Calendar className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-slate-800 text-base">Aún no se ha tomado asistencia en este periodo</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1 mb-4">
                {readOnly
                  ? 'Este ciclo escolar está cerrado en modo solo lectura.'
                  : 'Pasa la lista diaria para registrar las asistencias y que se sume de una vez el porcentaje a la nota final.'}
              </p>
              {!readOnly && (
                <button
                  onClick={onOpenAttendance}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <UserCheck className="w-4 h-4" />
                  Tomar Primera Asistencia
                </button>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider">
                    <tr>
                      <th className="py-3 px-3 w-10 text-center">#</th>
                      <th className="py-3 px-4 min-w-[180px]">Estudiante</th>
                      <th className="py-3 px-4">Fechas Registradas y su Asistencia</th>
                      <th className="py-3 px-3 text-center">% Asistencia</th>
                      <th className="py-3 px-4 text-center bg-emerald-50/60 border-l border-emerald-100">
                        Aporte Obtenido ({course.weights.asistencia}%)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sortedStudents.map((st, idx) => {
                      const studentRecords = courseAttendance.filter((r) => r.studentId === st.id);
                      const { earnedPoints, attendanceRate } = calculateAttendanceEarned(
                        st.id,
                        course.id,
                        course.weights.asistencia,
                        courseAttendance
                      );

                      const sortedStudentRecords = [...studentRecords].sort((a, b) => b.date.localeCompare(a.date));

                      return (
                        <tr key={st.id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="py-3 px-3 text-center text-slate-400 font-mono">{idx + 1}</td>
                          <td className="py-3 px-4">
                            <button
                              type="button"
                              onClick={() => onOpenStudentDetail(st)}
                              className="text-left hover:text-indigo-600 transition-colors cursor-pointer group/name block"
                            >
                              <div className="font-bold text-slate-800 text-xs group-hover/name:underline">
                                {st.lastName ? `${st.lastName}, ` : ''}{st.firstName}
                              </div>
                              <div className="text-[10px] text-slate-400 font-mono">{st.code || '—'}</div>
                            </button>
                          </td>

                          {/* Fechas registradas y su estado */}
                          <td className="py-3 px-4 max-w-md">
                            {sortedStudentRecords.length === 0 ? (
                              <span className="text-[11px] text-slate-400 italic">Sin registros aún</span>
                            ) : (
                              <div className="flex flex-wrap gap-1.5">
                                {sortedStudentRecords.map((rec) => {
                                  const isP = rec.status === 'present';
                                  const isA = rec.status === 'absent';
                                  const isT = rec.status === 'late';
                                  const isJ = rec.status === 'excused';

                                  const bg = isP
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : isA
                                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                                    : isT
                                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                                    : 'bg-blue-50 text-blue-700 border-blue-200';

                                  const label = isP ? 'Presente' : isA ? 'Ausente' : isT ? 'Tardía' : 'Justificada';
                                  const short = isP ? 'P' : isA ? 'A' : isT ? 'T' : 'J';

                                  return (
                                    <span
                                      key={rec.id}
                                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[11px] font-bold ${bg}`}
                                      title={`Fecha: ${rec.date} • ${label}${rec.note ? ` • Nota: ${rec.note}` : ''}`}
                                    >
                                      <span>{rec.date}</span>
                                      <span className="opacity-80">({short})</span>
                                    </span>
                                  );
                                })}
                              </div>
                            )}
                          </td>

                          {/* % de Asistencia */}
                          <td className="py-3 px-3 text-center">
                            <span className="font-bold text-xs text-slate-700">{attendanceRate}%</span>
                          </td>

                          {/* Aporte Obtenido a la Nota Final */}
                          <td className="py-3 px-4 text-center bg-emerald-50/30 border-l border-emerald-100">
                            <span className="font-black text-xs text-emerald-800 bg-emerald-100/70 px-2.5 py-1 rounded-lg">
                              {earnedPoints} / {course.weights.asistencia} pts
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* =========================================================================
            VIEW B: REGULAR ACTIVITIES SPREADSHEET MATRIX (COTIDIANO, PRUEBAS, TAREAS)
            ========================================================================= */
        courseStudents.length === 0 ? (
          <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center">
            <p className="text-sm text-slate-500 mb-2">No hay estudiantes en la sección {course.section}.</p>
          </div>
        ) : displayedActivities.length === 0 ? (
          <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 mx-auto flex items-center justify-center mb-3">
              <Award className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-800 text-base">No hay actividades creadas en este periodo</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1 mb-4">
              {readOnly
                ? 'Este ciclo escolar está cerrado en modo solo lectura y no tuvo actividades registradas en este rubro.'
                : 'Presiona el botón para agregar una tarea, trabajo cotidiano o examen asignándole su porcentaje.'}
            </p>
            {readOnly ? null : allEvalCategoriesComplete ? (
              <p className="text-xs font-bold text-amber-600">
                🔒 Todas las evaluaciones ya tienen el 100% de su porcentaje asignado.
              </p>
            ) : (
              <button
                onClick={() =>
                  onOpenNewActivity(
                    selectedCategoryId !== 'all' && selectedCategoryId !== 'cat-asistencia'
                      ? selectedCategoryId
                      : undefined
                  )
                }
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>
                  {selectedCategoryId !== 'all' && selectedCategoryId !== 'cat-asistencia' && selectedCatObj
                    ? `+ Crear Primera ${selectedCatObj.name.replace(/s$/, '')}`
                    : '+ Crear Primera Actividad'}
                </span>
              </button>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="overflow-x-auto max-h-[650px] relative">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-slate-50 sticky top-0 z-20 shadow-xs border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3 bg-slate-100/80 sticky left-0 z-30 w-10 text-center font-bold text-slate-500 border-r border-slate-200">
                      #
                    </th>
                    <th className="py-2.5 px-3 bg-slate-100/80 sticky left-10 z-30 w-64 font-bold text-slate-700 border-r border-slate-200">
                      Estudiante
                    </th>

                    {/* Dynamic Activity Columns with their exact percentage */}
                    {displayedActivities.map((act) => {
                      const cat = categories.find((c) => c.id === act.categoryId);
                      const actWeight = act.percentageValue || 0;
                      return (
                        <th
                          key={act.id}
                          className="py-2.5 px-3 text-center border-r border-slate-200 min-w-[140px] max-w-[180px]"
                          style={{ borderTop: `3px solid ${cat?.color || '#cbd5e1'}` }}
                        >
                          <div className="flex items-center justify-between gap-1 mb-1">
                            <span
                              className="text-[10px] font-bold px-1.5 py-0.5 rounded-md truncate max-w-[110px]"
                              style={{ backgroundColor: `${cat?.color}20`, color: cat?.color }}
                              title={`${cat?.name}: vale ${actWeight}%`}
                            >
                              {cat?.name} ({actWeight}%)
                            </span>
                            {!readOnly && (
                              <div className="flex items-center gap-0.5">
                                <button
                                  onClick={() => onEditActivity(act)}
                                  className="p-0.5 text-slate-400 hover:text-indigo-600 rounded"
                                  title="Editar actividad"
                                >
                                  <Edit2 className="w-3 h-3" />
                                </button>
                                <button
                                  onClick={() => {
                                    if (
                                      confirm(
                                        `¿Deseas eliminar la actividad "${act.title}" (${actWeight}% de ${cat?.name})?\n\nAl eliminarla se liberará su ${actWeight}% de la evaluación y se volverá a habilitar la opción de crear actividades en este rubro.`
                                      )
                                    ) {
                                      onDeleteActivity(act.id);
                                    }
                                  }}
                                  className="p-0.5 text-slate-400 hover:text-rose-600 rounded cursor-pointer"
                                  title="Eliminar actividad y liberar su porcentaje"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            )}
                          </div>

                          <div className="font-bold text-slate-800 text-xs truncate" title={act.title}>
                            {act.title}
                          </div>
                          <div className="text-[10px] text-slate-400 font-medium">
                            Sobre {act.maxScore} pts • <strong className="text-slate-600">{actWeight}%</strong>
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>

                {/* Body */}
                <tbody className="divide-y divide-slate-100 font-medium">
                  {sortedStudents.map((st, idx) => {
                    return (
                      <tr key={st.id} className="hover:bg-indigo-50/30 transition-colors group">
                        <td className="py-2.5 px-3 bg-white group-hover:bg-indigo-50/40 sticky left-0 z-10 text-center text-slate-400 font-mono border-r border-slate-200">
                          {idx + 1}
                        </td>

                        <td className="py-2.5 px-3 bg-white group-hover:bg-indigo-50/40 sticky left-10 z-10 border-r border-slate-200">
                          <button
                            type="button"
                            onClick={() => onOpenStudentDetail(st)}
                            className="text-left hover:text-indigo-600 transition-colors cursor-pointer group/name block"
                          >
                            <div className="font-bold text-slate-800 text-xs truncate max-w-[230px] group-hover/name:underline">
                              {st.lastName ? `${st.lastName}, ` : ''}{st.firstName}
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono">{st.code || '—'}</div>
                          </button>
                        </td>

                        {/* Grade Inputs with Live Earned Percentage */}
                        {displayedActivities.map((act) => {
                          const scoreVal = getGradeValue(st.id, act.id);
                          const numericScore = parseFloat(scoreVal);
                          const isUnderPass =
                            !isNaN(numericScore) && (numericScore / act.maxScore) * 100 < course.passingScore;
                          const actWeight = act.percentageValue || 0;
                          const earnedPercent =
                            !isNaN(numericScore) && act.maxScore > 0 && actWeight > 0
                              ? Math.round((numericScore / act.maxScore) * actWeight * 10) / 10
                              : null;

                          return (
                            <td key={act.id} className="py-2 px-2 text-center border-r border-slate-100">
                              <input
                                type="number"
                                min={0}
                                max={act.maxScore}
                                step={0.5}
                                value={scoreVal}
                                disabled={readOnly}
                                onChange={(e) => {
                                  if (!readOnly) {
                                    handleScoreChange(st.id, act.id, e.target.value, act.maxScore);
                                  }
                                }}
                                placeholder="—"
                                className={`w-16 px-1.5 py-1 text-center rounded-lg border text-xs font-bold transition-all outline-none ${
                                  readOnly
                                    ? 'border-slate-200 bg-slate-50 text-slate-700 cursor-not-allowed'
                                    : scoreVal === ''
                                    ? 'border-slate-200 bg-white text-slate-400 hover:border-slate-300'
                                    : isUnderPass
                                    ? 'border-rose-300 bg-rose-50/60 text-rose-700 focus:ring-2 focus:ring-rose-200'
                                    : 'border-slate-300 bg-white text-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100'
                                }`}
                              />
                              {earnedPercent !== null && (
                                <span className="text-[10px] text-indigo-700 font-bold block mt-0.5">
                                  {earnedPercent}%
                                </span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )
      )}
    </div>
  );
};

// Helper for category stats inside GradebookMatrix
function getCatUsage(
  cat: { id: string; weight: number },
  activities: Activity[],
  recordedDates: string[]
) {
  if (cat.id === 'cat-asistencia') {
    return { assigned: cat.weight, remaining: 0, isComplete: true, count: recordedDates.length };
  }
  const catActs = activities.filter((a) => a.categoryId === cat.id);
  const assigned = catActs.reduce((sum, a) => sum + (Number(a.percentageValue) || 0), 0);
  const remaining = Math.max(0, Math.round((cat.weight - assigned) * 10) / 10);
  const isComplete = remaining <= 0;
  return { assigned, remaining, isComplete, count: catActs.length };
}

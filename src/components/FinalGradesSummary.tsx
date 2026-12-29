import React, { useState } from 'react';
import { Course, Student, Activity, Grade, AttendanceRecord } from '../types';
import {
  Award,
  TrendingUp,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
} from 'lucide-react';
import { calculateCourseStatistics, calculateStudentPeriodSummary } from '../utils/gradeCalculations';

interface FinalGradesSummaryProps {
  course: Course;
  students: Student[];
  activities: Activity[];
  grades: Grade[];
  attendanceRecords: AttendanceRecord[];
  periodNumber: number;
  onChangePeriod: (period: number) => void;
  onOpenActivities: () => void;
  onOpenAttendance: () => void;
  onOpenStudentDetail: (student: Student) => void;
}

export const FinalGradesSummary: React.FC<FinalGradesSummaryProps> = ({
  course,
  students,
  activities,
  grades,
  attendanceRecords,
  periodNumber,
  onChangePeriod,
  onOpenActivities,
  onOpenAttendance,
  onOpenStudentDetail,
}) => {
  const [sortBy, setSortBy] = useState<'name' | 'grade-desc' | 'grade-asc'>('name');

  const courseStudents = students.filter((s) => s.courseId === course.id);

  const stats = calculateCourseStatistics(
    courseStudents,
    periodNumber,
    course.weights,
    course.passingScore,
    activities,
    grades,
    attendanceRecords,
    course.id
  );

  const sortedStudents = [...courseStudents].sort((a, b) => {
    if (sortBy === 'name') {
      return `${a.lastName} ${a.firstName}`.toLowerCase().localeCompare(
        `${b.lastName} ${b.firstName}`.toLowerCase()
      );
    }
    const sumA = calculateStudentPeriodSummary(
      a, periodNumber, course.weights, course.passingScore,
      activities, grades, attendanceRecords, course.id
    ).finalPeriodScore;
    const sumB = calculateStudentPeriodSummary(
      b, periodNumber, course.weights, course.passingScore,
      activities, grades, attendanceRecords, course.id
    ).finalPeriodScore;
    return sortBy === 'grade-desc' ? sumB - sumA : sumA - sumB;
  });

  const periodLabel = `${periodNumber}° Semestre`;
  const hasProyecto = (course.weights.proyecto || 0) > 0;

  return (
    <div className="space-y-6">
      {/* Top Banner with Period Selector */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-black px-2.5 py-1 rounded-xl bg-indigo-600 text-white text-base">
              {course.section}
            </span>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-800">
              Resumen y Notas Finales del Periodo • {course.grade}
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-2">
            <span>Asignatura: <strong className="text-slate-700">{course.name}</strong></span>
            <span>•</span>
            <span>Periodo activo: <strong className="text-indigo-600">{periodLabel}</strong></span>
            <span>•</span>
            <span>Mínimo para aprobar: <strong className="text-slate-700">{course.passingScore} pts</strong></span>
          </p>
        </div>

        {/* Indicador de Semestre Activo */}
        <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 font-extrabold text-xs self-start lg:self-center shrink-0 shadow-2xs">
          <Award className="w-4 h-4 text-indigo-600" />
          <span>{periodNumber}° Semestre</span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-1">
            <span>Promedio de la Sección</span>
            <TrendingUp className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-black text-indigo-600">{stats.averageGrade}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">sobre 100 puntos</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-1">
            <span>Tasa de Aprobación</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-black text-slate-800">{stats.passRate}%</div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {stats.passedCount} de {stats.totalStudents} estudiantes
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-1">
            <span>Nota Más Alta</span>
            <Award className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-slate-800">{stats.highestGrade}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">Punteo máximo</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-1">
            <span>Estudiantes en Riesgo</span>
            <AlertTriangle className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-black text-rose-600">{stats.failedCount}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">menor a {course.passingScore} pts</div>
        </div>
      </div>

      {/* Action / Sorting Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white px-5 py-3 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="flex items-center gap-2">
          <button
            onClick={onOpenActivities}
            className="text-xs font-bold text-indigo-600 hover:text-indigo-800 hover:underline flex items-center gap-1 cursor-pointer"
          >
            ← Ir a calificar Actividades (Cotidiano, Pruebas, Tareas)
          </button>
          <span className="text-slate-300">•</span>
          <button
            onClick={onOpenAttendance}
            className="text-xs font-bold text-emerald-600 hover:text-emerald-800 hover:underline flex items-center gap-1 cursor-pointer"
          >
            Pasar Asistencia
          </button>
        </div>

        <select
          value={sortBy}
          onChange={(e: any) => setSortBy(e.target.value)}
          className="text-xs px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 outline-none"
        >
          <option value="name">Ordenar por Apellidos</option>
          <option value="grade-desc">Mayor Nota Primero</option>
          <option value="grade-asc">Menor Nota Primero</option>
        </select>
      </div>

      {/* SÁBANA DE NOTAS FINALES */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider">
              <tr>
                <th className="py-3 px-3 w-10 text-center">#</th>
                <th className="py-3 px-4 min-w-[200px]">Estudiante</th>

                {/* Asistencia — calculada automáticamente desde registros */}
                <th className="py-3 px-3 text-center bg-emerald-50/50 border-r border-emerald-100">
                  <div className="text-emerald-800">Asistencia</div>
                  <div className="text-[10px] font-black text-emerald-600">{course.weights.asistencia}% • Auto</div>
                </th>

                <th className="py-3 px-3 text-center bg-blue-50/50 border-r border-blue-100">
                  <div className="text-blue-800">Cotidiano</div>
                  <div className="text-[11px] font-black text-blue-600">{course.weights.cotidiano}%</div>
                </th>

                <th className="py-3 px-3 text-center bg-red-50/50 border-r border-red-100">
                  <div className="text-red-800">Pruebas</div>
                  <div className="text-[11px] font-black text-red-600">{course.weights.pruebas}%</div>
                </th>

                <th className="py-3 px-3 text-center bg-amber-50/50 border-r border-amber-100">
                  <div className="text-amber-800">Tareas</div>
                  <div className="text-[11px] font-black text-amber-600">{course.weights.tareas}%</div>
                </th>

                {hasProyecto && (
                  <th className="py-3 px-3 text-center bg-violet-50/50 border-r border-violet-100">
                    <div className="text-violet-800">Proyecto</div>
                    <div className="text-[11px] font-black text-violet-600">{course.weights.proyecto}%</div>
                  </th>
                )}

                <th className="py-3 px-4 text-center bg-indigo-50 border-r border-indigo-100">
                  <div className="text-indigo-900 font-black">Nota Final</div>
                  <div className="text-[11px] font-black text-indigo-700">100 Pts</div>
                </th>

                <th className="py-3 px-3 text-center">Estado</th>
                <th className="py-3 px-3 text-right">Detalle</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {sortedStudents.length === 0 ? (
                <tr>
                  <td colSpan={hasProyecto ? 10 : 9} className="py-12 text-center text-sm text-slate-400">
                    No hay estudiantes en esta sección.
                  </td>
                </tr>
              ) : (
                sortedStudents.map((st, idx) => {
                  const summary = calculateStudentPeriodSummary(
                    st, periodNumber, course.weights, course.passingScore,
                    activities, grades, attendanceRecords, course.id
                  );

                  const cotidCat = summary.categories.find((c) => c.category.id === 'cat-cotidiano');
                  const pruebCat = summary.categories.find((c) => c.category.id === 'cat-pruebas');
                  const tareaCat = summary.categories.find((c) => c.category.id === 'cat-tareas');
                  const proyCat = summary.categories.find((c) => c.category.id === 'cat-proyecto');

                  return (
                    <tr key={st.id} className="hover:bg-indigo-50/30 transition-colors">
                      <td className="py-3 px-3 text-center text-slate-400 font-mono">{idx + 1}</td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-800 text-sm">
                          {st.lastName ? `${st.lastName}, ` : ''}{st.firstName}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">{st.code || '—'}</div>
                      </td>

                      {/* Asistencia — viene de registros automáticamente */}
                      <td className="py-3 px-3 text-center bg-emerald-50/20 border-r border-slate-100">
                        <div className="font-bold text-slate-800">
                          {summary.attendanceEarned}
                          <span className="text-[10px] text-slate-400 font-normal"> / {course.weights.asistencia}%</span>
                        </div>
                        <div className="text-[10px] text-emerald-700 font-semibold mt-0.5">
                          {summary.attendanceRate}% asist.
                        </div>
                      </td>

                      {/* Cotidiano */}
                      <td className="py-3 px-3 text-center bg-blue-50/20 border-r border-slate-100 font-bold text-slate-800">
                        <span>{cotidCat?.weightedContribution ?? 0}</span>
                        <span className="text-[10px] text-slate-400 font-normal"> / {course.weights.cotidiano}%</span>
                      </td>

                      {/* Pruebas */}
                      <td className="py-3 px-3 text-center bg-red-50/20 border-r border-slate-100 font-bold text-slate-800">
                        <span>{pruebCat?.weightedContribution ?? 0}</span>
                        <span className="text-[10px] text-slate-400 font-normal"> / {course.weights.pruebas}%</span>
                      </td>

                      {/* Tareas */}
                      <td className="py-3 px-3 text-center bg-amber-50/20 border-r border-slate-100 font-bold text-slate-800">
                        <span>{tareaCat?.weightedContribution ?? 0}</span>
                        <span className="text-[10px] text-slate-400 font-normal"> / {course.weights.tareas}%</span>
                      </td>

                      {/* Proyecto */}
                      {hasProyecto && (
                        <td className="py-3 px-3 text-center bg-violet-50/20 border-r border-slate-100 font-bold text-slate-800">
                          <span>{proyCat?.weightedContribution ?? 0}</span>
                          <span className="text-[10px] text-slate-400 font-normal"> / {course.weights.proyecto}%</span>
                        </td>
                      )}

                      {/* NOTA FINAL */}
                      <td className="py-3 px-4 text-center bg-indigo-50/40 border-r border-indigo-100">
                        <span
                          className={`font-black text-base ${
                            summary.isPassing ? 'text-indigo-900' : 'text-rose-600'
                          }`}
                        >
                          {summary.finalPeriodScore}
                        </span>
                      </td>

                      {/* Estado */}
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            summary.isPassing
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {summary.isPassing ? 'Aprobado' : 'En Riesgo'}
                        </span>
                      </td>

                      {/* Acciones */}
                      <td className="py-3 px-3 text-right">
                        <button
                          onClick={() => onOpenStudentDetail(st)}
                          className="p-1 text-slate-400 hover:text-indigo-600 rounded-lg hover:bg-indigo-50 transition-colors cursor-pointer"
                          title="Ver desglose completo"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

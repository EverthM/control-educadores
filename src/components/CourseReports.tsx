import React from 'react';
import { Course, Student, Activity, Grade, AttendanceRecord, buildCategoriesFromWeights } from '../types';
import {
  Printer,
  Award,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
} from 'lucide-react';
import { calculateCourseStatistics, calculateStudentPeriodSummary } from '../utils/gradeCalculations';

interface CourseReportsProps {
  course: Course;
  students: Student[];
  activities: Activity[];
  grades: Grade[];
  attendanceRecords: AttendanceRecord[];
  periodNumber: number;
  teacherName?: string;
}

export const CourseReports: React.FC<CourseReportsProps> = ({
  course,
  students,
  activities,
  grades,
  attendanceRecords,
  periodNumber,
  teacherName = 'Docente Titular',
}) => {
  const courseStudents = [...students]
    .filter((s) => s.courseId === course.id)
    .sort((a, b) =>
      `${a.lastName} ${a.firstName}`.toLowerCase().localeCompare(
        `${b.lastName} ${b.firstName}`.toLowerCase()
      )
    );
  const categories = buildCategoriesFromWeights(course.weights);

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

  const atRiskStudents = courseStudents.filter((s) => {
    const sum = calculateStudentPeriodSummary(
      s, periodNumber, course.weights, course.passingScore,
      activities, grades, attendanceRecords, course.id
    );
    return !sum.isPassing;
  });

  const handlePrint = () => {
    window.print();
  };

  const periodLabel = `${periodNumber}° Semestre`;

  return (
    <div className="space-y-6 print:space-y-0">
      {/* Top Banner — SOLO PANTALLA (no sale en el PDF) */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <div className="flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-indigo-600" />
            <h1 className="text-2xl font-bold text-slate-800">
              Acta Oficial y Estadísticas • Sección {course.section}
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Asignatura: <strong className="text-slate-700">{course.name}</strong> • {course.grade} • {periodLabel} •
            Mínimo para aprobar: <strong className="text-indigo-600">{course.passingScore} pts</strong>
          </p>
        </div>

        <button
          onClick={handlePrint}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs transition-all cursor-pointer shrink-0"
        >
          <Printer className="w-4 h-4" />
          Imprimir / Guardar PDF
        </button>
      </div>

      {/* KPI Cards — SOLO PANTALLA (no salen en el PDF) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 print:hidden">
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
            <span>Promedio de Sección</span>
            <TrendingUp className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-black text-indigo-600">{stats.averageGrade}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">sobre 100 puntos</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-1">
            <span>Nota Más Alta</span>
            <Award className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-slate-800">{stats.highestGrade}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">Mejor rendimiento</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-1">
            <span>En Riesgo</span>
            <AlertTriangle className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-black text-rose-600">{stats.failedCount}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">menor a {course.passingScore} pts</div>
        </div>
      </div>

      {/* At-risk students attention box — SOLO PANTALLA (no sale en el PDF) */}
      {atRiskStudents.length > 0 && (
        <div className="bg-rose-50/80 border border-rose-200 p-5 rounded-2xl print:hidden">
          <div className="flex items-center gap-2 text-rose-800 font-bold text-sm mb-2">
            <AlertTriangle className="w-5 h-5 text-rose-600" />
            Estudiantes que requieren reforzamiento en la sección {course.section}:
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {atRiskStudents.map((st) => {
              const sum = calculateStudentPeriodSummary(
                st, periodNumber, course.weights, course.passingScore,
                activities, grades, attendanceRecords, course.id
              );
              return (
                <div key={st.id} className="bg-white p-3 rounded-xl border border-rose-200 shadow-xs flex items-center justify-between">
                  <div>
                    <div className="font-bold text-xs text-slate-800">
                      {st.lastName ? `${st.lastName}, ` : ''}{st.firstName}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono">{st.code || 'S/N'}</div>
                  </div>
                  <span className="font-black text-xs px-2 py-1 bg-rose-100 text-rose-700 rounded-lg">
                    {sum.finalPeriodScore} pts
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Printable Report Section — LO QUE SALE EN EL PDF: solo datos del docente y notas finales */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs print:p-0 print:border-0 print:shadow-none">
        <div className="flex items-center justify-between mb-4 border-b pb-4 print:border-b-2 print:border-black">
          <div>
            <h2 className="text-lg font-bold text-slate-800 print:text-xl">
              ACTA OFICIAL DE CALIFICACIONES • SECCIÓN {course.section}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              <strong>Docente:</strong> {teacherName} • <strong>Ciclo Escolar:</strong> {course.academicYear || '2026'}
            </p>
          </div>
          <div className="text-right text-xs text-slate-600 space-y-0.5">
            <div><strong>Grado:</strong> {course.grade}</div>
            <div><strong>Sección:</strong> {course.section} ({course.modality || 'Presencial'})</div>
            <div><strong>Materia:</strong> {course.name}</div>
            <div><strong>Periodo:</strong> {periodLabel}</div>
          </div>
        </div>

        {/* Evaluation breakdown note — SOLO PANTALLA (no sale en el PDF) */}
        <div className="mb-4 p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs print:hidden">
          <span className="font-bold text-slate-700">Distribución de Evaluación Aplicada: </span>
          <span className="text-slate-600">
            Asistencia: {course.weights.asistencia}% • Cotidiano: {course.weights.cotidiano}% • Pruebas: {course.weights.pruebas}% • Tareas: {course.weights.tareas}%{(course.weights.proyecto || 0) > 0 ? ` • Proyecto: ${course.weights.proyecto}%` : ''} (Total 100% | Mínimo para aprobar: {course.passingScore} pts)
          </span>
        </div>

        {/* Table: en pantalla muestra desglose; en PDF SOLO muestra estudiante + Nota Final + Resultado */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-y border-slate-200 bg-slate-50 text-slate-600 font-bold uppercase print:bg-slate-100 print:border-black">
                <th className="py-2.5 px-3 w-10 text-center">#</th>
                <th className="py-2.5 px-3">Código</th>
                <th className="py-2.5 px-3">Apellidos y Nombres</th>
                {categories.map((c) => (
                  <th key={c.id} className="py-2.5 px-2 text-center print:hidden">
                    {c.name} ({c.weight}%)
                  </th>
                ))}
                <th className="py-2.5 px-3 text-center">Nota Final</th>
                <th className="py-2.5 px-3 text-center">Resultado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 print:divide-slate-300">
              {courseStudents.map((st, i) => {
                const sum = calculateStudentPeriodSummary(
                  st,
                  periodNumber,
                  course.weights,
                  course.passingScore,
                  activities,
                  grades,
                  attendanceRecords,
                  course.id
                );
                return (
                  <tr key={st.id} className="hover:bg-slate-50/50">
                    <td className="py-2.5 px-3 text-center text-slate-400 print:text-slate-700">{i + 1}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-500 print:text-slate-700">{st.code || '—'}</td>
                    <td className="py-2.5 px-3 font-bold text-slate-800">
                      {st.lastName ? `${st.lastName}, ` : ''}{st.firstName}
                    </td>
                    {categories.map((c) => {
                      if (c.id === 'cat-asistencia') {
                        return (
                          <td key={c.id} className="py-2.5 px-2 text-center text-slate-600 font-bold print:hidden">
                            {sum.attendanceEarned}
                          </td>
                        );
                      }
                      const catSum = sum.categories.find((cs) => cs.category.id === c.id);
                      return (
                        <td key={c.id} className="py-2.5 px-2 text-center text-slate-600 print:hidden">
                          {catSum?.weightedContribution !== undefined ? catSum.weightedContribution : '0'}
                        </td>
                      );
                    })}
                    <td className="py-2.5 px-3 text-center font-bold text-slate-800">
                      {sum.finalPeriodScore}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          sum.isPassing ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {sum.isPassing ? 'APROBADO' : 'REPROBADO'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Signature Line — visible al imprimir en PDF */}
        <div className="hidden print:grid grid-cols-2 gap-12 mt-16 pt-8 text-center text-xs">
          <div>
            <div className="border-t border-black w-48 mx-auto mb-1"></div>
            <p className="font-bold">Firma del Docente</p>
            <p className="text-slate-500">{teacherName}</p>
          </div>
          <div>
            <div className="border-t border-black w-48 mx-auto mb-1"></div>
            <p className="font-bold">Firma de Dirección</p>
            <p className="text-slate-500">Visto Bueno</p>
          </div>
        </div>
      </div>
    </div>
  );
};

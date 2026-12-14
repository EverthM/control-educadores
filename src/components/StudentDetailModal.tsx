import React from 'react';
import { Activity, AttendanceRecord, Course, Grade, Student, buildCategoriesFromWeights } from '../types';
import { Award, CheckCircle2, AlertTriangle, User, Calendar, UserCheck } from 'lucide-react';
import { calculateStudentPeriodSummary } from '../utils/gradeCalculations';

interface StudentDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: Student | null;
  course: Course;
  periodNumber: number;
  activities: Activity[];
  grades: Grade[];
  attendanceRecords: AttendanceRecord[];
}

export const StudentDetailModal: React.FC<StudentDetailModalProps> = ({
  isOpen,
  onClose,
  student,
  course,
  periodNumber,
  activities,
  grades,
  attendanceRecords,
}) => {
  if (!isOpen || !student) return null;

  const categories = buildCategoriesFromWeights(course.weights);
  const summary = calculateStudentPeriodSummary(
    student,
    periodNumber,
    course.weights,
    course.passingScore,
    activities,
    grades,
    attendanceRecords,
    course.id
  );

  const periodActivities = activities.filter(
    (a) => a.courseId === course.id && a.periodNumber === periodNumber
  );

  const studentAttendance = attendanceRecords.filter(
    (a) => a.courseId === course.id && a.studentId === student.id
  );

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 my-8">
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-600 to-indigo-800 p-6 text-white relative">
          <button
            onClick={onClose}
            className="absolute right-4 top-4 text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10"
          >
            ✕
          </button>

          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center border border-white/20 text-white font-bold text-lg">
              {student.firstName[0]}
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">
                {student.lastName ? `${student.lastName}, ` : ''}{student.firstName}
              </h2>
              <div className="text-xs text-indigo-200 mt-0.5">
                Código: <span className="font-mono">{student.code || 'S/N'}</span> • {course.grade} ({course.section})
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-indigo-500/40 flex items-center justify-between">
            <span className="text-xs text-indigo-200">
              Materia: <strong>{course.name}</strong> • Periodo {periodNumber}
            </span>
            <div className="flex items-center gap-2">
              <span className="text-xs text-indigo-200">Nota del Periodo:</span>
              <span
                className={`text-lg font-black px-2.5 py-0.5 rounded-lg ${
                  summary.isPassing ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'
                }`}
              >
                {summary.finalPeriodScore} / 100
              </span>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
          {/* Status banner */}
          <div
            className={`p-3.5 rounded-xl border flex items-center gap-3 text-xs font-medium ${
              summary.isPassing
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-rose-50 text-rose-800 border-rose-200'
            }`}
          >
            {summary.isPassing ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
            )}
            <div>
              <div className="font-bold text-sm">
                {summary.isPassing ? 'Rendimiento Aprobatorio' : 'En Riesgo Académico'}
              </div>
              <div className="mt-0.5">
                {summary.isPassing
                  ? `El estudiante supera el punteo mínimo de aprobación (${course.passingScore} pts).`
                  : `El estudiante se encuentra por debajo del punteo mínimo (${course.passingScore} pts).`}
              </div>
            </div>
          </div>

          {/* Breakdown by Category */}
          <div>
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2.5">
              Desglose de Componentes de Evaluación
            </h4>
            <div className="space-y-3">
              {/* Asistencia (Calculada automáticamente) */}
              <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/40">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-bold text-emerald-900 flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                    Asistencia ({course.weights.asistencia}%) • Automática
                  </span>
                  <span className="font-bold text-emerald-800">
                    Aporte: {summary.attendanceEarned} / {course.weights.asistencia} pts
                  </span>
                </div>
                <div className="w-full h-2 bg-emerald-100 rounded-full overflow-hidden mb-1">
                  <div
                    style={{ width: `${Math.min(100, summary.attendanceRate)}%` }}
                    className="h-full rounded-full bg-emerald-500 transition-all"
                  />
                </div>
                <div className="flex justify-between text-[11px] text-emerald-700">
                  <span>{studentAttendance.length} fecha(s) registrada(s)</span>
                  <span>Tasa: {summary.attendanceRate}% de asistencia</span>
                </div>
              </div>

              {/* Cotidiano, Pruebas, Tareas */}
              {summary.categories.map((cSum) => {
                const percentOfCat = cSum.averageScore !== null ? cSum.averageScore : 0;
                return (
                  <div key={cSum.category.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50/50">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-bold text-slate-800 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: cSum.category.color }} />
                        {cSum.category.name} ({cSum.category.weight}%)
                      </span>
                      <span className="font-bold text-slate-700">
                        Aporte: {cSum.weightedContribution} / {cSum.category.weight} pts
                      </span>
                    </div>

                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden mb-1">
                      <div
                        style={{
                          width: `${Math.min(100, percentOfCat)}%`,
                          backgroundColor: cSum.category.color,
                        }}
                        className="h-full rounded-full transition-all"
                      />
                    </div>

                    <div className="flex justify-between text-[11px] text-slate-400">
                      <span>{cSum.activitiesCount} actividad(es) registradas</span>
                      <span>Promedio: {cSum.averageScore !== null ? `${cSum.averageScore}%` : 'Sin notas'}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Detailed list of activities */}
          <div>
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2.5">
              Calificaciones Individuales
            </h4>
            {periodActivities.length === 0 ? (
              <p className="text-xs text-slate-400 italic">No hay actividades registradas en este periodo.</p>
            ) : (
              <div className="space-y-1.5">
                {periodActivities.map((act) => {
                  const g = grades.find((gr) => gr.studentId === student.id && gr.activityId === act.id);
                  const cat = categories.find((c) => c.id === act.categoryId);
                  return (
                    <div
                      key={act.id}
                      className="p-2.5 rounded-xl border border-slate-200 flex items-center justify-between text-xs bg-white"
                    >
                      <div>
                        <div className="font-bold text-slate-800">{act.title}</div>
                        <div className="text-[10px] text-slate-400 flex items-center gap-2 mt-0.5">
                          <span style={{ color: cat?.color }} className="font-semibold">
                            {cat?.name}
                          </span>
                          {act.date && <span>• {act.date}</span>}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-sm text-slate-800">
                          {g !== undefined && g.score !== undefined && !isNaN(g.score) ? g.score : '—'}{' '}
                          <span className="text-[10px] text-slate-400 font-normal">/ {act.maxScore}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 text-right">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { Course, Student, AttendanceRecord, AttendanceStatus } from '../types';
import { getLocalTodayDate } from '../utils/dateUtils';
import {
  Calendar,
  CheckCircle2,
  XCircle,
  Clock,
  ShieldCheck,
  UserCheck,
  Trash2,
  History,
  X,
  Check,
  Lock,
} from 'lucide-react';

interface AttendanceManagerProps {
  course: Course;
  students: Student[];
  attendanceRecords: AttendanceRecord[];
  periodNumber?: number;
  readOnly?: boolean;
  onSaveAttendanceRecord: (record: AttendanceRecord) => void;
  onSaveBulkAttendanceRecords?: (records: AttendanceRecord[]) => void;
  onDeleteAttendanceRecord?: (recordId: string) => void;
  onMarkAllPresent: (date: string) => void;
  onOpenFinalGrades: () => void;
}

export const AttendanceManager: React.FC<AttendanceManagerProps> = ({
  course,
  students,
  attendanceRecords,
  periodNumber = 1,
  readOnly = false,
  onSaveAttendanceRecord,
  onSaveBulkAttendanceRecords,
  onDeleteAttendanceRecord,
  onMarkAllPresent,
  onOpenFinalGrades,
}) => {
  // Get today in local YYYY-MM-DD
  const getTodayDate = () => getLocalTodayDate();

  // Student modal for taking individual attendance
  const [modalStudent, setModalStudent] = useState<Student | null>(null);
  const [modalDate, setModalDate] = useState<string>(getTodayDate());
  const [modalStatus, setModalStatus] = useState<AttendanceStatus>('present');
  const [modalNote, setModalNote] = useState<string>('');
  const [modalSavedAlert, setModalSavedAlert] = useState<boolean>(false);

  // Bulk roll-call modal for taking attendance for the whole class at once
  const [isBulkModalOpen, setIsBulkModalOpen] = useState<boolean>(false);
  const [bulkDate, setBulkDate] = useState<string>(getTodayDate());
  const [bulkStatuses, setBulkStatuses] = useState<Record<string, AttendanceStatus>>({});

  // Filter attendance records by course AND current semester
  const courseStudents = students
    .filter((s) => s.courseId === course.id)
    .sort((a, b) =>
      `${a.lastName} ${a.firstName}`.toLowerCase().localeCompare(
        `${b.lastName} ${b.firstName}`.toLowerCase()
      )
    );
  const courseAttendance = attendanceRecords.filter(
    (a) => a.courseId === course.id && (a.periodNumber ?? 1) === periodNumber
  );

  // Get unique recorded dates for this section
  const recordedDates = Array.from(new Set(courseAttendance.map((a) => a.date))).sort().reverse();

  // Status helper info
  const getStatusBadge = (status: AttendanceStatus) => {
    switch (status) {
      case 'present':
        return {
          label: 'Presente',
          short: 'P',
          bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          dot: 'bg-emerald-500',
          icon: CheckCircle2,
        };
      case 'absent':
        return {
          label: 'Ausente',
          short: 'A',
          bg: 'bg-rose-50 text-rose-700 border-rose-200',
          dot: 'bg-rose-500',
          icon: XCircle,
        };
      case 'late':
        return {
          label: 'Tardía',
          short: 'T',
          bg: 'bg-amber-50 text-amber-700 border-amber-200',
          dot: 'bg-amber-500',
          icon: Clock,
        };
      case 'excused':
        return {
          label: 'Justificada',
          short: 'J',
          bg: 'bg-blue-50 text-blue-700 border-blue-200',
          dot: 'bg-blue-500',
          icon: ShieldCheck,
        };
    }
  };

  // Get status of a student for the selected date
  const getRecordForStudent = (studentId: string, date: string): AttendanceRecord | undefined => {
    return courseAttendance.find((a) => a.studentId === studentId && a.date === date);
  };

  // Open modal to take attendance for a specific student
  const handleOpenStudentAttendance = (student: Student) => {
    setModalStudent(student);
    const today = getTodayDate();
    setModalDate(today);

    const existingForToday = getRecordForStudent(student.id, today);
    if (existingForToday) {
      setModalStatus(existingForToday.status);
      setModalNote(existingForToday.note || '');
    } else {
      setModalStatus('present');
      setModalNote('');
    }
    setModalSavedAlert(false);
  };

  // Change date inside modal and load existing record if any
  const handleModalDateChange = (date: string) => {
    setModalDate(date);
    if (modalStudent) {
      const existing = getRecordForStudent(modalStudent.id, date);
      if (existing) {
        setModalStatus(existing.status);
        setModalNote(existing.note || '');
      }
    }
  };

  // Save from individual student modal
  const handleSaveModalAttendance = (statusToSave?: AttendanceStatus) => {
    if (!modalStudent) return;
    const finalStatus = statusToSave || modalStatus;

    onSaveAttendanceRecord({
      id: `att-${course.id}-${modalStudent.id}-${modalDate}-p${periodNumber}`,
      courseId: course.id,
      studentId: modalStudent.id,
      date: modalDate,
      status: finalStatus,
      periodNumber,
      note: modalNote.trim() || undefined,
    });

    setModalSavedAlert(true);
    setTimeout(() => {
      setModalSavedAlert(false);
    }, 2000);
  };

  // Open bulk roll-call modal (pre-filling existing records for date, or defaulting to 'present')
  const loadBulkStatusesForDate = (targetDate: string) => {
    const initial: Record<string, AttendanceStatus> = {};
    for (const st of courseStudents) {
      const existing = getRecordForStudent(st.id, targetDate);
      initial[st.id] = existing ? existing.status : 'present';
    }
    setBulkStatuses(initial);
  };

  const handleOpenBulkModal = () => {
    const today = getTodayDate();
    setBulkDate(today);
    loadBulkStatusesForDate(today);
    setIsBulkModalOpen(true);
  };

  const handleBulkDateChange = (newDate: string) => {
    setBulkDate(newDate);
    loadBulkStatusesForDate(newDate);
  };

  const handleSetAllBulkStatus = (status: AttendanceStatus) => {
    const updated: Record<string, AttendanceStatus> = {};
    for (const st of courseStudents) {
      updated[st.id] = status;
    }
    setBulkStatuses(updated);
  };

  const handleSaveBulkAttendance = () => {
    const recordsToSave: AttendanceRecord[] = courseStudents.map((st) => ({
      id: `att-${course.id}-${st.id}-${bulkDate}-p${periodNumber}`,
      courseId: course.id,
      studentId: st.id,
      date: bulkDate,
      status: bulkStatuses[st.id] || 'present',
      periodNumber,
    }));

    if (onSaveBulkAttendanceRecords) {
      onSaveBulkAttendanceRecords(recordsToSave);
    } else {
      for (const rec of recordsToSave) {
        onSaveAttendanceRecord(rec);
      }
    }
    setIsBulkModalOpen(false);
  };

  // Calculate accumulated attendance stats per student
  const calculateStudentAttendanceStats = (studentId: string) => {
    const studentRecords = courseAttendance.filter((a) => a.studentId === studentId);
    if (studentRecords.length === 0) {
      return {
        totalDays: 0,
        presentDays: 0,
        absentDays: 0,
        lateDays: 0,
        excusedDays: 0,
        attendanceRate: 100, // Default 100% if no records yet
        earnedPoints: course.weights.asistencia, // Full points default
        records: [],
      };
    }

    const sortedRecords = [...studentRecords].sort((a, b) => b.date.localeCompare(a.date));
    const present = studentRecords.filter((r) => r.status === 'present').length;
    const absent = studentRecords.filter((r) => r.status === 'absent').length;
    const late = studentRecords.filter((r) => r.status === 'late').length;
    const excused = studentRecords.filter((r) => r.status === 'excused').length;

    // Weight: present = 1, excused = 1, late = 0.8, absent = 0
    const weightedDays = present + excused + late * 0.8;
    const rate = Math.round((weightedDays / studentRecords.length) * 100);
    const earned = Math.round((rate / 100) * course.weights.asistencia * 10) / 10;

    return {
      totalDays: studentRecords.length,
      presentDays: present,
      absentDays: absent,
      lateDays: late,
      excusedDays: excused,
      attendanceRate: rate,
      earnedPoints: earned,
      records: sortedRecords,
    };
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-black px-2.5 py-1 rounded-xl bg-indigo-600 text-white text-base">
              {course.section}
            </span>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-800">
              Control de Asistencia • {course.grade} ({course.name})
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-2">
            <span>
              La asistencia aporta el <strong>{course.weights.asistencia}%</strong> de la nota final de esta sección.
            </span>
            <span>•</span>
            <span>{courseStudents.length} estudiantes</span>
            <span>•</span>
            <span>{recordedDates.length} fechas registradas</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {readOnly ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
              <Lock className="w-3.5 h-3.5 text-amber-600" />
              Solo Lectura
            </span>
          ) : (
            courseStudents.length > 0 && (
              <button
                type="button"
                onClick={handleOpenBulkModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-all cursor-pointer shrink-0"
              >
                <UserCheck className="w-4 h-4" />
                Pasar Lista a Todos
              </button>
            )
          )}
          <button
            onClick={onOpenFinalGrades}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs border border-indigo-200 transition-all cursor-pointer shrink-0"
          >
            Ver Sábana de Notas Finales →
          </button>
        </div>
      </div>

      {/* Main Table of Students with Attendance */}
      {courseStudents.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center">
          <p className="text-sm text-slate-500">No hay estudiantes matriculados en esta sección.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4 w-12 text-center">#</th>
                  <th className="py-3 px-4">Estudiante</th>
                  {!readOnly && <th className="py-3 px-4 text-center">Tomar Asistencia</th>}
                  <th className="py-3 px-4">Fechas Registradas y su Asistencia</th>
                  <th className="py-3 px-4 text-center">
                    Aporte ({course.weights.asistencia}%)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {courseStudents.map((st, idx) => {
                  const stats = calculateStudentAttendanceStats(st.id);

                  return (
                    <tr key={st.id} className="hover:bg-slate-50/70 transition-colors align-top">
                        <td className="py-3.5 px-4 text-center text-slate-400 font-mono">{idx + 1}</td>
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-800 text-sm">
                            {st.lastName ? `${st.lastName}, ` : ''}{st.firstName}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono">{st.code || '—'}</div>
                        </td>

                        {/* Opción para tomar asistencia del alumno */}
                        {!readOnly && (
                          <td className="py-3.5 px-4 text-center">
                            <button
                              type="button"
                              onClick={() => handleOpenStudentAttendance(st)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs border border-indigo-200 transition-all cursor-pointer shadow-2xs hover:shadow-xs active:scale-95"
                            >
                              <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                              <span>Tomar Asistencia</span>
                            </button>
                          </td>
                        )}

                        {/* Muestra de Fechas y su Asistencia Registrada — todas visibles en wrap */}
                        <td className="py-3.5 px-4 max-w-xs">
                          {stats.records.length === 0 ? (
                            <span className="text-[11px] text-slate-400 italic">Sin fechas registradas</span>
                          ) : (
                            <div className="flex flex-wrap gap-1.5">
                              {stats.records.map((rec) => {
                                const badge = getStatusBadge(rec.status);
                                return (
                                  <span
                                    key={rec.id}
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[11px] font-bold ${badge.bg}`}
                                    title={`Fecha: ${rec.date} • ${badge.label}${rec.note ? ` • Nota: ${rec.note}` : ''}`}
                                  >
                                    <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`}></span>
                                    <span>{rec.date}</span>
                                    <span className="opacity-70">({badge.short})</span>
                                  </span>
                                );
                              })}
                            </div>
                          )}
                        </td>

                        {/* Earned points towards period grade */}
                        <td className="py-3.5 px-4 text-center">
                          <div className="flex flex-col items-center">
                            <span className="font-black text-sm text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-lg border border-emerald-200/60">
                              {stats.earnedPoints} / {course.weights.asistencia} pts
                            </span>
                            <span className="text-[10px] text-slate-400 mt-0.5">
                              {stats.attendanceRate}% ({stats.presentDays}P • {stats.absentDays}A • {stats.lateDays}T)
                            </span>
                          </div>
                        </td>
                      </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: TOMAR ASISTENCIA INDIVIDUAL POR ALUMNO */}
      {modalStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-800">
                    Tomar Asistencia • {modalStudent.firstName} {modalStudent.lastName}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Sección {course.section} • {course.grade}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalStudent(null)}
                className="w-8 h-8 rounded-full hover:bg-slate-200 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-5 overflow-y-auto">
              {/* Alert Feedback when saved */}
              {modalSavedAlert && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold flex items-center gap-2 animate-in fade-in">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>¡Asistencia guardada con éxito para la fecha {modalDate}!</span>
                </div>
              )}

              {/* Fecha capturada */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  📅 Fecha de Asistencia:
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={modalDate}
                    onChange={(e) => handleModalDateChange(e.target.value)}
                    className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-bold text-slate-800 focus:border-indigo-500 outline-none shadow-2xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleModalDateChange(getTodayDate())}
                    className="px-3 py-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs border border-indigo-200 transition-colors cursor-pointer"
                  >
                    Hoy
                  </button>
                </div>
              </div>

              {/* Selector de Asistencia (Botones Grandes) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Seleccionar Estado de Asistencia:
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {/* Presente */}
                  <button
                    type="button"
                    onClick={() => {
                      setModalStatus('present');
                      handleSaveModalAttendance('present');
                    }}
                    className={`p-3.5 rounded-2xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                      modalStatus === 'present'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-md ring-2 ring-emerald-300'
                        : 'bg-emerald-50/60 hover:bg-emerald-100/70 border-emerald-200 text-emerald-800'
                    }`}
                  >
                    <CheckCircle2 className="w-5 h-5 shrink-0" />
                    <div>
                      <div className="font-bold text-sm">Presente</div>
                      <div className={`text-[10px] ${modalStatus === 'present' ? 'text-emerald-100' : 'text-emerald-600'}`}>
                        Asistió a clases puntualmente
                      </div>
                    </div>
                  </button>

                  {/* Ausente */}
                  <button
                    type="button"
                    onClick={() => {
                      setModalStatus('absent');
                      handleSaveModalAttendance('absent');
                    }}
                    className={`p-3.5 rounded-2xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                      modalStatus === 'absent'
                        ? 'bg-rose-600 text-white border-rose-600 shadow-md ring-2 ring-rose-300'
                        : 'bg-rose-50/60 hover:bg-rose-100/70 border-rose-200 text-rose-800'
                    }`}
                  >
                    <XCircle className="w-5 h-5 shrink-0" />
                    <div>
                      <div className="font-bold text-sm">Ausente</div>
                      <div className={`text-[10px] ${modalStatus === 'absent' ? 'text-rose-100' : 'text-rose-600'}`}>
                        Falta no justificada
                      </div>
                    </div>
                  </button>

                  {/* Tardía */}
                  <button
                    type="button"
                    onClick={() => {
                      setModalStatus('late');
                      handleSaveModalAttendance('late');
                    }}
                    className={`p-3.5 rounded-2xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                      modalStatus === 'late'
                        ? 'bg-amber-600 text-white border-amber-600 shadow-md ring-2 ring-amber-300'
                        : 'bg-amber-50/60 hover:bg-amber-100/70 border-amber-200 text-amber-800'
                    }`}
                  >
                    <Clock className="w-5 h-5 shrink-0" />
                    <div>
                      <div className="font-bold text-sm">Tardía</div>
                      <div className={`text-[10px] ${modalStatus === 'late' ? 'text-amber-100' : 'text-amber-700'}`}>
                        Llegada con retraso
                      </div>
                    </div>
                  </button>

                  {/* Justificada */}
                  <button
                    type="button"
                    onClick={() => {
                      setModalStatus('excused');
                      handleSaveModalAttendance('excused');
                    }}
                    className={`p-3.5 rounded-2xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                      modalStatus === 'excused'
                        ? 'bg-blue-600 text-white border-blue-600 shadow-md ring-2 ring-blue-300'
                        : 'bg-blue-50/60 hover:bg-blue-100/70 border-blue-200 text-blue-800'
                    }`}
                  >
                    <ShieldCheck className="w-5 h-5 shrink-0" />
                    <div>
                      <div className="font-bold text-sm">Justificada</div>
                      <div className={`text-[10px] ${modalStatus === 'excused' ? 'text-blue-100' : 'text-blue-600'}`}>
                        Con justificante médico / aviso
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Campo de Observación opcional */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Observación o Justificación (Opcional):
                </label>
                <input
                  type="text"
                  placeholder="Ej. Justificante médico entregado por los padres..."
                  value={modalNote}
                  onChange={(e) => setModalNote(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-800 focus:border-indigo-500 outline-none shadow-2xs"
                />
              </div>

              {/* Historial de Fechas y Asistencias de este alumno */}
              <div className="pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-xs text-slate-700 flex items-center gap-1.5">
                    <History className="w-4 h-4 text-indigo-600" />
                    Fechas y Asistencia Registradas para este Alumno:
                  </span>
                </div>

                {calculateStudentAttendanceStats(modalStudent.id).records.length === 0 ? (
                  <div className="p-4 bg-slate-50 rounded-xl text-center text-xs text-slate-400">
                    Aún no hay asistencias guardadas para este estudiante.
                  </div>
                ) : (
                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {calculateStudentAttendanceStats(modalStudent.id).records.map((rec) => {
                      const badge = getStatusBadge(rec.status);
                      return (
                        <div
                          key={rec.id}
                          className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 hover:bg-slate-100/80 transition-colors"
                        >
                          <div className="flex items-center gap-2.5">
                            <Calendar className="w-4 h-4 text-slate-400" />
                            <div>
                              <div className="font-bold text-xs text-slate-800">{rec.date}</div>
                              {rec.note && <div className="text-[10px] text-slate-500 italic">{rec.note}</div>}
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-bold ${badge.bg}`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`}></span>
                              <span>{badge.label}</span>
                            </span>

                            {onDeleteAttendanceRecord && (
                              <button
                                type="button"
                                onClick={() => onDeleteAttendanceRecord(rec.id)}
                                className="p-1 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                                title="Eliminar registro"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalStudent(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200 transition-colors cursor-pointer"
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={() => {
                  handleSaveModalAttendance();
                  setModalStudent(null);
                }}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
              >
                Guardar y Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: PASAR LISTA A TODOS LOS ESTUDIANTES */}
      {isBulkModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold shrink-0">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-800">
                    Pasar Lista a Todos • Sección {course.section}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Marca o ajusta la asistencia de cada estudiante y guarda todo en un solo clic.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsBulkModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-200 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Date & Quick Actions */}
            <div className="px-6 py-4 border-b border-slate-100 bg-white space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-700">📅 Fecha:</span>
                  <input
                    type="date"
                    value={bulkDate}
                    onChange={(e) => handleBulkDateChange(e.target.value)}
                    className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-800 focus:border-indigo-500 outline-none shadow-2xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleBulkDateChange(getTodayDate())}
                    className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs border border-indigo-200 transition-colors cursor-pointer"
                  >
                    Hoy
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => handleSetAllBulkStatus('present')}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Marcar todos Presentes
                </button>
              </div>

              {/* Live summary badges */}
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Presentes: {courseStudents.filter((s) => (bulkStatuses[s.id] || 'present') === 'present').length}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                  Ausentes: {courseStudents.filter((s) => bulkStatuses[s.id] === 'absent').length}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                  Tardías: {courseStudents.filter((s) => bulkStatuses[s.id] === 'late').length}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                  Justificadas: {courseStudents.filter((s) => bulkStatuses[s.id] === 'excused').length}
                </span>
              </div>
            </div>

            {/* Scrollable Student List with Quick Check Buttons */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 px-6">
              {courseStudents.map((st, idx) => {
                const currentStatus = bulkStatuses[st.id] || 'present';
                return (
                  <div
                    key={st.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-xs font-mono text-slate-400 w-6 text-right shrink-0">
                        {idx + 1}.
                      </span>
                      <div className="min-w-0">
                        <div className="font-bold text-slate-800 text-xs sm:text-sm truncate">
                          {st.lastName ? `${st.lastName}, ` : ''}{st.firstName}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">{st.code || '—'}</div>
                      </div>
                    </div>

                    {/* 4 Status Check Buttons */}
                    <div className="grid grid-cols-4 gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setBulkStatuses((prev) => ({ ...prev, [st.id]: 'present' }))
                        }
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer flex items-center justify-center gap-1 ${
                          currentStatus === 'present'
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-emerald-50 hover:text-emerald-700'
                        }`}
                      >
                        <Check className="w-3 h-3" />
                        <span>Presente</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setBulkStatuses((prev) => ({ ...prev, [st.id]: 'absent' }))
                        }
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer flex items-center justify-center gap-1 ${
                          currentStatus === 'absent'
                            ? 'bg-rose-600 text-white border-rose-600 shadow-2xs'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-rose-50 hover:text-rose-700'
                        }`}
                      >
                        <XCircle className="w-3 h-3" />
                        <span>Ausente</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setBulkStatuses((prev) => ({ ...prev, [st.id]: 'late' }))
                        }
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer flex items-center justify-center gap-1 ${
                          currentStatus === 'late'
                            ? 'bg-amber-500 text-white border-amber-500 shadow-2xs'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-amber-50 hover:text-amber-700'
                        }`}
                      >
                        <Clock className="w-3 h-3" />
                        <span>Tardía</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setBulkStatuses((prev) => ({ ...prev, [st.id]: 'excused' }))
                        }
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer flex items-center justify-center gap-1 ${
                          currentStatus === 'excused'
                            ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-blue-50 hover:text-blue-700'
                        }`}
                      >
                        <ShieldCheck className="w-3 h-3" />
                        <span>Justif.</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-100 bg-slate-50/70 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsBulkModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200 transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSaveBulkAttendance}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                Guardar Lista ({courseStudents.length} alumnos)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

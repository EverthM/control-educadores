import React, { useMemo, useState } from 'react';
import { Activity, AttendanceRecord, Course, EducationLevel, Grade, Student, getCourseLevel } from '../types';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  Lock,
  Printer,
  School,
  TrendingUp,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { calculateStudentPeriodSummary } from '../utils/gradeCalculations';

interface AnnualReportsViewProps {
  teacherName?: string;
  selectedLevel: EducationLevel;
  selectedYear: string;
  isYearClosed: boolean;
  courses: Course[];
  students: Student[];
  activities: Activity[];
  grades: Grade[];
  attendanceRecords: AttendanceRecord[];
  onBackToStart: () => void;
}

interface SectionGroup {
  key: string;
  grade: string;
  section: string;
  name: string;
  modality: string;
  passingScore: number;
  sem1Course?: Course;
  sem2Course?: Course;
}

interface AnnualStudentRow {
  key: string;
  code: string;
  firstName: string;
  lastName: string;
  sem1Score: number | null;
  sem2Score: number | null;
  annualScore: number;
  isPassing: boolean;
  hasBothSemesters: boolean;
}

function normalizeText(value?: string): string {
  return (value || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

export const AnnualReportsView: React.FC<AnnualReportsViewProps> = ({
  teacherName = 'Docente Titular',
  selectedLevel,
  selectedYear,
  isYearClosed,
  courses,
  students,
  activities,
  grades,
  attendanceRecords,
  onBackToStart,
}) => {
  const levelLabel = selectedLevel === 'primaria' ? 'Primaria' : 'Secundaria';

  // Filter courses belonging to the selected academic level + year
  const yearCourses = useMemo(
    () =>
      courses.filter(
        (c) => (c.academicYear || '2026') === selectedYear && getCourseLevel(c) === selectedLevel
      ),
    [courses, selectedYear, selectedLevel]
  );

  // Pair 1° Semestre and 2° Semestre courses belonging to the same (grade + section + subject)
  const sectionGroups = useMemo<SectionGroup[]>(() => {
    const map = new Map<string, SectionGroup>();

    for (const c of yearCourses) {
      const key = `${normalizeText(c.grade)}|${normalizeText(c.section)}|${normalizeText(c.name)}`;
      const existing = map.get(key);
      const sem = c.semester ?? 1;

      if (!existing) {
        map.set(key, {
          key,
          grade: c.grade,
          section: c.section,
          name: c.name,
          modality: c.modality || 'Presencial',
          passingScore: c.passingScore || 65,
          sem1Course: sem === 1 ? c : undefined,
          sem2Course: sem === 2 ? c : undefined,
        });
      } else {
        if (sem === 1 && !existing.sem1Course) existing.sem1Course = c;
        if (sem === 2 && !existing.sem2Course) existing.sem2Course = c;
      }
    }

    return Array.from(map.values()).sort((a, b) =>
      `${a.grade} ${a.section} ${a.name}`.localeCompare(`${b.grade} ${b.section} ${b.name}`)
    );
  }, [yearCourses]);

  const [selectedGroupKey, setSelectedGroupKey] = useState<string>(
    () => sectionGroups[0]?.key || ''
  );

  const activeGroup =
    sectionGroups.find((g) => g.key === selectedGroupKey) || sectionGroups[0] || null;

  // Build unified student rows combining 1° Semestre and 2° Semestre
  const annualRows = useMemo<AnnualStudentRow[]>(() => {
    if (!activeGroup) return [];

    const { sem1Course, sem2Course, passingScore } = activeGroup;

    // Detect if a single course also holds periodNumber=2 data directly (fallback for older data)
    const sem1HasLegacyPeriod2Data = Boolean(
      sem1Course &&
        !sem2Course &&
        (activities.some((a) => a.courseId === sem1Course.id && a.periodNumber === 2) ||
          attendanceRecords.some(
            (r) => r.courseId === sem1Course.id && (r.periodNumber ?? 1) === 2
          ))
    );

    const sem1Students = sem1Course
      ? students.filter((s) => s.courseId === sem1Course.id)
      : [];
    const sem2Students = sem2Course
      ? students.filter((s) => s.courseId === sem2Course.id)
      : [];

    const studentMap = new Map<
      string,
      {
        code: string;
        firstName: string;
        lastName: string;
        sem1Student?: Student;
        sem2Student?: Student;
      }
    >();

    const getStudentMatchKey = (st: Student) =>
      normalizeText(`${st.lastName} ${st.firstName}`) || normalizeText(st.code) || st.id;

    for (const st of sem1Students) {
      const k = getStudentMatchKey(st);
      studentMap.set(k, {
        code: st.code || '',
        firstName: st.firstName,
        lastName: st.lastName,
        sem1Student: st,
      });
    }

    for (const st of sem2Students) {
      const k = getStudentMatchKey(st);
      const existing = studentMap.get(k);
      if (existing) {
        existing.sem2Student = st;
        if (!existing.code && st.code) existing.code = st.code;
      } else {
        studentMap.set(k, {
          code: st.code || '',
          firstName: st.firstName,
          lastName: st.lastName,
          sem2Student: st,
        });
      }
    }

    const sem1CourseActivities = sem1Course
      ? activities.filter((a) => a.courseId === sem1Course.id)
      : [];
    const sem2CourseActivities = sem2Course
      ? activities.filter((a) => a.courseId === sem2Course.id)
      : [];

    const rows: AnnualStudentRow[] = [];

    for (const [k, entry] of studentMap.entries()) {
      let sem1Score: number | null = null;
      let sem2Score: number | null = null;

      if (sem1Course && entry.sem1Student) {
        sem1Score = calculateStudentPeriodSummary(
          entry.sem1Student,
          1,
          sem1Course.weights,
          sem1Course.passingScore,
          sem1CourseActivities,
          grades,
          attendanceRecords,
          sem1Course.id
        ).finalPeriodScore;

        if (sem1HasLegacyPeriod2Data) {
          sem2Score = calculateStudentPeriodSummary(
            entry.sem1Student,
            2,
            sem1Course.weights,
            sem1Course.passingScore,
            sem1CourseActivities,
            grades,
            attendanceRecords,
            sem1Course.id
          ).finalPeriodScore;
        }
      }

      if (sem2Course && entry.sem2Student) {
        sem2Score = calculateStudentPeriodSummary(
          entry.sem2Student,
          2,
          sem2Course.weights,
          sem2Course.passingScore,
          sem2CourseActivities,
          grades,
          attendanceRecords,
          sem2Course.id
        ).finalPeriodScore;
      }

      const hasBothSemesters = sem1Score !== null && sem2Score !== null;
      const annualScore = hasBothSemesters
        ? Math.round((((sem1Score as number) + (sem2Score as number)) / 2) * 10) / 10
        : sem1Score !== null
        ? sem1Score
        : sem2Score !== null
        ? sem2Score
        : 0;

      rows.push({
        key: k,
        code: entry.code,
        firstName: entry.firstName,
        lastName: entry.lastName,
        sem1Score,
        sem2Score,
        annualScore,
        isPassing: annualScore >= passingScore,
        hasBothSemesters,
      });
    }

    return rows.sort((a, b) =>
      `${a.lastName} ${a.firstName}`
        .toLowerCase()
        .localeCompare(`${b.lastName} ${b.firstName}`.toLowerCase())
    );
  }, [activeGroup, students, activities, grades, attendanceRecords]);

  // Screen-only KPI stats
  const stats = useMemo(() => {
    if (annualRows.length === 0) {
      return { total: 0, passed: 0, failed: 0, passRate: 0, average: 0, highest: 0 };
    }
    const passed = annualRows.filter((r) => r.isPassing).length;
    const failed = annualRows.length - passed;
    const scores = annualRows.map((r) => r.annualScore);
    const average = Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10;
    const highest = Math.max(...scores);
    const passRate = Math.round((passed / annualRows.length) * 100);
    return { total: annualRows.length, passed, failed, passRate, average, highest };
  }, [annualRows]);

  const handlePrint = () => {
    window.print();
  };

  const handleExportExcel = () => {
    if (!activeGroup || annualRows.length === 0) return;

    const excelData = annualRows.map((r, idx) => ({
      '#': idx + 1,
      Código: r.code || '—',
      Estudiante: `${r.lastName ? `${r.lastName}, ` : ''}${r.firstName}`,
      '1° Semestre': r.sem1Score !== null ? r.sem1Score : '—',
      '2° Semestre': r.sem2Score !== null ? r.sem2Score : '—',
      'Nota Final Anual': r.annualScore,
      Resultado: r.isPassing ? 'APROBADO' : 'REPROBADO',
    }));

    const ws = XLSX.utils.json_to_sheet(excelData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `Acta Anual ${activeGroup.section}`);
    XLSX.writeFile(
      wb,
      `Acta_Anual_${activeGroup.section}_${activeGroup.name}_${selectedYear}.xlsx`.replace(/\s+/g, '_')
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 print:bg-white text-slate-800">
      {/* Top Navbar (hidden on print) */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={onBackToStart}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Volver al Inicio
            </button>

            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-2xs">
                <School className="w-4 h-4" />
              </div>
              <div>
                <div className="font-bold text-slate-800 text-xs sm:text-sm leading-tight">
                  Actas Anuales • {levelLabel} • Ciclo Escolar {selectedYear}
                </div>
                <div className="text-[11px] text-slate-400 font-medium">
                  Gestión Docente • Promedio Anual (1° y 2° Semestre)
                </div>
              </div>
            </div>
          </div>

          {isYearClosed && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 font-bold text-xs">
              <Lock className="w-3.5 h-3.5 text-amber-600" />
              Ciclo Cerrado
            </span>
          )}
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 print:p-0 print:max-w-none space-y-6 print:space-y-0">
        {sectionGroups.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center shadow-xs">
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 mx-auto flex items-center justify-center mb-3">
              <Award className="w-7 h-7" />
            </div>
            <h2 className="text-lg font-bold text-slate-800">
              No hay secciones registradas en el ciclo {selectedYear}
            </h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 mb-5">
              Crea primero tus secciones de {levelLabel} dentro del 1° o 2° Semestre de {selectedYear} para poder generar sus actas anuales aquí.
            </p>
            <button
              onClick={onBackToStart}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs cursor-pointer"
            >
              Volver y Elegir Semestre
            </button>
          </div>
        ) : (
          <>
            {/* Section Picker & Print/Export Actions — SOLO PANTALLA */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-4 print:hidden">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-extrabold text-slate-800 flex items-center gap-2">
                    <Award className="w-5 h-5 text-indigo-600" />
                    Selecciona una Sección para el Acta Anual ({selectedYear})
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Combina automáticamente las notas del 1° Semestre y 2° Semestre de cada estudiante.
                  </p>
                </div>

                {activeGroup && (
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      onClick={handleExportExcel}
                      disabled={annualRows.length === 0}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
                    >
                      <FileSpreadsheet className="w-4 h-4" />
                      Exportar Excel
                    </button>

                    <button
                      onClick={handlePrint}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
                    >
                      <Printer className="w-4 h-4" />
                      Imprimir / Guardar PDF
                    </button>
                  </div>
                )}
              </div>

              {/* Section group tabs */}
              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                {sectionGroups.map((g) => {
                  const isSel = activeGroup?.key === g.key;
                  return (
                    <button
                      key={g.key}
                      onClick={() => setSelectedGroupKey(g.key)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-2 ${
                        isSel
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-indigo-50/60 hover:border-indigo-200'
                      }`}
                    >
                      <span className="font-black">{g.section}</span>
                      <span>• {g.name} ({g.grade})</span>
                      <span className="flex items-center gap-1 text-[10px]">
                        <span
                          className={`px-1.5 py-0.2 rounded ${
                            g.sem1Course
                              ? isSel
                                ? 'bg-white/20 text-white'
                                : 'bg-indigo-100 text-indigo-700'
                              : isSel
                              ? 'bg-white/10 text-white/60'
                              : 'bg-slate-200 text-slate-400'
                          }`}
                        >
                          1°S {g.sem1Course ? '✓' : '—'}
                        </span>
                        <span
                          className={`px-1.5 py-0.2 rounded ${
                            g.sem2Course
                              ? isSel
                                ? 'bg-white/20 text-white'
                                : 'bg-violet-100 text-violet-700'
                              : isSel
                              ? 'bg-white/10 text-white/60'
                              : 'bg-slate-200 text-slate-400'
                          }`}
                        >
                          2°S {g.sem2Course ? '✓' : '—'}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* KPI Summary Cards — SOLO PANTALLA */}
            {activeGroup && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 print:hidden">
                <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
                  <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-1">
                    <span>Tasa de Aprobación Anual</span>
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  </div>
                  <div className="text-2xl font-black text-slate-800">{stats.passRate}%</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {stats.passed} de {stats.total} estudiantes
                  </div>
                </div>

                <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
                  <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-1">
                    <span>Promedio Anual</span>
                    <TrendingUp className="w-4 h-4 text-indigo-500" />
                  </div>
                  <div className="text-2xl font-black text-indigo-600">{stats.average}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">sobre 100 puntos</div>
                </div>

                <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
                  <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-1">
                    <span>Nota Anual Más Alta</span>
                    <Award className="w-4 h-4 text-amber-500" />
                  </div>
                  <div className="text-2xl font-black text-slate-800">{stats.highest}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">Mejor rendimiento anual</div>
                </div>

                <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
                  <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-1">
                    <span>Reprobados Anual</span>
                    <AlertTriangle className="w-4 h-4 text-rose-500" />
                  </div>
                  <div className="text-2xl font-black text-rose-600">{stats.failed}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">menor a {activeGroup.passingScore} pts</div>
                </div>
              </div>
            )}

            {/* Official Printable Annual Acta — SOLO ESTO SALE EN EL PDF */}
            {activeGroup && (
              <div className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 shadow-xs print:p-0 print:border-0 print:shadow-none">
                <div className="flex items-center justify-between mb-4 border-b pb-4 print:border-b-2 print:border-black">
                  <div>
                    <h2 className="text-lg font-bold text-slate-800 print:text-xl">
                      ACTA ANUAL DE CALIFICACIONES • SECCIÓN {activeGroup.section}
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      <strong>Docente:</strong> {teacherName} • <strong>Ciclo Escolar:</strong> {selectedYear}
                    </p>
                  </div>
                  <div className="text-right text-xs text-slate-600 space-y-0.5">
                    <div><strong>Grado:</strong> {activeGroup.grade}</div>
                    <div><strong>Sección:</strong> {activeGroup.section} ({activeGroup.modality})</div>
                    <div><strong>Materia:</strong> {activeGroup.name}</div>
                    <div><strong>Periodo:</strong> Anual (1° y 2° Semestre)</div>
                  </div>
                </div>

                {annualRows.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-400">
                    No hay estudiantes matriculados en la sección {activeGroup.section} en {selectedYear}.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-y border-slate-200 bg-slate-50 text-slate-600 font-bold uppercase print:bg-slate-100 print:border-black">
                          <th className="py-2.5 px-3 w-10 text-center">#</th>
                          <th className="py-2.5 px-3">Código</th>
                          <th className="py-2.5 px-3">Apellidos y Nombres</th>
                          <th className="py-2.5 px-3 text-center">1° Semestre</th>
                          <th className="py-2.5 px-3 text-center">2° Semestre</th>
                          <th className="py-2.5 px-3 text-center">Nota Final Anual</th>
                          <th className="py-2.5 px-3 text-center">Resultado</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 print:divide-slate-300">
                        {annualRows.map((row, idx) => (
                          <tr key={row.key} className="hover:bg-slate-50/50">
                            <td className="py-2.5 px-3 text-center text-slate-400 print:text-slate-700">
                              {idx + 1}
                            </td>
                            <td className="py-2.5 px-3 font-mono text-slate-500 print:text-slate-700">
                              {row.code || '—'}
                            </td>
                            <td className="py-2.5 px-3 font-bold text-slate-800">
                              {row.lastName ? `${row.lastName}, ` : ''}
                              {row.firstName}
                            </td>
                            <td className="py-2.5 px-3 text-center font-semibold text-slate-700">
                              {row.sem1Score !== null ? row.sem1Score : '—'}
                            </td>
                            <td className="py-2.5 px-3 text-center font-semibold text-slate-700">
                              {row.sem2Score !== null ? row.sem2Score : '—'}
                            </td>
                            <td className="py-2.5 px-3 text-center font-black text-slate-900">
                              {row.annualScore}
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                  row.isPassing
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-rose-100 text-rose-800'
                                }`}
                              >
                                {row.isPassing ? 'APROBADO' : 'REPROBADO'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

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
            )}
          </>
        )}
      </main>
    </div>
  );
};

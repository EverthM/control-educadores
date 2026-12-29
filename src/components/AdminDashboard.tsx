import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Eye,
  FileEdit,
  GraduationCap,
  Lock,
  RefreshCw,
  Search,
  Shield,
  TrendingUp,
  UserCheck,
  Users,
  AlertCircle,
} from 'lucide-react';
import {
  AdminTeacherWorkspace,
  loadAllTeachersForAdmin,
} from '../services/firebase';
import {
  Course,
  Student,
  buildCategoriesFromWeights,
  getCourseLevel,
} from '../types';
import { calculateCourseStatistics } from '../utils/gradeCalculations';
import { GradebookMatrix } from './GradebookMatrix';
import { AttendanceManager } from './AttendanceManager';
import { FinalGradesSummary } from './FinalGradesSummary';
import { StudentsManager } from './StudentsManager';
import { CourseReports } from './CourseReports';
import { StudentDetailModal } from './StudentDetailModal';

interface AdminDashboardProps {
  adminName: string;
  onBackToStart: () => void;
}

type SectionSubView = 'finalGrades' | 'activities' | 'attendance' | 'students' | 'reports';

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  adminName,
  onBackToStart,
}) => {
  const [teachers, setTeachers] = useState<AdminTeacherWorkspace[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [yearFilter, setYearFilter] = useState<string>('Todos');
  const [levelFilter, setLevelFilter] = useState<'Todos' | 'primaria' | 'secundaria'>('Todos');

  // Navigation inside a specific teacher / section (strictly read-only)
  const [selectedTeacherUid, setSelectedTeacherUid] = useState<string | null>(null);
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [sectionSubView, setSectionSubView] = useState<SectionSubView>('finalGrades');
  const [selectedStudentForDetail, setSelectedStudentForDetail] = useState<Student | null>(null);

  const fetchTeachers = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const list = await loadAllTeachersForAdmin();
      setTeachers(list);
    } catch (err: any) {
      console.error('Error loading teachers for admin:', err);
      setErrorMsg(
        'No se pudo leer la lista de docentes desde Firestore. Verifica que las reglas de seguridad permitan lectura a tu cuenta administradora.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTeachers();
  }, []);

  const selectedTeacher = useMemo(
    () => teachers.find((t) => t.uid === selectedTeacherUid) || null,
    [teachers, selectedTeacherUid]
  );

  const selectedCourse = useMemo(
    () =>
      selectedTeacher?.state.courses.find((c) => c.id === selectedCourseId) || null,
    [selectedTeacher, selectedCourseId]
  );

  const availableYears = useMemo(() => {
    const years = new Set<string>();
    for (const t of teachers) {
      for (const y of t.state.academicYears || []) years.add(y);
      for (const c of t.state.courses) years.add(c.academicYear || '2026');
    }
    return ['Todos', ...Array.from(years).sort()];
  }, [teachers]);

  // Helper to filter a teacher's courses by active admin filters
  const getFilteredCoursesForTeacher = (courses: Course[]) =>
    courses.filter((c) => {
      const matchesYear = yearFilter === 'Todos' || (c.academicYear || '2026') === yearFilter;
      const matchesLevel = levelFilter === 'Todos' || getCourseLevel(c) === levelFilter;
      return matchesYear && matchesLevel;
    });

  const filteredTeachers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return teachers.filter((t) => {
      const matchesSearch =
        !q ||
        t.teacherName.toLowerCase().includes(q) ||
        t.teacherEmail.toLowerCase().includes(q) ||
        t.state.courses.some(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            c.section.toLowerCase().includes(q) ||
            c.grade.toLowerCase().includes(q)
        );
      if (!matchesSearch) return false;
      if (yearFilter !== 'Todos' || levelFilter !== 'Todos') {
        return getFilteredCoursesForTeacher(t.state.courses).length > 0;
      }
      return true;
    });
  }, [teachers, searchQuery, yearFilter, levelFilter]);

  const globalStats = useMemo(() => {
    let totalCourses = 0;
    let totalStudents = 0;
    let totalActivities = 0;
    for (const t of filteredTeachers) {
      const courses = getFilteredCoursesForTeacher(t.state.courses);
      const courseIds = new Set(courses.map((c) => c.id));
      totalCourses += courses.length;
      totalStudents += t.state.students.filter((s) => courseIds.has(s.courseId)).length;
      totalActivities += t.state.activities.filter((a) => courseIds.has(a.courseId)).length;
    }
    return {
      totalTeachers: filteredTeachers.length,
      totalCourses,
      totalStudents,
      totalActivities,
    };
  }, [filteredTeachers, yearFilter, levelFilter]);

  const formatUpdatedAt = (iso?: string) => {
    if (!iso) return 'Sin actividad registrada';
    try {
      const d = new Date(iso);
      return d.toLocaleString('es-CR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  const getCourseProgress = (teacher: AdminTeacherWorkspace, course: Course) => {
    const sem = course.semester ?? 1;
    const courseActs = teacher.state.activities.filter(
      (a) => a.courseId === course.id && a.periodNumber === sem
    );
    const categories = buildCategoriesFromWeights(course.weights).filter(
      (c) => c.id !== 'cat-asistencia'
    );
    const totalTarget = categories.reduce((sum, c) => sum + c.weight, 0);
    const totalAssigned = categories.reduce((sum, cat) => {
      const assigned = courseActs
        .filter((a) => a.categoryId === cat.id)
        .reduce((acc, a) => acc + (Number(a.percentageValue) || 0), 0);
      return sum + Math.min(cat.weight, assigned);
    }, 0);

    const progressPercent =
      totalTarget > 0 ? Math.min(100, Math.round((totalAssigned / totalTarget) * 100)) : 0;

    const courseStudents = teacher.state.students.filter((s) => s.courseId === course.id);
    const courseAttendanceDates = new Set(
      teacher.state.attendanceRecords
        .filter((r) => r.courseId === course.id && (r.periodNumber ?? 1) === sem)
        .map((r) => r.date)
    );

    const stats = calculateCourseStatistics(
      courseStudents,
      sem,
      course.weights,
      course.passingScore,
      courseActs,
      teacher.state.grades,
      teacher.state.attendanceRecords,
      course.id
    );

    return {
      progressPercent,
      activitiesCount: courseActs.length,
      studentsCount: courseStudents.length,
      attendanceDatesCount: courseAttendanceDates.size,
      averageGrade: stats.averageGrade,
      passRate: stats.passRate,
    };
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 print:bg-white text-slate-800">
      {/* Top Navbar (hidden on print) */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToStart}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Volver al Inicio
            </button>

            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-slate-900 text-amber-400 flex items-center justify-center shadow-xs">
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-slate-800 text-xs sm:text-sm leading-tight flex items-center gap-2">
                  <span>Panel de Dirección / Administrador</span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200">
                    <Lock className="w-2.5 h-2.5" />
                    Solo Lectura
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 font-medium">
                  Sesión: {adminName}
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={fetchTeachers}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Actualizar</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 print:p-0 print:max-w-none space-y-6">
        {errorMsg && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2.5 print:hidden">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* VIEW 3: INSIDE A SPECIFIC SECTION (READ-ONLY) */}
        {selectedTeacher && selectedCourse ? (
          <div className="space-y-5">
            {/* Sub-header navigation */}
            <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-3 print:hidden">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedCourseId(null)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-800 hover:underline cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Volver a {selectedTeacher.teacherName}
                </button>
                <span className="text-slate-300">•</span>
                <span className="font-black px-2 py-0.5 rounded-md bg-indigo-600 text-white text-xs">
                  {selectedCourse.section}
                </span>
                <span className="font-bold text-slate-800 text-xs">
                  {selectedCourse.grade} ({selectedCourse.name}) • {selectedCourse.academicYear || '2026'} ({selectedCourse.semester ?? 1}° Sem)
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200">
                  <Eye className="w-3 h-3" /> Solo Lectura
                </span>
              </div>

              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl self-start lg:self-center overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setSectionSubView('finalGrades')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    sectionSubView === 'finalGrades'
                      ? 'bg-white text-amber-700 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Award className="w-3.5 h-3.5 text-amber-500" />
                  Notas Finales
                </button>

                <button
                  type="button"
                  onClick={() => setSectionSubView('activities')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    sectionSubView === 'activities'
                      ? 'bg-white text-indigo-700 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <FileEdit className="w-3.5 h-3.5" />
                  Actividades
                </button>

                <button
                  type="button"
                  onClick={() => setSectionSubView('attendance')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    sectionSubView === 'attendance'
                      ? 'bg-white text-emerald-700 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                  Asistencia
                </button>

                <button
                  type="button"
                  onClick={() => setSectionSubView('students')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    sectionSubView === 'students'
                      ? 'bg-white text-indigo-700 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  Alumnos
                </button>

                <button
                  type="button"
                  onClick={() => setSectionSubView('reports')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    sectionSubView === 'reports'
                      ? 'bg-white text-indigo-700 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <TrendingUp className="w-3.5 h-3.5" />
                  Actas
                </button>
              </div>
            </div>

            {sectionSubView === 'finalGrades' && (
              <FinalGradesSummary
                course={selectedCourse}
                students={selectedTeacher.state.students}
                activities={selectedTeacher.state.activities}
                grades={selectedTeacher.state.grades}
                attendanceRecords={selectedTeacher.state.attendanceRecords}
                periodNumber={selectedCourse.semester ?? 1}
                onChangePeriod={() => {}}
                onOpenActivities={() => setSectionSubView('activities')}
                onOpenAttendance={() => setSectionSubView('attendance')}
                onOpenStudentDetail={(st) => setSelectedStudentForDetail(st)}
              />
            )}

            {sectionSubView === 'activities' && (
              <GradebookMatrix
                course={selectedCourse}
                students={selectedTeacher.state.students}
                activities={selectedTeacher.state.activities}
                grades={selectedTeacher.state.grades}
                attendanceRecords={selectedTeacher.state.attendanceRecords}
                periodNumber={selectedCourse.semester ?? 1}
                readOnly
                onChangePeriod={() => {}}
                onOpenNewActivity={() => {}}
                onEditActivity={() => {}}
                onDeleteActivity={() => {}}
                onSaveGrade={() => {}}
                onOpenStudentDetail={(st) => setSelectedStudentForDetail(st)}
                onOpenFinalGrades={() => setSectionSubView('finalGrades')}
                onOpenAttendance={() => setSectionSubView('attendance')}
              />
            )}

            {sectionSubView === 'attendance' && (
              <AttendanceManager
                course={selectedCourse}
                students={selectedTeacher.state.students}
                attendanceRecords={selectedTeacher.state.attendanceRecords}
                periodNumber={selectedCourse.semester ?? 1}
                readOnly
                onSaveAttendanceRecord={() => {}}
                onMarkAllPresent={() => {}}
                onOpenFinalGrades={() => setSectionSubView('finalGrades')}
              />
            )}

            {sectionSubView === 'students' && (
              <StudentsManager
                course={selectedCourse}
                students={selectedTeacher.state.students}
                activities={selectedTeacher.state.activities}
                grades={selectedTeacher.state.grades}
                attendanceRecords={selectedTeacher.state.attendanceRecords}
                periodNumber={selectedCourse.semester ?? 1}
                readOnly
                onAddStudent={() => {}}
                onAddMultipleStudents={() => {}}
                onUpdateStudent={() => {}}
                onDeleteStudent={() => {}}
                onOpenGradebook={() => setSectionSubView('activities')}
              />
            )}

            {sectionSubView === 'reports' && (
              <CourseReports
                course={selectedCourse}
                students={selectedTeacher.state.students}
                activities={selectedTeacher.state.activities}
                grades={selectedTeacher.state.grades}
                attendanceRecords={selectedTeacher.state.attendanceRecords}
                periodNumber={selectedCourse.semester ?? 1}
                teacherName={selectedTeacher.teacherName}
              />
            )}

            {selectedStudentForDetail && (
              <StudentDetailModal
                isOpen={Boolean(selectedStudentForDetail)}
                onClose={() => setSelectedStudentForDetail(null)}
                student={selectedStudentForDetail}
                course={selectedCourse}
                periodNumber={selectedCourse.semester ?? 1}
                activities={selectedTeacher.state.activities}
                grades={selectedTeacher.state.grades}
                attendanceRecords={selectedTeacher.state.attendanceRecords}
              />
            )}
          </div>
        ) : selectedTeacher ? (
          /* VIEW 2: TEACHER SECTIONS & PROGRESS OVERVIEW */
          <div className="space-y-5">
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedTeacherUid(null);
                    setSelectedCourseId(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:underline cursor-pointer mb-2"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Volver a Todos los Docentes
                </button>
                <h2 className="text-xl font-extrabold text-slate-800">
                  {selectedTeacher.teacherName}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {selectedTeacher.teacherEmail || 'Sin correo'} • Última sincronización:{' '}
                  <strong>{formatUpdatedAt(selectedTeacher.updatedAt)}</strong>
                </p>
              </div>

              <div className="flex items-center gap-3 text-xs">
                <div className="px-3.5 py-2 rounded-xl bg-indigo-50 border border-indigo-100 text-center">
                  <div className="font-black text-base text-indigo-700">
                    {getFilteredCoursesForTeacher(selectedTeacher.state.courses).length}
                  </div>
                  <div className="text-[10px] font-semibold text-indigo-600">Secciones</div>
                </div>
                <div className="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-100 text-center">
                  <div className="font-black text-base text-emerald-700">
                    {selectedTeacher.state.students.length}
                  </div>
                  <div className="text-[10px] font-semibold text-emerald-600">Estudiantes</div>
                </div>
              </div>
            </div>

            {getFilteredCoursesForTeacher(selectedTeacher.state.courses).length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-xs text-slate-500">
                Este docente aún no tiene secciones registradas para los filtros seleccionados.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {getFilteredCoursesForTeacher(selectedTeacher.state.courses).map((c) => {
                  const prog = getCourseProgress(selectedTeacher, c);
                  const isPrimaria = getCourseLevel(c) === 'primaria';
                  return (
                    <div
                      key={c.id}
                      className="bg-white rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-md transition-all p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-3">
                            <div
                              style={{
                                backgroundColor: `${c.color}15`,
                                color: c.color,
                                borderColor: `${c.color}40`,
                              }}
                              className="w-12 h-12 rounded-2xl border-2 flex items-center justify-center font-black text-base shrink-0"
                            >
                              {c.section}
                            </div>
                            <div>
                              <div className="font-bold text-slate-800 text-sm">
                                {c.grade} • {c.name}
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[10px] font-bold">
                                <span
                                  className={`px-2 py-0.5 rounded-md ${
                                    isPrimaria
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : 'bg-indigo-50 text-indigo-700'
                                  }`}
                                >
                                  {isPrimaria ? 'Primaria' : 'Secundaria'}
                                </span>
                                <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                                  {c.academicYear || '2026'} • {c.semester ?? 1}° Sem
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Evaluation Progress Bar */}
                        <div className="space-y-1.5 pt-2 border-t border-slate-100">
                          <div className="flex items-center justify-between text-[11px] font-bold">
                            <span className="text-slate-600">Avance de Evaluación</span>
                            <span className="text-indigo-600">{prog.progressPercent}%</span>
                          </div>
                          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              style={{ width: `${prog.progressPercent}%` }}
                              className="h-full bg-indigo-600 rounded-full transition-all"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600">
                          <div className="bg-slate-50 px-2.5 py-1.5 rounded-lg">
                            Alumnos: <strong className="text-slate-800">{prog.studentsCount}</strong>
                          </div>
                          <div className="bg-slate-50 px-2.5 py-1.5 rounded-lg">
                            Actividades: <strong className="text-slate-800">{prog.activitiesCount}</strong>
                          </div>
                          <div className="bg-slate-50 px-2.5 py-1.5 rounded-lg">
                            Asistencias: <strong className="text-slate-800">{prog.attendanceDatesCount} días</strong>
                          </div>
                          <div className="bg-slate-50 px-2.5 py-1.5 rounded-lg">
                            Promedio: <strong className="text-indigo-700">{prog.averageGrade} pts</strong>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCourseId(c.id);
                            setSectionSubView('finalGrades');
                          }}
                          className="flex-1 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Ver Notas Finales
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCourseId(c.id);
                            setSectionSubView('reports');
                          }}
                          className="py-2 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs cursor-pointer"
                        >
                          Acta
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* VIEW 1: ALL TEACHERS OVERVIEW */
          <>
            {/* Global KPIs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
                <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-1">
                  <span>Docentes Registrados</span>
                  <GraduationCap className="w-4 h-4 text-indigo-500" />
                </div>
                <div className="text-2xl font-black text-slate-800">{globalStats.totalTeachers}</div>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
                <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-1">
                  <span>Total Secciones</span>
                  <BookOpen className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="text-2xl font-black text-emerald-700">{globalStats.totalCourses}</div>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
                <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-1">
                  <span>Total Estudiantes</span>
                  <Users className="w-4 h-4 text-blue-500" />
                </div>
                <div className="text-2xl font-black text-blue-700">{globalStats.totalStudents}</div>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
                <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-1">
                  <span>Actividades Creadas</span>
                  <CheckCircle2 className="w-4 h-4 text-amber-500" />
                </div>
                <div className="text-2xl font-black text-amber-600">{globalStats.totalActivities}</div>
              </div>
            </div>

            {/* Filters */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5 text-xs">
                  <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                  <span className="font-bold text-slate-600">Año:</span>
                  <select
                    value={yearFilter}
                    onChange={(e) => setYearFilter(e.target.value)}
                    className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 font-bold text-xs text-slate-700 outline-none"
                  >
                    {availableYears.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                  {(['Todos', 'primaria', 'secundaria'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setLevelFilter(lvl)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        levelFilter === lvl
                          ? 'bg-white text-indigo-700 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {lvl === 'Todos' ? 'Todos' : lvl === 'primaria' ? 'Primaria' : 'Secundaria'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative w-full md:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar docente, correo, sección..."
                  className="w-full pl-9.5 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white outline-none text-xs"
                />
              </div>
            </div>

            {/* Teachers List */}
            {isLoading ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-xs text-slate-500">
                Cargando progreso de los docentes...
              </div>
            ) : filteredTeachers.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-xs text-slate-500">
                No se encontraron docentes con esos filtros.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredTeachers.map((t) => {
                  const courses = getFilteredCoursesForTeacher(t.state.courses);
                  const courseIds = new Set(courses.map((c) => c.id));
                  const stCount = t.state.students.filter((s) => courseIds.has(s.courseId)).length;
                  const actCount = t.state.activities.filter((a) => courseIds.has(a.courseId)).length;
                  const attDatesCount = new Set(
                    t.state.attendanceRecords
                      .filter((r) => courseIds.has(r.courseId))
                      .map((r) => `${r.courseId}-${r.date}`)
                  ).size;

                  return (
                    <div
                      key={t.uid}
                      className="bg-white rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-md transition-all p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-3">
                        <div>
                          <h3 className="font-extrabold text-slate-800 text-base truncate">
                            {t.teacherName}
                          </h3>
                          <p className="text-xs text-slate-500 truncate">
                            {t.teacherEmail || 'Sin correo registrado'}
                          </p>
                          <p className="text-[10px] text-slate-400 mt-1">
                            Última actividad: {formatUpdatedAt(t.updatedAt)}
                          </p>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div className="bg-indigo-50/70 px-3 py-2 rounded-xl border border-indigo-100">
                            <div className="font-black text-indigo-700 text-base">{courses.length}</div>
                            <div className="text-[10px] font-semibold text-indigo-600">Secciones</div>
                          </div>
                          <div className="bg-emerald-50/70 px-3 py-2 rounded-xl border border-emerald-100">
                            <div className="font-black text-emerald-700 text-base">{stCount}</div>
                            <div className="text-[10px] font-semibold text-emerald-600">Estudiantes</div>
                          </div>
                          <div className="bg-slate-50 px-3 py-2 rounded-xl border border-slate-200/70">
                            <div className="font-black text-slate-800 text-base">{actCount}</div>
                            <div className="text-[10px] font-semibold text-slate-500">Actividades</div>
                          </div>
                          <div className="bg-slate-50 px-3 py-2 rounded-xl border border-slate-200/70">
                            <div className="font-black text-slate-800 text-base">{attDatesCount}</div>
                            <div className="text-[10px] font-semibold text-slate-500">Listas pasadas</div>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTeacherUid(t.uid);
                          setSelectedCourseId(null);
                        }}
                        className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Eye className="w-4 h-4" />
                        Ver Secciones y Avances
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};

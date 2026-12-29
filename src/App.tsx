import React, { useState, useEffect } from 'react';
import type { User } from 'firebase/auth';
import {
  Activity,
  AppState,
  Course,
  EducationLevel,
  Grade,
  Student,
  AttendanceRecord,
  buildCategoriesFromWeights,
} from './types';
import {
  createEmptyAppState,
  loadUserDataFromFirestore,
  logoutFirebase,
  saveUserDataToFirestore,
  subscribeToAuthChanges,
} from './services/firebase';
import { AuthScreen } from './components/AuthScreen';
import { Navbar } from './components/Navbar';
import { SectionsDashboard } from './components/SectionsDashboard';
import { GradebookMatrix } from './components/GradebookMatrix';
import { AttendanceManager } from './components/AttendanceManager';
import { FinalGradesSummary } from './components/FinalGradesSummary';
import { StudentsManager } from './components/StudentsManager';
import { CourseReports } from './components/CourseReports';
import { CourseWizardModal } from './components/CourseWizardModal';
import { ActivityModal } from './components/ActivityModal';
import { StudentDetailModal } from './components/StudentDetailModal';
import { SemesterSelector } from './components/SemesterSelector';
import { AnnualReportsView } from './components/AnnualReportsView';
import { AdminDashboard } from './components/AdminDashboard';
import { ArrowLeft, FileEdit, CalendarCheck, Award, Users, TrendingUp, Lock, Loader2, School } from 'lucide-react';

export function App() {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(true);
  const [loadedUid, setLoadedUid] = useState<string | null>(null);

  const [appState, setAppState] = useState<AppState>(() => createEmptyAppState());
  // Default landing view is 'dashboard'
  const [activeView, setActiveView] = useState<'dashboard' | 'activities' | 'attendance' | 'finalGrades' | 'students' | 'reports'>('dashboard');

  // Level, Year & Semester selector: persists last chosen level ('primaria' | 'secundaria')
  const [selectedLevel, setSelectedLevel] = useState<EducationLevel>(() => {
    try {
      const saved = localStorage.getItem('control_educativo_selected_level');
      return saved === 'primaria' || saved === 'secundaria' ? saved : 'secundaria';
    } catch {
      return 'secundaria';
    }
  });
  const [selectedYear, setSelectedYear] = useState<string>('2026');
  const [selectedSemester, setSelectedSemester] = useState<1 | 2 | null>(null);
  const [isAnnualReportsOpen, setIsAnnualReportsOpen] = useState(false);
  const [isAdminDashboardOpen, setIsAdminDashboardOpen] = useState(false);

  const handleChangeLevel = (level: EducationLevel) => {
    setSelectedLevel(level);
    try {
      localStorage.setItem('control_educativo_selected_level', level);
    } catch {}
  };

  // Modal States
  const [isCourseWizardOpen, setIsCourseWizardOpen] = useState(false);
  const [isActivityModalOpen, setIsActivityModalOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [defaultNewActivityCategory, setDefaultNewActivityCategory] = useState<string | undefined>(undefined);
  const [selectedStudentForDetail, setSelectedStudentForDetail] = useState<Student | null>(null);

  // Subscribe to Firebase Authentication & load user's isolated Firestore workspace
  useEffect(() => {
    let isMounted = true;
    const unsubscribe = subscribeToAuthChanges(async (user) => {
      if (!isMounted) return;

      if (!user) {
        setAuthUser(null);
        setLoadedUid(null);
        setAppState(createEmptyAppState());
        setSelectedSemester(null);
        setIsAnnualReportsOpen(false);
        setIsAdminDashboardOpen(false);
        setActiveView('dashboard');
        setIsAuthLoading(false);
        return;
      }

      setAuthUser(user);
      setIsAuthLoading(true);
      try {
        const profileInfo = {
          teacherName: user.displayName || user.email?.split('@')[0] || 'Docente',
          teacherEmail: user.email || '',
        };
        const cloudData = await loadUserDataFromFirestore(user.uid);
        if (!isMounted) return;
        if (cloudData) {
          setAppState(cloudData);
          // Ensure teacherName & teacherEmail are recorded on existing teacher docs too
          saveUserDataToFirestore(user.uid, cloudData, profileInfo).catch(() => {});
        } else {
          const empty = createEmptyAppState();
          setAppState(empty);
          await saveUserDataToFirestore(user.uid, empty, profileInfo);
        }
        if (isMounted) setLoadedUid(user.uid);
      } catch (err) {
        console.error('Error cargando datos desde Firestore:', err);
        if (isMounted) {
          setAppState(createEmptyAppState());
          setLoadedUid(user.uid);
        }
      } finally {
        if (isMounted) setIsAuthLoading(false);
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  // Debounced auto-save to Firestore for the logged-in teacher
  useEffect(() => {
    if (!authUser || loadedUid !== authUser.uid) return;
    const profileInfo = {
      teacherName: authUser.displayName || authUser.email?.split('@')[0] || 'Docente',
      teacherEmail: authUser.email || '',
    };
    const timer = setTimeout(() => {
      saveUserDataToFirestore(authUser.uid, appState, profileInfo).catch((err) => {
        console.error('Error guardando datos en Firestore:', err);
      });
    }, 500);
    return () => clearTimeout(timer);
  }, [appState, authUser, loadedUid]);

  const handleLogout = async () => {
    await logoutFirebase();
  };

  const teacherName =
    authUser?.displayName ||
    authUser?.email?.split('@')[0] ||
    'Docente';

  const availableYears = Array.from(
    new Set([
      '2026',
      ...(appState.academicYears || []),
      ...appState.courses.map((c) => c.academicYear || '2026'),
    ])
  ).sort();

  const closedYears = appState.closedYears || [];
  const isSelectedYearClosed = closedYears.includes(selectedYear);

  const activeCourse =
    appState.courses.find((c) => c.id === appState.activeCourseId) ||
    appState.courses[0] ||
    null;

  // Handlers for Academic Years (Add, Close, Reopen, Backup)
  const handleAddYear = (year: string) => {
    setAppState((prev) => ({
      ...prev,
      academicYears: Array.from(new Set([...(prev.academicYears || ['2026']), year])).sort(),
    }));
    setSelectedYear(year);
  };

  const handleCloseYear = () => {
    setAppState((prev) => ({
      ...prev,
      closedYears: Array.from(new Set([...(prev.closedYears || []), selectedYear])),
    }));
    setIsCourseWizardOpen(false);
    setIsActivityModalOpen(false);
    setEditingActivity(null);
  };

  const handleReopenYear = () => {
    setAppState((prev) => ({
      ...prev,
      closedYears: (prev.closedYears || []).filter((y) => y !== selectedYear),
    }));
  };

  // Handlers for Sections
  const handleCourseCreated = (newCourse: Course) => {
    if (isSelectedYearClosed) return;
    const courseSemester = newCourse.semester ?? selectedSemester ?? 1;
    const courseYear = newCourse.academicYear || selectedYear;
    setSelectedYear(courseYear);
    setSelectedSemester(courseSemester);

    setAppState((prev) => ({
      ...prev,
      courses: [...prev.courses, newCourse],
      academicYears: Array.from(new Set([...(prev.academicYears || ['2026']), courseYear])).sort(),
      activeCourseId: newCourse.id,
      activePeriodNumber: courseSemester,
    }));

    // Enter directly inside the newly created section's students view
    setActiveView('students');
  };

  const handleDeleteSection = (courseId: string) => {
    if (isSelectedYearClosed) return;
    setAppState((prev) => {
      const remainingCourses = prev.courses.filter((c) => c.id !== courseId);
      return {
        ...prev,
        courses: remainingCourses,
        students: prev.students.filter((st) => st.courseId !== courseId),
        activities: prev.activities.filter((act) => act.courseId !== courseId),
        attendanceRecords: prev.attendanceRecords.filter((att) => att.courseId !== courseId),
        activeCourseId: remainingCourses[0] ? remainingCourses[0].id : null,
      };
    });
  };

  const handleSelectCourseAndEnter = (
    courseId: string,
    targetView: 'activities' | 'attendance' | 'finalGrades' | 'students' | 'reports' = 'activities'
  ) => {
    setAppState((prev) => ({ ...prev, activeCourseId: courseId }));
    setActiveView(targetView);
  };

  // Handlers for Students
  const handleAddStudent = (student: Student) => {
    if (isSelectedYearClosed) return;
    setAppState((prev) => ({
      ...prev,
      students: [...prev.students, student],
    }));
  };

  const handleAddMultipleStudents = (newStudents: Student[]) => {
    if (isSelectedYearClosed) return;
    setAppState((prev) => ({
      ...prev,
      students: [...prev.students, ...newStudents],
    }));
  };

  const handleUpdateStudent = (student: Student) => {
    if (isSelectedYearClosed) return;
    setAppState((prev) => ({
      ...prev,
      students: prev.students.map((s) => (s.id === student.id ? student : s)),
    }));
  };

  const handleDeleteStudent = (studentId: string) => {
    if (isSelectedYearClosed) return;
    setAppState((prev) => ({
      ...prev,
      students: prev.students.filter((s) => s.id !== studentId),
      grades: prev.grades.filter((g) => g.studentId !== studentId),
      attendanceRecords: prev.attendanceRecords.filter((a) => a.studentId !== studentId),
    }));
  };

  // Handlers for Activities & Grades
  const handleSaveActivity = (activity: Activity) => {
    if (isSelectedYearClosed) return;
    setAppState((prev) => {
      const exists = prev.activities.some((a) => a.id === activity.id);
      return {
        ...prev,
        activities: exists
          ? prev.activities.map((a) => (a.id === activity.id ? activity : a))
          : [...prev.activities, activity],
      };
    });
    setEditingActivity(null);
  };

  const handleDeleteActivity = (activityId: string) => {
    if (isSelectedYearClosed) return;
    setAppState((prev) => ({
      ...prev,
      activities: prev.activities.filter((a) => a.id !== activityId),
      grades: prev.grades.filter((g) => g.activityId !== activityId),
    }));
  };

  const handleClearCategoryActivities = (categoryId: string) => {
    if (isSelectedYearClosed || !activeCourse) return;
    const categories = buildCategoriesFromWeights(activeCourse.weights);
    const cat = categories.find((c) => c.id === categoryId);
    const catName = cat?.name || 'esta evaluación';

    const actsToDel = appState.activities.filter(
      (a) =>
        a.courseId === activeCourse.id &&
        a.periodNumber === appState.activePeriodNumber &&
        a.categoryId === categoryId
    );

    if (actsToDel.length === 0) {
      alert(`No hay actividades registradas en ${catName} para este periodo.`);
      return;
    }

    if (
      confirm(
        `¿Deseas vaciar únicamente las actividades de "${catName}" en el periodo ${appState.activePeriodNumber}?\n\nSe eliminarán ${actsToDel.length} actividad(es) de ${catName} y se liberará su porcentaje asignado (${cat?.weight}%).\n\n(Las demás evaluaciones no se verán afectadas).`
      )
    ) {
      setAppState((prev) => {
        const remainingActs = prev.activities.filter(
          (a) =>
            !(
              a.courseId === activeCourse.id &&
              a.periodNumber === prev.activePeriodNumber &&
              a.categoryId === categoryId
            )
        );
        const remainingGrades = prev.grades.filter((g) =>
          remainingActs.some((a) => a.id === g.activityId)
        );
        return {
          ...prev,
          activities: remainingActs,
          grades: remainingGrades,
        };
      });
    }
  };

  const handleSaveGrade = (studentId: string, activityId: string, score: number) => {
    if (isSelectedYearClosed) return;
    setAppState((prev) => {
      const existingIdx = prev.grades.findIndex(
        (g) => g.studentId === studentId && g.activityId === activityId
      );

      if (isNaN(score)) {
        return {
          ...prev,
          grades: prev.grades.filter((g) => !(g.studentId === studentId && g.activityId === activityId)),
        };
      }

      if (existingIdx >= 0) {
        const updated = [...prev.grades];
        updated[existingIdx] = {
          ...updated[existingIdx],
          score,
          updatedAt: new Date().toISOString(),
        };
        return { ...prev, grades: updated };
      } else {
        const newGrade: Grade = {
          id: `grd-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          studentId,
          activityId,
          score,
          updatedAt: new Date().toISOString(),
        };
        return { ...prev, grades: [...prev.grades, newGrade] };
      }
    });
  };

  // Handlers for Attendance
  const handleSaveAttendanceRecord = (record: AttendanceRecord) => {
    if (isSelectedYearClosed) return;
    setAppState((prev) => {
      const pNum = record.periodNumber ?? prev.activePeriodNumber;
      const recWithPeriod: AttendanceRecord = { ...record, periodNumber: pNum };

      const existingIdx = prev.attendanceRecords.findIndex(
        (r) =>
          r.courseId === record.courseId &&
          r.studentId === record.studentId &&
          r.date === record.date &&
          (r.periodNumber ?? 1) === pNum
      );

      if (existingIdx >= 0) {
        const updated = [...prev.attendanceRecords];
        updated[existingIdx] = recWithPeriod;
        return { ...prev, attendanceRecords: updated };
      } else {
        return { ...prev, attendanceRecords: [...prev.attendanceRecords, recWithPeriod] };
      }
    });
  };

  const handleDeleteAttendanceRecord = (recordId: string) => {
    if (isSelectedYearClosed) return;
    setAppState((prev) => ({
      ...prev,
      attendanceRecords: prev.attendanceRecords.filter((r) => r.id !== recordId),
    }));
  };

  const handleSaveBulkAttendanceRecords = (records: AttendanceRecord[]) => {
    if (isSelectedYearClosed || records.length === 0) return;
    setAppState((prev) => {
      const updated = [...prev.attendanceRecords];
      for (const rec of records) {
        const pNum = rec.periodNumber ?? prev.activePeriodNumber;
        const recWithPeriod: AttendanceRecord = { ...rec, periodNumber: pNum };
        const idx = updated.findIndex(
          (r) =>
            r.courseId === rec.courseId &&
            r.studentId === rec.studentId &&
            r.date === rec.date &&
            (r.periodNumber ?? 1) === pNum
        );
        if (idx >= 0) {
          updated[idx] = recWithPeriod;
        } else {
          updated.push(recWithPeriod);
        }
      }
      return { ...prev, attendanceRecords: updated };
    });
  };

  const handleMarkAllPresent = (date: string) => {
    if (isSelectedYearClosed || !activeCourse) return;
    const courseStudents = appState.students.filter((s) => s.courseId === activeCourse.id);

    setAppState((prev) => {
      const currentPeriod = prev.activePeriodNumber;
      const filtered = prev.attendanceRecords.filter(
        (r) => !(r.courseId === activeCourse.id && r.date === date && (r.periodNumber ?? 1) === currentPeriod)
      );

      const newRecords: AttendanceRecord[] = courseStudents.map((st) => ({
        id: `att-${activeCourse.id}-${st.id}-${date}-p${currentPeriod}`,
        courseId: activeCourse.id,
        studentId: st.id,
        date,
        status: 'present',
        periodNumber: currentPeriod,
      }));

      return {
        ...prev,
        attendanceRecords: [...filtered, ...newRecords],
      };
    });
  };

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 gap-4">
        <div className="w-14 h-14 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-lg">
          <School className="w-7 h-7" />
        </div>
        <div className="flex items-center gap-2 text-sm font-bold text-slate-600">
          <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
          <span>Cargando tu espacio docente...</span>
        </div>
      </div>
    );
  }

  if (isAdminDashboardOpen) {
    return (
      <AdminDashboard
        adminName={authUser ? teacherName : 'Dirección / Administrador'}
        onBackToStart={() => setIsAdminDashboardOpen(false)}
      />
    );
  }

  if (!authUser) {
    return (
      <AuthScreen
        onOpenAdminDashboard={() => setIsAdminDashboardOpen(true)}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 print:bg-white text-slate-800">
      {/* ACTAS ANUALES (OUTSIDE SEMESTER): shown when opened from startup selector */}
      {isAnnualReportsOpen && (
        <AnnualReportsView
          teacherName={teacherName}
          selectedLevel={selectedLevel}
          selectedYear={selectedYear}
          isYearClosed={isSelectedYearClosed}
          courses={appState.courses}
          students={appState.students}
          activities={appState.activities}
          grades={appState.grades}
          attendanceRecords={appState.attendanceRecords}
          onBackToStart={() => setIsAnnualReportsOpen(false)}
        />
      )}

      {/* SEMESTER & YEAR SELECTOR: shown before the main app */}
      {!isAnnualReportsOpen && selectedSemester === null && (
        <SemesterSelector
          teacherName={teacherName}
          onLogout={handleLogout}
          isAdmin={true}
          onOpenAdminDashboard={() => setIsAdminDashboardOpen(true)}
          selectedLevel={selectedLevel}
          onChangeLevel={handleChangeLevel}
          availableYears={availableYears}
          closedYears={closedYears}
          courses={appState.courses}
          selectedYear={selectedYear}
          onChangeYear={(yr) => setSelectedYear(yr)}
          onAddYear={handleAddYear}
          onSelectSemester={(sem) => {
            setIsAnnualReportsOpen(false);
            setSelectedSemester(sem);
            setAppState((prev) => ({ ...prev, activePeriodNumber: sem }));
          }}
          onOpenAnnualReports={() => setIsAnnualReportsOpen(true)}
        />
      )}

      {/* MAIN APP: shown after a semester is selected */}
      {!isAnnualReportsOpen && selectedSemester !== null && (
        <>
      {/* Top Navbar */}
      <Navbar
        courses={appState.courses}
        students={appState.students}
        activeCourseId={appState.activeCourseId}
        onSelectCourse={(id) => setAppState((prev) => ({ ...prev, activeCourseId: id }))}
        activeView={activeView}
        onSelectView={setActiveView}
        onOpenNewCourseWizard={() => {
          if (!isSelectedYearClosed) setIsCourseWizardOpen(true);
        }}
        teacherName={teacherName}
        onLogout={handleLogout}
        selectedLevel={selectedLevel}
        selectedYear={selectedYear}
        isYearClosed={isSelectedYearClosed}
        selectedSemester={selectedSemester}
        onChangeSemester={() => {
          setSelectedSemester(null);
          setActiveView('dashboard');
        }}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 print:p-0 print:max-w-none">
        {/* Navigation Breadcrumb & Sub-Tabs Bar when inside a specific section */}
        {activeView !== 'dashboard' && activeCourse && (
          <div className="mb-5 bg-white p-3 rounded-2xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:hidden">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setActiveView('dashboard')}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-800 hover:underline cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Volver a Secciones
              </button>

              <span className="text-slate-300">•</span>

              <span className="font-black px-2 py-0.5 rounded-md bg-indigo-600 text-white text-xs">
                {activeCourse.section}
              </span>
              <span className="font-bold text-slate-800 text-xs">
                {activeCourse.grade} ({activeCourse.name})
              </span>

              {isSelectedYearClosed && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200">
                  <Lock className="w-3 h-3 text-amber-600" />
                  Solo Lectura ({selectedYear})
                </span>
              )}
            </div>

            {/* Quick in-section tab pills */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl self-start sm:self-center overflow-x-auto">
              <button
                onClick={() => setActiveView('activities')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeView === 'activities'
                    ? 'bg-white text-indigo-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileEdit className="w-3.5 h-3.5" />
                Actividades
              </button>

              <button
                onClick={() => setActiveView('attendance')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeView === 'attendance'
                    ? 'bg-white text-emerald-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <CalendarCheck className="w-3.5 h-3.5 text-emerald-600" />
                Asistencia
              </button>

              <button
                onClick={() => setActiveView('finalGrades')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeView === 'finalGrades'
                    ? 'bg-white text-amber-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Award className="w-3.5 h-3.5 text-amber-500" />
                Notas Finales
              </button>

              <button
                onClick={() => setActiveView('students')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeView === 'students'
                    ? 'bg-white text-indigo-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                Alumnos
              </button>

              <button
                onClick={() => setActiveView('reports')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeView === 'reports'
                    ? 'bg-white text-indigo-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <TrendingUp className="w-3.5 h-3.5" />
                Actas
              </button>
            </div>
          </div>
        )}

        {/* VIEW 0: SECTIONS DASHBOARD (HOME SCREEN) */}
        {activeView === 'dashboard' && (
          <SectionsDashboard
            courses={appState.courses}
            students={appState.students}
            selectedLevel={selectedLevel}
            selectedYear={selectedYear}
            isYearClosed={isSelectedYearClosed}
            onCloseYear={handleCloseYear}
            onReopenYear={handleReopenYear}
            selectedSemester={selectedSemester ?? 1}
            onChangeSemester={() => {
              setSelectedSemester(null);
              setActiveView('dashboard');
            }}
            onSelectCourseAndEnter={(courseId, target) => {
              const mapped = target === 'gradebook' ? 'activities' : (target || 'activities');
              handleSelectCourseAndEnter(courseId, mapped as any);
            }}
            onOpenCreateSectionModal={() => {
              if (!isSelectedYearClosed) setIsCourseWizardOpen(true);
            }}
            onDeleteSection={handleDeleteSection}
          />
        )}

        {/* VIEW 1: REGISTRO DE ACTIVIDADES (SOLO TAREAS, COTIDIANO, PRUEBAS) */}
        {activeView === 'activities' && activeCourse && (
          <GradebookMatrix
            course={activeCourse}
            students={appState.students}
            activities={appState.activities}
            grades={appState.grades}
            attendanceRecords={appState.attendanceRecords}
            periodNumber={appState.activePeriodNumber}
            readOnly={isSelectedYearClosed}
            onChangePeriod={(p) => setAppState((prev) => ({ ...prev, activePeriodNumber: p }))}
            onOpenNewActivity={(catId) => {
              if (isSelectedYearClosed) return;
              setEditingActivity(null);
              setDefaultNewActivityCategory(catId);
              setIsActivityModalOpen(true);
            }}
            onEditActivity={(act) => {
              if (isSelectedYearClosed) return;
              setEditingActivity(act);
              setDefaultNewActivityCategory(act.categoryId);
              setIsActivityModalOpen(true);
            }}
            onDeleteActivity={handleDeleteActivity}
            onClearCategoryActivities={handleClearCategoryActivities}
            onSaveGrade={handleSaveGrade}
            onOpenStudentDetail={(st) => setSelectedStudentForDetail(st)}
            onOpenFinalGrades={() => setActiveView('finalGrades')}
            onOpenAttendance={() => setActiveView('attendance')}
          />
        )}

        {/* VIEW 2: CONTROL DE ASISTENCIA SEPARADO */}
        {activeView === 'attendance' && activeCourse && (
          <AttendanceManager
            course={activeCourse}
            students={appState.students}
            attendanceRecords={appState.attendanceRecords}
            periodNumber={appState.activePeriodNumber}
            readOnly={isSelectedYearClosed}
            onSaveAttendanceRecord={handleSaveAttendanceRecord}
            onSaveBulkAttendanceRecords={handleSaveBulkAttendanceRecords}
            onDeleteAttendanceRecord={handleDeleteAttendanceRecord}
            onMarkAllPresent={handleMarkAllPresent}
            onOpenFinalGrades={() => setActiveView('finalGrades')}
          />
        )}

        {/* VIEW 3: RESUMEN DE NOTAS FINALES (SÁBANA DE NOTAS LIMPIA) */}
        {activeView === 'finalGrades' && activeCourse && (
          <FinalGradesSummary
            course={activeCourse}
            students={appState.students}
            activities={appState.activities}
            grades={appState.grades}
            attendanceRecords={appState.attendanceRecords}
            periodNumber={appState.activePeriodNumber}
            onChangePeriod={(p) => setAppState((prev) => ({ ...prev, activePeriodNumber: p }))}
            onOpenActivities={() => setActiveView('activities')}
            onOpenAttendance={() => setActiveView('attendance')}
            onOpenStudentDetail={(st) => setSelectedStudentForDetail(st)}
          />
        )}

        {/* VIEW 4: ESTUDIANTES */}
        {activeView === 'students' && activeCourse && (
          <StudentsManager
            course={activeCourse}
            students={appState.students}
            activities={appState.activities}
            grades={appState.grades}
            attendanceRecords={appState.attendanceRecords}
            periodNumber={appState.activePeriodNumber}
            readOnly={isSelectedYearClosed}
            onAddStudent={handleAddStudent}
            onAddMultipleStudents={handleAddMultipleStudents}
            onUpdateStudent={handleUpdateStudent}
            onDeleteStudent={handleDeleteStudent}
            onOpenGradebook={() => setActiveView('activities')}
          />
        )}

        {/* VIEW 5: ACTAS Y REPORTES */}
        {activeView === 'reports' && activeCourse && (
          <CourseReports
            course={activeCourse}
            students={appState.students}
            activities={appState.activities}
            grades={appState.grades}
            attendanceRecords={appState.attendanceRecords}
            periodNumber={appState.activePeriodNumber}
            teacherName={teacherName}
          />
        )}
      </main>

      {/* Modal: Crear Nueva Sección */}
      {!isSelectedYearClosed && (
        <CourseWizardModal
          isOpen={isCourseWizardOpen}
          onClose={() => setIsCourseWizardOpen(false)}
          onCourseCreated={handleCourseCreated}
          defaultSemester={selectedSemester ?? 1}
          defaultAcademicYear={selectedYear}
          defaultLevel={selectedLevel}
        />
      )}

      {/* Activity Modal */}
      {!isSelectedYearClosed && isActivityModalOpen && activeCourse && (
        <ActivityModal
          isOpen={isActivityModalOpen}
          onClose={() => {
            setIsActivityModalOpen(false);
            setEditingActivity(null);
          }}
          categories={buildCategoriesFromWeights(activeCourse.weights)}
          courseId={activeCourse.id}
          periodNumber={appState.activePeriodNumber}
          existingActivities={appState.activities}
          initialActivity={editingActivity}
          defaultCategoryId={defaultNewActivityCategory}
          onSaveActivity={handleSaveActivity}
        />
      )}

      {/* Student Detail Breakdown Modal */}
      {selectedStudentForDetail && activeCourse && (
        <StudentDetailModal
          isOpen={Boolean(selectedStudentForDetail)}
          onClose={() => setSelectedStudentForDetail(null)}
          student={selectedStudentForDetail}
          course={activeCourse}
          periodNumber={appState.activePeriodNumber}
          activities={appState.activities}
          grades={appState.grades}
          attendanceRecords={appState.attendanceRecords}
        />
      )}
        </>
      )}
    </div>
  );
}

export default App;

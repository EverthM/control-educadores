import React, { useState, useEffect } from 'react';
import { Course, EducationLevel, Student, getCourseLevel } from '../types';
import {
  Plus,
  School,
  Users,
  GraduationCap,
  Scale,
  Building2,
  Trash2,
  TrendingUp,
  Search,
  ChevronRight,
  Calendar,
  Lock,
  Unlock,
  Award,
  AlertTriangle,
  X,
  Sparkles,
} from 'lucide-react';

interface SectionsDashboardProps {
  courses: Course[];
  students: Student[];
  onSelectCourseAndEnter: (
    courseId: string,
    targetView?: 'gradebook' | 'students' | 'reports' | 'finalGrades'
  ) => void;
  onOpenCreateSectionModal: () => void;
  onDeleteSection: (courseId: string) => void;
  selectedLevel?: EducationLevel;
  selectedYear?: string;
  isYearClosed?: boolean;
  onCloseYear?: () => void;
  onReopenYear?: () => void;
  selectedSemester?: 1 | 2;
  onChangeSemester?: () => void;
}

const PRIMARY_GRADE_FILTERS = [
  'Todos',
  '1° Grado',
  '2° Grado',
  '3° Grado',
  '4° Grado',
  '5° Grado',
  '6° Grado',
];

const SECONDARY_GRADE_FILTERS = [
  'Todos',
  '7° Grado',
  '8° Grado',
  '9° Grado',
  '10° Grado',
  '11° Grado',
  '12° Grado',
];

export const SectionsDashboard: React.FC<SectionsDashboardProps> = ({
  courses,
  students,
  onSelectCourseAndEnter,
  onOpenCreateSectionModal,
  onDeleteSection,
  selectedLevel = 'secundaria',
  selectedYear = '2026',
  isYearClosed = false,
  onCloseYear,
  onReopenYear,
  selectedSemester,
  onChangeSemester,
}) => {
  const [selectedGradeFilter, setSelectedGradeFilter] = useState('Todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [isCloseYearModalOpen, setIsCloseYearModalOpen] = useState(false);
  const [confirmYearInput, setConfirmYearInput] = useState('');

  useEffect(() => {
    setSelectedGradeFilter('Todos');
  }, [selectedLevel]);

  const isPrimaria = selectedLevel === 'primaria';
  const levelLabel = isPrimaria ? 'Primaria' : 'Secundaria';
  const gradeFilters = isPrimaria ? PRIMARY_GRADE_FILTERS : SECONDARY_GRADE_FILTERS;

  // Filter courses by active level, academic year AND active semester
  const semesterCourses = courses.filter((c) => {
    const matchesLevel = getCourseLevel(c) === selectedLevel;
    const matchesYear = (c.academicYear || '2026') === selectedYear;
    const matchesSemester = selectedSemester ? (c.semester ?? 1) === selectedSemester : true;
    return matchesLevel && matchesYear && matchesSemester;
  });

  const yearAllCoursesCount = courses.filter(
    (c) => getCourseLevel(c) === selectedLevel && (c.academicYear || '2026') === selectedYear
  ).length;

  const filteredCourses = semesterCourses.filter((c) => {
    const matchesGrade = selectedGradeFilter === 'Todos' || c.grade === selectedGradeFilter;
    const matchesSearch =
      c.section.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.grade.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesGrade && matchesSearch;
  });

  const handleOpenCloseYearModal = () => {
    setConfirmYearInput('');
    setIsCloseYearModalOpen(true);
  };

  const handleConfirmCloseYear = (e: React.FormEvent) => {
    e.preventDefault();
    if (confirmYearInput.trim() !== selectedYear) return;
    onCloseYear?.();
    setIsCloseYearModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Hero Welcome Banner */}
      <div
        className={`rounded-3xl p-6 sm:p-8 text-white shadow-md relative overflow-hidden ${
          isYearClosed
            ? 'bg-gradient-to-r from-slate-700 via-slate-800 to-slate-900'
            : 'bg-gradient-to-r from-indigo-700 via-indigo-800 to-indigo-900'
        }`}
      >
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex flex-wrap items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-indigo-100 text-xs font-semibold backdrop-blur-xs">
              <School className="w-3.5 h-3.5" />
              <span>{levelLabel} ({isPrimaria ? '1° a 6°' : '7° a 12°'}) • Ciclo Escolar {selectedYear}</span>
              {selectedSemester && (
                <>
                  <span>•</span>
                  <span className="text-white font-bold bg-white/20 px-2 py-0.5 rounded-full">
                    {selectedSemester}° Semestre
                  </span>
                </>
              )}
              {isYearClosed && (
                <span className="inline-flex items-center gap-1 text-amber-200 font-bold bg-amber-500/20 border border-amber-400/30 px-2.5 py-0.5 rounded-full">
                  <Lock className="w-3 h-3" /> Cerrado (Solo Lectura)
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white flex flex-wrap items-center gap-3">
              <span>Mis Secciones</span>
              <span className="text-lg sm:text-xl font-bold bg-white/15 border border-white/20 px-3 py-1 rounded-xl">
                {selectedYear} • {selectedSemester}° Semestre
              </span>
            </h1>

            <p className="text-sm text-indigo-100/90 leading-relaxed">
              {isYearClosed ? (
                <>
                  El ciclo escolar <strong>{selectedYear}</strong> está cerrado en modo{' '}
                  <strong>Solo Lectura</strong>. No se borró ningún dato: puedes consultar notas finales y actas con seguridad.
                </>
              ) : (
                <>
                  Bienvenido(a). Estás viendo las secciones del ciclo{' '}
                  <strong>{selectedYear}</strong> ({selectedSemester ? `${selectedSemester}° Semestre` : 'ciclo actual'}).
                </>
              )}
              {onChangeSemester && (
                <button
                  onClick={onChangeSemester}
                  className="ml-2 text-indigo-200 hover:text-white underline font-semibold cursor-pointer"
                >
                  Cambiar año o semestre
                </button>
              )}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row md:flex-col items-stretch sm:items-center md:items-end gap-2.5 shrink-0">
            {isYearClosed ? (
              onReopenYear && (
                <button
                  onClick={() => {
                    if (
                      confirm(
                        `¿Deseas reabrir el ciclo escolar ${selectedYear}?\n\nVolverá a activarse para que puedas crear secciones, editar actividades, pasar asistencia o corregir calificaciones.`
                      )
                    ) {
                      onReopenYear();
                    }
                  }}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-900 font-bold text-sm shadow-lg transition-all cursor-pointer"
                >
                  <Unlock className="w-4 h-4" />
                  Reabrir Año {selectedYear}
                </button>
              )
            ) : (
              <>
                <button
                  onClick={onOpenCreateSectionModal}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-white text-indigo-900 hover:bg-indigo-50 font-bold text-sm shadow-lg hover:shadow-xl transition-all cursor-pointer transform hover:-translate-y-0.5"
                >
                  <Plus className="w-5 h-5 text-indigo-600" />
                  Crear Nueva Sección
                </button>

                {onCloseYear && (
                  <button
                    onClick={handleOpenCloseYearModal}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-indigo-100 border border-white/15 font-semibold text-xs transition-all cursor-pointer"
                    title={`Cerrar ciclo escolar ${selectedYear} (modo solo lectura)`}
                  >
                    <Lock className="w-3.5 h-3.5" />
                    Cerrar Ciclo {selectedYear}
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Quick KPI stats for this year + semester */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-white/15 text-xs">
          <div>
            <div className="text-indigo-200">Secciones ({selectedYear} • {selectedSemester}° Sem)</div>
            <div className="text-2xl font-black text-white">{semesterCourses.length}</div>
          </div>
          <div>
            <div className="text-indigo-200">Estudiantes Matriculados</div>
            <div className="text-2xl font-black text-white">
              {students.filter((st) => semesterCourses.some((c) => c.id === st.courseId)).length}
            </div>
          </div>
          <div>
            <div className="text-indigo-200">Grados Atendidos</div>
            <div className="text-2xl font-black text-white">
              {isPrimaria ? '1°, 2°, 3°, 4°, 5°, 6°' : '7°, 8°, 9°, 10°, 11°, 12°'}
            </div>
          </div>
          <div>
            <div className="text-indigo-200">Estado del Ciclo {selectedYear}</div>
            <div className="text-sm font-bold text-white mt-1 flex items-center gap-1.5">
              {isYearClosed ? (
                <>
                  <Lock className="w-4 h-4 text-amber-300" />
                  <span>Cerrado (Solo Lectura)</span>
                </>
              ) : (
                <span>Activo y Editable</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
        {/* Grade Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-bold text-slate-500 mr-1">Filtrar Grado:</span>
          {gradeFilters.map((g) => {
            const count =
              g === 'Todos'
                ? semesterCourses.length
                : semesterCourses.filter((c) => c.grade === g).length;
            const isSelected = selectedGradeFilter === g;

            return (
              <button
                key={g}
                onClick={() => setSelectedGradeFilter(g)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <span>{g}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isSelected ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search */}
        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar sección (ej. 7-1)..."
            className="w-full pl-9.5 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white outline-none text-xs transition-all"
          />
        </div>
      </div>

      {/* Empty state banner when year/semester has no courses yet */}
      {semesterCourses.length === 0 && (
        <div className="bg-white rounded-2xl border border-indigo-100 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              {isYearClosed ? <Lock className="w-5 h-5" /> : <Sparkles className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-sm">
                Ciclo Escolar {selectedYear} • {selectedSemester}° Semestre sin secciones
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {isYearClosed
                  ? `No hubo secciones registradas en el ${selectedSemester}° Semestre del ciclo ${selectedYear}.`
                  : `Aún no has agregado secciones para el ${selectedYear} (${selectedSemester}° Semestre). Tus datos de años anteriores siguen guardados en su respectivo ciclo.`}
              </p>
            </div>
          </div>
          {onChangeSemester && (
            <button
              onClick={onChangeSemester}
              className="px-4 py-2 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs shrink-0 cursor-pointer transition-colors"
            >
              Cambiar de Año / Semestre
            </button>
          )}
        </div>
      )}

      {/* Grid of Section Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {/* Card 1: Add New Section Quick Card (ONLY when cycle is active/open) */}
        {!isYearClosed && (
          <div
            onClick={onOpenCreateSectionModal}
            className="border-2 border-dashed border-indigo-200 hover:border-indigo-500 bg-indigo-50/30 hover:bg-indigo-50/70 rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all min-h-[260px] group"
          >
            <div className="w-14 h-14 rounded-2xl bg-indigo-100 group-hover:bg-indigo-600 text-indigo-600 group-hover:text-white flex items-center justify-center transition-all mb-3 shadow-xs">
              <Plus className="w-7 h-7" />
            </div>
            <h3 className="font-bold text-slate-800 text-base group-hover:text-indigo-700">
              Crear Nueva Sección
            </h3>
            <p className="text-xs text-slate-500 max-w-xs mt-1">
              Para {selectedYear} ({selectedSemester}° Semestre) con su grado, nombre y los 4 componentes de evaluación al 100%.
            </p>
          </div>
        )}

        {/* Existing Section Cards */}
        {filteredCourses.map((c) => {
          const courseStudents = students.filter((st) => st.courseId === c.id);

          return (
            <div
              key={c.id}
              className="bg-white rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-lg transition-all p-5 flex flex-col justify-between group hover:border-indigo-200"
            >
              <div>
                {/* Header card: Big Section identifier & Grade */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {/* Big Section Badge */}
                    <div
                      style={{ backgroundColor: `${c.color}15`, color: c.color, borderColor: `${c.color}40` }}
                      className="w-14 h-14 rounded-2xl border-2 flex flex-col items-center justify-center font-black text-xl shrink-0 shadow-xs"
                    >
                      <span>{c.section}</span>
                    </div>

                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-slate-900 text-base">
                          {c.grade}
                        </span>
                        <span className="text-slate-300">•</span>
                        <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                          {c.name}
                        </span>
                      </div>

                      {/* Modality tag and date badge */}
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/60">
                          <Building2 className="w-3 h-3" />
                          {c.modality || 'Presencial'}
                        </span>
                        {c.startDate && c.endDate && (
                          <span
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200/60"
                            title={`Período: ${c.startDate} al ${c.endDate}`}
                          >
                            <Calendar className="w-3 h-3 text-indigo-500" />
                            {c.startDate.slice(5)} al {c.endDate.slice(5)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {!isYearClosed && (
                    <button
                      onClick={() => {
                        if (confirm(`¿Eliminar la sección "${c.section}" (${c.grade}) y todos sus estudiantes y calificaciones?`)) {
                          onDeleteSection(c.id);
                        }
                      }}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                      title="Eliminar esta sección"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Evaluation Breakdown Bar & Chips */}
                <div className="mt-4 pt-3 border-t border-slate-100 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600 font-bold flex items-center gap-1">
                      <Scale className="w-3.5 h-3.5 text-indigo-600" />
                      Evaluación (Total 100%)
                    </span>
                    <span className="text-[11px] text-slate-400 font-medium">
                      {courseStudents.length} alumnos
                    </span>
                  </div>

                  {/* Multi-color bar */}
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden flex shadow-inner">
                    <div
                      style={{ width: `${c.weights.asistencia}%` }}
                      className="bg-emerald-500 h-full"
                      title={`Asistencia: ${c.weights.asistencia}%`}
                    />
                    <div
                      style={{ width: `${c.weights.cotidiano}%` }}
                      className="bg-blue-500 h-full"
                      title={`Cotidiano: ${c.weights.cotidiano}%`}
                    />
                    <div
                      style={{ width: `${c.weights.pruebas}%` }}
                      className="bg-red-500 h-full"
                      title={`Pruebas: ${c.weights.pruebas}%`}
                    />
                    <div
                      style={{ width: `${c.weights.tareas}%` }}
                      className="bg-amber-500 h-full"
                      title={`Tareas: ${c.weights.tareas}%`}
                    />
                    {(c.weights.proyecto || 0) > 0 && (
                      <div
                        style={{ width: `${c.weights.proyecto}%` }}
                        className="bg-violet-600 h-full"
                        title={`Proyecto: ${c.weights.proyecto}%`}
                      />
                    )}
                  </div>

                  {/* Badges */}
                  <div className="grid grid-cols-2 gap-1 text-[11px]">
                    <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200/60 font-semibold truncate">
                      Asistencia: <strong>{c.weights.asistencia}%</strong>
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200/60 font-semibold truncate">
                      Cotidiano: <strong>{c.weights.cotidiano}%</strong>
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-red-50 text-red-800 border border-red-200/60 font-semibold truncate">
                      Pruebas: <strong>{c.weights.pruebas}%</strong>
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200/60 font-semibold truncate">
                      Tareas: <strong>{c.weights.tareas}%</strong>
                    </span>
                    {(c.weights.proyecto || 0) > 0 && (
                      <span className="col-span-2 px-1.5 py-0.5 rounded bg-violet-50 text-violet-800 border border-violet-200/60 font-semibold truncate">
                        Proyecto: <strong>{c.weights.proyecto}%</strong>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center gap-2">
                {isYearClosed ? (
                  <button
                    onClick={() => onSelectCourseAndEnter(c.id, 'finalGrades')}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer"
                  >
                    <Award className="w-4 h-4 text-amber-400" />
                    Ver Notas Finales
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    onClick={() => onSelectCourseAndEnter(c.id, 'gradebook')}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer"
                  >
                    <GraduationCap className="w-4 h-4" />
                    Entrar a Calificar
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                )}

                <button
                  onClick={() => onSelectCourseAndEnter(c.id, 'students')}
                  className="py-2.5 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs inline-flex items-center gap-1 cursor-pointer"
                  title={isYearClosed ? 'Ver lista de estudiantes' : 'Ver y agregar estudiantes'}
                >
                  <Users className="w-4 h-4 text-indigo-600" />
                  Alumnos
                </button>

                <button
                  onClick={() => onSelectCourseAndEnter(c.id, 'reports')}
                  className="py-2.5 px-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 hover:text-slate-900 font-medium text-xs cursor-pointer"
                  title="Ver actas y reportes"
                >
                  <TrendingUp className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal de Confirmación Segura para Cerrar Ciclo Escolar */}
      {isCloseYearModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-sm">
                    Cerrar Ciclo Escolar {selectedYear}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Modo Solo Lectura • {yearAllCoursesCount} sección{yearAllCoursesCount !== 1 ? 'es' : ''} en {selectedYear}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCloseYearModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-200 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmCloseYear} className="p-6 space-y-4">
              <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-100 text-xs text-slate-700 space-y-1.5">
                <div className="font-bold text-indigo-900 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-indigo-600 shrink-0" />
                  ¿Qué pasa al cerrar el año {selectedYear}?
                </div>
                <ul className="list-disc pl-5 space-y-1 text-[11px] text-slate-600">
                  <li><strong>No se borrará nada:</strong> todas tus secciones, estudiantes, actividades y notas quedan intactas.</li>
                  <li>Se desactiva crear o editar actividades, alumnos y calificaciones para proteger el ciclo cerrado.</li>
                  <li>Podrás seguir viendo las <strong>Notas Finales y Actas</strong> cuando quieras.</li>
                  <li>Si lo cierras por error, podrás <strong>Reabrir el año {selectedYear}</strong> con un clic.</li>
                </ul>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Para confirmar, escribe <span className="text-indigo-600 font-black">{selectedYear}</span>:
                </label>
                <input
                  type="text"
                  value={confirmYearInput}
                  onChange={(e) => setConfirmYearInput(e.target.value)}
                  placeholder={`Escribe ${selectedYear}`}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-indigo-500 outline-none text-sm font-bold text-slate-800"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCloseYearModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={confirmYearInput.trim() !== selectedYear}
                  className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed transition-colors"
                >
                  <Lock className="w-3.5 h-3.5" />
                  Cerrar Año {selectedYear}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

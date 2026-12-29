import React, { useState } from 'react';
import {
  School,
  BookOpen,
  ChevronRight,
  Calendar,
  Plus,
  Lock,
  Check,
  X,
  Sparkles,
  Award,
  Backpack,
  GraduationCap,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { Course, EducationLevel, getCourseLevel } from '../types';

interface SemesterSelectorProps {
  teacherName?: string;
  onLogout?: () => void;
  isAdmin?: boolean;
  onOpenAdminDashboard?: () => void;
  selectedLevel: EducationLevel;
  onChangeLevel: (level: EducationLevel) => void;
  availableYears: string[];
  closedYears: string[];
  courses: Course[];
  selectedYear: string;
  onChangeYear: (year: string) => void;
  onAddYear: (year: string) => void;
  onSelectSemester: (semester: 1 | 2) => void;
  onOpenAnnualReports: () => void;
}

export const SemesterSelector: React.FC<SemesterSelectorProps> = ({
  teacherName = 'Docente',
  onLogout,
  isAdmin = false,
  onOpenAdminDashboard,
  selectedLevel,
  onChangeLevel,
  availableYears,
  closedYears,
  courses,
  selectedYear,
  onChangeYear,
  onAddYear,
  onSelectSemester,
  onOpenAnnualReports,
}) => {
  const [isAddingYear, setIsAddingYear] = useState(false);

  const highestYear = availableYears.reduce((max, y) => {
    const num = parseInt(y, 10);
    return !isNaN(num) && num > max ? num : max;
  }, 2026);

  const [newYearInput, setNewYearInput] = useState(String(highestYear + 1));

  const isSelectedYearClosed = closedYears.includes(selectedYear);
  const levelLabel = selectedLevel === 'primaria' ? 'Primaria' : 'Secundaria';

  const yearCourses = courses.filter(
    (c) => (c.academicYear || '2026') === selectedYear && getCourseLevel(c) === selectedLevel
  );
  const sem1Count = yearCourses.filter((c) => (c.semester ?? 1) === 1).length;
  const sem2Count = yearCourses.filter((c) => (c.semester ?? 1) === 2).length;

  const handleOpenAddYear = () => {
    setNewYearInput(String(highestYear + 1));
    setIsAddingYear(true);
  };

  const handleConfirmAddYear = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newYearInput.trim();
    if (!/^\d{4}$/.test(cleaned)) {
      alert('Por favor ingresa un año válido de 4 dígitos (por ejemplo: 2027).');
      return;
    }
    onAddYear(cleaned);
    setIsAddingYear(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/30 to-slate-100 flex flex-col items-center justify-center p-6">
      {/* Logo & Branding */}
      <div className="flex flex-col items-center gap-3 mb-8">
        <div
          className={`w-16 h-16 rounded-2xl flex items-center justify-center text-white shadow-lg bg-gradient-to-tr ${
            selectedLevel === 'primaria'
              ? 'from-emerald-600 to-teal-700'
              : 'from-indigo-600 to-indigo-700'
          }`}
        >
          <School className="w-8 h-8" />
        </div>
        <div className="text-center">
          <div className="flex items-center justify-center gap-2 mb-1">
            <h1 className="text-2xl font-extrabold text-slate-800 tracking-tight">Control Educativo</h1>
            <span
              className={`text-xs font-bold px-2.5 py-0.5 rounded-lg ${
                selectedLevel === 'primaria'
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-indigo-100 text-indigo-700'
              }`}
            >
              {levelLabel}
            </span>
          </div>
          <p className="text-sm text-slate-500 font-medium">
            Bienvenido(a), <strong className="text-slate-700">{teacherName}</strong> • Ciclos y Semestres
          </p>
          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-slate-200 hover:border-rose-200 text-[11px] font-bold transition-colors cursor-pointer shadow-2xs"
            >
              <LogOut className="w-3 h-3" />
              Cerrar sesión
            </button>
          )}
        </div>
      </div>

      {/* Selector Card */}
      <div className="w-full max-w-xl bg-white rounded-3xl border border-slate-200/80 shadow-xl p-6 sm:p-8 space-y-6">
        {/* Step 0: Nivel Educativo (Primaria vs Secundaria) */}
        <div className="space-y-2">
          <span className="text-xs font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
            <GraduationCap className="w-3.5 h-3.5 text-indigo-600" />
            Nivel Educativo
          </span>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onChangeLevel('primaria')}
              className={`flex items-center justify-center gap-2.5 px-4 py-3 rounded-2xl border-2 text-xs font-extrabold transition-all cursor-pointer ${
                selectedLevel === 'primaria'
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-800 shadow-xs'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:bg-emerald-50/40'
              }`}
            >
              <Backpack className={`w-4 h-4 ${selectedLevel === 'primaria' ? 'text-emerald-600' : 'text-slate-400'}`} />
              <div className="text-left">
                <div>Primaria</div>
                <div className="text-[10px] font-semibold opacity-75">1° a 6° Grado</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onChangeLevel('secundaria')}
              className={`flex items-center justify-center gap-2.5 px-4 py-3 rounded-2xl border-2 text-xs font-extrabold transition-all cursor-pointer ${
                selectedLevel === 'secundaria'
                  ? 'border-indigo-600 bg-indigo-50 text-indigo-800 shadow-xs'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:bg-indigo-50/40'
              }`}
            >
              <GraduationCap className={`w-4 h-4 ${selectedLevel === 'secundaria' ? 'text-indigo-600' : 'text-slate-400'}`} />
              <div className="text-left">
                <div>Secundaria</div>
                <div className="text-[10px] font-semibold opacity-75">7° a 12° Grado</div>
              </div>
            </button>
          </div>
        </div>

        {/* Step 1: Año Escolar Selector */}
        <div className="bg-slate-50/90 rounded-2xl border border-slate-200/80 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-indigo-600" />
              Año Escolar / Ciclo Lectivo
            </span>

            {!isAddingYear && (
              <button
                type="button"
                onClick={handleOpenAddYear}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-bold transition-colors cursor-pointer shadow-2xs"
              >
                <Plus className="w-3 h-3" />
                Nuevo Año
              </button>
            )}
          </div>

          {/* Year Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {availableYears.map((yr) => {
              const isSelected = yr === selectedYear;
              const isClosed = closedYears.includes(yr);
              return (
                <button
                  key={yr}
                  type="button"
                  onClick={() => onChangeYear(yr)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer border ${
                    isSelected
                      ? isClosed
                        ? 'bg-slate-800 text-white border-slate-800 shadow-xs'
                        : 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40'
                  }`}
                >
                  {isClosed && <Lock className={`w-3 h-3 ${isSelected ? 'text-amber-300' : 'text-slate-400'}`} />}
                  <span>{yr}</span>
                  {isClosed && (
                    <span className={`text-[9px] px-1.5 py-0.2 rounded font-bold ${
                      isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                    }`}>
                      Cerrado
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Inline add new year form */}
          {isAddingYear && (
            <form onSubmit={handleConfirmAddYear} className="flex items-center gap-2 pt-1">
              <input
                type="text"
                maxLength={4}
                value={newYearInput}
                onChange={(e) => setNewYearInput(e.target.value.replace(/\D/g, ''))}
                placeholder="Ej: 2027"
                autoFocus
                className="w-28 px-3 py-1.5 rounded-xl border border-indigo-300 bg-white text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-100"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                Agregar Año
              </button>
              <button
                type="button"
                onClick={() => setIsAddingYear(false)}
                className="p-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-500 cursor-pointer"
                title="Cancelar"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </form>
          )}

          {/* Selected Year Status Message */}
          {isSelectedYearClosed ? (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-800 text-[11px] font-semibold">
              <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>
                El ciclo <strong>{selectedYear}</strong> está cerrado (solo lectura). Tus notas finales y actas de {levelLabel} siguen guardadas para consultar.
              </span>
            </div>
          ) : yearCourses.length === 0 ? (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-indigo-50/70 border border-indigo-200/70 text-indigo-800 text-[11px] font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
              <span>
                {levelLabel} • Ciclo <strong>{selectedYear}</strong> nuevo (en blanco). Elige un semestre para crear tus primeras secciones.
              </span>
            </div>
          ) : (
            <div className="text-[11px] text-slate-500 font-medium px-1">
              {levelLabel} • Ciclo <strong>{selectedYear}</strong> activo • {yearCourses.length} sección{yearCourses.length !== 1 ? 'es' : ''} registrada{yearCourses.length !== 1 ? 's' : ''}
            </div>
          )}
        </div>

        {/* Step 2: Semester Choice */}
        <div>
          <div className="text-center mb-5">
            <h2 className="text-xl font-extrabold text-slate-800 mb-1">
              ¿A qué semestre deseas entrar?
            </h2>
            <p className="text-xs text-slate-500">
              {isSelectedYearClosed
                ? `Consultar notas finales de ${levelLabel} (${selectedYear})`
                : `Selecciona el semestre de ${levelLabel} (${selectedYear}) para trabajar`}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* 1° Semestre */}
            <button
              onClick={() => onSelectSemester(1)}
              className="group relative flex flex-col items-center gap-3 p-6 rounded-2xl border-2 border-indigo-200 bg-gradient-to-br from-indigo-50 to-indigo-100/50 hover:border-indigo-500 hover:shadow-lg hover:shadow-indigo-100 transition-all duration-200 cursor-pointer text-left"
            >
              <div className="w-14 h-14 rounded-2xl bg-indigo-600 group-hover:bg-indigo-700 flex items-center justify-center text-white shadow-md transition-colors">
                <BookOpen className="w-7 h-7" />
              </div>
              <div className="text-center">
                <div className="text-2xl font-black text-indigo-700">1°</div>
                <div className="text-base font-bold text-slate-800">Semestre</div>
                <div className="text-xs text-slate-500 mt-0.5">Enero – Junio</div>
                <div className="mt-2 inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/80 border border-indigo-200/70 text-[11px] font-bold text-indigo-700">
                  {sem1Count === 0 ? 'En blanco (0 secciones)' : `${sem1Count} sección${sem1Count !== 1 ? 'es' : ''}`}
                </div>
              </div>
              <div className="absolute bottom-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                <ChevronRight className="w-5 h-5 text-indigo-500" />
              </div>
            </button>

            {/* 2° Semestre */}
            <button
              onClick={() => onSelectSemester(2)}
              className="group relative flex flex-col items-center gap-3 p-6 rounded-2xl border-2 border-violet-200 bg-gradient-to-br from-violet-50 to-violet-100/50 hover:border-violet-500 hover:shadow-lg hover:shadow-violet-100 transition-all duration-200 cursor-pointer text-left"
            >
              <div className="w-14 h-14 rounded-2xl bg-violet-600 group-hover:bg-violet-700 flex items-center justify-center text-white shadow-md transition-colors">
                <BookOpen className="w-7 h-7" />
              </div>
              <div className="text-center">
                <div className="text-2xl font-black text-violet-700">2°</div>
                <div className="text-base font-bold text-slate-800">Semestre</div>
                <div className="text-xs text-slate-500 mt-0.5">Julio – Diciembre</div>
                <div className="mt-2 inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/80 border border-violet-200/70 text-[11px] font-bold text-violet-700">
                  {sem2Count === 0 ? 'En blanco (0 secciones)' : `${sem2Count} sección${sem2Count !== 1 ? 'es' : ''}`}
                </div>
              </div>
              <div className="absolute bottom-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                <ChevronRight className="w-5 h-5 text-violet-500" />
              </div>
            </button>
          </div>
        </div>

        {/* Outside Semester: Actas Anuales */}
        <div className="pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={onOpenAnnualReports}
            className="w-full group flex items-center justify-between gap-4 p-4 rounded-2xl border-2 border-amber-200/90 bg-gradient-to-r from-amber-50/80 via-white to-indigo-50/60 hover:border-amber-400 hover:shadow-md transition-all cursor-pointer text-left"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-amber-500 group-hover:bg-amber-600 text-white flex items-center justify-center shadow-xs shrink-0 transition-colors">
                <Award className="w-5 h-5" />
              </div>
              <div>
                <div className="font-extrabold text-sm text-slate-800 flex flex-wrap items-center gap-2">
                  <span>Actas Anuales • {levelLabel} ({selectedYear})</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                    1° + 2° Semestre
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Calcula el promedio anual, exporta a Excel e imprime las notas finales del año.
                </p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-amber-600 group-hover:translate-x-0.5 transition-transform shrink-0" />
          </button>

          {isAdmin && onOpenAdminDashboard && (
            <button
              type="button"
              onClick={onOpenAdminDashboard}
              className="w-full mt-3 group flex items-center justify-between gap-4 p-4 rounded-2xl border-2 border-indigo-200/90 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 hover:border-indigo-400 hover:shadow-lg transition-all cursor-pointer text-left text-white"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-indigo-500/25 border border-indigo-400/40 text-indigo-300 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-extrabold text-sm flex flex-wrap items-center gap-2">
                    <span>Panel de Dirección / Administrador</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/30 text-indigo-200 border border-indigo-400/30">
                      Solo Lectura
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Supervisa el avance, calificaciones, asistencia y actas de todos los docentes.
                  </p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-indigo-300 group-hover:translate-x-0.5 transition-transform shrink-0" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

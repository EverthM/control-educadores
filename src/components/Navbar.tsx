import React from 'react';
import { School, Plus, Calendar, ArrowLeftRight, Lock, LogOut } from 'lucide-react';
import { Course, EducationLevel, Student } from '../types';

interface NavbarProps {
  courses?: Course[];
  students?: Student[];
  activeCourseId?: string | null;
  onSelectCourse?: (courseId: string) => void;
  activeView: 'dashboard' | 'activities' | 'attendance' | 'finalGrades' | 'students' | 'reports';
  onSelectView: (view: 'dashboard' | 'activities' | 'attendance' | 'finalGrades' | 'students' | 'reports') => void;
  onOpenNewCourseWizard: () => void;
  teacherName?: string;
  onLogout?: () => void;
  selectedLevel?: EducationLevel;
  selectedYear?: string;
  isYearClosed?: boolean;
  selectedSemester?: 1 | 2 | null;
  onChangeSemester?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onSelectView,
  onOpenNewCourseWizard,
  teacherName = 'Docente',
  onLogout,
  selectedLevel = 'secundaria',
  selectedYear = '2026',
  isYearClosed = false,
  selectedSemester,
  onChangeSemester,
}) => {
  const isPrimaria = selectedLevel === 'primaria';
  const levelLabel = isPrimaria ? 'Primaria' : 'Secundaria';

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-40 print:hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Teacher Branding - Click takes to Dashboard of Sections */}
          <div
            onClick={() => onSelectView('dashboard')}
            className="flex items-center gap-2.5 shrink-0 cursor-pointer group"
            title="Ir al Panel Principal de Secciones"
          >
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-xs group-hover:scale-105 transition-transform bg-gradient-to-tr ${
                isPrimaria ? 'from-emerald-600 to-teal-700' : 'from-indigo-600 to-indigo-700'
              }`}
            >
              <School className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-slate-800 text-sm leading-tight flex items-center gap-1.5">
                <span>Control Educativo</span>
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.2 rounded-md ${
                    isPrimaria ? 'bg-emerald-50 text-emerald-700' : 'bg-indigo-50 text-indigo-700'
                  }`}
                >
                  {levelLabel}
                </span>
              </div>
              <div className="text-[11px] text-slate-400 font-medium truncate max-w-[180px]">
                {teacherName}
              </div>
            </div>
          </div>

          {/* Right Action buttons: Nivel + Año + Semestre activo, Crear Nueva Sección y Nube */}
          <div className="flex items-center gap-2">
            {selectedSemester && onChangeSemester && (
              <button
                onClick={onChangeSemester}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-xs shadow-2xs transition-all cursor-pointer border ${
                  isYearClosed
                    ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200'
                    : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200/80'
                }`}
                title="Clic para cambiar de nivel, año o semestre"
              >
                {isYearClosed ? (
                  <Lock className="w-3.5 h-3.5 text-amber-600" />
                ) : (
                  <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                )}
                <span>{levelLabel} • {selectedYear} • {selectedSemester}° Sem</span>
                <ArrowLeftRight className="w-3 h-3 opacity-60 ml-0.5" />
              </button>
            )}

            {isYearClosed ? (
              <div
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-500 font-bold text-xs cursor-not-allowed"
                title="Este ciclo escolar está cerrado en modo solo lectura"
              >
                <Lock className="w-3.5 h-3.5 text-slate-400" />
                <span>Solo Lectura</span>
              </div>
            ) : (
              <button
                onClick={onOpenNewCourseWizard}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nueva Sección</span>
              </button>
            )}

            {onLogout && (
              <button
                onClick={onLogout}
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-slate-200 text-slate-500 hover:text-rose-600 hover:bg-rose-50 hover:border-rose-200 text-xs font-bold transition-colors cursor-pointer"
                title="Cerrar sesión"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Salir</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

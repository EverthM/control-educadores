import React, { useState, useEffect } from 'react';
import { Course, EducationLevel, PeriodType, SectionEvaluationWeights } from '../types';
import {
  School,
  Check,
  Building2,
  Calendar,
  Scale,
  AlertTriangle,
  CheckCircle2,
  Percent,
} from 'lucide-react';

interface CourseWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCourseCreated: (course: Course) => void;
  defaultSemester?: 1 | 2;
  defaultAcademicYear?: string;
  defaultLevel?: EducationLevel;
}

export const PRIMARY_GRADES = [
  { id: '1° Grado', number: 1, label: '1° Grado (Primero)' },
  { id: '2° Grado', number: 2, label: '2° Grado (Segundo)' },
  { id: '3° Grado', number: 3, label: '3° Grado (Tercero)' },
  { id: '4° Grado', number: 4, label: '4° Grado (Cuarto)' },
  { id: '5° Grado', number: 5, label: '5° Grado (Quinto)' },
  { id: '6° Grado', number: 6, label: '6° Grado (Sexto)' },
];

export const SECONDARY_GRADES = [
  { id: '7° Grado', number: 7, label: '7° Grado (Séptimo)' },
  { id: '8° Grado', number: 8, label: '8° Grado (Octavo)' },
  { id: '9° Grado', number: 9, label: '9° Grado (Noveno)' },
  { id: '10° Grado', number: 10, label: '10° Grado (Décimo)' },
  { id: '11° Grado', number: 11, label: '11° Grado (Undécimo)' },
  { id: '12° Grado', number: 12, label: '12° Grado (Duodécimo)' },
];

export const MODALITIES = [
  'Presencial',
  'Jornada Mañana',
  'Jornada Tarde',
  'Bimodal / Híbrida',
  'Virtual',
];

const COURSE_COLORS = [
  '#3b82f6', // Blue
  '#0ea5e9', // Sky
  '#10b981', // Emerald
  '#8b5cf6', // Violet
  '#ec4899', // Pink
  '#f59e0b', // Amber
  '#6366f1', // Indigo
  '#ef4444', // Red
];

export const CourseWizardModal: React.FC<CourseWizardModalProps> = ({
  isOpen,
  onClose,
  onCourseCreated,
  defaultSemester = 1,
  defaultAcademicYear = '2026',
  defaultLevel = 'secundaria',
}) => {
  const isPrimaria = defaultLevel === 'primaria';
  const gradesList = isPrimaria ? PRIMARY_GRADES : SECONDARY_GRADES;

  const [grade, setGrade] = useState(isPrimaria ? '1° Grado' : '7° Grado');
  const [section, setSection] = useState(isPrimaria ? '1-1' : '7-1');
  const [subjectName, setSubjectName] = useState(isPrimaria ? 'Español' : 'Matemáticas');
  const [modality, setModality] = useState('Presencial');
  const [periodType] = useState<PeriodType>('semestre');
  const [semester, setSemester] = useState<1 | 2>(defaultSemester);
  const currentYear = parseInt(defaultAcademicYear, 10) || new Date().getFullYear();
  const [startDate, setStartDate] = useState<string>(
    defaultSemester === 2 ? `${currentYear}-07-13` : `${currentYear}-02-09`
  );
  const [endDate, setEndDate] = useState<string>(
    defaultSemester === 2 ? `${currentYear}-12-11` : `${currentYear}-06-26`
  );
  const [academicYear, setAcademicYear] = useState(defaultAcademicYear);
  const [passingScore, setPassingScore] = useState<number>(65);
  const [color, setColor] = useState(COURSE_COLORS[0]);

  // Keep semester, year and default grade in sync when opening modal
  useEffect(() => {
    const yr = parseInt(defaultAcademicYear, 10) || new Date().getFullYear();
    setAcademicYear(defaultAcademicYear);
    if (defaultLevel === 'primaria') {
      setGrade('1° Grado');
      setSection('1-1');
      setSubjectName('Español');
    } else {
      setGrade('7° Grado');
      setSection('7-1');
      setSubjectName('Matemáticas');
    }
    if (defaultSemester) {
      setSemester(defaultSemester);
      if (defaultSemester === 1) {
        setStartDate(`${yr}-02-09`);
        setEndDate(`${yr}-06-26`);
      } else {
        setStartDate(`${yr}-07-13`);
        setEndDate(`${yr}-12-11`);
      }
    }
  }, [defaultSemester, defaultAcademicYear, defaultLevel, isOpen]);

  // Evaluation Fields: Asistencia, Cotidiano, Pruebas, Tareas, Proyecto (opcional 0%)
  const [weights, setWeights] = useState<SectionEvaluationWeights>({
    asistencia: 10,
    cotidiano: 40,
    pruebas: 30,
    tareas: 20,
    proyecto: 0,
  });

  if (!isOpen) return null;

  const totalWeight =
    (Number(weights.asistencia) || 0) +
    (Number(weights.cotidiano) || 0) +
    (Number(weights.pruebas) || 0) +
    (Number(weights.tareas) || 0) +
    (Number(weights.proyecto) || 0);

  const isDistributionValid = totalWeight === 100;
  const gradeNum = parseInt(grade.replace(/\D/g, '')) || 7;

  const suggestedSections = [
    `${gradeNum}-1`,
    `${gradeNum}-2`,
    `${gradeNum}-3`,
    `${gradeNum}-4`,
    `Sección A`,
    `Sección B`,
  ];

  const handleWeightChange = (field: keyof SectionEvaluationWeights, value: string) => {
    const val = Math.max(0, Math.min(100, Number(value) || 0));
    setWeights((prev) => ({
      ...prev,
      [field]: val,
    }));
  };

  // periodType is fixed to 'semestre'

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!section.trim()) {
      alert('Por favor escribe el identificador de la sección (ej. 7-1 o 7-2).');
      return;
    }
    if (!subjectName.trim()) {
      alert('Por favor escribe el nombre de la materia o asignatura.');
      return;
    }
    if (!isDistributionValid) {
      alert(`La distribución de la evaluación debe ser obligatoriamente del 100%. Actualmente suma ${totalWeight}%.`);
      return;
    }

    const periodCount = 2;

    const newCourse: Course = {
      id: `course-${Date.now()}`,
      name: subjectName.trim(),
      grade: grade.trim(),
      section: section.trim(),
      level: defaultLevel,
      modality: modality.trim(),
      periodType,
      periodCount,
      weights: {
        asistencia: Number(weights.asistencia) || 0,
        cotidiano: Number(weights.cotidiano) || 0,
        pruebas: Number(weights.pruebas) || 0,
        tareas: Number(weights.tareas) || 0,
        proyecto: Number(weights.proyecto) || 0,
      },
      passingScore: Number(passingScore) || 65,
      academicYear: academicYear.trim(),
      color,
      semester,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      createdAt: new Date().toISOString(),
    };

    onCourseCreated(newCourse);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full border border-slate-100 my-8 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-800 px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <School className="w-5 h-5 text-indigo-200" />
            <div>
              <h2 className="text-lg font-bold text-white">Crear Nueva Sección</h2>
              <p className="text-xs text-indigo-200">
                {isPrimaria ? 'Primaria (1° a 6°)' : 'Secundaria (7° a 12°)'} • Configuración de periodos y evaluación
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {/* Grado Selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Grado de {isPrimaria ? 'Primaria' : 'Secundaria'} <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {gradesList.map((g) => {
                const isSelected = grade === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => {
                      setGrade(g.id);
                      setSection(`${g.number}-1`);
                    }}
                    className={`py-2 px-1 rounded-xl border-2 text-center text-xs font-bold transition-all cursor-pointer ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700 ring-2 ring-indigo-100'
                        : 'border-slate-200 bg-white hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    <div className="text-sm">{g.id.split(' ')[0]}</div>
                    <div className="text-[10px] text-slate-400 font-normal truncate">
                      {g.label.split('(')[1]?.replace(')', '')}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sección y Materia - Perfect Alignment */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Identificador de Sección <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={section}
                onChange={(e) => setSection(e.target.value)}
                placeholder="Ej: 7-1 o 7-2"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-indigo-500 font-bold text-sm outline-none bg-white shadow-2xs"
              />
              <div className="flex flex-wrap items-center gap-1 pt-0.5">
                <span className="text-[10px] text-slate-400 font-medium mr-0.5">Sugerencias:</span>
                {suggestedSections.map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setSection(sec)}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold cursor-pointer transition-colors ${
                      section === sec
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {sec}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Asignatura / Materia <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
                placeholder="Ej: Matemáticas, Estudios Sociales, etc."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-indigo-500 font-semibold text-sm outline-none bg-white shadow-2xs"
              />
              <div className="flex flex-wrap items-center gap-1 pt-0.5">
                <span className="text-[10px] text-slate-400 font-medium mr-0.5">Rápidas:</span>
                {['Estudios Sociales', 'Matemáticas', 'Español', 'Ciencias', 'Cívica', 'Inglés'].map((sub) => (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => setSubjectName(sub)}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-medium cursor-pointer transition-colors ${
                      subjectName === sub
                        ? 'bg-indigo-600 text-white font-bold'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {sub}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Modalidad y Semestre */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-indigo-600" />
                Modalidad
              </label>
              <select
                value={modality}
                onChange={(e) => setModality(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold bg-white outline-none shadow-2xs"
              >
                {MODALITIES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            {/* Semestre de la Sección - Fijo al semestre activo */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                Semestre Asignado
              </label>
              <div className={`px-4 py-3 rounded-xl border flex items-center justify-between shadow-2xs ${
                semester === 1
                  ? 'border-indigo-200 bg-indigo-50/70 text-indigo-950'
                  : 'border-violet-200 bg-violet-50/70 text-violet-950'
              }`}>
                <div className="flex items-center gap-2.5">
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-white text-xs shadow-xs ${
                    semester === 1 ? 'bg-indigo-600' : 'bg-violet-600'
                  }`}>
                    {semester}°
                  </div>
                  <div>
                    <div className="font-extrabold text-xs text-slate-800">
                      {semester}° Semestre • Ciclo {academicYear}
                    </div>
                    <div className="text-[11px] text-slate-500 font-medium">
                      {semester === 1 ? 'Enero – Junio' : 'Julio – Diciembre'}
                    </div>
                  </div>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-600 shadow-2xs">
                  Semestre Activo
                </span>
              </div>
            </div>
          </div>

          {/* Fechas Manuales del Semestre */}
          <div className="p-3.5 rounded-2xl border border-indigo-100 bg-indigo-50/40 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                Vigencia del {semester}° Semestre (Definir fechas manualmente)
              </label>
              <span className="text-[10px] text-indigo-700 font-semibold bg-white px-2 py-0.5 rounded-md border border-indigo-200/60">
                Ajustable
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <span className="text-[11px] font-semibold text-slate-600 flex items-center gap-1">
                  Fecha donde empieza:
                </span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800 focus:border-indigo-500 outline-none shadow-2xs"
                />
              </div>
              <div className="space-y-1">
                <span className="text-[11px] font-semibold text-slate-600 flex items-center gap-1">
                  Fecha donde termina:
                </span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800 focus:border-indigo-500 outline-none shadow-2xs"
                />
              </div>
            </div>
          </div>

          {/* EVALUACIÓN OBLIGATORIA: Asistencia, Cotidiano, Pruebas, Tareas (DEBE SUMAR 100) */}
          <div className="p-4 rounded-2xl border-2 border-indigo-100 bg-indigo-50/30 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Scale className="w-4 h-4 text-indigo-600" />
                  Distribución de Evaluación Obligatoria
                </h3>
                <p className="text-[11px] text-slate-500">
                  Ingresa los porcentajes para esta sección. <strong>La suma total debe ser exactamente 100%</strong>.
                </p>
              </div>

              {/* Status validation badge */}
              <span
                className={`text-xs font-bold px-2.5 py-1 rounded-lg flex items-center gap-1 ${
                  isDistributionValid
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-rose-100 text-rose-800'
                }`}
              >
                {isDistributionValid ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" /> Suma: 100%
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-3.5 h-3.5" /> Suma: {totalWeight}%{' '}
                    {totalWeight < 100 ? `(faltan ${100 - totalWeight}%)` : `(excede ${totalWeight - 100}%)`}
                  </>
                )}
              </span>
            </div>

            {/* Visual Bar */}
            <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden flex shadow-inner">
              <div
                style={{ width: `${weights.asistencia}%` }}
                className="bg-emerald-500 h-full transition-all"
                title={`Asistencia: ${weights.asistencia}%`}
              />
              <div
                style={{ width: `${weights.cotidiano}%` }}
                className="bg-blue-500 h-full transition-all"
                title={`Cotidiano: ${weights.cotidiano}%`}
              />
              <div
                style={{ width: `${weights.pruebas}%` }}
                className="bg-red-500 h-full transition-all"
                title={`Pruebas: ${weights.pruebas}%`}
              />
              <div
                style={{ width: `${weights.tareas}%` }}
                className="bg-amber-500 h-full transition-all"
                title={`Tareas: ${weights.tareas}%`}
              />
              <div
                style={{ width: `${weights.proyecto || 0}%` }}
                className="bg-violet-600 h-full transition-all"
                title={`Proyecto: ${weights.proyecto || 0}%`}
              />
            </div>

            {/* 5 Fields Grid: Asistencia, Cotidiano, Pruebas, Tareas, Proyecto */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1">
              {/* Asistencia */}
              <div className="p-2.5 rounded-xl border border-emerald-200 bg-white shadow-2xs">
                <div className="text-[11px] font-bold text-emerald-700 flex items-center justify-between mb-1">
                  <span>Asistencia</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                </div>
                <div className="relative">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={weights.asistencia}
                    onChange={(e) => handleWeightChange('asistencia', e.target.value)}
                    className="w-full px-2 py-1 text-sm font-bold text-right pr-6 border border-slate-200 rounded-lg outline-none focus:border-emerald-500"
                  />
                  <span className="absolute right-2 top-1.5 text-xs text-slate-400 font-bold">%</span>
                </div>
              </div>

              {/* Cotidiano */}
              <div className="p-2.5 rounded-xl border border-blue-200 bg-white shadow-2xs">
                <div className="text-[11px] font-bold text-blue-700 flex items-center justify-between mb-1">
                  <span>Cotidiano</span>
                  <span className="w-2 h-2 rounded-full bg-blue-500" />
                </div>
                <div className="relative">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={weights.cotidiano}
                    onChange={(e) => handleWeightChange('cotidiano', e.target.value)}
                    className="w-full px-2 py-1 text-sm font-bold text-right pr-6 border border-slate-200 rounded-lg outline-none focus:border-blue-500"
                  />
                  <span className="absolute right-2 top-1.5 text-xs text-slate-400 font-bold">%</span>
                </div>
              </div>

              {/* Pruebas */}
              <div className="p-2.5 rounded-xl border border-red-200 bg-white shadow-2xs">
                <div className="text-[11px] font-bold text-red-700 flex items-center justify-between mb-1">
                  <span>Pruebas</span>
                  <span className="w-2 h-2 rounded-full bg-red-500" />
                </div>
                <div className="relative">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={weights.pruebas}
                    onChange={(e) => handleWeightChange('pruebas', e.target.value)}
                    className="w-full px-2 py-1 text-sm font-bold text-right pr-6 border border-slate-200 rounded-lg outline-none focus:border-red-500"
                  />
                  <span className="absolute right-2 top-1.5 text-xs text-slate-400 font-bold">%</span>
                </div>
              </div>

              {/* Tareas */}
              <div className="p-2.5 rounded-xl border border-amber-200 bg-white shadow-2xs">
                <div className="text-[11px] font-bold text-amber-700 flex items-center justify-between mb-1">
                  <span>Tareas</span>
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                </div>
                <div className="relative">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={weights.tareas}
                    onChange={(e) => handleWeightChange('tareas', e.target.value)}
                    className="w-full px-2 py-1 text-sm font-bold text-right pr-6 border border-slate-200 rounded-lg outline-none focus:border-amber-500"
                  />
                  <span className="absolute right-2 top-1.5 text-xs text-slate-400 font-bold">%</span>
                </div>
              </div>

              {/* Proyecto */}
              <div className="p-2.5 rounded-xl border border-violet-200 bg-white shadow-2xs col-span-2 sm:col-span-1">
                <div className="text-[11px] font-bold text-violet-700 flex items-center justify-between mb-1">
                  <span>Proyecto</span>
                  <span className="w-2 h-2 rounded-full bg-violet-600" />
                </div>
                <div className="relative">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={weights.proyecto ?? 0}
                    onChange={(e) => handleWeightChange('proyecto', e.target.value)}
                    className="w-full px-2 py-1 text-sm font-bold text-right pr-6 border border-slate-200 rounded-lg outline-none focus:border-violet-500"
                  />
                  <span className="absolute right-2 top-1.5 text-xs text-slate-400 font-bold">%</span>
                </div>
              </div>
            </div>
          </div>

          {/* Puntuación de Aprobación & Color */}
          <div className="grid grid-cols-2 gap-3 items-center">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Nota Mínima de Aprobación
              </label>
              <div className="relative">
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={passingScore}
                  onChange={(e) => setPassingScore(Number(e.target.value))}
                  className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-bold outline-none"
                />
                <span className="absolute right-3 top-2 text-[10px] text-slate-400 font-medium">pts / 100</span>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Color de Identificación
              </label>
              <div className="flex items-center gap-1.5 pt-1">
                {COURSE_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    style={{ backgroundColor: c }}
                    className={`w-6 h-6 rounded-full transition-transform cursor-pointer ${
                      color === c ? 'ring-2 ring-indigo-400 ring-offset-2 scale-110' : 'hover:scale-105'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={!isDistributionValid}
              className={`px-6 py-2.5 rounded-xl text-white font-bold text-xs inline-flex items-center gap-2 shadow-xs transition-all ${
                isDistributionValid
                  ? 'bg-indigo-600 hover:bg-indigo-700 cursor-pointer shadow-indigo-200'
                  : 'bg-slate-300 cursor-not-allowed opacity-60'
              }`}
            >
              <Check className="w-4 h-4" />
              Guardar y Entrar a la Sección
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

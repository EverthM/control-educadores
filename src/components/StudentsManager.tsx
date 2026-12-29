import React, { useState, useRef } from 'react';
import { Course, Student, Activity, Grade, AttendanceRecord, buildCategoriesFromWeights } from '../types';
import {
  Users,
  Plus,
  Trash2,
  Edit2,
  FileSpreadsheet,
  Search,
  UserCheck,
  Check,
  AlertCircle,
  GraduationCap,
  Upload,
  FileText,
  Sparkles,
  Lock,
} from 'lucide-react';
import { calculateStudentPeriodSummary } from '../utils/gradeCalculations';
import * as XLSX from 'xlsx';

interface StudentsManagerProps {
  course: Course;
  students: Student[];
  activities: Activity[];
  grades: Grade[];
  attendanceRecords: AttendanceRecord[];
  periodNumber: number;
  readOnly?: boolean;
  onAddStudent: (student: Student) => void;
  onAddMultipleStudents: (newStudents: Student[]) => void;
  onUpdateStudent: (student: Student) => void;
  onDeleteStudent: (studentId: string) => void;
  onOpenGradebook: () => void;
}

export const StudentsManager: React.FC<StudentsManagerProps> = ({
  course,
  students,
  activities,
  grades,
  attendanceRecords,
  periodNumber,
  readOnly = false,
  onAddStudent,
  onAddMultipleStudents,
  onUpdateStudent,
  onDeleteStudent,
  onOpenGradebook,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isSingleModalOpen, setIsSingleModalOpen] = useState(false);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);

  // Single form
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [code, setCode] = useState('');
  const [notes, setNotes] = useState('');

  // Bulk / Excel form
  const [bulkText, setBulkText] = useState('');
  const [excelPreviewStudents, setExcelPreviewStudents] = useState<Student[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const courseStudents = students.filter((s) => s.courseId === course.id);

  const filteredStudents = courseStudents.filter((s) => {
    const full = `${s.firstName} ${s.lastName} ${s.code || ''}`.toLowerCase();
    return full.includes(searchTerm.toLowerCase());
  });

  const handleStartCreateSingle = () => {
    setEditingStudent(null);
    setFirstName('');
    setLastName('');
    const cleanSec = course.section.replace(/\s+/g, '-');
    setCode(`SEC-${cleanSec}-${String(courseStudents.length + 1).padStart(2, '0')}`);
    setNotes('');
    setIsSingleModalOpen(true);
  };

  const handleStartEdit = (st: Student) => {
    setEditingStudent(st);
    setFirstName(st.firstName);
    setLastName(st.lastName);
    setCode(st.code || '');
    setNotes(st.notes || '');
    setIsSingleModalOpen(true);
  };

  const handleSaveSingle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim()) {
      alert('Por favor ingresa nombres y apellidos del estudiante.');
      return;
    }

    if (editingStudent) {
      onUpdateStudent({
        ...editingStudent,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        code: code.trim(),
        notes: notes.trim(),
      });
    } else {
      const cleanSec = course.section.replace(/\s+/g, '-');
      const newSt: Student = {
        id: `std-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        courseId: course.id,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        code: code.trim() || `SEC-${cleanSec}-${String(courseStudents.length + 1).padStart(2, '0')}`,
        notes: notes.trim(),
        createdAt: new Date().toISOString(),
      };
      onAddStudent(newSt);
    }

    setIsSingleModalOpen(false);
    setEditingStudent(null);
  };

  // Excel File (.xlsx / .xls / .csv) upload handler using SheetJS
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json<any>(ws, { header: 1 });

        const parsed: Student[] = [];
        const cleanSec = course.section.replace(/\s+/g, '-');

        // Iterate through rows (skipping header if it looks like header)
        data.forEach((row: any[], index: number) => {
          if (!row || row.length === 0) return;

          // Join row items or extract columns
          const rowText = row.filter((c) => c !== undefined && c !== null).map((c) => String(c).trim());
          if (rowText.length === 0) return;

          // Skip header row if contains "nombre" or "estudiante" or "apellido"
          const firstCell = String(rowText[0]).toLowerCase();
          if (
            index === 0 &&
            (firstCell.includes('nombre') ||
              firstCell.includes('alumno') ||
              firstCell.includes('estudiante') ||
              firstCell.includes('apellido') ||
              firstCell.includes('#'))
          ) {
            return;
          }

          let fName = '';
          let lName = '';
          let userCode = `SEC-${cleanSec}-${String(courseStudents.length + parsed.length + 1).padStart(2, '0')}`;

          if (rowText.length >= 3) {
            // Check if column 0 is a number/code
            if (/^\d+$/.test(rowText[0]) || rowText[0].includes('-')) {
              userCode = rowText[0];
              lName = rowText[1];
              fName = rowText.slice(2).join(' ');
            } else {
              lName = rowText[0];
              fName = rowText[1];
              userCode = rowText[2] || userCode;
            }
          } else if (rowText.length === 2) {
            // Column 1: Apellido, Column 2: Nombre
            lName = rowText[0];
            fName = rowText[1];
          } else {
            // Single column with full name
            const raw = rowText[0];
            if (raw.includes(',')) {
              const parts = raw.split(',');
              lName = parts[0].trim();
              fName = parts.slice(1).join(' ').trim();
            } else {
              const words = raw.split(/\s+/);
              if (words.length > 1) {
                fName = words.slice(0, Math.ceil(words.length / 2)).join(' ');
                lName = words.slice(Math.ceil(words.length / 2)).join(' ');
              } else {
                fName = raw;
                lName = '';
              }
            }
          }

          if (fName || lName) {
            parsed.push({
              id: `std-${Date.now()}-${parsed.length}`,
              courseId: course.id,
              firstName: fName || 'Sin Nombre',
              lastName: lName || '',
              code: userCode,
              createdAt: new Date().toISOString(),
            });
          }
        });

        if (parsed.length > 0) {
          setExcelPreviewStudents(parsed);
          setIsBulkModalOpen(true);
        } else {
          alert('No se detectaron estudiantes en el archivo Excel.');
        }
      } catch (err: any) {
        alert('Error al leer el archivo Excel: ' + err.message);
      }
    };
    reader.readAsBinaryString(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Text Paste parser
  const handleSavePaste = () => {
    if (!bulkText.trim()) return;

    const lines = bulkText.split('\n');
    const newItems: Student[] = [];
    const cleanSec = course.section.replace(/\s+/g, '-');

    lines.forEach((line, index) => {
      const clean = line.trim();
      if (!clean) return;

      const parts = clean.split(/[\t,]/).map((p) => p.trim()).filter(Boolean);
      let fName = clean;
      let lName = '';
      const autoCode = `SEC-${cleanSec}-${String(courseStudents.length + index + 1).padStart(2, '0')}`;

      if (parts.length >= 2) {
        lName = parts[0];
        fName = parts.slice(1).join(' ');
      } else {
        const words = clean.split(/\s+/);
        if (words.length > 1) {
          fName = words.slice(0, Math.ceil(words.length / 2)).join(' ');
          lName = words.slice(Math.ceil(words.length / 2)).join(' ');
        }
      }

      newItems.push({
        id: `std-${Date.now()}-${index}`,
        courseId: course.id,
        firstName: fName,
        lastName: lName,
        code: autoCode,
        createdAt: new Date().toISOString(),
      });
    });

    if (newItems.length > 0) {
      onAddMultipleStudents(newItems);
      setBulkText('');
      setExcelPreviewStudents([]);
      setIsBulkModalOpen(false);
    }
  };

  const handleConfirmExcelImport = () => {
    if (excelPreviewStudents.length > 0) {
      onAddMultipleStudents(excelPreviewStudents);
      setExcelPreviewStudents([]);
      setIsBulkModalOpen(false);
    }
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
              Estudiantes de {course.grade} ({course.name})
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-2">
            <span>Modalidad: <strong>{course.modality || 'Presencial'}</strong></span>
            <span>•</span>
            <span>
              Evaluación: Asistencia {course.weights.asistencia}%, Cotidiano {course.weights.cotidiano}%, Pruebas {course.weights.pruebas}%, Tareas {course.weights.tareas}%{(course.weights.proyecto || 0) > 0 ? `, Proyecto ${course.weights.proyecto}%` : ''}
            </span>
            <span>•</span>
            <span>Total alumnos: <strong>{courseStudents.length}</strong></span>
          </p>
        </div>

        {/* Action Buttons: Manual or Excel (hidden in readOnly mode) */}
        {readOnly ? (
          <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 font-bold text-xs shrink-0">
            <Lock className="w-3.5 h-3.5 text-amber-600" />
            <span>Ciclo Cerrado • Solo Lectura</span>
          </div>
        ) : (
        <div className="flex flex-wrap items-center gap-2">
          {/* Hidden File Input */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx, .xls, .csv"
            onChange={handleFileUpload}
            className="hidden"
          />

          <button
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-all cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            Cargar Archivo Excel (.xlsx)
          </button>

          <button
            onClick={() => {
              setExcelPreviewStudents([]);
              setBulkText('');
              setIsBulkModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs border border-slate-300 transition-all cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            Pegar desde Excel
          </button>

          <button
            onClick={handleStartCreateSingle}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            + Agregar Manual
          </button>
        </div>
        )}
      </div>

      {/* Search & Actions Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por nombre o código en esta sección..."
            className="w-full pl-9.5 pr-4 py-2 rounded-xl bg-white border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none text-xs transition-all"
          />
        </div>

        <button
          onClick={onOpenGradebook}
          className="text-xs font-bold text-indigo-600 hover:text-indigo-800 hover:underline flex items-center gap-1 cursor-pointer"
        >
          <GraduationCap className="w-4 h-4" />
          Ir a Calificar en la Libreta de {course.section} →
        </button>
      </div>

      {/* Table or Empty State */}
      {filteredStudents.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 mx-auto flex items-center justify-center mb-3">
            <Users className="w-7 h-7" />
          </div>
          <h3 className="font-bold text-slate-800 text-base">
            No hay estudiantes en la sección {course.section} todavía
          </h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto mt-1 mb-5">
            {readOnly
              ? 'Este año escolar está cerrado en modo solo lectura.'
              : 'Puedes cargar tu archivo Excel (.xlsx o .csv) para importar toda la lista en un segundo, o ingresar a los alumnos de forma manual uno por uno.'}
          </p>
          {!readOnly && (
          <div className="flex flex-wrap justify-center gap-3">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-2 cursor-pointer shadow-xs"
            >
              <Upload className="w-4 h-4" />
              Cargar Archivo Excel (.xlsx)
            </button>
            <button
              onClick={handleStartCreateSingle}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-2 cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4" />
              Agregar Estudiante Manual
            </button>
          </div>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4 w-12 text-center">#</th>
                  <th className="py-3 px-4">Estudiante</th>
                  <th className="py-3 px-4">Código / Carnet</th>
                  <th className="py-3 px-4">Nota Periodo {periodNumber}</th>
                  <th className="py-3 px-4">Estado</th>
                  {!readOnly && <th className="py-3 px-4 text-right">Acciones</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.map((st, idx) => {
                  const summary = calculateStudentPeriodSummary(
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
                    <tr key={st.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 text-center text-slate-400 font-medium">{idx + 1}</td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-800 text-sm">
                          {st.lastName ? `${st.lastName}, ` : ''}{st.firstName}
                        </div>
                        {st.notes && <div className="text-[11px] text-slate-400 mt-0.5">{st.notes}</div>}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-500">{st.code || '—'}</td>
                      <td className="py-3 px-4">
                        <span className="font-bold text-sm text-slate-800">
                          {summary.finalPeriodScore} <span className="text-[10px] text-slate-400 font-normal">/ 100</span>
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-semibold text-[11px] ${
                            summary.isPassing
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                        >
                          {summary.isPassing ? (
                            <>
                              <UserCheck className="w-3 h-3" /> Aprobado
                            </>
                          ) : (
                            <>
                              <AlertCircle className="w-3 h-3" /> En Riesgo
                            </>
                          )}
                        </span>
                      </td>
                      {!readOnly && (
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => handleStartEdit(st)}
                            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                            title="Editar estudiante"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm(`¿Eliminar a ${st.firstName} ${st.lastName} de la sección ${course.section}?`)) {
                                onDeleteStudent(st.id);
                              }
                            }}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Eliminar estudiante"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Single Student Manual Modal */}
      {isSingleModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden animate-in fade-in zoom-in-95">
            <div className="bg-indigo-600 px-6 py-4 text-white flex items-center justify-between">
              <div>
                <h3 className="font-bold text-white text-base">
                  {editingStudent ? 'Editar Estudiante' : `Agregar Estudiante a ${course.section}`}
                </h3>
                <p className="text-xs text-indigo-200">{course.grade} • {course.name}</p>
              </div>
              <button onClick={() => setIsSingleModalOpen(false)} className="text-white/80 hover:text-white">
                ✕
              </button>
            </div>
            <form onSubmit={handleSaveSingle} className="p-6 space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 uppercase">
                  Nombres <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Ej: Sofía Andrea"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:border-indigo-500 outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 uppercase">
                  Apellidos <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Ej: Gómez Morales"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:border-indigo-500 outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 uppercase">Código o Carnet</label>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="SEC-71-01"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:border-indigo-500 outline-none font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 uppercase">Observaciones / Notas</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ej: Refuerzo en matemáticas..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:border-indigo-500 outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsSingleModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-100"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  {editingStudent ? 'Actualizar' : 'Guardar Estudiante'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk / Excel Import Modal */}
      {isBulkModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full overflow-hidden animate-in fade-in zoom-in-95">
            <div className="bg-emerald-600 px-6 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-emerald-200" />
                <h3 className="font-bold text-white text-base">
                  {excelPreviewStudents.length > 0 ? 'Confirmar Importación desde Excel' : 'Pegar Lista de Estudiantes'}
                </h3>
              </div>
              <button onClick={() => setIsBulkModalOpen(false)} className="text-white/80 hover:text-white">
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* If Excel file was uploaded */}
              {excelPreviewStudents.length > 0 ? (
                <div className="space-y-3">
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center justify-between">
                    <span className="font-bold">
                      ¡Se detectaron {excelPreviewStudents.length} estudiantes en el archivo Excel!
                    </span>
                    <span className="text-[10px] bg-emerald-200 px-2 py-0.5 rounded font-mono">
                      Sección {course.section}
                    </span>
                  </div>

                  <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl">
                    {excelPreviewStudents.map((st, i) => (
                      <div key={i} className="p-2 text-xs flex items-center justify-between hover:bg-slate-50">
                        <div>
                          <span className="font-bold text-slate-800">
                            {i + 1}. {st.lastName ? `${st.lastName}, ` : ''}{st.firstName}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono">{st.code}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setIsBulkModalOpen(false)}
                      className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-100"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmExcelImport}
                      className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer"
                    >
                      Importar {excelPreviewStudents.length} Estudiantes
                    </button>
                  </div>
                </div>
              ) : (
                /* Text paste fallback */
                <div className="space-y-3">
                  <p className="text-xs text-slate-600">
                    Copia la lista de nombres desde Excel y pégala aquí abajo (un alumno por línea):
                  </p>
                  <textarea
                    rows={8}
                    value={bulkText}
                    onChange={(e) => setBulkText(e.target.value)}
                    placeholder={`Gómez Morales, Sofía Andrea\nPérez López, Carlos Daniel\nCastillo Méndez, Lucía\nRodríguez Solís, Mateo`}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-mono focus:border-emerald-500 outline-none"
                  />
                  <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setIsBulkModalOpen(false)}
                      className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-100"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={handleSavePaste}
                      disabled={!bulkText.trim()}
                      className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs disabled:opacity-50 cursor-pointer"
                    >
                      Importar Lista
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

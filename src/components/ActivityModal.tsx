import React, { useState, useEffect } from 'react';
import { Activity, EvaluationCategory } from '../types';
import { Calendar, Check, Award, Percent, AlertCircle, Lock, AlertTriangle } from 'lucide-react';

interface ActivityModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: EvaluationCategory[];
  courseId: string;
  periodNumber: number;
  existingActivities: Activity[];
  initialActivity?: Activity | null;
  defaultCategoryId?: string;
  onSaveActivity: (activity: Activity) => void;
}

export const ActivityModal: React.FC<ActivityModalProps> = ({
  isOpen,
  onClose,
  categories,
  courseId,
  periodNumber,
  existingActivities,
  initialActivity,
  defaultCategoryId,
  onSaveActivity,
}) => {
  // Filter out Asistencia: attendance is recorded automatically via daily roll call, NOT as an activity
  const evaluableCategories = categories.filter((c) => c.id !== 'cat-asistencia');

  // Helper to compute category usage
  const getCatUsage = (catId: string, catWeight: number) => {
    const otherActs = existingActivities.filter(
      (a) =>
        a.courseId === courseId &&
        a.periodNumber === periodNumber &&
        a.categoryId === catId &&
        (!initialActivity || a.id !== initialActivity.id)
    );
    const assigned = otherActs.reduce((sum, a) => sum + (Number(a.percentageValue) || 0), 0);
    const remaining = Math.max(0, Math.round((catWeight - assigned) * 10) / 10);
    const isComplete = remaining <= 0;
    return { assigned, remaining, isComplete };
  };

  // Determine initial category: if editing, keep it; if new and defaultCategoryId given with balance, use it; otherwise pick first with balance
  const getInitialCategoryId = (): string => {
    if (initialActivity) return initialActivity.categoryId;
    if (defaultCategoryId && defaultCategoryId !== 'all' && defaultCategoryId !== 'cat-asistencia') {
      const targetCat = evaluableCategories.find((c) => c.id === defaultCategoryId);
      if (targetCat) {
        const { isComplete } = getCatUsage(targetCat.id, targetCat.weight);
        if (!isComplete) return targetCat.id;
      }
    }
    const availableCat = evaluableCategories.find((c) => {
      const { isComplete } = getCatUsage(c.id, c.weight);
      return !isComplete;
    });
    return availableCat ? availableCat.id : (evaluableCategories[0]?.id || 'cat-cotidiano');
  };

  const [title, setTitle] = useState(initialActivity ? initialActivity.title : '');
  const [categoryId, setCategoryId] = useState(getInitialCategoryId);
  const [percentageValue, setPercentageValue] = useState<number>(() => {
    if (initialActivity) return initialActivity.percentageValue;
    const cat = evaluableCategories.find((c) => c.id === getInitialCategoryId()) || evaluableCategories[0];
    if (!cat) return 10;
    const { remaining } = getCatUsage(cat.id, cat.weight);
    return remaining > 0 ? Math.min(10, remaining) : 10;
  });
  const [maxScore, setMaxScore] = useState<number>(initialActivity ? initialActivity.maxScore : 100);
  const [date, setDate] = useState(initialActivity?.date || new Date().toISOString().split('T')[0]);
  const [description, setDescription] = useState(initialActivity?.description || '');
  const [errorMessage, setErrorMessage] = useState<string>('');

  // Re-sync when modal opens or initialActivity changes
  useEffect(() => {
    if (isOpen) {
      if (initialActivity) {
        setTitle(initialActivity.title);
        setCategoryId(initialActivity.categoryId);
        setPercentageValue(initialActivity.percentageValue);
        setMaxScore(initialActivity.maxScore);
        setDate(initialActivity.date || new Date().toISOString().split('T')[0]);
        setDescription(initialActivity.description || '');
      } else {
        const initCatId = getInitialCategoryId();
        setTitle('');
        setCategoryId(initCatId);
        const cat = evaluableCategories.find((c) => c.id === initCatId);
        if (cat) {
          const { remaining } = getCatUsage(cat.id, cat.weight);
          setPercentageValue(remaining > 0 ? Math.min(10, remaining) : 0);
        }
        setMaxScore(100);
        setDate(new Date().toISOString().split('T')[0]);
        setDescription('');
      }
      setErrorMessage('');
    }
  }, [isOpen, initialActivity]);

  if (!isOpen) return null;

  const selectedCat = evaluableCategories.find((c) => c.id === categoryId) || evaluableCategories[0] || {
    id: 'cat-cotidiano',
    name: 'Cotidiano',
    weight: 45,
    color: '#3b82f6',
  };

  const { assigned: alreadyAssignedPercentage, remaining: remainingAvailablePercentage, isComplete: isCurrentCatComplete } =
    getCatUsage(selectedCat.id, selectedCat.weight);

  // Check if ALL evaluable categories are complete
  const allCategoriesComplete = evaluableCategories.every((c) => {
    const { isComplete } = getCatUsage(c.id, c.weight);
    return isComplete;
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!title.trim()) {
      setErrorMessage('Por favor escribe el título de la actividad.');
      return;
    }
    if (!categoryId) {
      setErrorMessage('Por favor selecciona una categoría de evaluación.');
      return;
    }
    if (percentageValue <= 0) {
      setErrorMessage('El porcentaje asignado a la actividad debe ser mayor a 0%.');
      return;
    }

    // STRICT CHECK: Cannot exceed remaining balance of this evaluation
    if (percentageValue > remainingAvailablePercentage) {
      setErrorMessage(
        `No puedes asignar ${percentageValue}% porque a la categoría "${selectedCat.name}" solo le queda un saldo disponible de ${remainingAvailablePercentage}%.`
      );
      return;
    }

    const activity: Activity = {
      id: initialActivity ? initialActivity.id : `act-${Date.now()}`,
      courseId,
      periodNumber,
      categoryId,
      title: title.trim(),
      percentageValue: Number(percentageValue),
      maxScore: Number(maxScore) || 100,
      date,
      description: description.trim(),
      createdAt: initialActivity ? initialActivity.createdAt : new Date().toISOString(),
    };

    onSaveActivity(activity);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="bg-indigo-600 px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-indigo-200" />
            <div>
              <h3 className="font-bold text-white text-base">
                {initialActivity ? 'Editar Actividad' : 'Nueva Actividad o Evaluación'}
              </h3>
              <p className="text-xs text-indigo-200">Periodo {periodNumber}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Global Block: When all categories are already full */}
        {allCategoriesComplete && !initialActivity ? (
          <div className="p-8 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-amber-50 text-amber-600 mx-auto flex items-center justify-center border border-amber-200">
              <Lock className="w-7 h-7" />
            </div>
            <div>
              <h4 className="text-base font-bold text-slate-800">
                ¡Evaluaciones Completas en este Periodo!
              </h4>
              <p className="text-xs text-slate-500 mt-2 max-w-sm mx-auto leading-relaxed">
                Todas las categorías de evaluación ya tienen el <strong>100%</strong> de su porcentaje asignado. No se pueden agregar más actividades.
              </p>
              <p className="text-xs text-indigo-600 font-semibold mt-2">
                Si deseas agregar otra actividad, primero edita o elimina una existente para liberar porcentaje.
              </p>
            </div>
            <div className="pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs transition-colors cursor-pointer"
              >
                Entendido, Cerrar
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4.5 max-h-[80vh] overflow-y-auto">
            {/* Error banner */}
            {errorMessage && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Título */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Título de la Actividad <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej: Taller #1: Ecuaciones, Guía de lectura, Prueba corta..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none text-sm transition-all"
              />
            </div>

            {/* Componente / Rubro: Cotidiano, Pruebas, Tareas (Asistencia excluida) */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center justify-between">
                <span>Componente de Evaluación <span className="text-rose-500">*</span></span>
                <span className="text-[10px] text-slate-400 font-normal lowercase">(asistencia se califica automáticamente)</span>
              </label>
              <div className={`grid grid-cols-1 gap-2 ${evaluableCategories.length >= 4 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'}`}>
                {evaluableCategories.map((c) => {
                  const isSelected = categoryId === c.id;
                  const { assigned, remaining, isComplete } = getCatUsage(c.id, c.weight);
                  // Disabled if complete AND not editing an activity from this category
                  const isDisabled = isComplete && (!initialActivity || initialActivity.categoryId !== c.id);

                  return (
                    <button
                      key={c.id}
                      type="button"
                      disabled={isDisabled}
                      onClick={() => {
                        if (isDisabled) return;
                        setCategoryId(c.id);
                        setErrorMessage('');
                        if (remaining > 0 && percentageValue > remaining) {
                          setPercentageValue(remaining);
                        } else if (remaining > 0 && percentageValue === 0) {
                          setPercentageValue(Math.min(10, remaining));
                        }
                      }}
                      style={{
                        borderColor: isSelected ? c.color : isDisabled ? '#f1f5f9' : '#e2e8f0',
                        backgroundColor: isSelected ? `${c.color}15` : isDisabled ? '#f8fafc' : '#ffffff',
                        opacity: isDisabled ? 0.6 : 1,
                      }}
                      className={`p-2.5 rounded-xl border-2 text-left transition-all flex flex-col justify-between ${
                        isDisabled ? 'cursor-not-allowed' : 'cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full mb-1">
                        <span className="text-xs font-bold text-slate-800">{c.name}</span>
                        <span className="text-xs font-black" style={{ color: c.color }}>
                          {c.weight}%
                        </span>
                      </div>

                      {isDisabled ? (
                        <div className="flex items-center gap-1 text-[10px] font-bold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded">
                          <Lock className="w-3 h-3" />
                          <span>Completo ({c.weight}%)</span>
                        </div>
                      ) : (
                        <div className="text-[10px] text-slate-500">
                          <span>Quedan: </span>
                          <strong className="text-emerald-700">{remaining}%</strong>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* PORCENTAJE DE LA ACTIVIDAD (VALIDADO Y BLOQUEADO) */}
            <div className="p-4 rounded-xl border-2 border-indigo-100 bg-indigo-50/30 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <label className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1">
                    <Percent className="w-3.5 h-3.5 text-indigo-600" />
                    Porcentaje asignado a esta actividad
                  </label>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Del total de <strong>{selectedCat.weight}%</strong> de {selectedCat.name}:
                  </p>
                </div>

                {/* Status indicator */}
                <div className="text-right text-xs">
                  <span className="text-slate-400 block text-[10px]">Asignado en {selectedCat.name}:</span>
                  <span className="font-bold text-slate-700">
                    {alreadyAssignedPercentage}% de {selectedCat.weight}%
                  </span>
                  <span className="text-[11px] text-emerald-700 block font-black">
                    (Disponible: {remainingAvailablePercentage}%)
                  </span>
                </div>
              </div>

              {remainingAvailablePercentage <= 0 && (!initialActivity || initialActivity.categoryId !== categoryId) ? (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Esta evaluación ya tiene el 100% de su porcentaje cubierto. Selecciona otra categoría con saldo disponible.</span>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <div className="relative w-32 shrink-0">
                    <input
                      type="number"
                      min={0.5}
                      max={remainingAvailablePercentage}
                      step={0.5}
                      required
                      value={percentageValue}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setPercentageValue(val);
                        if (val > remainingAvailablePercentage) {
                          setErrorMessage(`El saldo máximo disponible para ${selectedCat.name} es ${remainingAvailablePercentage}%.`);
                        } else {
                          setErrorMessage('');
                        }
                      }}
                      className={`w-full px-3 py-2 rounded-xl border-2 bg-white text-base font-black text-indigo-900 outline-none text-right pr-7 shadow-xs ${
                        percentageValue > remainingAvailablePercentage
                          ? 'border-rose-500 text-rose-700'
                          : 'border-indigo-400'
                      }`}
                    />
                    <span className="absolute right-2.5 top-2.5 text-sm font-black text-indigo-600">%</span>
                  </div>

                  {/* Quick Preset Buttons */}
                  <div className="flex flex-wrap gap-1.5 flex-1">
                    {[5, 10, 15, 20].map((val) => {
                      if (val > remainingAvailablePercentage) return null;
                      return (
                        <button
                          key={val}
                          type="button"
                          onClick={() => {
                            setPercentageValue(val);
                            setErrorMessage('');
                          }}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                            percentageValue === val
                              ? 'bg-indigo-600 text-white'
                              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {val}%
                        </button>
                      );
                    })}

                    {remainingAvailablePercentage > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setPercentageValue(remainingAvailablePercentage);
                          setErrorMessage('');
                        }}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-100 text-emerald-800 hover:bg-emerald-200 transition-colors cursor-pointer"
                        title="Asignar todo el porcentaje que falta"
                      >
                        Todo el restante ({remainingAvailablePercentage}%)
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Explanation Preview */}
              <div className="text-[11px] text-slate-600 bg-white p-2.5 rounded-lg border border-slate-200 flex items-center justify-between">
                <span>
                  💡 Con esta actividad, se alcanzará un total de <strong>{alreadyAssignedPercentage + (Number(percentageValue) || 0)}%</strong> de los <strong>{selectedCat.weight}%</strong> de {selectedCat.name}.
                </span>
              </div>
            </div>

            {/* Puntaje Máximo y Fecha */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Puntaje Máximo (Escala)
                </label>
                <input
                  type="number"
                  min={1}
                  max={1000}
                  required
                  value={maxScore}
                  onChange={(e) => setMaxScore(Number(e.target.value))}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none text-sm transition-all"
                />
                <span className="text-[10px] text-slate-400 block">Ej. 100 pts o 20 pts</span>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Fecha de Aplicación
                </label>
                <div className="relative">
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none text-sm transition-all text-slate-700"
                  />
                  <Calendar className="w-4 h-4 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
                </div>
              </div>
            </div>

            {/* Descripción / Indicaciones opcionales */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Descripción o Instrucciones (Opcional)
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Páginas del libro, fecha de entrega, rúbrica..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none text-sm transition-all resize-none"
              />
            </div>

            {/* Buttons */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold text-xs transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={remainingAvailablePercentage <= 0 && (!initialActivity || initialActivity.categoryId !== categoryId)}
                className={`px-5 py-2.5 rounded-xl font-bold text-xs shadow-xs transition-all cursor-pointer flex items-center gap-1.5 ${
                  remainingAvailablePercentage <= 0 && (!initialActivity || initialActivity.categoryId !== categoryId)
                    ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                    : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                }`}
              >
                <Check className="w-4 h-4" />
                <span>{initialActivity ? 'Guardar Cambios' : 'Crear Actividad'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

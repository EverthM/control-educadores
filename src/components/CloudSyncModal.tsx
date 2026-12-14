import React, { useState, useEffect } from 'react';
import { AppState, FirebaseCloudConfig } from '../types';
import {
  Cloud,
  Download,
  Upload,
  CheckCircle2,
  AlertCircle,
  Key,
  LogIn,
  LogOut,
  RefreshCw,
  HardDrive,
  ShieldCheck,
  HelpCircle,
} from 'lucide-react';
import {
  getSavedFirebaseConfig,
  saveFirebaseConfig,
  exportBackupJson,
  parseImportedJson,
  resetToSecondaryDefaults,
} from '../services/storage';
import {
  getOrInitFirebase,
  loginWithEmail,
  registerWithEmail,
  loginWithGoogle,
  logoutFirebase,
  subscribeToAuthChanges,
  saveUserDataToFirestore,
  loadUserDataFromFirestore,
} from '../services/firebase';
import { User } from 'firebase/auth';

interface CloudSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  appState: AppState;
  onRestoreState: (restored: AppState) => void;
}

export const CloudSyncModal: React.FC<CloudSyncModalProps> = ({
  isOpen,
  onClose,
  appState,
  onRestoreState,
}) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [config, setConfig] = useState<FirebaseCloudConfig>({
    apiKey: '',
    authDomain: '',
    projectId: '',
    storageBucket: '',
    messagingSenderId: '',
    appId: '',
  });

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [syncStatus, setSyncStatus] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showConfigFields, setShowConfigFields] = useState(false);

  useEffect(() => {
    const saved = getSavedFirebaseConfig();
    if (saved) {
      setConfig(saved);
      getOrInitFirebase(saved);
    }
    const unsub = subscribeToAuthChanges((u) => {
      setCurrentUser(u);
    });
    return () => unsub();
  }, []);

  if (!isOpen) return null;

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    if (!config.apiKey || !config.projectId) {
      alert('Por favor ingresa al menos la API Key y el Project ID de Firebase.');
      return;
    }
    saveFirebaseConfig(config);
    getOrInitFirebase(config);
    setSyncStatus('Configuración guardada correctamente.');
    setShowConfigFields(false);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setSyncStatus(null);
    try {
      if (isRegistering) {
        await registerWithEmail(email, password);
        setSyncStatus('¡Cuenta creada y sesión iniciada!');
      } else {
        await loginWithEmail(email, password);
        setSyncStatus('¡Sesión iniciada con éxito!');
      }
    } catch (err: any) {
      setSyncStatus(`Error: ${err.message || 'No se pudo iniciar sesión.'}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    setSyncStatus(null);
    try {
      await loginWithGoogle();
      setSyncStatus('¡Sesión iniciada con Google!');
    } catch (err: any) {
      setSyncStatus(`Error: ${err.message || 'Error con Google'}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    await logoutFirebase();
    setCurrentUser(null);
    setSyncStatus('Sesión cerrada.');
  };

  const handlePushToCloud = async () => {
    if (!currentUser) {
      alert('Debes iniciar sesión para subir datos a la nube.');
      return;
    }
    setIsLoading(true);
    try {
      await saveUserDataToFirestore(currentUser.uid, appState);
      setSyncStatus('¡Datos sincronizados exitosamente con la Nube Firestore!');
    } catch (err: any) {
      setSyncStatus(`Error al subir: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePullFromCloud = async () => {
    if (!currentUser) {
      alert('Debes iniciar sesión para descargar tus datos.');
      return;
    }
    setIsLoading(true);
    try {
      const data = await loadUserDataFromFirestore(currentUser.uid);
      if (data) {
        onRestoreState(data);
        setSyncStatus('¡Datos descargados y actualizados desde la nube!');
      } else {
        setSyncStatus('No se encontraron datos previos en la nube para esta cuenta.');
      }
    } catch (err: any) {
      setSyncStatus(`Error al descargar: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const restored = parseImportedJson(text);
        if (restored) {
          onRestoreState(restored);
          alert('¡Copia de seguridad restaurada con éxito!');
          onClose();
        } else {
          alert('El archivo no contiene un formato de respaldo válido.');
        }
      } catch (err: any) {
        alert('Error al leer el archivo: ' + err.message);
      }
    };
    reader.readAsText(file);
  };

  const hasConfig = Boolean(config.apiKey && config.projectId);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 my-8">
        <div className="bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-800 px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Cloud className="w-5 h-5 text-indigo-200" />
            <h3 className="font-bold text-white text-base">Nube y Copias de Seguridad</h3>
          </div>
          <button
            onClick={onClose}
            className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10"
          >
            ✕
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {/* Status Message */}
          {syncStatus && (
            <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-xl text-xs text-indigo-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>{syncStatus}</span>
            </div>
          )}

          {/* Section 1: Local Backup */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
            <div className="flex items-center gap-2 text-slate-800 font-bold text-sm">
              <HardDrive className="w-4 h-4 text-slate-600" />
              <span>Copia de Seguridad en tu Computadora (Sin conexión requerida)</span>
            </div>
            <p className="text-xs text-slate-500">
              Guarda tus calificaciones y listas de estudiantes en un archivo seguro en tu disco o memoria USB.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => exportBackupJson(appState)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-xs cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Descargar Respaldo JSON
              </button>

              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 font-semibold text-xs border border-slate-300 cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-slate-500" />
                Restaurar Respaldo
                <input
                  type="file"
                  accept=".json"
                  onChange={handleFileInput}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={() => {
                  if (confirm('¿Deseas restablecer los cursos y esquemas oficiales de Secundaria (7°, 8°, 9°, 10°, 11°)?')) {
                    onRestoreState(resetToSecondaryDefaults());
                    setSyncStatus('Restablecido a cursos y esquemas de Secundaria (7°, 8°, 9°, 10°, 11°).');
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 font-medium text-xs cursor-pointer"
              >
                Cargar plantilla Secundaria (7° a 11°)
              </button>
            </div>
          </div>

          {/* Section 2: Firebase Cloud Sync */}
          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                  <Cloud className="w-4 h-4 text-indigo-600" />
                  Sincronización en la Nube (Firebase)
                </h4>
                <p className="text-xs text-slate-500">
                  Accede a tus cursos y calificaciones desde cualquier celular, tablet o laptop.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowConfigFields(!showConfigFields)}
                className="text-xs font-semibold text-indigo-600 hover:underline flex items-center gap-1"
              >
                <Key className="w-3 h-3" />
                {hasConfig ? 'Modificar Claves' : 'Configurar Claves'}
              </button>
            </div>

            {/* Config Fields form if toggled */}
            {showConfigFields && (
              <form onSubmit={handleSaveConfig} className="p-4 rounded-xl border border-indigo-200 bg-indigo-50/40 space-y-3">
                <div className="text-xs font-bold text-indigo-950 flex items-center gap-1">
                  <Key className="w-3.5 h-3.5" />
                  Credenciales de Firebase Project (Consola de Google)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-600">API Key</label>
                    <input
                      type="text"
                      required
                      value={config.apiKey}
                      onChange={(e) => setConfig({ ...config, apiKey: e.target.value })}
                      placeholder="AIzaSy..."
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-600">Project ID</label>
                    <input
                      type="text"
                      required
                      value={config.projectId}
                      onChange={(e) => setConfig({ ...config, projectId: e.target.value })}
                      placeholder="mi-colegio-app"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-600">Auth Domain</label>
                    <input
                      type="text"
                      value={config.authDomain}
                      onChange={(e) => setConfig({ ...config, authDomain: e.target.value })}
                      placeholder="mi-colegio-app.firebaseapp.com"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-600">App ID</label>
                    <input
                      type="text"
                      value={config.appId}
                      onChange={(e) => setConfig({ ...config, appId: e.target.value })}
                      placeholder="1:123456:web:abcd"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-lg bg-indigo-600 text-white font-semibold text-xs shadow-xs"
                  >
                    Guardar Claves
                  </button>
                </div>
              </form>
            )}

            {/* Authentication area if Firebase is configured */}
            {hasConfig ? (
              <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-4">
                {currentUser ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <div>
                        <span className="text-slate-500">Sesión iniciada como:</span>
                        <div className="font-bold text-slate-800">{currentUser.email || currentUser.displayName}</div>
                      </div>
                      <button
                        onClick={handleLogout}
                        className="text-xs text-rose-600 hover:underline flex items-center gap-1 font-semibold"
                      >
                        <LogOut className="w-3.5 h-3.5" /> Cerrar sesión
                      </button>
                    </div>

                    <div className="flex gap-2 pt-2">
                      <button
                        onClick={handlePushToCloud}
                        disabled={isLoading}
                        className="flex-1 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                        Subir a la Nube (Guardar)
                      </button>

                      <button
                        onClick={handlePullFromCloud}
                        disabled={isLoading}
                        className="flex-1 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Descargar de la Nube
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleLogin} className="space-y-3">
                    <div className="text-xs font-bold text-slate-700">
                      {isRegistering ? 'Crear cuenta de docente' : 'Ingresar con tu cuenta'}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="tu-correo@colegio.edu"
                        className="px-3 py-2 rounded-xl border border-slate-300 outline-none"
                      />
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Contraseña"
                        className="px-3 py-2 rounded-xl border border-slate-300 outline-none"
                      />
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        onClick={() => setIsRegistering(!isRegistering)}
                        className="text-xs text-indigo-600 hover:underline"
                      >
                        {isRegistering ? '¿Ya tienes cuenta? Inicia sesión' : '¿Primera vez? Regístrate'}
                      </button>
                      <button
                        type="submit"
                        disabled={isLoading}
                        className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-xs"
                      >
                        {isRegistering ? 'Crear Cuenta' : 'Iniciar Sesión'}
                      </button>
                    </div>

                    <div className="pt-2 border-t text-center">
                      <button
                        type="button"
                        onClick={handleGoogleLogin}
                        className="px-4 py-1.5 rounded-xl border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
                      >
                        Continuar con Google
                      </button>
                    </div>
                  </form>
                )}
              </div>
            ) : (
              <div className="p-4 rounded-xl border border-dashed border-slate-300 text-center text-xs text-slate-500">
                <ShieldCheck className="w-6 h-6 text-emerald-600 mx-auto mb-1.5" />
                <div className="font-bold text-slate-700">Modo Local Activo</div>
                <p className="mt-0.5">
                  Tus datos se guardan de forma instantánea y privada en tu navegador. Si deseas sincronizar entre varios dispositivos,
                  puedes hacer clic en <strong>"Configurar Claves"</strong> arriba para conectar tu proyecto gratuito de Firebase.
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-200 text-right">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};


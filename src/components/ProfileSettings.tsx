import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Key, Eye, EyeOff, Check, Upload, AlertTriangle, Sparkles, HelpCircle, Save, Database, Download, FileJson, RefreshCw } from 'lucide-react';
import { User } from '../types';
import { PREDEFINED_AVATARS } from '../data';
import { compressImage } from '../lib/image';
import { isLocalModeEnabled, setLocalModeEnabled, exportDatabaseState, importDatabaseState } from '../lib/firebase';

interface ProfileSettingsProps {
  currentUser: User;
  allUsers: User[];
  onUpdateProfile: (updatedUser: User) => Promise<void>;
}

export default function ProfileSettings({
  currentUser,
  allUsers,
  onUpdateProfile,
}: ProfileSettingsProps) {
  const [newPin, setNewPin] = useState(currentUser.pin);
  const [showPin, setShowPin] = useState(false);
  
  // Database local-mode & backup states
  const [localMode, setLocalMode] = useState(isLocalModeEnabled());
  const [importError, setImportError] = useState('');
  const [importSuccess, setImportSuccess] = useState('');
  const [showImportArea, setShowImportArea] = useState(false);
  const [pastedJson, setPastedJson] = useState('');
  const [selectedAvatarId, setSelectedAvatarId] = useState(
    currentUser.foto.startsWith('data:image') ? 'custom' : currentUser.foto
  );
  const [customAvatarBase64, setCustomAvatarBase64] = useState<string | null>(
    currentUser.foto.startsWith('data:image') ? currentUser.foto : null
  );
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // File upload handler
  const handleFileChange = (file: File) => {
    compressImage(file, 180, 180, (compressedBase64) => {
      setCustomAvatarBase64(compressedBase64);
      setSelectedAvatarId('custom');
      setError('');
    }, (err) => {
      setError(err);
    });
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = () => {
    setIsDragging(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess(false);
    setIsSaving(true);

    if (!newPin.trim()) {
      setError('El PIN no puede estar vacío.');
      setIsSaving(false);
      return;
    }

    // Check PIN uniqueness (excluding current user's PIN)
    const pinConflict = allUsers.some(u => u.id !== currentUser.id && u.pin === newPin.trim());
    if (pinConflict) {
      setError('Este PIN ya está asignado a otro usuario. Elige un PIN único.');
      setIsSaving(false);
      return;
    }

    const finalAvatar = selectedAvatarId === 'custom' && customAvatarBase64
      ? customAvatarBase64
      : selectedAvatarId;

    const updatedUser: User = {
      ...currentUser,
      pin: newPin.trim(),
      foto: finalAvatar,
    };

    try {
      await onUpdateProfile(updatedUser);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      console.error(err);
      let errMsg = 'Error al guardar cambios. Por favor inténtalo de nuevo.';
      if (err.message && err.message.includes('quota')) {
        errMsg = 'Error de Servidor: Límite de cuota de escritura excedido (Quota limit exceeded). No se pueden guardar cambios en Firestore por hoy.';
      } else if (err.message) {
        try {
          const parsed = JSON.parse(err.message);
          if (parsed.error && parsed.error.includes('quota')) {
            errMsg = 'Error de Servidor: Límite de cuota de escritura excedido (Quota limit exceeded). No se pueden guardar cambios en Firestore por hoy.';
          }
        } catch (_) {}
      }
      setError(errMsg);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Settings title card - Geometric Balance */}
      <div className="bg-brand-dark-gray border border-brand-light-gray rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-brand-light-gray bg-black/20 flex justify-between items-center">
          <h3 className="text-xs font-black uppercase italic tracking-wider text-white">Ajustes de Perfil</h3>
          <span className="text-[10px] font-bold text-brand-orange uppercase">Mi Cuenta</span>
        </div>
        <div className="p-4">
          <p className="text-xs text-gray-400 leading-relaxed">
            Actualiza tu PIN privado y tu foto/avatar de perfil de forma rápida y segura.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        
        {/* Alerts and Notices */}
        {error && (
          <div className="p-3 bg-red-950/50 border border-red-500/30 text-red-200 rounded-xl text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="p-3 bg-green-950/40 border border-green-500/30 text-green-200 rounded-xl text-xs flex items-center gap-2">
            <Check className="w-4 h-4 text-green-400 shrink-0" />
            <span>¡Perfil actualizado con éxito! Tu PIN ha sido actualizado de forma segura.</span>
          </div>
        )}

        {/* Section 1: Avatar / Photo */}
        <div className="bg-brand-dark-gray border border-brand-light-gray rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-semibold text-white uppercase tracking-wider border-b border-brand-light-gray pb-2">
            1. Foto de Perfil
          </h3>

          {/* Current Photo Display */}
          <div className="flex items-center gap-4 bg-black/20 p-3 rounded-xl border border-brand-light-gray/40">
            <div className="shrink-0">
              {currentUser.foto.startsWith('data:image') ? (
                <img
                  src={currentUser.foto}
                  alt="Avatar actual"
                  className="w-14 h-14 rounded-full object-cover border-2 border-brand-orange shadow-md"
                />
              ) : (
                <div className="w-14 h-14 rounded-full bg-brand-light-gray flex items-center justify-center text-3xl border-2 border-brand-orange shadow-md">
                  {PREDEFINED_AVATARS.find(av => av.id === currentUser.foto)?.emoji || '⚽'}
                </div>
              )}
            </div>
            <div>
              <p className="text-xs text-white font-semibold">Tu foto / avatar actual</p>
              <p className="text-[10px] text-gray-400">Esta es la foto que ven los demás usuarios en la tabla de posiciones.</p>
            </div>
          </div>

          {/* Custom Photo Upload */}
          <div className="space-y-2">
            <span className="text-xs text-gray-400 font-medium">Sube una nueva foto de perfil:</span>
            <div
              onDragOver={onDragOver}
              onDragLeave={onDragLeave}
              onDrop={onDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition ${
                isDragging 
                  ? 'border-brand-orange bg-brand-orange/5' 
                  : 'border-brand-light-gray bg-black/20 hover:border-gray-500'
              }`}
            >
              <input
                type="file"
                ref={fileInputRef}
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handleFileChange(e.target.files[0]);
                  }
                }}
                accept="image/*"
                className="hidden"
              />
              {customAvatarBase64 ? (
                <div className="flex items-center justify-center gap-3">
                  <img
                    src={customAvatarBase64}
                    alt="Custom preview"
                    className="w-12 h-12 rounded-full object-cover border-2 border-brand-orange"
                  />
                  <div className="text-left">
                    <p className="text-xs text-white font-medium">¡Nueva foto cargada con éxito!</p>
                    <p className="text-[10px] text-gray-500">Haz clic aquí para cambiarla. No olvides pulsar "Guardar Cambios" abajo.</p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center text-xs text-gray-400 space-y-1.5">
                  <Upload className="w-6 h-6 text-brand-orange" />
                  <p>Arrastra o <span className="text-brand-orange font-semibold">sube una imagen nueva</span></p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Section 2: PIN Setup */}
        <div className="bg-brand-dark-gray border border-brand-light-gray rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-semibold text-white uppercase tracking-wider border-b border-brand-light-gray pb-2">
            2. PIN Privado de Acceso
          </h3>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-gray-400 block uppercase">
              PIN Actual / Nuevo
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500">
                <Key className="w-5 h-5" />
              </span>
              <input
                id="input_settings_pin"
                type={showPin ? "text" : "password"}
                value={newPin}
                onChange={(e) => setNewPin(e.target.value)}
                placeholder="Ingresa tu nuevo PIN"
                className="w-full bg-black border border-brand-light-gray focus:border-brand-orange text-white rounded-xl pl-10 pr-10 py-3 outline-none text-sm tracking-widest placeholder:tracking-normal transition"
              />
              <button
                type="button"
                id="btn_toggle_settings_pin"
                onClick={() => setShowPin(!showPin)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-500 hover:text-white"
              >
                {showPin ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Explicit PIN instructions and Warning */}
          <div className="p-3.5 bg-brand-orange/5 border border-brand-orange/10 rounded-xl space-y-2">
            <p className="text-xs text-gray-300 font-semibold flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-brand-orange" />
              ¡ADVERTENCIA DEL PIN!
            </p>
            <ul className="list-disc pl-4 text-[11px] text-gray-400 space-y-1">
              <li>El PIN es <span className="text-brand-orange font-semibold">estrictamente sensible a mayúsculas/minúsculas (case-sensitive)</span>.</li>
              <li>Si cambias tu PIN, deberás usar el nuevo valor la próxima vez que inicies sesión.</li>
              <li>Tu PIN es el único identificador para recuperar tus datos de forma independiente.</li>
            </ul>
          </div>
        </div>

        {/* Section 3: Recovery help */}
        <div className="p-4 bg-brand-light-gray/40 border border-brand-light-gray rounded-xl flex items-start gap-3">
          <HelpCircle className="w-5 h-5 text-gray-400 shrink-0 mt-0.5" />
          <div className="text-xs text-gray-400">
            <p className="font-semibold text-gray-300">¿Olvidaste o perdiste tu PIN?</p>
            <p className="mt-1 leading-relaxed">
              Por razones de seguridad, las contraseñas no se almacenan de forma legible para el público. Si pierdes el acceso a tu cuenta, debes contactar directamente al administrador <span className="text-brand-orange font-semibold">Luis Infante</span> para restaurar o reasignar tu PIN.
            </p>
          </div>
        </div>

        {/* Save button */}
        <button
          type="submit"
          id="btn_save_settings"
          disabled={isSaving}
          className={`w-full flex items-center justify-center gap-2 bg-brand-orange hover:bg-brand-orange-hover text-white font-extrabold py-3.5 px-4 rounded-xl transition duration-200 shadow-lg shadow-brand-orange/20 active:scale-95 cursor-pointer ${isSaving ? 'opacity-70 cursor-not-allowed' : ''}`}
        >
          <Save className="w-5 h-5 animate-pulse" />
          {isSaving ? 'Guardando Cambios...' : 'Guardar Cambios de Perfil'}
        </button>

      </form>

      {/* Cloud & Local Storage Mode - Vercel / Netlify Portability Support */}
      <div className="bg-brand-dark-gray border border-brand-light-gray rounded-2xl p-5 space-y-5 mt-6">
        <div className="flex items-center gap-2 pb-2 border-b border-brand-light-gray">
          <Database className="w-5 h-5 text-brand-orange" />
          <h3 className="text-sm font-semibold text-white uppercase tracking-wider">
            Modo de Base de Datos y Portabilidad
          </h3>
        </div>

        <p className="text-xs text-gray-400 leading-relaxed">
          Configura cómo se almacenan las predicciones y los partidos. Golazo Arteaga está diseñado para funcionar tanto en la nube (Firestore) como localmente sin límites.
        </p>

        {/* Database Mode Switcher */}
        <div className="p-4 bg-black/40 rounded-xl border border-brand-light-gray/60 space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold text-white uppercase tracking-wide">
                {localMode ? '🟢 Modo Respaldo Local Activo' : '🌐 Modo Nube Activo (Firestore)'}
              </p>
              <p className="text-[11px] text-gray-400 mt-0.5 leading-relaxed">
                {localMode 
                  ? 'La aplicación se ejecuta al 100% usando LocalStorage de forma ultra-rápida sin límites de cuota (Límite de lectura de Firebase superado).' 
                  : 'Sincronización en la nube en tiempo real para todos los participantes utilizando Firestore.'}
              </p>
            </div>
            <button
              type="button"
              id="btn_toggle_local_mode"
              onClick={() => {
                const nextMode = !localMode;
                setLocalMode(nextMode);
                setLocalModeEnabled(nextMode);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-black uppercase italic tracking-wide cursor-pointer transition active:scale-95 shrink-0 ${
                localMode 
                  ? 'bg-brand-orange text-black font-black hover:bg-brand-orange-hover' 
                  : 'bg-brand-light-gray text-white hover:bg-gray-700'
              }`}
            >
              {localMode ? 'Pasar a Nube' : 'Pasar a Local'}
            </button>
          </div>
        </div>

        {/* JSON Backup & Restore - Crucial for local testing, transfering, and deploying to Vercel/Netlify */}
        <div className="space-y-3">
          <span className="text-xs text-gray-400 font-semibold uppercase tracking-wider block">
            Copia de Seguridad (Backup JSON)
          </span>
          <p className="text-[11px] text-gray-400 leading-relaxed">
            Puedes exportar toda la base de datos de tu torneo como un archivo JSON para guardarla en tu computadora, compartirla, o importarla de nuevo en otra instalación (por ejemplo, al subir tu app a Vercel o Netlify).
          </p>

          <div className="flex flex-wrap gap-2 pt-1">
            {/* Export Button */}
            <button
              type="button"
              id="btn_export_database"
              onClick={() => {
                try {
                  const dataStr = exportDatabaseState();
                  const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
                  
                  const exportFileDefaultName = `golazo_arteaga_backup_${new Date().toISOString().slice(0,10)}.json`;
                  
                  const linkElement = document.createElement('a');
                  linkElement.setAttribute('href', dataUri);
                  linkElement.setAttribute('download', exportFileDefaultName);
                  linkElement.click();
                } catch (e) {
                  alert('Error al exportar base de datos');
                }
              }}
              className="flex items-center gap-1.5 bg-brand-light-gray hover:bg-brand-orange hover:text-white px-3.5 py-2 rounded-xl text-xs font-semibold text-gray-300 transition active:scale-95 cursor-pointer"
            >
              <Download className="w-4 h-4 text-brand-orange" />
              Exportar Todo (JSON)
            </button>

            {/* Toggle Import Area Button */}
            <button
              type="button"
              id="btn_toggle_import"
              onClick={() => {
                setShowImportArea(!showImportArea);
                setImportError('');
                setImportSuccess('');
              }}
              className="flex items-center gap-1.5 bg-brand-light-gray hover:bg-brand-orange hover:text-white px-3.5 py-2 rounded-xl text-xs font-semibold text-gray-300 transition active:scale-95 cursor-pointer"
            >
              <FileJson className="w-4 h-4 text-brand-orange" />
              Importar Backup (JSON)
            </button>
          </div>

          <AnimatePresence>
            {showImportArea && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="pt-2 overflow-hidden space-y-3"
              >
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-gray-400 block uppercase">
                    Pega el código JSON de tu backup aquí:
                  </label>
                  <textarea
                    id="textarea_import_json"
                    rows={6}
                    value={pastedJson}
                    onChange={(e) => setPastedJson(e.target.value)}
                    placeholder='{ "users": [...], "matches": [...], ... }'
                    className="w-full bg-black border border-brand-light-gray rounded-xl p-3 text-xs font-mono text-gray-300 outline-none focus:border-brand-orange"
                  />
                </div>

                {importError && (
                  <div className="p-2.5 bg-red-950/40 border border-red-500/30 text-red-200 rounded-xl text-xs flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
                    <span>{importError}</span>
                  </div>
                )}

                {importSuccess && (
                  <div className="p-2.5 bg-green-950/40 border border-green-500/30 text-green-200 rounded-xl text-xs flex items-center gap-2">
                    <Check className="w-4 h-4 text-green-400 shrink-0" />
                    <span>{importSuccess}</span>
                  </div>
                )}

                <div className="flex gap-2">
                  <button
                    type="button"
                    id="btn_confirm_import"
                    onClick={async () => {
                      setImportError('');
                      setImportSuccess('');
                      try {
                        const parsed = JSON.parse(pastedJson.trim());
                        await importDatabaseState(parsed);
                        setImportSuccess('¡Base de datos importada correctamente! Se ha restaurado la configuración, usuarios, partidos y predicciones de forma instantánea.');
                        setPastedJson('');
                        setTimeout(() => {
                          window.location.reload();
                        }, 2500);
                      } catch (e: any) {
                        setImportError(e instanceof Error ? e.message : 'Error al parsear el JSON. Verifica que sea válido.');
                      }
                    }}
                    className="bg-brand-orange hover:bg-brand-orange-hover text-white px-4 py-2 rounded-xl text-xs font-extrabold transition active:scale-95 cursor-pointer flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Restaurar Backup
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowImportArea(false);
                      setImportError('');
                      setImportSuccess('');
                    }}
                    className="bg-brand-light-gray hover:bg-gray-700 text-white px-4 py-2 rounded-xl text-xs font-semibold transition active:scale-95 cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>

  );
}

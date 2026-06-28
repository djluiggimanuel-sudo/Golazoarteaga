import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Key, User as UserIcon, Mail, Check, Eye, EyeOff, AlertTriangle, Upload, LogIn, UserPlus, Trophy } from 'lucide-react';
import { User } from '../types';
import { PREDEFINED_AVATARS } from '../data';
import { compressImage } from '../lib/image';

interface AuthProps {
  onLogin: (user: User) => void;
  onRegister: (newUser: User) => Promise<void>;
  allUsers: User[];
}

export default function Auth({ onLogin, onRegister, allUsers }: AuthProps) {
  const [view, setView] = useState<'welcome' | 'login' | 'register'>('welcome');
  
  // Login Form State
  const [loginPin, setLoginPin] = useState('');
  const [showLoginPin, setShowLoginPin] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Register Form State
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPin, setRegPin] = useState('');
  const [showRegPin, setShowRegPin] = useState(false);
  const [selectedAvatarId, setSelectedAvatarId] = useState('av_ball');
  const [customAvatarBase64, setCustomAvatarBase64] = useState<string | null>(null);
  const [regError, setRegError] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // File upload handler (drag & drop & file select)
  const handleFileChange = (file: File) => {
    compressImage(file, 180, 180, (compressedBase64) => {
      setCustomAvatarBase64(compressedBase64);
      setSelectedAvatarId('custom');
      setRegError('');
    }, (err) => {
      setRegError(err);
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

  // Auth submits
  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    const trimmedPin = loginPin.trim();
    if (!trimmedPin) {
      setLoginError('Por favor ingresa tu PIN.');
      return;
    }

    const cleanPin = trimmedPin.toLowerCase();

    // PIN search (case-insensitive and whitespace trimmed for mobile & user convenience)
    const matchedUser = allUsers.find(u => {
      const userPin = u.pin.trim().toLowerCase();
      // Allow fallback if user has double-G or single-G in Luiggi
      if (u.id === 'usr_luiggi' && (cleanPin === 'luigi01' || cleanPin === 'luiggi01')) {
        return true;
      }
      return userPin === cleanPin;
    });

    if (matchedUser) {
      onLogin(matchedUser);
    } else {
      setLoginError('PIN incorrecto o no registrado. Verifica tu PIN o regístrate si eres nuevo.');
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');

    if (!regName.trim() || !regEmail.trim() || !regPin.trim()) {
      setRegError('Por favor completa todos los campos obligatorios.');
      return;
    }

    // Check if PIN is already taken to avoid collisions
    const pinExists = allUsers.some(u => u.pin === regPin);
    if (pinExists) {
      setRegError('Este PIN ya está en uso. Por favor elige otro PIN único.');
      return;
    }

    // Determine final avatar string/key
    const finalAvatar = selectedAvatarId === 'custom' && customAvatarBase64 
      ? customAvatarBase64 
      : selectedAvatarId;

    const newUser: User = {
      id: `usr_${Date.now()}`,
      nombre: regName.trim(),
      email: regEmail.trim(),
      foto: finalAvatar,
      pin: regPin.trim(),
      role: 'user', // Default registered users are 'user'
      pago: false,  // Default pending verification
      totalPuntos: 0,
      totalPredicciones: 0,
      marcadoresExactos: 0,
    };

    setIsSubmitting(true);
    try {
      await onRegister(newUser);
    } catch (err: any) {
      console.error(err);
      let errMsg = 'Error al registrar usuario. Por favor inténtalo de nuevo.';
      if (err.message && err.message.includes('quota')) {
        errMsg = 'Error de Servidor: Límite de cuota excedido (Quota limit exceeded). No se pueden guardar nuevos datos en Firestore por hoy.';
      } else if (err.message) {
        try {
          const parsed = JSON.parse(err.message);
          if (parsed.error && parsed.error.includes('quota')) {
            errMsg = 'Error de Servidor: Límite de cuota excedido (Quota limit exceeded). No se pueden guardar nuevos datos en Firestore por hoy.';
          }
        } catch (_) {}
      }
      setRegError(errMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] px-4 py-6">
      
      {/* Brand Header */}
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="text-center mb-6"
      >
        <div className="inline-flex items-center justify-center w-14 h-14 bg-brand-orange rounded-xl mb-3 shadow">
          <Trophy className="w-8 h-8 text-black" />
        </div>
        <h1 className="text-3xl font-black font-display tracking-tight text-white uppercase italic">
          GOLAZO <span className="text-brand-orange">ARTEAGA</span>
        </h1>
        <p className="text-gray-400 mt-1.5 text-xs max-w-[280px] mx-auto font-sans leading-relaxed">
          La mejor polla mundialista de fútbol. ¡Registra tus predicciones y gana!
        </p>
      </motion.div>

      <div className="w-full max-w-md bg-brand-dark-gray border border-brand-light-gray rounded-2xl p-6 shadow-xl relative overflow-hidden">

        <AnimatePresence mode="wait">
          {/* WELCOME VIEW */}
          {view === 'welcome' && (
            <motion.div
              key="welcome"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.2 }}
              className="flex flex-col space-y-4 py-2"
            >
              <h2 className="text-base font-black uppercase italic tracking-wider text-center text-white">
                Comienza a Participar
              </h2>
              <p className="text-gray-400 text-xs text-center leading-relaxed">
                Elige tu PIN personalizado y accede instantáneamente sin contraseñas tradicionales complicadas.
              </p>

              <div className="flex flex-col space-y-3 pt-3">
                <button
                  id="btn_to_login"
                  onClick={() => setView('login')}
                  className="w-full flex items-center justify-center gap-2 bg-brand-orange hover:bg-brand-orange-hover text-black font-black uppercase tracking-wider py-3 px-4 rounded-lg transition duration-200 cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  Iniciar Sesión
                </button>
                <button
                  id="btn_to_register"
                  onClick={() => setView('register')}
                  className="w-full flex items-center justify-center gap-2 bg-black hover:bg-black/80 border border-brand-light-gray hover:border-brand-orange text-white font-black uppercase tracking-wider py-3 px-4 rounded-lg transition duration-200 cursor-pointer"
                >
                  <UserPlus className="w-4 h-4 text-brand-orange" />
                  Crear Cuenta Nueva
                </button>
              </div>

              <div className="text-center pt-4 border-t border-brand-light-gray text-[11px] text-gray-500 uppercase font-semibold">
                Inscripción: <span className="text-brand-orange font-bold">COP $30,000</span> | ¡Bolsa asegurada!
              </div>
            </motion.div>
          )}

          {/* LOGIN VIEW */}
          {view === 'login' && (
            <motion.div
              key="login"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.2 }}
            >
              <h2 className="text-2xl font-bold font-display text-white mb-2 flex items-center gap-2">
                <LogIn className="text-brand-orange" /> Iniciar Sesión
              </h2>
              <p className="text-gray-400 text-sm mb-6">
                Ingresa tu PIN personalizado de forma exacta.
              </p>

              <form onSubmit={handleLoginSubmit} className="space-y-4">
                {loginError && (
                  <div className="p-3 bg-red-950/50 border border-red-500/30 text-red-200 rounded-xl text-xs flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                    <span>{loginError}</span>
                  </div>
                )}

                <div className="space-y-1">
                  <label className="text-xs uppercase font-semibold text-gray-400 tracking-wider">
                    PIN Personalizado
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500">
                      <Key className="w-5 h-5" />
                    </span>
                    <input
                      id="input_login_pin"
                      type={showLoginPin ? "text" : "password"}
                      value={loginPin}
                      onChange={(e) => setLoginPin(e.target.value)}
                      placeholder="Ej: Luiggi7"
                      className="w-full bg-black border border-brand-light-gray focus:border-brand-orange text-white rounded-xl pl-10 pr-10 py-3 outline-none text-base tracking-widest placeholder:tracking-normal placeholder:text-gray-600 transition"
                    />
                    <button
                      type="button"
                      id="btn_toggle_login_pin"
                      onClick={() => setShowLoginPin(!showLoginPin)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-500 hover:text-white"
                    >
                      {showLoginPin ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                  <p className="text-[10px] text-gray-500 mt-1 flex items-center gap-1">
                    <Check className="w-3 h-3 text-green-500" />
                    El PIN no es sensible a mayúsculas o minúsculas para tu mayor comodidad.
                  </p>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setView('welcome');
                      setLoginError('');
                    }}
                    className="flex-1 bg-brand-light-gray text-white font-medium py-3 rounded-xl transition duration-200 hover:bg-brand-light-gray/80 active:scale-95 cursor-pointer"
                  >
                    Volver
                  </button>
                  <button
                    type="submit"
                    id="btn_submit_login"
                    className="flex-2 bg-brand-orange hover:bg-brand-orange-hover text-white font-semibold py-3 rounded-xl transition duration-200 shadow-md shadow-brand-orange/10 active:scale-95 cursor-pointer"
                  >
                    Entrar
                  </button>
                </div>
              </form>

              <div className="mt-6 text-center text-xs text-gray-500">
                ¿Olvidaste tu PIN? Contacta a Luis Infante por soporte.
              </div>
            </motion.div>
          )}

          {/* REGISTER VIEW */}
          {view === 'register' && (
            <motion.div
              key="register"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.2 }}
              className="max-h-[70vh] overflow-y-auto pr-1"
            >
              <h2 className="text-2xl font-bold font-display text-white mb-2 flex items-center gap-2">
                <UserPlus className="text-brand-orange" /> Crear Cuenta
              </h2>
              <p className="text-gray-400 text-sm mb-4">
                Regístrate para participar de la polla mundialista.
              </p>

              <form onSubmit={handleRegisterSubmit} className="space-y-4">
                {regError && (
                  <div className="p-3 bg-red-950/50 border border-red-500/30 text-red-200 rounded-xl text-xs flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                    <span>{regError}</span>
                  </div>
                )}

                {/* Full Name */}
                <div className="space-y-1">
                  <label className="text-xs uppercase font-semibold text-gray-400 tracking-wider">
                    Nombre Completo *
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500">
                      <UserIcon className="w-5 h-5" />
                    </span>
                    <input
                      id="input_reg_name"
                      type="text"
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="Ej: Luiggi Manuel"
                      className="w-full bg-black border border-brand-light-gray focus:border-brand-orange text-white rounded-xl pl-10 py-3 outline-none text-sm transition"
                    />
                  </div>
                </div>

                {/* Email */}
                <div className="space-y-1">
                  <label className="text-xs uppercase font-semibold text-gray-400 tracking-wider">
                    Correo Electrónico *
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500">
                      <Mail className="w-5 h-5" />
                    </span>
                    <input
                      id="input_reg_email"
                      type="email"
                      required
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="Ej: djs@gmail.com"
                      className="w-full bg-black border border-brand-light-gray focus:border-brand-orange text-white rounded-xl pl-10 py-3 outline-none text-sm transition"
                    />
                  </div>
                </div>

                {/* Profile Picture Upload & Gallery */}
                <div className="space-y-2">
                  <label className="text-xs uppercase font-semibold text-gray-400 tracking-wider block">
                    Foto de Perfil (Avatar o Sube tu foto)
                  </label>

                  {/* Predefined Avatars List */}
                  <div className="grid grid-cols-4 gap-2 bg-black/55 p-3 rounded-xl border border-brand-light-gray">
                    {PREDEFINED_AVATARS.map((av) => (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => {
                          setSelectedAvatarId(av.id);
                          setCustomAvatarBase64(null);
                        }}
                        className={`p-2 text-2xl rounded-lg transition duration-150 relative ${
                          selectedAvatarId === av.id
                            ? 'bg-brand-orange border border-brand-orange text-white shadow shadow-brand-orange/30 scale-105'
                            : 'bg-brand-light-gray border border-transparent hover:bg-brand-light-gray/80 text-gray-300'
                        }`}
                        title={av.name}
                      >
                        {av.emoji}
                        {selectedAvatarId === av.id && (
                          <div className="absolute -top-1 -right-1 bg-green-500 text-white rounded-full p-0.5 text-[8px]">
                            <Check className="w-2.5 h-2.5" />
                          </div>
                        )}
                      </button>
                    ))}
                  </div>

                  {/* Drag & Drop Photo Uploader */}
                  <div
                    onDragOver={onDragOver}
                    onDragLeave={onDragLeave}
                    onDrop={onDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-xl p-3 text-center cursor-pointer transition ${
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
                          alt="Custom upload"
                          className="w-10 h-10 rounded-full object-cover border border-brand-orange"
                        />
                        <div className="text-left">
                          <p className="text-xs text-white font-medium">¡Foto cargada con éxito!</p>
                          <p className="text-[10px] text-gray-500">Haz clic para cambiar de foto</p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center text-xs text-gray-400 space-y-1">
                        <Upload className="w-5 h-5 text-brand-orange" />
                        <p><span className="text-brand-orange font-medium">Sube tu propia foto</span> o arrástrala aquí</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Personal PIN choice */}
                <div className="space-y-1">
                  <label className="text-xs uppercase font-semibold text-gray-400 tracking-wider">
                    Crea tu PIN Personalizado *
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500">
                      <Key className="w-5 h-5" />
                    </span>
                    <input
                      id="input_reg_pin"
                      type={showRegPin ? "text" : "password"}
                      required
                      value={regPin}
                      onChange={(e) => setRegPin(e.target.value)}
                      placeholder="Ej: Luiggi7 (Elige letras/números)"
                      className="w-full bg-black border border-brand-light-gray focus:border-brand-orange text-white rounded-xl pl-10 pr-10 py-3 outline-none text-sm transition tracking-widest placeholder:tracking-normal"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegPin(!showRegPin)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-500 hover:text-white"
                    >
                      {showRegPin ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                  <div className="p-2 bg-brand-orange/5 border border-brand-orange/10 rounded-lg text-[10px] text-gray-400 leading-tight">
                    💡 <span className="font-semibold text-white">¡MUY IMPORTANTE!</span> Guarda este PIN en un lugar seguro. Lo usarás para ingresar desde cualquier dispositivo. No es sensible a mayúsculas o minúsculas.
                  </div>
                </div>

                {/* Warning note */}
                <p className="text-[10px] text-gray-500 text-center">
                  Al registrarte, tu cuenta quedará <span className="text-brand-orange font-semibold">pendiente de verificación de pago (COP $30,000)</span> por el administrador Oscar Arteaga.
                </p>

                {/* Buttons */}
                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => {
                      setView('welcome');
                      setRegError('');
                    }}
                    className={`flex-1 bg-brand-light-gray text-white font-medium py-3 rounded-xl transition hover:bg-brand-light-gray/80 active:scale-95 cursor-pointer ${isSubmitting ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    id="btn_submit_register"
                    disabled={isSubmitting}
                    className={`flex-2 bg-brand-orange hover:bg-brand-orange-hover text-white font-semibold py-3 rounded-xl transition shadow-md shadow-brand-orange/20 active:scale-95 cursor-pointer ${isSubmitting ? 'opacity-70 cursor-not-allowed' : ''}`}
                  >
                    {isSubmitting ? 'Creando Cuenta...' : 'Crear Cuenta'}
                  </button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

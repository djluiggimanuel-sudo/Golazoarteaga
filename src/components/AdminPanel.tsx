import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ShieldCheck, UserCheck, Play, PlusCircle, Check, X, AlertCircle, DollarSign, Calendar, Settings, Award, Edit, Camera, Upload, Trash2 } from 'lucide-react';
import { User, Match, Prediction, TournamentConfig } from '../types';
import { calculatePredictionPoints, PREDEFINED_AVATARS } from '../data';
import { compressImage } from '../lib/image';

interface AdminPanelProps {
  allUsers: User[];
  matches: Match[];
  predictions: Prediction[];
  config: TournamentConfig;
  onUpdateUsers: (users: User[]) => Promise<void>;
  onUpdateMatches: (matches: Match[]) => Promise<void>;
  onDeleteMatch: (matchId: string) => Promise<void>;
  onUpdatePredictions: (predictions: Prediction[]) => Promise<void>;
  onUpdateConfig: (config: TournamentConfig) => Promise<void>;
}

export default function AdminPanel({
  allUsers,
  matches,
  predictions,
  config,
  onUpdateUsers,
  onUpdateMatches,
  onDeleteMatch,
  onUpdatePredictions,
  onUpdateConfig,
}: AdminPanelProps) {
  const [activeSubTab, setActiveSubTab] = useState<'users' | 'matches' | 'newMatch' | 'config'>('users');
  
  // New Match Form State
  const [localTeam, setLocalTeam] = useState('');
  const [visitanteTeam, setVisitanteTeam] = useState('');
  const [matchDate, setMatchDate] = useState('');
  const [matchError, setMatchError] = useState('');
  const [matchSuccess, setMatchSuccess] = useState(false);
  const [customMatchImage, setCustomMatchImage] = useState('');

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      setCustomMatchImage(base64);
    };
    reader.readAsDataURL(file);
  };

  // Score Input State
  const [editingScoreMatchId, setEditingScoreMatchId] = useState<string | null>(null);
  const [golesLocalInput, setGolesLocalInput] = useState<number>(0);
  const [golesVisitanteInput, setGolesVisitanteInput] = useState<number>(0);
  const [scoreError, setScoreError] = useState('');
  const [matchIdPendingDelete, setMatchIdPendingDelete] = useState<string | null>(null);

  // Base stats editor state
  const [editingStatsUserId, setEditingStatsUserId] = useState<string | null>(null);
  const [basePointsInput, setBasePointsInput] = useState<number>(0);
  const [baseExactsInput, setBaseExactsInput] = useState<number>(0);

  // Photo editor state
  const [editingPhotoUserId, setEditingPhotoUserId] = useState<string | null>(null);
  const [selectedPhotoId, setSelectedPhotoId] = useState<string>('');
  const [customPhotoBase64, setCustomPhotoBase64] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState('');
  const [isSavingPhoto, setIsSavingPhoto] = useState(false);

  const adminFileInputRef = React.useRef<HTMLInputElement>(null);

  const handleAdminFileChange = (file: File) => {
    compressImage(file, 180, 180, (compressedBase64) => {
      setCustomPhotoBase64(compressedBase64);
      setSelectedPhotoId('custom');
      setPhotoError('');
    }, (err) => {
      setPhotoError(err);
    });
  };

  const handleSavePhoto = async (userId: string) => {
    const finalPhoto = selectedPhotoId === 'custom' && customPhotoBase64
      ? customPhotoBase64
      : selectedPhotoId;

    if (!finalPhoto) {
      setPhotoError('Por favor selecciona una foto o un avatar.');
      return;
    }

    setIsSavingPhoto(true);
    setPhotoError('');

    const updatedUsers = allUsers.map((user) => {
      if (user.id === userId) {
        return {
          ...user,
          foto: finalPhoto,
        };
      }
      return user;
    });

    try {
      await onUpdateUsers(updatedUsers);
      setEditingPhotoUserId(null);
      setSelectedPhotoId('');
      setCustomPhotoBase64(null);
      setPhotoError('');
    } catch (err: any) {
      console.error(err);
      let errMsg = 'Error al guardar la foto. Por favor inténtalo de nuevo.';
      if (err.message && err.message.includes('quota')) {
        errMsg = 'Error de Servidor: Límite de cuota de escritura excedido (Quota limit exceeded).';
      } else if (err.message) {
        try {
          const parsed = JSON.parse(err.message);
          if (parsed.error && parsed.error.includes('quota')) {
            errMsg = 'Error de Servidor: Límite de cuota de escritura excedido (Quota limit exceeded).';
          }
        } catch (_) {}
      }
      setPhotoError(errMsg);
    } finally {
      setIsSavingPhoto(false);
    }
  };

  // Tournament Config State
  const [cfgNombre, setCfgNombre] = useState(config.nombreTorneo);
  const [cfgInscripcion, setCfgInscripcion] = useState(config.valorInscripcion);
  const [cfgBolsa, setCfgBolsa] = useState(config.bolsaTotal);
  const [cfg1st, setCfg1st] = useState(config.primerPuesto);
  const [cfg2nd, setCfg2nd] = useState(config.segundoPuesto);
  const [cfg3rd, setCfg3rd] = useState(config.tercerPuesto);
  const [configSuccess, setConfigSuccess] = useState(false);

  // Toggle user payment verification
  const handleTogglePayment = (userId: string) => {
    const updatedUsers = allUsers.map((user) => {
      if (user.id === userId) {
        return { ...user, pago: !user.pago };
      }
      return user;
    });
    onUpdateUsers(updatedUsers);
  };

  const handleSaveBaseStats = (userId: string) => {
    const updatedUsers = allUsers.map((user) => {
      if (user.id === userId) {
        // Find user's predictions
        const userPreds = predictions.filter(p => p.usuarioId === userId);
        let sumPoints = 0;
        let countExacts = 0;
        userPreds.forEach((p) => {
          if (p.puntosObtenidos !== null) {
            sumPoints += p.puntosObtenidos;
            if (p.resultado === 'Marcador exacto') {
              countExacts += 1;
            }
          }
        });

        return {
          ...user,
          puntosBase: basePointsInput,
          marcadoresExactosBase: baseExactsInput,
          totalPuntos: sumPoints + basePointsInput,
          marcadoresExactos: countExacts + baseExactsInput,
        };
      }
      return user;
    });

    onUpdateUsers(updatedUsers);
    setEditingStatsUserId(null);
  };

  // Helper to render user avatar
  const renderAvatarEmoji = (avatarField: string) => {
    if (avatarField.startsWith('data:image')) {
      return (
        <img
          src={avatarField}
          alt="Avatar"
          className="w-7 h-7 rounded-full object-cover border border-brand-orange"
        />
      );
    }
    const found = PREDEFINED_AVATARS.find(av => av.id === avatarField);
    return <span className="text-lg">{found ? found.emoji : '⚽'}</span>;
  };

  // Create new match
  const handleCreateMatchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setMatchError('');
    setMatchSuccess(false);

    if (!localTeam.trim() || !visitanteTeam.trim() || !matchDate) {
      setMatchError('Por favor completa todos los campos.');
      return;
    }

    if (!customMatchImage) {
      setMatchError('Por favor selecciona una imagen para el partido.');
      return;
    }

    const newMatch: Match = {
      id: `match_${Date.now()}`,
      fechaHora: new Date(matchDate).toISOString(),
      equipoLocal: localTeam.trim(),
      equipoVisitante: visitanteTeam.trim(),
      imagenVs: customMatchImage,
      golesLocal: null,
      golesVisitante: null,
      estado: 'Próximo',
      cierreAutomatico: false,
    };

    onUpdateMatches([newMatch, ...matches]);
    setMatchSuccess(true);
    setLocalTeam('');
    setVisitanteTeam('');
    setMatchDate('');
    setCustomMatchImage('');

    setTimeout(() => setMatchSuccess(false), 3000);
  };

  // Open real score entry
  const openScoreEntry = (match: Match) => {
    setScoreError('');
    setEditingScoreMatchId(match.id);
    setGolesLocalInput(match.golesLocal ?? 0);
    setGolesVisitanteInput(match.golesVisitante ?? 0);
  };

  // Submit real score (triggers automatic prediction points calculation)
  const handleSubmitRealScore = (matchId: string) => {
    setScoreError('');

    if (golesLocalInput < 0 || golesVisitanteInput < 0) {
      setScoreError('Los goles no pueden ser negativos.');
      return;
    }

    // 1. Update match details
    const updatedMatches = matches.map((match) => {
      if (match.id === matchId) {
        return {
          ...match,
          golesLocal: golesLocalInput,
          golesVisitante: golesVisitanteInput,
          estado: 'Finalizado' as const,
          cierreAutomatico: true,
        };
      }
      return match;
    });

    // 2. Compute points for all predictions for this match
    const updatedPredictions = predictions.map((pred) => {
      if (pred.partidoId === matchId) {
        const { points, outcome } = calculatePredictionPoints(
          golesLocalInput,
          golesVisitanteInput,
          pred.golesLocalPredichos,
          pred.golesVisitantePredichos
        );

        return {
          ...pred,
          puntosObtenidos: points,
          resultado: outcome,
        };
      }
      return pred;
    });

    // 3. Recalculate stats for all users based on all predictions
    const updatedUsers = allUsers.map((user) => {
      // Find all predictions for this user
      const userPreds = updatedPredictions.filter(p => p.usuarioId === user.id);
      
      let sumPoints = 0;
      let countPredictions = userPreds.length;
      let countExacts = 0;

      userPreds.forEach((p) => {
        // Only count predictions with calculated results
        if (p.puntosObtenidos !== null) {
          sumPoints += p.puntosObtenidos;
          if (p.resultado === 'Marcador exacto') {
            countExacts += 1;
          }
        }
      });

      return {
        ...user,
        totalPuntos: sumPoints + (user.puntosBase || 0),
        totalPredicciones: countPredictions,
        marcadoresExactos: countExacts + (user.marcadoresExactosBase || 0),
      };
    });

    // Dispatch states up
    onUpdateMatches(updatedMatches);
    onUpdatePredictions(updatedPredictions);
    onUpdateUsers(updatedUsers);
    setEditingScoreMatchId(null);
  };

  // Submit tournament configurations
  const handleUpdateConfig = (e: React.FormEvent) => {
    e.preventDefault();
    setConfigSuccess(false);

    const updatedConfig: TournamentConfig = {
      nombreTorneo: cfgNombre.trim(),
      valorInscripcion: Number(cfgInscripcion),
      bolsaTotal: Number(cfgBolsa),
      primerPuesto: Number(cfg1st),
      segundoPuesto: Number(cfg2nd),
      tercerPuesto: Number(cfg3rd),
    };

    onUpdateConfig(updatedConfig);
    setConfigSuccess(true);
    setTimeout(() => setConfigSuccess(false), 3000);
  };

  const formatCOP = (val: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
    }).format(val);
  };

  return (
    <div className="space-y-6">
      
      {/* Admin Title Card - Geometric Balance style */}
      <div className="bg-brand-dark-gray border border-brand-light-gray rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-brand-light-gray bg-black/20 flex justify-between items-center">
          <h3 className="text-xs font-black uppercase italic tracking-wider text-white flex items-center gap-1.5">
            <ShieldCheck className="text-brand-orange w-4 h-4" /> Panel de Administrador
          </h3>
          <span className="text-[10px] font-bold text-brand-orange uppercase">Admin</span>
        </div>
        <div className="p-4">
          <p className="text-xs text-gray-400 leading-relaxed">
            Control total del torneo: activa inscripciones, ingresa resultados oficiales de partidos y configura premios.
          </p>
        </div>
      </div>

      {/* Admin Subtabs - Geometric Balance */}
      <div className="flex border-b border-brand-light-gray bg-brand-dark-gray overflow-hidden rounded-xl">
        <button
          onClick={() => setActiveSubTab('users')}
          className={`flex-1 py-3 text-xs font-black uppercase italic tracking-wider transition-all duration-200 cursor-pointer ${
            activeSubTab === 'users'
              ? 'text-brand-orange border-b-2 border-brand-orange bg-black/20'
              : 'text-gray-400 hover:text-white hover:bg-black/10'
          }`}
        >
          Pagos
        </button>
        <button
          onClick={() => setActiveSubTab('matches')}
          className={`flex-1 py-3 text-xs font-black uppercase italic tracking-wider transition-all duration-200 cursor-pointer ${
            activeSubTab === 'matches'
              ? 'text-brand-orange border-b-2 border-brand-orange bg-black/20'
              : 'text-gray-400 hover:text-white hover:bg-black/10'
          }`}
        >
          Resultados
        </button>
        <button
          onClick={() => setActiveSubTab('newMatch')}
          className={`flex-1 py-3 text-xs font-black uppercase italic tracking-wider transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5 ${
            activeSubTab === 'newMatch'
              ? 'text-brand-orange border-b-2 border-brand-orange bg-black/20'
              : 'text-gray-400 hover:text-white hover:bg-black/10'
          }`}
        >
          Nuevo Partido
        </button>
        <button
          onClick={() => setActiveSubTab('config')}
          className={`flex-1 py-3 text-xs font-black uppercase italic tracking-wider transition-all duration-200 cursor-pointer ${
            activeSubTab === 'config'
              ? 'text-brand-orange border-b-2 border-brand-orange bg-black/20'
              : 'text-gray-400 hover:text-white hover:bg-black/10'
          }`}
        >
          Premios/Config
        </button>
      </div>

      {/* ADMIN SUBTAB CONTENT */}
      {activeSubTab === 'users' && (
        <div className="bg-brand-dark-gray border border-brand-light-gray rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-brand-light-gray pb-3">
            <h3 className="font-bold text-white text-sm">Validación de Inscripción (Pagos)</h3>
            <span className="text-xs text-gray-400">{allUsers.length} Usuarios Registrados</span>
          </div>

          <div className="space-y-2">
            {allUsers.map((u) => {
              const isEditingStats = editingStatsUserId === u.id;
              return (
                <div
                  key={u.id}
                  className="bg-black/35 border border-brand-light-gray/60 rounded-xl p-3 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-brand-light-gray flex items-center justify-center shrink-0">
                        {renderAvatarEmoji(u.foto)}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-white flex items-center gap-1">
                          {u.nombre}
                          {u.role === 'admin' && <span className="text-[8px] bg-brand-orange text-white font-mono px-1 rounded">ADMIN</span>}
                        </p>
                        <p className="text-[10px] text-gray-500 font-mono">PIN: {u.pin} • Correo: {u.email}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase ${
                        u.pago ? 'bg-green-950 text-green-400' : 'bg-yellow-950 text-yellow-400'
                      }`}>
                        {u.pago ? 'Pagado' : 'Impago'}
                      </span>
                      
                      <button
                        onClick={() => handleTogglePayment(u.id)}
                        className={`py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center gap-1 transition duration-150 cursor-pointer ${
                          u.pago
                            ? 'bg-red-950/40 hover:bg-red-950/60 text-red-400 border border-red-900/30'
                            : 'bg-green-950/40 hover:bg-green-950/60 text-green-400 border border-green-900/30'
                        }`}
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        {u.pago ? 'Desactivar' : 'Verificar Pago'}
                      </button>
                    </div>
                  </div>

                  {/* Base Stats Indicator & Editor */}
                  <div className="bg-black/45 border border-brand-light-gray/40 rounded-lg p-2.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
                    {isEditingStats ? (
                      <div className="flex flex-wrap items-center gap-3 w-full">
                        <div className="flex items-center gap-1.5">
                          <label className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Puntos Base:</label>
                          <input
                            type="number"
                            value={basePointsInput}
                            onChange={(e) => setBasePointsInput(parseInt(e.target.value) || 0)}
                            className="w-16 bg-brand-light-gray text-white text-center font-bold text-xs py-1 rounded"
                          />
                        </div>
                        <div className="flex items-center gap-1.5">
                          <label className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Marcadores Exactos Base:</label>
                          <input
                            type="number"
                            value={baseExactsInput}
                            onChange={(e) => setBaseExactsInput(parseInt(e.target.value) || 0)}
                            className="w-16 bg-brand-light-gray text-white text-center font-bold text-xs py-1 rounded"
                          />
                        </div>
                        <div className="flex gap-2 ml-auto">
                          <button
                            onClick={() => setEditingStatsUserId(null)}
                            className="bg-brand-light-gray text-white text-[10px] font-bold px-2.5 py-1 rounded-lg hover:bg-brand-light-gray/80 cursor-pointer"
                          >
                            Cancelar
                          </button>
                          <button
                            onClick={() => handleSaveBaseStats(u.id)}
                            className="bg-brand-orange text-black text-[10px] font-bold px-2.5 py-1 rounded-lg hover:bg-brand-orange-hover cursor-pointer"
                          >
                            Guardar
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-4 text-xs">
                          <div>
                            <span className="text-[10px] text-gray-500 block uppercase font-mono tracking-wider">Puntos Base</span>
                            <span className="font-bold text-brand-orange">{u.puntosBase ?? 0} pts</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-gray-500 block uppercase font-mono tracking-wider">Marcadores Exactos Base</span>
                            <span className="font-bold text-white">{u.marcadoresExactosBase ?? 0}</span>
                          </div>
                          <div className="border-l border-brand-light-gray/40 pl-3">
                            <span className="text-[10px] text-gray-500 block uppercase font-mono tracking-wider">Total Acumulado</span>
                            <span className="font-bold text-green-400">{u.totalPuntos} pts ({u.marcadoresExactos} exactos)</span>
                          </div>
                        </div>

                        <div className="flex gap-3">
                          <button
                            onClick={() => {
                              setEditingStatsUserId(u.id);
                              setBasePointsInput(u.puntosBase ?? 0);
                              setBaseExactsInput(u.marcadoresExactosBase ?? 0);
                            }}
                            className="text-[10px] font-bold uppercase tracking-wider text-brand-orange hover:text-brand-orange-hover flex items-center gap-1 cursor-pointer"
                          >
                            <Edit className="w-3 h-3" />
                            Editar Historial
                          </button>
                          <button
                            onClick={() => {
                              setEditingPhotoUserId(u.id);
                              setSelectedPhotoId(u.foto.startsWith('data:image') ? 'custom' : u.foto);
                              setCustomPhotoBase64(u.foto.startsWith('data:image') ? u.foto : null);
                              setPhotoError('');
                            }}
                            className="text-[10px] font-bold uppercase tracking-wider text-brand-orange hover:text-brand-orange-hover flex items-center gap-1 cursor-pointer"
                          >
                            <Camera className="w-3 h-3" />
                            Cambiar Foto
                          </button>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Inline User Photo Editor */}
                  {editingPhotoUserId === u.id && (
                    <div className="bg-black/45 border border-brand-light-gray/40 rounded-lg p-3 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-white uppercase tracking-wider font-mono">Seleccionar Foto de Perfil</span>
                        {photoError && <span className="text-[10px] text-red-400 font-medium">{photoError}</span>}
                      </div>
                      
                      {/* Avatar selection grid */}
                      <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 bg-black/30 p-2 rounded-xl border border-brand-light-gray/30">
                        {PREDEFINED_AVATARS.map((av) => (
                          <button
                            key={av.id}
                            type="button"
                            onClick={() => {
                              setSelectedPhotoId(av.id);
                              setCustomPhotoBase64(null);
                            }}
                            className={`p-2 text-xl rounded-lg transition duration-150 relative flex items-center justify-center cursor-pointer ${
                              selectedPhotoId === av.id
                                ? 'bg-brand-orange border border-brand-orange text-white shadow shadow-brand-orange/30 scale-105'
                                : 'bg-brand-light-gray border border-transparent hover:bg-brand-light-gray/80 text-gray-300'
                            }`}
                            title={av.name}
                          >
                            {av.emoji}
                            {selectedPhotoId === av.id && (
                              <div className="absolute -top-1 -right-1 bg-green-500 text-white rounded-full p-0.5 text-[8px]">
                                <Check className="w-2 h-2" />
                              </div>
                            )}
                          </button>
                        ))}
                      </div>

                      {/* Custom image uploader */}
                      <div className="flex flex-col sm:flex-row items-center gap-3">
                        <div 
                          onClick={() => adminFileInputRef.current?.click()}
                          className="w-full sm:w-auto flex-1 border border-dashed border-brand-light-gray bg-black/20 hover:border-gray-500 rounded-lg p-2 text-center cursor-pointer transition text-xs text-gray-400 flex items-center justify-center gap-2"
                        >
                          <input
                            type="file"
                            ref={adminFileInputRef}
                            onChange={(e) => {
                              if (e.target.files && e.target.files[0]) {
                                handleAdminFileChange(e.target.files[0]);
                              }
                            }}
                            accept="image/*"
                            className="hidden"
                          />
                          <Upload className="w-3.5 h-3.5 text-brand-orange shrink-0" />
                          <span>Subir foto personalizada</span>
                        </div>

                        {selectedPhotoId === 'custom' && customPhotoBase64 && (
                          <div className="flex items-center gap-2 bg-black/30 px-3 py-1.5 rounded-lg border border-brand-orange/30">
                            <img 
                              src={customPhotoBase64} 
                              alt="Preview" 
                              className="w-7 h-7 rounded-full object-cover border border-brand-orange" 
                            />
                            <span className="text-[10px] text-green-400 font-semibold">Foto cargada</span>
                          </div>
                        )}

                        <div className="flex gap-2 w-full sm:w-auto sm:ml-auto">
                          <button
                            disabled={isSavingPhoto}
                            onClick={() => {
                              setEditingPhotoUserId(null);
                              setSelectedPhotoId('');
                              setCustomPhotoBase64(null);
                              setPhotoError('');
                            }}
                            className={`flex-1 sm:flex-initial bg-brand-light-gray text-white text-[10px] font-bold px-3 py-1.5 rounded-lg hover:bg-brand-light-gray/80 cursor-pointer uppercase tracking-wider ${isSavingPhoto ? 'opacity-50 cursor-not-allowed' : ''}`}
                          >
                            Cancelar
                          </button>
                          <button
                            disabled={isSavingPhoto}
                            onClick={() => handleSavePhoto(u.id)}
                            className={`flex-1 sm:flex-initial bg-brand-orange text-black text-[10px] font-bold px-3 py-1.5 rounded-lg hover:bg-brand-orange-hover cursor-pointer uppercase tracking-wider ${isSavingPhoto ? 'opacity-70 cursor-not-allowed' : ''}`}
                          >
                            {isSavingPhoto ? 'Guardando...' : 'Guardar Foto'}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeSubTab === 'matches' && (
        <div className="bg-brand-dark-gray border border-brand-light-gray rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-brand-light-gray pb-3">
            <h3 className="font-bold text-white text-sm">Cargar Marcadores Oficiales</h3>
            <span className="text-xs text-gray-400">{matches.length} Partidos</span>
          </div>

          <div className="space-y-3">
            {matches.map((m) => {
              const isEditing = editingScoreMatchId === m.id;

              return (
                <div
                  key={m.id}
                  className="bg-black/35 border border-brand-light-gray/60 rounded-xl p-3 space-y-3"
                >
                  <div className="flex items-center justify-between text-[11px] text-gray-500">
                    <span>{new Date(m.fechaHora).toLocaleDateString('es-CO')}</span>
                    <span className={`font-bold uppercase text-[9px] ${
                      m.estado === 'Finalizado' ? 'text-gray-400' : m.estado === 'En curso' ? 'text-red-400' : 'text-green-400'
                    }`}>
                      {m.estado}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2 font-bold text-xs text-white uppercase w-1/3">
                      <span>{m.imagenVs && (m.imagenVs.startsWith('data:image') || m.imagenVs.startsWith('http')) ? '⚽' : m.imagenVs.substring(0, m.imagenVs.length / 2)}</span>
                      <span className="truncate">{m.equipoLocal}</span>
                    </div>

                    <div className="flex flex-col items-center justify-center gap-1.5 w-1/3">
                      {m.imagenVs && (m.imagenVs.startsWith('data:image') || m.imagenVs.startsWith('http')) && (
                        <img 
                          src={m.imagenVs} 
                          alt="Partido" 
                          className="w-8 h-8 rounded object-cover border border-brand-orange/40"
                        />
                      )}
                      {isEditing ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min="0"
                            value={golesLocalInput}
                            onChange={(e) => setGolesLocalInput(Math.max(0, parseInt(e.target.value) || 0))}
                            className="w-10 bg-brand-light-gray text-white text-center font-bold py-1 rounded"
                          />
                          <span className="text-gray-500">:</span>
                          <input
                            type="number"
                            min="0"
                            value={golesVisitanteInput}
                            onChange={(e) => setGolesVisitanteInput(Math.max(0, parseInt(e.target.value) || 0))}
                            className="w-10 bg-brand-light-gray text-white text-center font-bold py-1 rounded"
                          />
                        </div>
                      ) : (
                        <span className="text-base font-black font-display text-brand-orange">
                          {m.golesLocal !== null ? `${m.golesLocal} - ${m.golesVisitante}` : 'vs'}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 font-bold text-xs text-white uppercase w-1/3 text-right justify-end">
                      <span className="truncate">{m.equipoVisitante}</span>
                      <span>{m.imagenVs && (m.imagenVs.startsWith('data:image') || m.imagenVs.startsWith('http')) ? '⚽' : m.imagenVs.substring(m.imagenVs.length / 2)}</span>
                    </div>
                  </div>

                  {scoreError && isEditing && (
                    <div className="p-2 bg-red-950/20 text-red-400 text-[10px] rounded flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      <span>{scoreError}</span>
                    </div>
                  )}

                  <div className="flex justify-between items-center pt-1 border-t border-brand-light-gray/20">
                    <div>
                      {!isEditing && (
                        matchIdPendingDelete === m.id ? (
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-gray-400 font-medium">¿Seguro?</span>
                            <button
                              onClick={async () => {
                                try {
                                  await onDeleteMatch(m.id);
                                  setMatchIdPendingDelete(null);
                                } catch (err) {
                                  console.error(err);
                                }
                              }}
                              className="bg-red-600 hover:bg-red-500 text-white text-[10px] font-bold py-1 px-2.5 rounded transition cursor-pointer"
                            >
                              Sí, Eliminar
                            </button>
                            <button
                              onClick={() => setMatchIdPendingDelete(null)}
                              className="bg-brand-light-gray hover:bg-brand-light-gray/80 text-white text-[10px] font-bold py-1 px-2 rounded transition cursor-pointer"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setMatchIdPendingDelete(m.id)}
                            className="text-red-500 hover:text-red-400 text-[11px] font-bold flex items-center gap-1 cursor-pointer py-1 px-2 rounded hover:bg-red-500/10 transition-colors uppercase tracking-wider"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Eliminar
                          </button>
                        )
                      )}
                    </div>

                    {isEditing ? (
                      <div className="flex gap-2">
                        <button
                          onClick={() => setEditingScoreMatchId(null)}
                          className="bg-brand-light-gray hover:bg-brand-light-gray/80 text-white text-xs px-3 py-1 rounded-lg cursor-pointer"
                        >
                          Cancelar
                        </button>
                        <button
                          id={`btn_save_score_${m.id}`}
                          onClick={() => handleSubmitRealScore(m.id)}
                          className="bg-brand-orange hover:bg-brand-orange-hover text-white text-xs px-3 py-1 rounded-lg font-bold cursor-pointer"
                        >
                          Guardar y Calcular Puntos
                        </button>
                      </div>
                    ) : (
                      <button
                        id={`btn_edit_score_${m.id}`}
                        onClick={() => openScoreEntry(m)}
                        className="bg-brand-light-gray/80 hover:bg-brand-orange text-white text-xs px-3 py-1 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <Edit className="w-3 h-3" />
                        {m.estado === 'Finalizado' ? 'Editar Resultado' : 'Cargar Resultado'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeSubTab === 'newMatch' && (
        <div className="bg-brand-dark-gray border border-brand-light-gray rounded-2xl p-5 space-y-4">
          <div className="border-b border-brand-light-gray pb-3">
            <h3 className="font-bold text-white text-sm">Agregar Nuevo Partido</h3>
          </div>

          <form onSubmit={handleCreateMatchSubmit} className="space-y-4">
            {matchError && (
              <div className="p-2.5 bg-red-950/40 border border-red-500/30 text-red-200 rounded-xl text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                <span>{matchError}</span>
              </div>
            )}

            {matchSuccess && (
              <div className="p-2.5 bg-green-950/40 border border-green-500/30 text-green-200 rounded-xl text-xs flex items-center gap-2">
                <Check className="w-4 h-4 text-green-400 shrink-0" />
                <span>¡Partido creado exitosamente en estado Próximo!</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Equipo Local *</label>
                <input
                  id="input_admin_local"
                  type="text"
                  required
                  value={localTeam}
                  onChange={(e) => setLocalTeam(e.target.value)}
                  placeholder="Ej: Colombia"
                  className="w-full bg-black border border-brand-light-gray text-white rounded-lg p-2.5 outline-none text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Equipo Visitante *</label>
                <input
                  id="input_admin_visitante"
                  type="text"
                  required
                  value={visitanteTeam}
                  onChange={(e) => setVisitanteTeam(e.target.value)}
                  placeholder="Ej: Brasil"
                  className="w-full bg-black border border-brand-light-gray text-white rounded-lg p-2.5 outline-none text-xs"
                />
              </div>
            </div>

            <div className="space-y-3 p-3 bg-black/40 border border-brand-light-gray/60 rounded-2xl">
              <span className="text-[10px] uppercase font-bold text-gray-300 tracking-wider block">Visual del Partido *</span>
              
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  {customMatchImage ? (
                    <div className="relative shrink-0">
                      <img 
                        src={customMatchImage} 
                        alt="Previsualización" 
                        className="w-12 h-12 rounded-xl object-cover border-2 border-brand-orange"
                      />
                      <button
                        type="button"
                        onClick={() => setCustomMatchImage('')}
                        className="absolute -top-1 -right-1 bg-red-600 hover:bg-red-700 text-white p-0.5 rounded-full cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <label className="w-12 h-12 rounded-xl border-2 border-dashed border-brand-light-gray flex flex-col items-center justify-center cursor-pointer hover:border-brand-orange transition-colors shrink-0">
                      <PlusCircle className="w-4 h-4 text-gray-500 hover:text-brand-orange" />
                      <span className="text-[7px] text-gray-500 mt-0.5 font-semibold text-center leading-none">Subir</span>
                      <input 
                        type="file" 
                        accept="image/*" 
                        onChange={handleImageUpload} 
                        className="hidden" 
                      />
                    </label>
                  )}
                  <div className="flex-1 text-left">
                    <p className="text-[9px] font-bold text-white">Imagen del Partido (Cuadrada)</p>
                    <p className="text-[8px] text-gray-500 leading-tight">Sube un afiche del partido, banners o una imagen cuadrada personalizada.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Fecha y Hora Kickoff *</label>
                <input
                  id="input_admin_date"
                  type="datetime-local"
                  required
                  value={matchDate}
                  onChange={(e) => setMatchDate(e.target.value)}
                  className="w-full bg-black border border-brand-light-gray text-white rounded-lg p-2 outline-none text-xs [color-scheme:dark]"
                />
              </div>
            </div>

            <button
              type="submit"
              id="btn_submit_create_match"
              className="w-full bg-brand-orange hover:bg-brand-orange-hover text-white font-extrabold py-3 px-4 rounded-xl text-xs transition duration-200 shadow-md shadow-brand-orange/20 active:scale-95 cursor-pointer"
            >
              Crear Partido Oficial
            </button>
          </form>
        </div>
      )}

      {activeSubTab === 'config' && (
        <div className="bg-brand-dark-gray border border-brand-light-gray rounded-2xl p-5 space-y-4">
          <div className="border-b border-brand-light-gray pb-3">
            <h3 className="font-bold text-white text-sm">Configuración de Premiación y Valores</h3>
          </div>

          <form onSubmit={handleUpdateConfig} className="space-y-4">
            {configSuccess && (
              <div className="p-2.5 bg-green-950/40 border border-green-500/30 text-green-200 rounded-xl text-xs flex items-center gap-2">
                <Check className="w-4 h-4 text-green-400 shrink-0" />
                <span>¡Parámetros del torneo actualizados exitosamente!</span>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Nombre del Torneo</label>
              <input
                id="input_admin_tournament"
                type="text"
                required
                value={cfgNombre}
                onChange={(e) => setCfgNombre(e.target.value)}
                className="w-full bg-black border border-brand-light-gray text-white rounded-lg p-2.5 outline-none text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Costo Inscripción (COP)</label>
                <input
                  id="input_admin_cost"
                  type="number"
                  required
                  value={cfgInscripcion}
                  onChange={(e) => setCfgInscripcion(Number(e.target.value))}
                  className="w-full bg-black border border-brand-light-gray text-white rounded-lg p-2.5 outline-none text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Bolsa Total Recaudada (COP)</label>
                <input
                  id="input_admin_pool"
                  type="number"
                  required
                  value={cfgBolsa}
                  onChange={(e) => setCfgBolsa(Number(e.target.value))}
                  className="w-full bg-black border border-brand-light-gray text-white rounded-lg p-2.5 outline-none text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2">
              <div className="space-y-1">
                <label className="text-[9px] uppercase font-bold text-gray-400 tracking-wider text-center block">1er Puesto (COP)</label>
                <input
                  id="input_admin_1st"
                  type="number"
                  required
                  value={cfg1st}
                  onChange={(e) => setCfg1st(Number(e.target.value))}
                  className="w-full bg-black border border-brand-light-gray text-white rounded-lg p-2 text-center text-xs outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[9px] uppercase font-bold text-gray-400 tracking-wider text-center block">2do Puesto (COP)</label>
                <input
                  id="input_admin_2nd"
                  type="number"
                  required
                  value={cfg2nd}
                  onChange={(e) => setCfg2nd(Number(e.target.value))}
                  className="w-full bg-black border border-brand-light-gray text-white rounded-lg p-2 text-center text-xs outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[9px] uppercase font-bold text-gray-400 tracking-wider text-center block">3er Puesto (COP)</label>
                <input
                  id="input_admin_3rd"
                  type="number"
                  required
                  value={cfg3rd}
                  onChange={(e) => setCfg3rd(Number(e.target.value))}
                  className="w-full bg-black border border-brand-light-gray text-white rounded-lg p-2 text-center text-xs outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              id="btn_save_config"
              className="w-full bg-brand-orange hover:bg-brand-orange-hover text-white font-extrabold py-3 px-4 rounded-xl text-xs transition duration-200 shadow-md shadow-brand-orange/20 active:scale-95 cursor-pointer"
            >
              Actualizar Configuración de Premios
            </button>
          </form>
        </div>
      )}

    </div>
  );
}

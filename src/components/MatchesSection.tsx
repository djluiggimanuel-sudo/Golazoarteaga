import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Clock, HelpCircle, Trophy, Send, X, AlertCircle, CheckCircle, CheckCircle2, Lock, Play } from 'lucide-react';
import { Match, Prediction, User } from '../types';

interface MatchesSectionProps {
  currentUser: User;
  matches: Match[];
  predictions: Prediction[];
  onAddPrediction: (partidoId: string, golesLocal: number, golesVisitante: number) => void;
}

export default function MatchesSection({
  currentUser,
  matches,
  predictions,
  onAddPrediction,
}: MatchesSectionProps) {
  const [activeTab, setActiveTab] = useState<'Proximos' | 'EnCurso' | 'Finalizados'>('Proximos');
  const [currentTime, setCurrentTime] = useState(new Date('2026-06-27T17:24:05-07:00')); // Synced with real context time

  // Prediction modal state
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [predLocal, setPredLocal] = useState<number>(0);
  const [predVisitante, setPredVisitante] = useState<number>(0);
  const [formError, setFormError] = useState('');
  const [successNotification, setSuccessNotification] = useState<string | null>(null);

  // Update current time continuously to keep counting down live
  useEffect(() => {
    const timer = setInterval(() => {
      // Simulate slow tick forward starting from context time
      setCurrentTime(prev => new Date(prev.getTime() + 10000)); // Tick 10 seconds
    }, 10000);
    return () => clearInterval(timer);
  }, []);

  // Helper to format Date string beautifully in Spanish
  const formatMatchTime = (isoString: string) => {
    const date = new Date(isoString);
    return date.toLocaleDateString('es-CO', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  // Check if prediction is locked (less than 30 mins remaining)
  const isPredictionLocked = (match: Match): boolean => {
    if (match.estado !== 'Próximo') return true;
    const matchMs = new Date(match.fechaHora).getTime();
    const currentMs = currentTime.getTime();
    const diffMins = (matchMs - currentMs) / (1000 * 60);
    return diffMins <= 30;
  };

  // Get minutes remaining until kickoff
  const getMinutesRemaining = (match: Match): number => {
    const matchMs = new Date(match.fechaHora).getTime();
    const currentMs = currentTime.getTime();
    return Math.round((matchMs - currentMs) / (1000 * 60));
  };

  // Filter matches based on state
  const ProximosMatches = matches.filter(m => m.estado === 'Próximo');
  const EnCursoMatches = matches.filter(m => m.estado === 'En curso');
  const FinalizadosMatches = matches.filter(m => m.estado === 'Finalizado');

  const getFilteredMatches = () => {
    switch (activeTab) {
      case 'Proximos': return ProximosMatches;
      case 'EnCurso': return EnCursoMatches;
      case 'Finalizados': return FinalizadosMatches;
    }
  };

  // Find user's existing prediction for a match
  const getUserPrediction = (matchId: string): Prediction | undefined => {
    return predictions.find(p => p.usuarioId === currentUser.id && p.partidoId === matchId);
  };

  // Open prediction modal
  const openPredictionForm = (match: Match) => {
    setFormError('');
    setSelectedMatch(match);
    const existing = getUserPrediction(match.id);
    if (existing) {
      setPredLocal(existing.golesLocalPredichos);
      setPredVisitante(existing.golesVisitantePredichos);
    } else {
      setPredLocal(0);
      setPredVisitante(0);
    }
  };

  // Submit prediction
  const handleSubmitPrediction = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!selectedMatch) return;

    if (isPredictionLocked(selectedMatch)) {
      setFormError('Las predicciones para este partido ya cerraron (faltan menos de 30 minutos).');
      return;
    }

    const existing = getUserPrediction(selectedMatch.id);
    if (existing) {
      setFormError('Ya has registrado una predicción para este partido y no se puede modificar.');
      return;
    }

    if (predLocal < 0 || predVisitante < 0) {
      setFormError('Los goles no pueden ser negativos.');
      return;
    }

    onAddPrediction(selectedMatch.id, predLocal, predVisitante);
    
    // Trigger notification
    setSuccessNotification(`¡Predicción guardada! ${selectedMatch.equipoLocal} ${predLocal} - ${predVisitante} ${selectedMatch.equipoVisitante}`);
    setSelectedMatch(null);

    setTimeout(() => {
      setSuccessNotification(null);
    }, 4000);
  };

  return (
    <div className="space-y-4">
      
      {/* Visual Live Success Alert */}
      <AnimatePresence>
        {successNotification && (
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className="fixed top-20 left-4 right-4 z-50 p-4 bg-green-900 border border-green-500 text-green-100 rounded-xl shadow-xl flex items-center gap-3"
          >
            <CheckCircle className="w-5 h-5 text-green-400 shrink-0" />
            <p className="text-xs font-semibold">{successNotification}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tabs - Geometric Balance */}
      <div className="flex border-b border-brand-light-gray bg-brand-dark-gray overflow-hidden rounded-xl">
        <button
          onClick={() => setActiveTab('Proximos')}
          className={`flex-1 py-3 text-xs font-black uppercase italic tracking-wider transition-all duration-200 cursor-pointer ${
            activeTab === 'Proximos'
              ? 'text-brand-orange border-b-2 border-brand-orange bg-black/20'
              : 'text-gray-400 hover:text-white hover:bg-black/10'
          }`}
        >
          Próximos ({ProximosMatches.length})
        </button>
        <button
          onClick={() => setActiveTab('EnCurso')}
          className={`flex-1 py-3 text-xs font-black uppercase italic tracking-wider transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5 ${
            activeTab === 'EnCurso'
              ? 'text-brand-orange border-b-2 border-brand-orange bg-black/20'
              : 'text-gray-400 hover:text-white hover:bg-black/10'
          }`}
        >
          {EnCursoMatches.length > 0 && <span className="w-1.5 h-1.5 rounded-full bg-red-500 pulse-live shrink-0"></span>}
          En Curso ({EnCursoMatches.length})
        </button>
        <button
          onClick={() => setActiveTab('Finalizados')}
          className={`flex-1 py-3 text-xs font-black uppercase italic tracking-wider transition-all duration-200 cursor-pointer ${
            activeTab === 'Finalizados'
              ? 'text-brand-orange border-b-2 border-brand-orange bg-black/20'
              : 'text-gray-400 hover:text-white hover:bg-black/10'
          }`}
        >
          Finalizados ({FinalizadosMatches.length})
        </button>
      </div>

      {/* Matches List */}
      <div className="space-y-4">
        {getFilteredMatches().length === 0 ? (
          <div className="p-8 bg-brand-dark-gray/50 border border-brand-light-gray/60 rounded-2xl text-center space-y-2">
            <HelpCircle className="w-8 h-8 text-gray-600 mx-auto" />
            <p className="text-sm font-semibold text-gray-400">No hay partidos en esta categoría</p>
            <p className="text-xs text-gray-500">Pronto se agregarán más encuentros por el administrador.</p>
          </div>
        ) : (
          getFilteredMatches().map((match) => {
            const userPred = getUserPrediction(match.id);
            const isLocked = isPredictionLocked(match);
            const minsLeft = getMinutesRemaining(match);

            return (
              <motion.div
                key={match.id}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-brand-dark-gray border border-brand-light-gray rounded-2xl p-4 shadow-md overflow-hidden relative"
              >
                {/* 16:9 Horizontal Match Banner - Promotes image visual significantly */}
                <div className="relative aspect-[16/9] w-full rounded-xl overflow-hidden border border-brand-light-gray/60 bg-black/40 group mb-1">
                  {match.imagenVs && (match.imagenVs.startsWith('data:image') || match.imagenVs.startsWith('http')) ? (
                    <img 
                      src={match.imagenVs} 
                      alt={`${match.equipoLocal} vs ${match.equipoVisitante}`} 
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-brand-dark-gray to-black">
                      <Trophy className="w-12 h-12 text-brand-orange/40 mb-2 animate-pulse" />
                      <span className="text-[10px] uppercase font-mono tracking-widest text-gray-500">GOLAZO ARTEAGA</span>
                    </div>
                  )}

                  {/* Gradient Overlay for legibility */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/40 to-black/60 pointer-events-none" />

                  {/* Top Info HUD: Status & Time */}
                  <div className="absolute top-3 left-3 right-3 flex justify-between items-center pointer-events-none">
                    <span className="text-[10px] font-mono text-gray-300 bg-black/75 backdrop-blur-md border border-white/10 px-2.5 py-1 rounded-lg flex items-center gap-1.5 shadow">
                      <Clock className="w-3.5 h-3.5 text-brand-orange" />
                      {formatMatchTime(match.fechaHora)}
                    </span>
                    <div>
                      {match.estado === 'Finalizado' && (
                        <span className="bg-brand-light-gray text-white font-black rounded-full px-2.5 py-0.5 text-[9px] uppercase tracking-tighter shadow-md">
                          Finalizado
                        </span>
                      )}
                      {match.estado === 'En curso' && (
                        <span className="bg-red-600 text-white font-black rounded-full px-2.5 py-0.5 text-[9px] uppercase tracking-tighter flex items-center gap-1 pulse-live shadow-md">
                          En Vivo
                        </span>
                      )}
                      {match.estado === 'Próximo' && (
                        isLocked ? (
                          <span className="bg-gray-800 text-gray-400 font-black rounded-full px-2.5 py-0.5 text-[9px] uppercase tracking-tighter shadow-md">
                            Cerrado
                          </span>
                        ) : (
                          <span className="bg-brand-orange text-black font-black rounded-full px-2.5 py-0.5 text-[9px] uppercase tracking-tighter shadow-md">
                            Abierto • {minsLeft}m
                          </span>
                        )
                      )}
                    </div>
                  </div>

                  {/* Central Overlay Score or VS */}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    {match.estado === 'Finalizado' || match.estado === 'En curso' ? (
                      <div className="bg-black/85 backdrop-blur-md border border-brand-orange/40 px-4 py-2 rounded-2xl flex items-center gap-3 shadow-lg shadow-black/60">
                        <span className="text-2xl font-black text-white">{match.golesLocal ?? 0}</span>
                        <span className="text-[10px] text-brand-orange font-bold uppercase tracking-widest px-1.5 py-0.5 bg-brand-orange/15 border border-brand-orange/20 rounded-md">VS</span>
                        <span className="text-2xl font-black text-white">{match.golesVisitante ?? 0}</span>
                      </div>
                    ) : (
                      <div className="bg-brand-orange/95 backdrop-blur-sm text-black font-black text-xs px-3.5 py-2 rounded-full uppercase tracking-widest shadow-lg shadow-brand-orange/20 border border-brand-orange/50">
                        VS
                      </div>
                    )}
                  </div>

                  {/* Bottom Teams HUD */}
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between pointer-events-none">
                    {/* Local Team */}
                    <div className="flex items-center gap-2 max-w-[45%]">
                      <div className="w-8 h-8 bg-black/75 backdrop-blur-md border border-white/10 rounded-full flex items-center justify-center font-bold text-white text-xs shrink-0 shadow">
                        {match.equipoLocal.substring(0, 2).toUpperCase()}
                      </div>
                      <span className="text-xs font-black uppercase tracking-tight text-white truncate drop-shadow-md">
                        {match.equipoLocal}
                      </span>
                    </div>

                    {/* Visitante Team */}
                    <div className="flex items-center gap-2 max-w-[45%] flex-row-reverse text-right">
                      <div className="w-8 h-8 bg-black/75 backdrop-blur-md border border-white/10 rounded-full flex items-center justify-center font-bold text-white text-xs shrink-0 shadow">
                        {match.equipoVisitante.substring(0, 2).toUpperCase()}
                      </div>
                      <span className="text-xs font-black uppercase tracking-tight text-white truncate drop-shadow-md">
                        {match.equipoVisitante}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Prediction summary */}
                <div className="mt-4 pt-3 border-t border-brand-light-gray flex items-center justify-between">
                  <div className="text-xs">
                    {userPred ? (
                      <div className="space-y-0.5">
                        <p className="text-gray-500 font-medium">Mi predicción:</p>
                        <p className="text-white font-bold flex items-center gap-1.5">
                          {match.equipoLocal} <span className="text-brand-orange">{userPred.golesLocalPredichos}</span> - <span className="text-brand-orange">{userPred.golesVisitantePredichos}</span> {match.equipoVisitante}
                          <CheckCircle2 className="w-3.5 h-3.5 text-green-400 inline" />
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-0.5">
                        <p className="text-gray-500 font-medium">Predicción:</p>
                        <p className="text-gray-400 italic">No has registrado pronóstico</p>
                      </div>
                    )}
                  </div>

                  <div>
                    {/* BUTTON / STATUS BADGE */}
                    {match.estado === 'Próximo' && (
                      isLocked ? (
                        <div className="text-right">
                          <span className="text-[10px] text-red-400 font-medium bg-red-950/10 border border-red-950/30 px-2.5 py-1 rounded-lg">
                            Predicciones cerradas
                          </span>
                        </div>
                      ) : (
                        userPred ? (
                          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-green-950/20 border border-green-500/20 text-green-400 rounded-xl text-xs font-bold select-none">
                            <CheckCircle2 className="w-3.5 h-3.5 text-green-400" />
                            Registrado
                          </div>
                        ) : (
                          <button
                            id={`btn_make_pred_${match.id}`}
                            onClick={() => openPredictionForm(match)}
                            className="bg-brand-orange hover:bg-brand-orange-hover text-white font-semibold py-2 px-4 rounded-xl text-xs transition shadow shadow-brand-orange/20 active:scale-95 cursor-pointer"
                          >
                            Hacer Predicción
                          </button>
                        )
                      )
                    )}

                    {match.estado === 'En curso' && (
                      <span className="text-[10px] text-gray-500 italic bg-black/40 px-2 py-1 rounded-lg">
                        Partido en juego...
                      </span>
                    )}

                    {match.estado === 'Finalizado' && (
                      <div className="text-right">
                        {userPred ? (
                          <div className="space-y-1">
                            <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                              userPred.resultado === 'Marcador exacto' 
                                ? 'bg-green-950 text-green-400 border border-green-500/20' 
                                : userPred.resultado === 'Acertaste el ganador'
                                ? 'bg-blue-950 text-blue-400 border border-blue-500/20'
                                : 'bg-red-950 text-red-400 border border-red-500/20'
                            }`}>
                              {userPred.resultado}
                            </span>
                            <p className="text-sm font-black font-display text-brand-orange text-right">
                              +{userPred.puntosObtenidos} {userPred.puntosObtenidos === 1 ? 'punto' : 'puntos'}
                            </p>
                          </div>
                        ) : (
                          <p className="text-xs text-gray-500 font-semibold italic">0 puntos</p>
                        )}
                      </div>
                    )}
                  </div>
                </div>

              </motion.div>
            );
          })
        )}
      </div>

      {/* Prediction Entry Overlay Modal */}
      <AnimatePresence>
        {selectedMatch && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-brand-dark-gray border border-brand-light-gray rounded-3xl w-full max-w-sm p-6 shadow-2xl relative overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setSelectedMatch(null)}
                className="absolute top-4 right-4 text-gray-400 hover:text-white bg-black/25 p-1 rounded-full cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="text-center mb-5">
                <div className="inline-flex items-center justify-center mb-2">
                  {selectedMatch.imagenVs && (selectedMatch.imagenVs.startsWith('data:image') || selectedMatch.imagenVs.startsWith('http')) ? (
                    <img 
                      src={selectedMatch.imagenVs} 
                      alt="Partido" 
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 rounded-xl object-cover border-2 border-brand-orange shadow-md shadow-brand-orange/20"
                    />
                  ) : (
                    <div className="p-2.5 bg-brand-orange/10 rounded-full border border-brand-orange/20">
                      <Trophy className="w-6 h-6 text-brand-orange" />
                    </div>
                  )}
                </div>
                <h3 className="font-bold font-display text-lg text-white">Registrar Predicción</h3>
                <p className="text-xs text-gray-400 mt-0.5">Introduce tu marcador soñado</p>
              </div>

              {formError && (
                <div className="p-2.5 bg-red-950/40 border border-red-500/30 text-red-200 rounded-xl text-xs flex items-center gap-2 mb-4">
                  <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <form onSubmit={handleSubmitPrediction} className="space-y-6">
                
                {/* Visual score adjuster */}
                <div className="grid grid-cols-5 items-center justify-center gap-2 bg-black/40 p-4 rounded-2xl border border-brand-light-gray/60">
                  
                  {/* Home */}
                  <div className="col-span-2 text-center space-y-2">
                    <span className="text-3xl block filter drop-shadow">
                      {selectedMatch.imagenVs && (selectedMatch.imagenVs.startsWith('data:image') || selectedMatch.imagenVs.startsWith('http')) ? '⚽' : selectedMatch.imagenVs.substring(0, selectedMatch.imagenVs.length / 2)}
                    </span>
                    <span className="text-[11px] font-bold text-white uppercase block tracking-wide truncate">
                      {selectedMatch.equipoLocal}
                    </span>
                    <div className="flex items-center justify-center gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => setPredLocal(prev => Math.max(0, prev - 1))}
                        className="w-7 h-7 bg-brand-light-gray hover:bg-brand-orange hover:text-white rounded-lg font-bold text-xs active:scale-95 transition text-gray-300"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        id="input_pred_home"
                        min="0"
                        value={predLocal}
                        onChange={(e) => setPredLocal(Math.max(0, parseInt(e.target.value) || 0))}
                        className="w-10 bg-brand-dark-gray border border-brand-light-gray text-white rounded-lg text-center font-black font-display py-1 text-sm outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                      <button
                        type="button"
                        onClick={() => setPredLocal(prev => prev + 1)}
                        className="w-7 h-7 bg-brand-light-gray hover:bg-brand-orange hover:text-white rounded-lg font-bold text-xs active:scale-95 transition text-gray-300"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Colon */}
                  <div className="col-span-1 text-center text-xl font-bold text-brand-orange font-display">
                    :
                  </div>

                  {/* Away */}
                  <div className="col-span-2 text-center space-y-2">
                    <span className="text-3xl block filter drop-shadow">
                      {selectedMatch.imagenVs && (selectedMatch.imagenVs.startsWith('data:image') || selectedMatch.imagenVs.startsWith('http')) ? '⚽' : selectedMatch.imagenVs.substring(selectedMatch.imagenVs.length / 2)}
                    </span>
                    <span className="text-[11px] font-bold text-white uppercase block tracking-wide truncate">
                      {selectedMatch.equipoVisitante}
                    </span>
                    <div className="flex items-center justify-center gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => setPredVisitante(prev => Math.max(0, prev - 1))}
                        className="w-7 h-7 bg-brand-light-gray hover:bg-brand-orange hover:text-white rounded-lg font-bold text-xs active:scale-95 transition text-gray-300"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        id="input_pred_away"
                        min="0"
                        value={predVisitante}
                        onChange={(e) => setPredVisitante(Math.max(0, parseInt(e.target.value) || 0))}
                        className="w-10 bg-brand-dark-gray border border-brand-light-gray text-white rounded-lg text-center font-black font-display py-1 text-sm outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                      <button
                        type="button"
                        onClick={() => setPredVisitante(prev => prev + 1)}
                        className="w-7 h-7 bg-brand-light-gray hover:bg-brand-orange hover:text-white rounded-lg font-bold text-xs active:scale-95 transition text-gray-300"
                      >
                        +
                      </button>
                    </div>
                  </div>

                </div>

                <div className="text-[10px] text-gray-500 text-center leading-relaxed">
                  📢 Puedes registrar o modificar tus goles hasta <span className="text-brand-orange font-semibold">30 minutos antes del inicio</span>. Luego de esto, la predicción se bloqueará permanentemente.
                </div>

                {/* Submit / Cancel Buttons */}
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedMatch(null)}
                    className="flex-1 bg-brand-light-gray text-white font-semibold py-3 rounded-xl text-xs hover:bg-brand-light-gray/80 transition active:scale-95 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    id="btn_confirm_prediction"
                    className="flex-1 bg-brand-orange hover:bg-brand-orange-hover text-white font-extrabold py-3 rounded-xl text-xs transition shadow-md shadow-brand-orange/20 flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    Aceptar
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}

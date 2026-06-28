import { motion } from 'motion/react';
import { Trophy, Target, Calendar, ArrowLeft, BadgeCheck, XCircle, AlertCircle, Sparkles, CheckCircle2 } from 'lucide-react';
import { User, Match, Prediction } from '../types';
import { PREDEFINED_AVATARS } from '../data';

interface UserProfileModalProps {
  userId: string;
  allUsers: User[];
  matches: Match[];
  predictions: Prediction[];
  onClose: () => void;
}

export default function UserProfileModal({
  userId,
  allUsers,
  matches,
  predictions,
  onClose,
}: UserProfileModalProps) {
  
  const user = allUsers.find(u => u.id === userId);

  if (!user) {
    return (
      <div className="p-6 text-center text-gray-400">
        <p>Usuario no encontrado</p>
        <button onClick={onClose} className="mt-4 bg-brand-orange text-white py-2 px-4 rounded-xl text-xs font-semibold">
          Cerrar
        </button>
      </div>
    );
  }

  // Get user's predictions
  const userPredictions = predictions.filter(p => p.usuarioId === user.id);

  // Helper to render user avatar
  const renderAvatarEmoji = (avatarField: string) => {
    if (avatarField.startsWith('data:image')) {
      return (
        <img
          src={avatarField}
          alt="Avatar"
          referrerPolicy="no-referrer"
          className="w-full h-full rounded-full object-cover"
        />
      );
    }
    const found = PREDEFINED_AVATARS.find(av => av.id === avatarField);
    return <span className="text-6xl sm:text-8xl select-none">{found ? found.emoji : '⚽'}</span>;
  };

  // Helper to resolve match information
  const getMatchDetails = (partidoId: string): Match | undefined => {
    return matches.find(m => m.id === partidoId);
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="space-y-6"
    >
      {/* Top action bar */}
      <div className="flex items-center gap-2">
        <button
          onClick={onClose}
          id="btn_back_to_leaderboard"
          className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white bg-brand-dark-gray border border-brand-light-gray py-2 px-3 rounded-xl cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver a Clasificaciones
        </button>
      </div>

      {/* User Header Profile Card */}
      <div className="bg-brand-dark-gray border border-brand-light-gray rounded-2xl p-6 relative overflow-hidden text-center sm:text-left flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="absolute -top-12 -left-12 w-32 h-32 bg-brand-orange/5 rounded-full blur-xl"></div>

        <div className="flex flex-col sm:flex-row items-center gap-6 z-10">
          <div className="w-36 h-36 sm:w-48 sm:h-48 bg-black/40 rounded-full flex items-center justify-center border-2 border-brand-orange/60 shadow-lg shrink-0 overflow-hidden">
            {renderAvatarEmoji(user.foto)}
          </div>
          <div>
            <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
              <h2 className="text-2xl font-black font-display text-white">{user.nombre}</h2>
              {user.role === 'admin' && (
                <span className="text-[9px] bg-brand-orange/20 text-brand-orange border border-brand-orange/30 font-bold px-2 py-0.5 rounded-full uppercase">
                  Admin
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="text-center sm:text-right bg-black/35 px-4 py-3 rounded-xl border border-brand-light-gray/40 min-w-[120px]">
          <p className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Total Acumulado</p>
          <p className="text-3xl font-black font-display text-brand-orange mt-0.5">{user.totalPuntos} pts</p>
        </div>
      </div>

      {/* Grid Stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-brand-dark-gray border border-brand-light-gray rounded-xl p-3 text-center">
          <p className="text-[9px] text-gray-500 uppercase font-bold tracking-wider mb-1 flex items-center justify-center gap-1">
            <Trophy className="w-3 h-3 text-brand-orange" /> Puntos
          </p>
          <span className="text-xl font-bold font-display text-brand-orange block">
            {user.totalPuntos}
          </span>
        </div>

        <div className="bg-brand-dark-gray border border-brand-light-gray rounded-xl p-3 text-center">
          <p className="text-[9px] text-gray-500 uppercase font-bold tracking-wider mb-1 flex items-center justify-center gap-1">
            <Calendar className="w-3 h-3 text-brand-orange" /> Predicciones
          </p>
          <span className="text-xl font-bold font-display text-white block">
            {user.totalPredicciones}
          </span>
        </div>

        <div className="bg-brand-dark-gray border border-brand-light-gray rounded-xl p-3 text-center">
          <p className="text-[9px] text-gray-500 uppercase font-bold tracking-wider mb-1 flex items-center justify-center gap-1">
            <Target className="w-3 h-3 text-brand-orange" /> Exactos
          </p>
          <span className="text-xl font-bold font-display text-green-400 block">
            {user.marcadoresExactos}
          </span>
        </div>
      </div>

      {/* Predictions History log */}
      <div className="bg-brand-dark-gray border border-brand-light-gray rounded-2xl p-5">
        <div className="flex items-center justify-between border-b border-brand-light-gray pb-3 mb-4">
          <h3 className="font-bold font-display text-white text-base">Historial de Predicciones</h3>
          <span className="text-xs text-gray-500 font-medium">{userPredictions.length} registradas</span>
        </div>

        {userPredictions.length === 0 ? (
          <div className="text-center py-8 text-gray-500 text-xs">
            No se han registrado predicciones aún para este usuario.
          </div>
        ) : (
          <div className="space-y-3">
            {userPredictions.map((pred) => {
              const match = getMatchDetails(pred.partidoId);
              if (!match) return null;

              return (
                <div 
                  key={pred.id}
                  className="bg-black/35 border border-brand-light-gray/60 rounded-xl p-3 flex flex-col sm:flex-row items-center justify-between gap-3"
                >
                  {/* Left: Teams vs names */}
                  <div className="flex items-center gap-3 w-full sm:w-auto">
                    {match.imagenVs && (match.imagenVs.startsWith('data:image') || match.imagenVs.startsWith('http')) ? (
                      <img 
                        src={match.imagenVs} 
                        alt="Partido" 
                        referrerPolicy="no-referrer"
                        className="w-7 h-7 rounded object-cover border border-brand-orange/40 shrink-0"
                      />
                    ) : (
                      <span className="text-xl shrink-0 filter drop-shadow">
                        {match.imagenVs}
                      </span>
                    )}
                    <div className="text-left">
                      <p className="text-xs font-semibold text-white uppercase tracking-wider">
                        {match.equipoLocal} vs {match.equipoVisitante}
                      </p>
                      <p className="text-[10px] text-gray-500 mt-0.5">
                        {new Date(match.fechaHora).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>

                  {/* Center: prediction scores vs real scores */}
                  <div className="flex items-center justify-center gap-4 bg-black/45 p-2 rounded-xl border border-brand-light-gray/40 w-full sm:w-auto">
                    <div className="text-center">
                      <p className="text-[9px] uppercase font-medium text-gray-500 tracking-wider">Pronóstico</p>
                      <p className="text-xs font-bold text-brand-orange mt-0.5">
                        {pred.golesLocalPredichos} - {pred.golesVisitantePredichos}
                      </p>
                    </div>

                    <div className="text-center text-xs font-bold text-gray-500 font-display">:</div>

                    <div className="text-center">
                      <p className="text-[9px] uppercase font-medium text-gray-500 tracking-wider">Real</p>
                      <p className="text-xs font-bold text-white mt-0.5">
                        {match.estado === 'Finalizado' || match.estado === 'En curso' ? (
                          `${match.golesLocal} - ${match.golesVisitante}`
                        ) : (
                          'Pendiente'
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Right: points & outcome badge */}
                  <div className="flex sm:flex-col items-center justify-between sm:justify-center sm:items-end w-full sm:w-auto gap-1 border-t sm:border-t-0 border-brand-light-gray/50 pt-2 sm:pt-0 shrink-0">
                    {match.estado === 'Finalizado' ? (
                      <>
                        <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase ${
                          pred.resultado === 'Marcador exacto'
                            ? 'bg-green-950 text-green-400 border border-green-500/20'
                            : pred.resultado === 'Acertaste el ganador'
                            ? 'bg-blue-950 text-blue-400 border border-blue-500/20'
                            : 'bg-red-950 text-red-400 border border-red-500/20'
                        }`}>
                          {pred.resultado}
                        </span>
                        <p className="text-xs font-black font-display text-brand-orange mt-1">
                          +{pred.puntosObtenidos} {pred.puntosObtenidos === 1 ? 'punto' : 'puntos'}
                        </p>
                      </>
                    ) : match.estado === 'En curso' ? (
                      <span className="text-[9px] bg-red-950/40 text-red-400 border border-red-500/30 px-2.5 py-0.5 rounded-full uppercase font-bold flex items-center gap-1">
                        Partido en juego...
                      </span>
                    ) : (
                      <span className="text-[9px] bg-gray-950 text-gray-500 border border-gray-800 px-2.5 py-0.5 rounded-full uppercase font-medium flex items-center gap-1">
                        Pendiente
                      </span>
                    )}
                  </div>

                </div>
              );
            })}
          </div>
        )}
      </div>

    </motion.div>
  );
}

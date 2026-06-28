import { motion } from 'motion/react';
import { Trophy, Award, Calendar, ChevronRight, Users, Bell, DollarSign, Target, Sparkles, CheckCircle2, ShieldAlert } from 'lucide-react';
import { User, TournamentConfig, Announcement } from '../types';
import { PREDEFINED_AVATARS } from '../data';

interface DashboardProps {
  currentUser: User;
  allUsers: User[];
  config: TournamentConfig;
  announcements: Announcement[];
  onViewUserProfile: (userId: string) => void;
}

export default function Dashboard({
  currentUser,
  allUsers,
  config,
  announcements,
  onViewUserProfile,
}: DashboardProps) {
  
  // Sort users: 1) Points (descending), 2) Exact Scores (descending), 3) Name (ascending)
  const sortedLeaderboard = [...allUsers].sort((a, b) => {
    if (b.totalPuntos !== a.totalPuntos) {
      return b.totalPuntos - a.totalPuntos;
    }
    if (b.marcadoresExactos !== a.marcadoresExactos) {
      return b.marcadoresExactos - a.marcadoresExactos;
    }
    return a.nombre.localeCompare(b.nombre);
  });

  // Get current user's position
  const userRank = sortedLeaderboard.findIndex(u => u.id === currentUser.id) + 1;

  // Helper to render user avatar
  const renderAvatarEmoji = (avatarField: string, size: 'sm' | 'md' | 'lg' = 'sm') => {
    const sizeClasses = {
      sm: { img: 'w-8 h-8', text: 'text-xl' },
      md: { img: 'w-11 h-11', text: 'text-2xl' },
      lg: { img: 'w-14 h-14', text: 'text-3xl' }
    };

    const currentSize = sizeClasses[size];

    if (avatarField.startsWith('data:image')) {
      return (
        <img
          src={avatarField}
          alt="Avatar"
          className={`${currentSize.img} rounded-full object-cover border border-brand-orange`}
        />
      );
    }
    const found = PREDEFINED_AVATARS.find(av => av.id === avatarField);
    return <span className={currentSize.text}>{found ? found.emoji : '⚽'}</span>;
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
      
      {/* Welcome Banner */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative bg-brand-dark-gray border border-brand-light-gray rounded-2xl p-5 overflow-hidden shadow-md"
      >
        <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
          <Trophy className="w-40 h-40 text-brand-orange" />
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4 text-center sm:text-left">
            <div className="p-1 bg-brand-orange/10 rounded-full border border-brand-orange/20 shadow-lg">
              {renderAvatarEmoji(currentUser.foto, 'lg')}
            </div>
            <div>
              <div className="flex items-center justify-center sm:justify-start gap-2">
                <h2 className="text-xl font-bold font-display text-white">
                  ¡Hola, {currentUser.nombre}!
                </h2>
                {currentUser.role === 'admin' && (
                  <span className="text-[10px] bg-brand-orange/20 text-brand-orange border border-brand-orange/30 font-semibold px-2 py-0.5 rounded-full uppercase">
                    Admin
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-400 mt-1">
                PIN de acceso: <span className="font-mono text-brand-orange font-semibold">{currentUser.pin}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!currentUser.pago && (
              <span className="flex items-center gap-1.5 bg-yellow-950/40 text-yellow-400 border border-yellow-500/30 px-3 py-1.5 rounded-xl text-xs font-semibold animate-pulse">
                <ShieldAlert className="w-4 h-4 text-brand-orange" />
                Pago Pendiente
              </span>
            )}
          </div>
        </div>

        {/* Unverified Payment Notice */}
        {!currentUser.pago && (
          <div className="mt-4 p-3 bg-brand-orange/5 border border-brand-orange/20 rounded-xl text-xs text-gray-300 leading-relaxed">
            ⚠️ <span className="font-semibold text-brand-orange">Tu cuenta está pendiente de activación.</span> Transfiere el valor de inscripción (<span className="text-white font-semibold">{formatCOP(config.valorInscripcion)}</span>) al administrador Oscar Arteaga. Podrás registrar predicciones, pero no se sumarán puntos oficiales en la tabla de posiciones general hasta que seas aprobado.
          </div>
        )}
      </motion.div>

      {/* User Personal Stats Panel */}
      <div className="grid grid-cols-3 gap-3">
        <motion.div 
          whileHover={{ y: -2 }}
          className="bg-brand-dark-gray border border-brand-light-gray rounded-xl p-3 text-center flex flex-col justify-between"
        >
          <div className="text-gray-400 text-[10px] uppercase font-semibold tracking-wider mb-1 flex items-center justify-center gap-1">
            <Trophy className="w-3.5 h-3.5 text-brand-orange" /> Puntos
          </div>
          <span className="text-2xl font-black font-display text-brand-orange block">
            {currentUser.totalPuntos}
          </span>
          <span className="text-[10px] text-gray-500 font-medium">
            Puesto #{userRank > 0 ? userRank : '-'}
          </span>
        </motion.div>

        <motion.div 
          whileHover={{ y: -2 }}
          className="bg-brand-dark-gray border border-brand-light-gray rounded-xl p-3 text-center flex flex-col justify-between"
        >
          <div className="text-gray-400 text-[10px] uppercase font-semibold tracking-wider mb-1 flex items-center justify-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-brand-orange" /> Pollas
          </div>
          <span className="text-2xl font-black font-display text-white block">
            {currentUser.totalPredicciones}
          </span>
          <span className="text-[10px] text-gray-500 font-medium">
            Predicciones
          </span>
        </motion.div>

        <motion.div 
          whileHover={{ y: -2 }}
          className="bg-brand-dark-gray border border-brand-light-gray rounded-xl p-3 text-center flex flex-col justify-between"
        >
          <div className="text-gray-400 text-[10px] uppercase font-semibold tracking-wider mb-1 flex items-center justify-center gap-1">
            <Target className="w-3.5 h-3.5 text-brand-orange" /> Exactos
          </div>
          <span className="text-2xl font-black font-display text-green-400 block">
            {currentUser.marcadoresExactos}
          </span>
          <span className="text-[10px] text-gray-500 font-medium text-green-500/90 flex items-center justify-center gap-0.5">
            <Sparkles className="w-2.5 h-2.5" /> 3 pts c/u
          </span>
        </motion.div>
      </div>

      {/* Prize Pool Panel - Geometric Balance Design */}
      <div className="bg-brand-dark-gray p-5 rounded-2xl border border-brand-light-gray flex flex-col items-center relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
          <Trophy className="w-24 h-24 text-brand-orange" />
        </div>
        <span className="text-[40px] mb-1">🏆</span>
        <h2 className="text-xs text-gray-400 uppercase tracking-widest font-semibold font-display">Bolsa del Torneo</h2>
        <p className="text-3xl font-black text-brand-orange mt-1">
          {formatCOP(config.bolsaTotal)} <span className="text-xs text-white font-normal font-sans">COP</span>
        </p>
        
        <div className="mt-5 w-full grid grid-cols-3 gap-2 border-t border-brand-light-gray/60 pt-4">
          <div className="text-center bg-black/20 py-2.5 px-1.5 rounded-xl border border-brand-light-gray/40">
            <p className="text-[9px] uppercase text-gray-400 font-bold tracking-wider">🥇 1ero</p>
            <p className="text-xs font-black text-white mt-1 font-display">{formatCOP(config.primerPuesto)}</p>
          </div>
          <div className="text-center bg-black/20 py-2.5 px-1.5 rounded-xl border border-brand-light-gray/40">
            <p className="text-[9px] uppercase text-gray-400 font-bold tracking-wider">🥈 2do</p>
            <p className="text-xs font-black text-white mt-1 font-display">{formatCOP(config.segundoPuesto)}</p>
          </div>
          <div className="text-center bg-black/20 py-2.5 px-1.5 rounded-xl border border-brand-light-gray/40">
            <p className="text-[9px] uppercase text-gray-400 font-bold tracking-wider">🥉 3ero</p>
            <p className="text-xs font-black text-white mt-1 font-display">{formatCOP(config.tercerPuesto)}</p>
          </div>
        </div>
      </div>

      {/* Leaderboard Table (Tabla de Posiciones) */}
      <div className="bg-brand-dark-gray border border-brand-light-gray rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-brand-light-gray bg-black/20 flex justify-between items-center">
          <h3 className="text-xs font-black uppercase italic tracking-wider text-white">Tabla de Posiciones</h3>
          <span className="text-[10px] font-bold text-brand-orange uppercase">{allUsers.length} Jugadores</span>
        </div>

        <div className="p-4">
          {/* Positions List */}
        <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1">
          {sortedLeaderboard.map((user, idx) => {
            const isMe = user.id === currentUser.id;
            const rank = idx + 1;
            
            // Medals or styles for top 3
            let rankBadge = (
              <span className="text-xs font-bold font-mono text-gray-500 w-5 text-center">
                {rank}
              </span>
            );
            if (rank === 1) rankBadge = <span className="text-sm">🥇</span>;
            if (rank === 2) rankBadge = <span className="text-sm">🥈</span>;
            if (rank === 3) rankBadge = <span className="text-sm">🥉</span>;

            return (
              <motion.div
                key={user.id}
                whileHover={{ x: 2 }}
                onClick={() => onViewUserProfile(user.id)}
                className={`flex items-center justify-between p-3 rounded-xl border transition duration-200 cursor-pointer ${
                  isMe 
                    ? 'bg-brand-orange/10 border-brand-orange/40 shadow-sm shadow-brand-orange/5 hover:bg-brand-orange/15' 
                    : 'bg-black/20 border-brand-light-gray hover:border-brand-light-gray/80 hover:bg-brand-orange/5'
                }`}
              >
                <div className="flex items-center gap-3">
                  {rankBadge}
                  <div className="shrink-0 flex items-center justify-center w-11 h-11 rounded-full bg-brand-light-gray shadow-md">
                    {renderAvatarEmoji(user.foto, 'md')}
                  </div>
                  <div>
                    <p className={`text-sm font-semibold flex items-center gap-1.5 ${isMe ? 'text-brand-orange' : 'text-white'}`}>
                      {user.nombre}
                      {isMe && <span className="text-[9px] bg-brand-orange text-white px-1 py-0.2 rounded font-mono font-medium">TÚ</span>}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5 text-[10px] text-gray-500">
                      <span>{user.totalPredicciones} {user.totalPredicciones === 1 ? 'predicción' : 'predicciones'}</span>
                      <span>•</span>
                      <span className="text-green-500/90 font-medium">{user.marcadoresExactos} exactos</span>
                      {!user.pago && (
                        <>
                          <span>•</span>
                          <span className="text-yellow-500 font-semibold uppercase text-[8px] tracking-wide">Impago</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="text-right">
                    <span className="text-sm font-extrabold font-display text-white">
                      {user.totalPuntos}
                    </span>
                    <span className="text-[9px] text-gray-500 block">pts</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-600" />
                </div>
              </motion.div>
            );
          })}
        </div>
        </div>
      </div>

    </div>
  );
}

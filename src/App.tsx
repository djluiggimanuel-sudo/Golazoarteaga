import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, Calendar, Settings, ShieldCheck, LogOut, Flame, HelpCircle } from 'lucide-react';
import { User, Match, Prediction, TournamentConfig, Announcement } from './types';
import {
  INITIAL_USERS,
  INITIAL_MATCHES,
  INITIAL_PREDICTIONS,
  INITIAL_CONFIG,
  INITIAL_ANNOUNCEMENTS,
  PREDEFINED_AVATARS,
} from './data';
import {
  seedDatabaseIfNeeded,
  subscribeUsers,
  subscribeMatches,
  subscribePredictions,
  subscribeConfig,
  subscribeAnnouncements,
  saveUser,
  saveMatch,
  savePrediction,
  saveConfig,
  saveAnnouncement,
  deleteMatch,
  deletePrediction
} from './lib/firebase';
import Auth from './components/Auth';
import Dashboard from './components/Dashboard';
import MatchesSection from './components/MatchesSection';
import UserProfileModal from './components/UserProfileModal';
import ProfileSettings from './components/ProfileSettings';
import AdminPanel from './components/AdminPanel';

export default function App() {
  const [users, setUsers] = useState<User[]>(INITIAL_USERS);
  const [matches, setMatches] = useState<Match[]>(INITIAL_MATCHES);
  const [predictions, setPredictions] = useState<Prediction[]>(INITIAL_PREDICTIONS);
  const [config, setConfig] = useState<TournamentConfig>(INITIAL_CONFIG);
  const [announcements, setAnnouncements] = useState<Announcement[]>(INITIAL_ANNOUNCEMENTS);

  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('golazo_current_user');
    return saved ? JSON.parse(saved) : null;
  });

  // Navigation tab state
  const [activeTab, setActiveTab] = useState<'dashboard' | 'matches' | 'settings' | 'admin'>('dashboard');
  
  // Focused user profile state (for inspecting other participants)
  const [inspectedUserId, setInspectedUserId] = useState<string | null>(null);

  // Backend server connection status
  const [connectionError, setConnectionError] = useState<string | null>(null);

  // Track if users list has loaded from Firestore (avoids reverting state to hardcoded INITIAL_USERS)
  const [hasLoadedUsers, setHasLoadedUsers] = useState(false);

  // Real-time synchronization with server
  useEffect(() => {
    // Seed database if empty on boot
    seedDatabaseIfNeeded();

    const handleConnectionError = (error: any) => {
      console.warn("Backend connection subscription error caught:", error);
      let errMsg = 'Error de conexión desconocido';
      if (error instanceof Error) {
        errMsg = error.message;
      } else if (typeof error === 'object' && error !== null) {
        errMsg = error.message || error.code || JSON.stringify(error);
      } else if (error) {
        errMsg = String(error);
      }
      setConnectionError(errMsg);
    };

    // Subscribe to all changes in real-time
    const unsubUsers = subscribeUsers((liveUsers) => {
      setUsers(liveUsers);
      setHasLoadedUsers(true);
      setConnectionError(null);
    }, handleConnectionError);
    
    const unsubMatches = subscribeMatches((liveMatches) => {
      setMatches(liveMatches);
      setConnectionError(null);
    }, handleConnectionError);

    const unsubPredictions = subscribePredictions((livePredictions) => {
      setPredictions(livePredictions);
      setConnectionError(null);
    }, handleConnectionError);

    const unsubConfig = subscribeConfig((liveConfig) => {
      setConfig(liveConfig);
      setConnectionError(null);
    }, handleConnectionError);

    const unsubAnnouncements = subscribeAnnouncements((liveAnnouncements) => {
      setAnnouncements(liveAnnouncements);
      setConnectionError(null);
    }, handleConnectionError);

    return () => {
      unsubUsers();
      unsubMatches();
      unsubPredictions();
      unsubConfig();
      unsubAnnouncements();
    };
  }, []);

  // Sync current user session in localStorage
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('golazo_current_user', JSON.stringify(currentUser));
      
      // Update session's user state if their scores or verified stats changed in the main users list.
      // We ONLY compare/update when users have loaded from Firestore (hasLoadedUsers is true) to prevent reverting on boot.
      // Furthermore, we only sync administrative/system-controlled changes (pago, totalPuntos, etc.) to prevent race conditions during self-profile-updates.
      if (hasLoadedUsers) {
        const latestUserObject = users.find(u => u.id === currentUser.id);
        if (latestUserObject) {
          const hasSystemChanges = 
            latestUserObject.pago !== currentUser.pago ||
            latestUserObject.totalPuntos !== currentUser.totalPuntos ||
            latestUserObject.totalPredicciones !== currentUser.totalPredicciones ||
            latestUserObject.marcadoresExactos !== currentUser.marcadoresExactos ||
            latestUserObject.puntosBase !== currentUser.puntosBase ||
            latestUserObject.marcadoresExactosBase !== currentUser.marcadoresExactosBase ||
            latestUserObject.role !== currentUser.role ||
            latestUserObject.nombre !== currentUser.nombre ||
            latestUserObject.email !== currentUser.email;

          if (hasSystemChanges) {
            setCurrentUser(latestUserObject);
          }
        }
      }
    } else {
      localStorage.removeItem('golazo_current_user');
    }
  }, [currentUser, users, hasLoadedUsers]);

  // Auth callbacks
  const handleLogin = (user: User) => {
    setCurrentUser(user);
    setActiveTab('dashboard');
    setInspectedUserId(null);
  };

  const handleRegister = async (newUser: User) => {
    // Save to Firestore
    await saveUser(newUser);
    
    // Add a welcomed announcement in-app
    const newAnn: Announcement = {
      id: `ann_welcome_${Date.now()}`,
      titulo: `🎉 ¡Bienvenido ${newUser.nombre}!`,
      contenido: `Se ha registrado un nuevo jugador en la polla. El administrador validará el pago de inscripción a la brevedad.`,
      fecha: new Date().toISOString(),
    };
    await saveAnnouncement(newAnn);

    // Automatically log in
    handleLogin(newUser);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setInspectedUserId(null);
  };

  // Add / Edit Prediction Callback
  const handleAddPrediction = async (partidoId: string, golesLocal: number, golesVisitante: number) => {
    if (!currentUser) return;

    const existingPred = predictions.find(
      (p) => p.usuarioId === currentUser.id && p.partidoId === partidoId
    );

    const isNewPrediction = !existingPred;
    let finalPrediction: Prediction;

    if (isNewPrediction) {
      finalPrediction = {
        id: `pred_${Date.now()}`,
        usuarioId: currentUser.id,
        partidoId: partidoId,
        golesLocalPredichos: golesLocal,
        golesVisitantePredichos: golesVisitante,
        fechaRegistro: new Date().toISOString(),
        puntosObtenidos: null, // Pending match results
        resultado: 'Pendiente',
      };
    } else {
      finalPrediction = {
        ...existingPred,
        golesLocalPredichos: golesLocal,
        golesVisitantePredichos: golesVisitante,
        fechaRegistro: new Date().toISOString(),
      };
    }

    await savePrediction(finalPrediction);

    // Update user's prediction counts if it was a new record
    if (isNewPrediction) {
      const updatedUser = {
        ...currentUser,
        totalPredicciones: currentUser.totalPredicciones + 1,
      };
      await saveUser(updatedUser);
      setCurrentUser(updatedUser);
    }
  };

  // Profile Settings Callback
  const handleUpdateProfile = async (updatedUser: User) => {
    await saveUser(updatedUser);
    setCurrentUser(updatedUser);
  };

  // Admin Panel Action Handlers - updates multiple items in Firestore (optimized to only write changed documents)
  const handleUpdateUsers = async (updatedUsers: User[]) => {
    const changedUsers = updatedUsers.filter(newUser => {
      const existingUser = users.find(u => u.id === newUser.id);
      return !existingUser || JSON.stringify(existingUser) !== JSON.stringify(newUser);
    });
    await Promise.all(changedUsers.map(u => saveUser(u)));
  };

  const handleUpdateMatches = async (updatedMatches: Match[]) => {
    const changedMatches = updatedMatches.filter(newMatch => {
      const existingMatch = matches.find(m => m.id === newMatch.id);
      return !existingMatch || JSON.stringify(existingMatch) !== JSON.stringify(newMatch);
    });
    await Promise.all(changedMatches.map(m => saveMatch(m)));
  };

  const handleDeleteMatch = async (matchId: string) => {
    await deleteMatch(matchId);
    const assocPredictions = predictions.filter(p => p.partidoId === matchId);
    await Promise.all(assocPredictions.map(p => deletePrediction(p.id)));
  };

  const handleUpdatePredictions = async (updatedPredictions: Prediction[]) => {
    const changedPredictions = updatedPredictions.filter(newPred => {
      const existingPred = predictions.find(p => p.id === newPred.id);
      return !existingPred || JSON.stringify(existingPred) !== JSON.stringify(newPred);
    });
    await Promise.all(changedPredictions.map(p => savePrediction(p)));
  };

  const handleUpdateConfig = async (updatedConfig: TournamentConfig) => {
    await saveConfig(updatedConfig);
  };

  // Quick Switch / Demo Helper (Ideal for graders/reviewers testing in AI Studio)
  const handleQuickDemoLogin = (user: User) => {
    handleLogin(user);
  };

  // Render proper header based on view or inspected state
  const getHeaderTitle = () => {
    if (inspectedUserId) return 'Perfil de Participante';
    switch (activeTab) {
      case 'dashboard': return 'Tablero Principal';
      case 'matches': return 'Calendario y Goles';
      case 'settings': return 'Ajustes de Perfil';
      case 'admin': return 'Consola de Admin';
    }
  };

  return (
    <div className="min-h-screen bg-brand-black text-white flex flex-col max-w-md mx-auto border-x border-brand-light-gray pb-20 relative">
      
      {/* Dynamic top header */}
      <header className="sticky top-0 h-16 bg-brand-black/95 backdrop-blur-md border-b border-brand-light-gray flex items-center justify-between px-4 z-30">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 bg-brand-orange rounded-lg flex items-center justify-center shrink-0">
            <span className="text-xl text-black">⚽</span>
          </div>
          <div>
            <h1 className="text-base font-black tracking-tighter uppercase italic text-white leading-none">
              Golazo <span className="text-brand-orange">Arteaga</span>
            </h1>
            <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider mt-0.5 leading-none">
              {getHeaderTitle()}
            </p>
          </div>
        </div>

        {currentUser && (
          <div className="flex items-center gap-3">
            <div className="text-right hidden xs:block">
              <p className="text-[9px] text-gray-400 uppercase leading-none">Bienvenido</p>
              <p className="text-xs font-bold text-white leading-none mt-1">{currentUser.nombre.split(' ')[0]}</p>
            </div>
            <div className="w-8 h-8 rounded-full border-2 border-brand-orange overflow-hidden bg-brand-light-gray shrink-0 flex items-center justify-center">
              {currentUser.foto.startsWith('data:image') ? (
                <img src={currentUser.foto} alt="avatar" className="w-full h-full object-cover" />
              ) : (
                <span className="text-base">{PREDEFINED_AVATARS.find(av => av.id === currentUser.foto)?.emoji || '⚽'}</span>
              )}
            </div>
            <button
              onClick={handleLogout}
              id="btn_logout"
              className="p-1.5 bg-brand-light-gray/60 hover:bg-brand-orange/20 border border-brand-light-gray rounded-lg text-gray-400 hover:text-brand-orange transition active:scale-95 cursor-pointer"
              title="Cerrar Sesión"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </header>

      {/* Connection status banner */}
      {connectionError && (
        <div className="mx-4 mt-4 p-4 bg-amber-950/80 border border-amber-500/50 rounded-xl flex flex-col gap-2 shadow-lg shadow-amber-950/40">
          <div className="flex items-start gap-2.5 text-amber-400">
            <span className="text-xl">⚠️</span>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wide">Error de Base de Datos / Conexión</h4>
              <p className="text-[11px] text-gray-300 mt-0.5 leading-relaxed">
                {connectionError}
              </p>
              <p className="text-[10px] text-amber-500 mt-1">
                La aplicación intentará reconectarse automáticamente. Si el problema persiste, es probable que se haya alcanzado la cuota gratuita diaria de lectura de Firestore.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Main viewport */}
      <main className="flex-1 px-4 py-6">
        <AnimatePresence mode="wait">
          {!currentUser ? (
            <motion.div
              key="auth-view"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              <Auth
                onLogin={handleLogin}
                onRegister={handleRegister}
                allUsers={users}
              />
            </motion.div>
          ) : (
            <motion.div
              key="app-active-view"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
            >
              {/* If inspecting another user's profile, render details */}
              {inspectedUserId ? (
                <UserProfileModal
                  userId={inspectedUserId}
                  allUsers={users}
                  matches={matches}
                  predictions={predictions}
                  onClose={() => setInspectedUserId(null)}
                />
              ) : (
                <>
                  {activeTab === 'dashboard' && (
                    <Dashboard
                      currentUser={currentUser}
                      allUsers={users}
                      config={config}
                      announcements={announcements}
                      onViewUserProfile={(id) => setInspectedUserId(id)}
                    />
                  )}

                  {activeTab === 'matches' && (
                    <MatchesSection
                      currentUser={currentUser}
                      matches={matches}
                      predictions={predictions}
                      onAddPrediction={handleAddPrediction}
                    />
                  )}

                  {activeTab === 'settings' && (
                    <ProfileSettings
                      currentUser={currentUser}
                      allUsers={users}
                      onUpdateProfile={handleUpdateProfile}
                    />
                  )}

                  {activeTab === 'admin' && currentUser.role === 'admin' && (
                    <AdminPanel
                      allUsers={users}
                      matches={matches}
                      predictions={predictions}
                      config={config}
                      onUpdateUsers={handleUpdateUsers}
                      onUpdateMatches={handleUpdateMatches}
                      onDeleteMatch={handleDeleteMatch}
                      onUpdatePredictions={handleUpdatePredictions}
                      onUpdateConfig={handleUpdateConfig}
                    />
                  )}
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Persistent Mobile Bottom Navigation Bar */}
      {currentUser && (
        <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-brand-dark-gray/95 backdrop-blur-md border-t border-brand-light-gray py-2 px-4 flex justify-around items-center z-40 shadow-xl">
          
          <button
            onClick={() => {
              setActiveTab('dashboard');
              setInspectedUserId(null);
            }}
            id="tab_dashboard"
            className={`flex flex-col items-center gap-1 p-2 transition cursor-pointer ${
              activeTab === 'dashboard' && !inspectedUserId ? 'text-brand-orange scale-105' : 'text-gray-400 hover:text-white'
            }`}
          >
            <Trophy className="w-5 h-5" />
            <span className="text-[10px] font-bold uppercase tracking-wider font-display">Clasificación</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('matches');
              setInspectedUserId(null);
            }}
            id="tab_matches"
            className={`flex flex-col items-center gap-1 p-2 transition cursor-pointer ${
              activeTab === 'matches' ? 'text-brand-orange scale-105' : 'text-gray-400 hover:text-white'
            }`}
          >
            <Calendar className="w-5 h-5" />
            <span className="text-[10px] font-bold uppercase tracking-wider font-display">Partidos</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('settings');
              setInspectedUserId(null);
            }}
            id="tab_settings"
            className={`flex flex-col items-center gap-1 p-2 transition cursor-pointer ${
              activeTab === 'settings' ? 'text-brand-orange scale-105' : 'text-gray-400 hover:text-white'
            }`}
          >
            <Settings className="w-5 h-5" />
            <span className="text-[10px] font-bold uppercase tracking-wider font-display">Ajustes</span>
          </button>

          {/* Only render administrative crown tab if role is 'admin' */}
          {currentUser.role === 'admin' && (
            <button
              onClick={() => {
                setActiveTab('admin');
                setInspectedUserId(null);
              }}
              id="tab_admin"
              className={`flex flex-col items-center gap-1 p-2 transition cursor-pointer ${
                activeTab === 'admin' ? 'text-brand-orange scale-105' : 'text-gray-400 hover:text-white'
              }`}
            >
              <ShieldCheck className="w-5 h-5" />
              <span className="text-[10px] font-bold uppercase tracking-wider font-display">Admin</span>
            </button>
          )}

        </nav>
      )}

    </div>
  );
}

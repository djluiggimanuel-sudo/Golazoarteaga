import { User, Match, Prediction, TournamentConfig, Announcement } from './types';

export const PREDEFINED_AVATARS = [
  { id: 'av_ball', name: 'Balón Clásico', emoji: '⚽' },
  { id: 'av_trophy', name: 'Copa de Oro', emoji: '🏆' },
  { id: 'av_referee', name: 'Árbitro', emoji: '🏁' },
  { id: 'av_cleats', name: 'Botín de Oro', emoji: '🥾' },
  { id: 'av_gloves', name: 'Arquero', emoji: '🧤' },
  { id: 'av_crown', name: 'Campeón', emoji: '👑' },
  { id: 'av_jersey_or', name: 'Naranja Mecánica', emoji: '🧡' },
  { id: 'av_jersey_bk', name: 'Guerrero Negro', emoji: '🖤' },
];

export const INITIAL_CONFIG: TournamentConfig = {
  nombreTorneo: 'Golazo Arteaga - Copa Mundial 2026',
  valorInscripcion: 30000, // COP $30,000
  bolsaTotal: 420000,     // COP $420,000 (14 participants * $30k)
  primerPuesto: 250000,   // COP $250,000
  segundoPuesto: 110000,  // COP $110,000
  tercerPuesto: 60000,    // COP $60,000
};

export const INITIAL_ANNOUNCEMENTS: Announcement[] = [
  {
    id: 'ann_1',
    titulo: '⚽ ¡Bienvenidos a la Polla Golazo Arteaga!',
    contenido: 'Ya está habilitada la polla más emocionante del mundial. Recuerda realizar tus predicciones al menos 30 minutos antes de cada encuentro. ¡Mucha suerte a todos los participantes!',
    fecha: '2026-06-25T10:00:00Z',
  },
  {
    id: 'ann_2',
    titulo: '💰 Verificación de Pagos e Inscripción',
    contenido: 'Para activar tu cuenta y poder ingresar al podio de premios, realiza el pago de la inscripción (COP $30,000) y contacta al administrador Oscar Arteaga. Las cuentas sin verificar no acumularán puntos oficiales.',
    fecha: '2026-06-26T12:30:00Z',
  },
];

export const INITIAL_USERS: User[] = [
  {
    id: 'usr_luiggi',
    nombre: 'LUIGGI MANUEL',
    email: 'djluiggimanuel@gmail.com',
    foto: 'av_crown',
    pin: 'LUIGGI01',
    role: 'admin',
    pago: true,
    totalPuntos: 48,
    totalPredicciones: 24,
    marcadoresExactos: 5,
  },
  {
    id: 'usr_jonathan',
    nombre: 'Jonathan Castillo',
    email: 'jonadav2312@gmail.com',
    foto: 'av_ball',
    pin: 'JONA02',
    role: 'admin',
    pago: true,
    totalPuntos: 54,
    totalPredicciones: 28,
    marcadoresExactos: 6,
  },
  {
    id: 'usr_eve',
    nombre: 'Eve',
    email: 'evelinda.2007@hotmail.com',
    foto: 'av_jersey_or',
    pin: 'EVE03',
    role: 'user',
    pago: true,
    totalPuntos: 48,
    totalPredicciones: 24,
    marcadoresExactos: 4,
  },
  {
    id: 'usr_jhoa',
    nombre: 'Jhoa Malte',
    email: 'jmalte@ensamblexl.co',
    foto: 'av_cleats',
    pin: 'JHOA04',
    role: 'user',
    pago: true,
    totalPuntos: 47,
    totalPredicciones: 23,
    marcadoresExactos: 6,
  },
  {
    id: 'usr_juan',
    nombre: 'Juan Pablo Delgado León',
    email: 'delgadoleonjuanpablo92@gmail.com',
    foto: 'av_jersey_bk',
    pin: 'JUAN05',
    role: 'user',
    pago: true,
    totalPuntos: 49,
    totalPredicciones: 24,
    marcadoresExactos: 4,
  },
  {
    id: 'usr_manuela',
    nombre: 'Manuela Godoy Ardila',
    email: 'manugoar0@gmail.com',
    foto: 'av_trophy',
    pin: 'MANU06',
    role: 'user',
    pago: true,
    totalPuntos: 41,
    totalPredicciones: 20,
    marcadoresExactos: 2,
  },
  {
    id: 'usr_keisy',
    nombre: 'Keisy Ospino',
    email: 'keisy.ospino23@gmail.com',
    foto: 'av_gloves',
    pin: 'KEISY07',
    role: 'user',
    pago: true,
    totalPuntos: 55,
    totalPredicciones: 27,
    marcadoresExactos: 7,
  },
  {
    id: 'usr_breitner',
    nombre: 'Breitner',
    email: 'bsotelo@arteaga-latam.com',
    foto: 'av_ball',
    pin: 'BREI08',
    role: 'user',
    pago: true,
    totalPuntos: 53,
    totalPredicciones: 26,
    marcadoresExactos: 7,
  },
  {
    id: 'usr_manuel',
    nombre: 'Manuel Peralta',
    email: 'mperalta@arteaga-latam.com',
    foto: 'av_jersey_bk',
    pin: 'MANUP09',
    role: 'user',
    pago: true,
    totalPuntos: 50,
    totalPredicciones: 25,
    marcadoresExactos: 6,
  },
  {
    id: 'usr_andres',
    nombre: 'Andres Giraldo',
    email: 'giraldoandres2615@gmail.com',
    foto: 'av_referee',
    pin: 'ANDRE10',
    role: 'user',
    pago: true,
    totalPuntos: 45,
    totalPredicciones: 22,
    marcadoresExactos: 6,
  },
  {
    id: 'usr_laura_a',
    nombre: 'Laura Arteaga',
    email: 'larteaga@ensamblexl.co',
    foto: 'av_jersey_or',
    pin: 'LAU01',
    role: 'user',
    pago: true,
    totalPuntos: 49,
    totalPredicciones: 24,
    marcadoresExactos: 6,
  },
  {
    id: 'usr_ximena',
    nombre: 'Ximena Ortiz',
    email: 'xortiz@arteaga-latam.com',
    foto: 'av_cleats',
    pin: 'XIME01',
    role: 'user',
    pago: true,
    totalPuntos: 46,
    totalPredicciones: 23,
    marcadoresExactos: 7,
  },
  {
    id: 'usr_laura_s',
    nombre: 'Laura Sandoval',
    email: 'lsandoval@arteaga-latam.com',
    foto: 'av_trophy',
    pin: 'LAUS02',
    role: 'user',
    pago: true,
    totalPuntos: 47,
    totalPredicciones: 23,
    marcadoresExactos: 6,
  },
  {
    id: 'usr_linda',
    nombre: 'Linda Pulido',
    email: 'lpulido@arteaga-latam.com',
    foto: 'av_crown',
    pin: 'LINDA01',
    role: 'user',
    pago: true,
    totalPuntos: 56,
    totalPredicciones: 28,
    marcadoresExactos: 8,
  },
];

export const INITIAL_MATCHES: Match[] = [];

export const INITIAL_PREDICTIONS: Prediction[] = [];

// Helper functions for scoring
export function calculatePredictionPoints(
  realLocal: number,
  realVisitante: number,
  predLocal: number,
  predVisitante: number
): { points: number; outcome: 'Marcador exacto' | 'Acertaste el ganador' | 'No acertaste' } {
  // 1. Exact Match
  if (realLocal === predLocal && realVisitante === predVisitante) {
    return { points: 3, outcome: 'Marcador exacto' };
  }

  // 2. Acertó ganador o empate
  const realDiff = realLocal - realVisitante;
  const predDiff = predLocal - predVisitante;

  const realWinner = realDiff > 0 ? 'local' : realDiff < 0 ? 'visitante' : 'empate';
  const predWinner = predDiff > 0 ? 'local' : predDiff < 0 ? 'visitante' : 'empate';

  if (realWinner === predWinner) {
    return { points: 1, outcome: 'Acertaste el ganador' };
  }

  // 3. No acertó nada
  return { points: 0, outcome: 'No acertaste' };
}

export interface User {
  id: string;
  nombre: string;
  email: string;
  foto: string; // Base64 image, predefined avatar identifier, or URL
  pin: string;  // Case-sensitive PIN chosen by the user
  role: 'admin' | 'user';
  pago: boolean; // Verification status managed by admin
  totalPuntos: number;
  totalPredicciones: number;
  marcadoresExactos: number;
  puntosBase?: number;
  marcadoresExactosBase?: number;
}

export interface Match {
  id: string;
  fechaHora: string; // ISO 8601 string, e.g., '2026-06-30T15:00:00Z'
  equipoLocal: string;
  equipoVisitante: string;
  imagenVs: string; // Combination of flags or emoji representation
  golesLocal: number | null;
  golesVisitante: number | null;
  estado: 'Próximo' | 'En curso' | 'Finalizado';
  cierreAutomatico: boolean; // True when less than 30 mins remain before match
}

export interface Prediction {
  id: string;
  usuarioId: string;
  partidoId: string;
  golesLocalPredichos: number;
  golesVisitantePredichos: number;
  fechaRegistro: string;
  puntosObtenidos: number | null;
  resultado: 'Marcador exacto' | 'Acertaste el ganador' | 'No acertaste' | 'Pendiente';
}

export interface TournamentConfig {
  nombreTorneo: string;
  valorInscripcion: number;
  bolsaTotal: number;
  primerPuesto: number;
  segundoPuesto: number;
  tercerPuesto: number;
}

export interface Announcement {
  id: string;
  titulo: string;
  contenido: string;
  fecha: string;
}

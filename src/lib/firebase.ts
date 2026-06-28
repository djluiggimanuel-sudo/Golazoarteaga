import { User, Match, Prediction, TournamentConfig, Announcement } from '../types';
import { 
  INITIAL_USERS, 
  INITIAL_CONFIG, 
  INITIAL_ANNOUNCEMENTS,
  INITIAL_MATCHES,
  INITIAL_PREDICTIONS 
} from '../data';

// Since we are completely decoupled from Firebase, we set db and auth to null
export const db = null;
export const auth = null;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

/**
 * Check if the application is running in local-only / offline mode
 */
export function isLocalModeEnabled(): boolean {
  return localStorage.getItem('golazo_local_mode') === 'true';
}

/**
 * Enable or disable offline local mode and reload to apply the correct subscriptions
 */
export function setLocalModeEnabled(enabled: boolean) {
  localStorage.setItem('golazo_local_mode', String(enabled));
  window.location.reload();
}

/**
 * Initialize Local Storage fallbacks with initial data if they don't exist
 */
export function initializeLocalCache() {
  try {
    if (!localStorage.getItem('golazo_users')) {
      localStorage.setItem('golazo_users', JSON.stringify(INITIAL_USERS));
    }
    if (!localStorage.getItem('golazo_matches')) {
      localStorage.setItem('golazo_matches', JSON.stringify(INITIAL_MATCHES));
    }
    if (!localStorage.getItem('golazo_predictions')) {
      localStorage.setItem('golazo_predictions', JSON.stringify(INITIAL_PREDICTIONS));
    }
    if (!localStorage.getItem('golazo_config')) {
      localStorage.setItem('golazo_config', JSON.stringify(INITIAL_CONFIG));
    }
    if (!localStorage.getItem('golazo_announcements')) {
      localStorage.setItem('golazo_announcements', JSON.stringify(INITIAL_ANNOUNCEMENTS));
    }
  } catch (e) {
    console.error('Error initializing local cache:', e);
  }
}

// Call local cache initialization immediately on load
initializeLocalCache();

// Subscription listeners sets to sync state changes across the application instantly
const userCallbacks = new Set<(users: User[]) => void>();
const matchCallbacks = new Set<(matches: Match[]) => void>();
const predictionCallbacks = new Set<(predictions: Prediction[]) => void>();
const configCallbacks = new Set<(config: TournamentConfig) => void>();
const announcementCallbacks = new Set<(announcements: Announcement[]) => void>();

function notifyUsers() {
  try {
    const users = JSON.parse(localStorage.getItem('golazo_users') || '[]');
    userCallbacks.forEach(cb => {
      try { cb(users); } catch (e) { console.error(e); }
    });
  } catch (e) {
    console.error('notifyUsers error:', e);
  }
}

function notifyMatches() {
  try {
    const matches = JSON.parse(localStorage.getItem('golazo_matches') || '[]');
    matches.sort((a: Match, b: Match) => new Date(a.fechaHora).getTime() - new Date(b.fechaHora).getTime());
    matchCallbacks.forEach(cb => {
      try { cb(matches); } catch (e) { console.error(e); }
    });
  } catch (e) {
    console.error('notifyMatches error:', e);
  }
}

function notifyPredictions() {
  try {
    const predictions = JSON.parse(localStorage.getItem('golazo_predictions') || '[]');
    predictionCallbacks.forEach(cb => {
      try { cb(predictions); } catch (e) { console.error(e); }
    });
  } catch (e) {
    console.error('notifyPredictions error:', e);
  }
}

function notifyConfig() {
  try {
    const config = JSON.parse(localStorage.getItem('golazo_config') || '{}');
    configCallbacks.forEach(cb => {
      try { cb(config); } catch (e) { console.error(e); }
    });
  } catch (e) {
    console.error('notifyConfig error:', e);
  }
}

function notifyAnnouncements() {
  try {
    const announcements = JSON.parse(localStorage.getItem('golazo_announcements') || '[]');
    announcements.sort((a: Announcement, b: Announcement) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
    announcementCallbacks.forEach(cb => {
      try { cb(announcements); } catch (e) { console.error(e); }
    });
  } catch (e) {
    console.error('notifyAnnouncements error:', e);
  }
}

/**
 * Seed database stub (handled on server boot, no action needed on client)
 */
export async function seedDatabaseIfNeeded() {
  // Database seed is automatically completed on the server with db.json data.
}

/**
 * Subscribes to real-time updates for Users using poll-and-sync mechanisms.
 */
export function subscribeUsers(callback: (users: User[]) => void, onError?: (error: any) => void) {
  userCallbacks.add(callback);
  
  // Immediately provide current cached data for instantaneous load
  try {
    const cached = JSON.parse(localStorage.getItem('golazo_users') || '[]');
    callback(cached);
  } catch (_) {}

  if (isLocalModeEnabled()) {
    return () => {
      userCallbacks.delete(callback);
    };
  }

  // Fetch function
  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/users');
      if (!res.ok) throw new Error('Error al obtener usuarios del servidor');
      const data = await res.json();
      localStorage.setItem('golazo_users', JSON.stringify(data));
      callback(data);
    } catch (err) {
      console.warn("Backend poll failed (falling back to cache):", err);
      onError?.(err);
    }
  };

  // Poll immediately and then set interval
  fetchUsers();
  const intervalId = setInterval(fetchUsers, 5000);

  return () => {
    userCallbacks.delete(callback);
    clearInterval(intervalId);
  };
}

/**
 * Subscribes to real-time updates for Matches.
 */
export function subscribeMatches(callback: (matches: Match[]) => void, onError?: (error: any) => void) {
  matchCallbacks.add(callback);
  
  // Immediately provide current cached data for instantaneous load
  try {
    const cached = JSON.parse(localStorage.getItem('golazo_matches') || '[]');
    cached.sort((a: Match, b: Match) => new Date(a.fechaHora).getTime() - new Date(b.fechaHora).getTime());
    callback(cached);
  } catch (_) {}

  if (isLocalModeEnabled()) {
    return () => {
      matchCallbacks.delete(callback);
    };
  }

  // Fetch function
  const fetchMatches = async () => {
    try {
      const res = await fetch('/api/matches');
      if (!res.ok) throw new Error('Error al obtener partidos del servidor');
      const data = await res.json();
      localStorage.setItem('golazo_matches', JSON.stringify(data));
      
      const sorted = [...data].sort((a: Match, b: Match) => new Date(a.fechaHora).getTime() - new Date(b.fechaHora).getTime());
      callback(sorted);
    } catch (err) {
      console.warn("Backend poll failed (falling back to cache):", err);
      onError?.(err);
    }
  };

  // Poll immediately and then set interval
  fetchMatches();
  const intervalId = setInterval(fetchMatches, 5000);

  return () => {
    matchCallbacks.delete(callback);
    clearInterval(intervalId);
  };
}

/**
 * Subscribes to real-time updates for Predictions.
 */
export function subscribePredictions(callback: (predictions: Prediction[]) => void, onError?: (error: any) => void) {
  predictionCallbacks.add(callback);
  
  // Immediately provide current cached data for instantaneous load
  try {
    const cached = JSON.parse(localStorage.getItem('golazo_predictions') || '[]');
    callback(cached);
  } catch (_) {}

  if (isLocalModeEnabled()) {
    return () => {
      predictionCallbacks.delete(callback);
    };
  }

  // Fetch function
  const fetchPredictions = async () => {
    try {
      const res = await fetch('/api/predictions');
      if (!res.ok) throw new Error('Error al obtener predicciones del servidor');
      const data = await res.json();
      localStorage.setItem('golazo_predictions', JSON.stringify(data));
      callback(data);
    } catch (err) {
      console.warn("Backend poll failed (falling back to cache):", err);
      onError?.(err);
    }
  };

  // Poll immediately and then set interval
  fetchPredictions();
  const intervalId = setInterval(fetchPredictions, 5000);

  return () => {
    predictionCallbacks.delete(callback);
    clearInterval(intervalId);
  };
}

/**
 * Subscribes to real-time updates for Tournament Config.
 */
export function subscribeConfig(callback: (config: TournamentConfig) => void, onError?: (error: any) => void) {
  configCallbacks.add(callback);
  
  // Immediately provide current cached data for instantaneous load
  try {
    const cached = JSON.parse(localStorage.getItem('golazo_config') || '{}');
    if (Object.keys(cached).length > 0) {
      callback(cached as TournamentConfig);
    }
  } catch (_) {}

  if (isLocalModeEnabled()) {
    return () => {
      configCallbacks.delete(callback);
    };
  }

  // Fetch function
  const fetchConfig = async () => {
    try {
      const res = await fetch('/api/config');
      if (!res.ok) throw new Error('Error al obtener la configuración del servidor');
      const data = await res.json();
      localStorage.setItem('golazo_config', JSON.stringify(data));
      callback(data);
    } catch (err) {
      console.warn("Backend poll failed (falling back to cache):", err);
      onError?.(err);
    }
  };

  // Poll immediately and then set interval
  fetchConfig();
  const intervalId = setInterval(fetchConfig, 10000); // Config changes rarely, 10s poll is plenty

  return () => {
    configCallbacks.delete(callback);
    clearInterval(intervalId);
  };
}

/**
 * Subscribes to real-time updates for Announcements.
 */
export function subscribeAnnouncements(callback: (announcements: Announcement[]) => void, onError?: (error: any) => void) {
  announcementCallbacks.add(callback);
  
  // Immediately provide current cached data for instantaneous load
  try {
    const cached = JSON.parse(localStorage.getItem('golazo_announcements') || '[]');
    cached.sort((a: Announcement, b: Announcement) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
    callback(cached);
  } catch (_) {}

  if (isLocalModeEnabled()) {
    return () => {
      announcementCallbacks.delete(callback);
    };
  }

  // Fetch function
  const fetchAnnouncements = async () => {
    try {
      const res = await fetch('/api/announcements');
      if (!res.ok) throw new Error('Error al obtener anuncios del servidor');
      const data = await res.json();
      localStorage.setItem('golazo_announcements', JSON.stringify(data));
      
      const sorted = [...data].sort((a: Announcement, b: Announcement) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
      callback(sorted);
    } catch (err) {
      console.warn("Backend poll failed (falling back to cache):", err);
      onError?.(err);
    }
  };

  // Poll immediately and then set interval
  fetchAnnouncements();
  const intervalId = setInterval(fetchAnnouncements, 8000);

  return () => {
    announcementCallbacks.delete(callback);
    clearInterval(intervalId);
  };
}

/**
 * Save / Update single User.
 */
export async function saveUser(user: User) {
  // 1. Update localStorage instantly (optimistic)
  try {
    const users = JSON.parse(localStorage.getItem('golazo_users') || '[]');
    const index = users.findIndex((u: User) => u.id === user.id);
    if (index > -1) {
      users[index] = user;
    } else {
      users.push(user);
    }
    localStorage.setItem('golazo_users', JSON.stringify(users));
    notifyUsers();
  } catch (e) {
    console.error("Local saveUser error:", e);
  }

  if (isLocalModeEnabled()) return;

  // 2. Persist to API backend
  try {
    await fetch('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(user)
    });
  } catch (error) {
    console.warn("API saveUser failed. Stored locally.", error);
  }
}

/**
 * Save / Update single Match.
 */
export async function saveMatch(match: Match) {
  // 1. Update localStorage instantly (optimistic)
  try {
    const matches = JSON.parse(localStorage.getItem('golazo_matches') || '[]');
    const index = matches.findIndex((m: Match) => m.id === match.id);
    if (index > -1) {
      matches[index] = match;
    } else {
      matches.push(match);
    }
    localStorage.setItem('golazo_matches', JSON.stringify(matches));
    notifyMatches();
  } catch (e) {
    console.error("Local saveMatch error:", e);
  }

  if (isLocalModeEnabled()) return;

  // 2. Persist to API backend
  try {
    await fetch('/api/matches', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(match)
    });
  } catch (error) {
    console.warn("API saveMatch failed. Stored locally.", error);
  }
}

/**
 * Save / Update single Prediction.
 */
export async function savePrediction(prediction: Prediction) {
  // 1. Update localStorage instantly (optimistic)
  try {
    const predictions = JSON.parse(localStorage.getItem('golazo_predictions') || '[]');
    const index = predictions.findIndex((p: Prediction) => p.id === prediction.id);
    if (index > -1) {
      predictions[index] = prediction;
    } else {
      predictions.push(prediction);
    }
    localStorage.setItem('golazo_predictions', JSON.stringify(predictions));
    notifyPredictions();
  } catch (e) {
    console.error("Local savePrediction error:", e);
  }

  if (isLocalModeEnabled()) return;

  // 2. Persist to API backend
  try {
    await fetch('/api/predictions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(prediction)
    });
  } catch (error) {
    console.warn("API savePrediction failed. Stored locally.", error);
  }
}

/**
 * Save / Update global Tournament Config.
 */
export async function saveConfig(config: TournamentConfig) {
  // 1. Update localStorage instantly (optimistic)
  try {
    localStorage.setItem('golazo_config', JSON.stringify(config));
    notifyConfig();
  } catch (e) {
    console.error("Local saveConfig error:", e);
  }

  if (isLocalModeEnabled()) return;

  // 2. Persist to API backend
  try {
    await fetch('/api/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config)
    });
  } catch (error) {
    console.warn("API saveConfig failed. Stored locally.", error);
  }
}

/**
 * Save / Update single Announcement.
 */
export async function saveAnnouncement(announcement: Announcement) {
  // 1. Update localStorage instantly (optimistic)
  try {
    const announcements = JSON.parse(localStorage.getItem('golazo_announcements') || '[]');
    const index = announcements.findIndex((a: Announcement) => a.id === announcement.id);
    if (index > -1) {
      announcements[index] = announcement;
    } else {
      announcements.push(announcement);
    }
    localStorage.setItem('golazo_announcements', JSON.stringify(announcements));
    notifyAnnouncements();
  } catch (e) {
    console.error("Local saveAnnouncement error:", e);
  }

  if (isLocalModeEnabled()) return;

  // 2. Persist to API backend
  try {
    await fetch('/api/announcements', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(announcement)
    });
  } catch (error) {
    console.warn("API saveAnnouncement failed. Stored locally.", error);
  }
}

/**
 * Delete a match.
 */
export async function deleteMatch(matchId: string) {
  // 1. Update localStorage instantly (optimistic)
  try {
    const matches = JSON.parse(localStorage.getItem('golazo_matches') || '[]');
    const filtered = matches.filter((m: Match) => m.id !== matchId);
    localStorage.setItem('golazo_matches', JSON.stringify(filtered));
    notifyMatches();
  } catch (e) {
    console.error("Local deleteMatch error:", e);
  }

  if (isLocalModeEnabled()) return;

  // 2. Persist to API backend
  try {
    await fetch(`/api/matches/${matchId}`, {
      method: 'DELETE'
    });
  } catch (error) {
    console.warn("API deleteMatch failed. Updated locally.", error);
  }
}

/**
 * Delete a prediction.
 */
export async function deletePrediction(predictionId: string) {
  // 1. Update localStorage instantly (optimistic)
  try {
    const predictions = JSON.parse(localStorage.getItem('golazo_predictions') || '[]');
    const filtered = predictions.filter((p: Prediction) => p.id !== predictionId);
    localStorage.setItem('golazo_predictions', JSON.stringify(filtered));
    notifyPredictions();
  } catch (e) {
    console.error("Local deletePrediction error:", e);
  }

  if (isLocalModeEnabled()) return;

  // 2. Persist to API backend
  try {
    await fetch(`/api/predictions/${predictionId}`, {
      method: 'DELETE'
    });
  } catch (error) {
    console.warn("API deletePrediction failed. Updated locally.", error);
  }
}

/**
 * Export all database state to a JSON string.
 */
export function exportDatabaseState(): string {
  const state = {
    users: JSON.parse(localStorage.getItem('golazo_users') || '[]'),
    matches: JSON.parse(localStorage.getItem('golazo_matches') || '[]'),
    predictions: JSON.parse(localStorage.getItem('golazo_predictions') || '[]'),
    config: JSON.parse(localStorage.getItem('golazo_config') || '{}'),
    announcements: JSON.parse(localStorage.getItem('golazo_announcements') || '[]')
  };
  return JSON.stringify(state, null, 2);
}

/**
 * Import database state from a JSON object and update local storage/notify components.
 */
export async function importDatabaseState(jsonData: any): Promise<void> {
  if (!jsonData || typeof jsonData !== 'object') {
    throw new Error('Formato JSON inválido.');
  }

  try {
    // 1. Save locally instantly
    if (jsonData.users && Array.isArray(jsonData.users)) {
      localStorage.setItem('golazo_users', JSON.stringify(jsonData.users));
      notifyUsers();
    }
    if (jsonData.matches && Array.isArray(jsonData.matches)) {
      localStorage.setItem('golazo_matches', JSON.stringify(jsonData.matches));
      notifyMatches();
    }
    if (jsonData.predictions && Array.isArray(jsonData.predictions)) {
      localStorage.setItem('golazo_predictions', JSON.stringify(jsonData.predictions));
      notifyPredictions();
    }
    if (jsonData.config && typeof jsonData.config === 'object') {
      localStorage.setItem('golazo_config', JSON.stringify(jsonData.config));
      notifyConfig();
    }
    if (jsonData.announcements && Array.isArray(jsonData.announcements)) {
      localStorage.setItem('golazo_announcements', JSON.stringify(jsonData.announcements));
      notifyAnnouncements();
    }

    // 2. Sync to Express server backend if not local mode
    if (!isLocalModeEnabled()) {
      await fetch('/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(jsonData)
      });
    }
  } catch (error) {
    console.error('Error in importDatabaseState:', error);
    throw error;
  }
}

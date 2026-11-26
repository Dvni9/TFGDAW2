const API_BASE = (import.meta.env.VITE_API_BASE || '/api').replace(/\/+$/, '');

let staleListener = null;

export function setCacheStateListener(fn) {
  staleListener = fn;
}

function getAuthHeader() {
  const token = localStorage.getItem('pitwall_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request(endpoint, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...getAuthHeader(),
    ...(options.headers || {})
  };

  const res = await fetch(`${API_BASE}${endpoint}`, {
    credentials: 'include',
    ...options,
    headers
  });

  const data = await res.json().catch(() => ({}));

  if (data?.meta && staleListener) {
    staleListener(Boolean(data.meta.stale), data.meta.updatedAt || null);
  }

  if (!res.ok) {
    const detail = Array.isArray(data.details) && data.details.length > 0
      ? ` (${data.details.map((d) => d.message).join(', ')})`
      : '';
    throw new Error((data.error || `Error HTTP ${res.status}`) + detail);
  }

  return data;
}

async function downloadFile(endpoint, filename) {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    credentials: 'include',
    headers: getAuthHeader()
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || `No se pudo exportar (${res.status})`);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export const api = {
  getHealth: () => request('/health'),

  // Autenticacion y perfil
  login: (email, password) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  register: (nombre, email, password) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify({ nombre, email, password }) }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  getProfile: () => request('/auth/profile'),
  updateProfile: (payload) =>
    request('/auth/profile', { method: 'PATCH', body: JSON.stringify(payload) }),
  changePassword: (payload) =>
    request('/auth/password', { method: 'PUT', body: JSON.stringify(payload) }),

  // Jolpica-F1
  getDriverStandings: (season) => request(`/f1/standings/drivers?season=${season}`),
  getConstructorStandings: (season) => request(`/f1/standings/constructors?season=${season}`),
  getCalendar: (season) => request(`/f1/calendar?season=${season}`),
  getProgression: (season) => request(`/f1/progression?season=${season}`),
  getRaceResults: (season, round = 'last') => request(`/f1/results/${season}/${round}`),
  getQualifyingResults: (season, round) => request(`/f1/qualifying/${season}/${round}`),

  // OpenF1 Telemetria
  getSessions: (year, sessionName = '') => {
    const query = new URLSearchParams({ year: String(year) });
    if (sessionName) query.set('sessionName', sessionName);
    return request(`/telemetry/sessions?${query.toString()}`);
  },
  getSessionDrivers: (sessionKey) => request(`/telemetry/sessions/${sessionKey}/drivers`),
  getHeadToHead: (sessionKey, driver1, driver2) =>
    request(`/telemetry/sessions/${sessionKey}/h2h?driver1=${driver1}&driver2=${driver2}`),
  exportHeadToHead: (sessionKey, driver1, driver2, format) =>
    downloadFile(
      `/telemetry/sessions/${sessionKey}/h2h/export?driver1=${driver1}&driver2=${driver2}&format=${format}`,
      `pitwall_h2h_${sessionKey}_${driver1}_${driver2}.${format}`
    ),
  getStints: (sessionKey, driverNumber) =>
    request(`/telemetry/sessions/${sessionKey}/stints${driverNumber ? `?driver=${driverNumber}` : ''}`),
  getPits: (sessionKey, driverNumber) =>
    request(`/telemetry/sessions/${sessionKey}/pits${driverNumber ? `?driver=${driverNumber}` : ''}`),
  getWeather: (sessionKey) => request(`/telemetry/sessions/${sessionKey}/weather`),
  getRaceControl: (sessionKey) => request(`/telemetry/sessions/${sessionKey}/race-control`),

  // Mi Paddock
  getFavorites: () => request('/paddock/favorites'),
  toggleFavoriteDriver: (driverId) =>
    request('/paddock/favorites/driver', { method: 'POST', body: JSON.stringify({ driverId }) }),
  reorderFavoriteDrivers: (driverIds) =>
    request('/paddock/favorites/drivers/reorder', { method: 'PUT', body: JSON.stringify({ driverIds }) }),
  toggleFavoriteConstructor: (constructorId) =>
    request('/paddock/favorites/constructor', { method: 'POST', body: JSON.stringify({ constructorId }) }),

  // Comparativas guardadas
  getSavedComparisons: () => request('/comparisons'),
  saveComparison: (payload) =>
    request('/comparisons', { method: 'POST', body: JSON.stringify(payload) }),
  updateComparison: (id, payload) =>
    request(`/comparisons/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteComparison: (id) =>
    request(`/comparisons/${id}`, { method: 'DELETE' }),

  // Porra
  getLeaderboard: () => request('/predictions/leaderboard'),
  getMyPredictionHistory: () => request('/predictions/my-history'),
  getUserPrediction: (temporada, round) => request(`/predictions/user/${temporada}/${round}`),
  savePrediction: (payload) =>
    request('/predictions', { method: 'POST', body: JSON.stringify(payload) }),

  // Administracion RBAC
  getAdminUsers: () => request('/admin/users'),
  changeUserRole: (id, rol) =>
    request(`/admin/users/${id}/role`, { method: 'PATCH', body: JSON.stringify({ rol }) }),
  changeUserStatus: (id, activo) =>
    request(`/admin/users/${id}/status`, { method: 'PATCH', body: JSON.stringify({ activo }) }),
  evaluatePorra: (temporada, gpRound) =>
    request('/admin/porra/evaluate', { method: 'POST', body: JSON.stringify({ temporada, gpRound }) }),
  getSystemStatus: () => request('/admin/system/status'),
  purgeCache: (prefix = '') =>
    request(`/admin/cache?prefix=${encodeURIComponent(prefix)}`, { method: 'DELETE' }),
  getAuditLogs: ({ page = 1, limit = 20, action = '' } = {}) => {
    const query = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (action) query.set('action', action);
    return request(`/admin/audit-logs?${query.toString()}`);
  }
};

const BASE = import.meta.env.VITE_API_URL || '/api';
const TOKEN_KEY = 'huntzone.token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export async function api(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = tokenStore.get();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Cannot reach the HUNTZONE server. Check your connection.', 0);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && auth) tokenStore.clear();
    throw new ApiError(data.error || `Request failed (${res.status})`, res.status, data.details);
  }
  return data;
}

export const authApi = {
  register: (payload) => api('/auth/register', { method: 'POST', body: payload, auth: false }),
  login: (payload) => api('/auth/login', { method: 'POST', body: payload, auth: false }),
  me: () => api('/auth/me'),
};

export const avatarApi = {
  list: () => api('/avatars', { auth: false }),
  select: (payload) => api('/avatars/selection', { method: 'PUT', body: payload }),
};

export const roomApi = {
  current: () => api('/rooms/current'),
  create: (payload) => api('/rooms', { method: 'POST', body: payload }),
  join: (code) => api('/rooms/join', { method: 'POST', body: { code } }),
  view: (code) => api(`/rooms/${code}`),
  leave: (code) => api(`/rooms/${code}/leave`, { method: 'POST' }),
  setReady: (code, ready) => api(`/rooms/${code}/ready`, { method: 'POST', body: { ready } }),
  start: (code) => api(`/rooms/${code}/start`, { method: 'POST' }),
  cancel: (code) => api(`/rooms/${code}/cancel`, { method: 'POST' }),
  removeMember: (code, userId) => api(`/rooms/${code}/members/${userId}`, { method: 'DELETE' }),
  updateSettings: (code, settings) => api(`/rooms/${code}/settings`, { method: 'PATCH', body: settings }),
  setArea: (code, area) => api(`/rooms/${code}/area`, { method: 'PATCH', body: area }),
};

export const matchApi = {
  mine: (limit = 20) => api(`/matches/mine?limit=${limit}`),
  get: (id) => api(`/matches/${id}`),
};

export const leaderboardApi = {
  list: (sort = 'wins') => api(`/leaderboard?sort=${sort}`),
};

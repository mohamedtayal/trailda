const API_BASE = import.meta.env.VITE_API_URL || '/api';

class ApiError extends Error {
  constructor(message, status, errors = []) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

async function request(endpoint, options = {}) {
  const config = {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    ...options
  };

  if (options.body && !(options.body instanceof FormData)) {
    config.body = JSON.stringify(options.body);
  } else if (options.body instanceof FormData) {
    delete config.headers['Content-Type'];
    config.body = options.body;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, config);
  const data = await response.json();

  if (!response.ok) {
    throw new ApiError(data.message || 'Request failed', response.status, data.errors);
  }

  return data;
}

export const api = {
  // Auth
  signup: (email, password) => request('/auth/signup', { method: 'POST', body: { email, password } }),
  login: (email, password) => request('/auth/login', { method: 'POST', body: { email, password } }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  me: () => request('/auth/me'),

  // Profile
  createProfile: (data) => request('/profile', { method: 'POST', body: data }),
  updateProfile: (data) => request('/profile', { method: 'PUT', body: data }),
  getMyProfile: () => request('/profile/me'),
  getProfile: (id) => request(`/profile/${id}`),

  // Photos
  getPhotos: () => request('/photos'),
  uploadPhoto: (file) => {
    const formData = new FormData();
    formData.append('photo', file);
    return request('/photos', { method: 'POST', body: formData });
  },
  deletePhoto: (id) => request(`/photos/${id}`, { method: 'DELETE' }),
  setPrimaryPhoto: (id) => request(`/photos/${id}/primary`, { method: 'PUT' }),

  // Discovery
  getDiscoveryFeed: (limit = 10, offset = 0) => request(`/discovery?limit=${limit}&offset=${offset}`),
  getProfileDetail: (id) => request(`/discovery/${id}`),

  // Likes
  likeUser: (id) => request(`/users/${id}/like`, { method: 'POST' }),
  passUser: (id) => request(`/users/${id}/pass`, { method: 'POST' }),
  getLikedMe: () => request('/users/liked-me'),

  // Matches
  getMatches: () => request('/matches'),
  getMatch: (id) => request(`/matches/${id}`),
  unmatch: (id) => request(`/matches/${id}`, { method: 'DELETE' }),

  // Messages
  getMessages: (matchId, before) => request(`/matches/${matchId}/messages${before ? `?before=${before}` : ''}`),
  sendMessage: (matchId, content) => request(`/matches/${matchId}/messages`, { method: 'POST', body: { content } }),
  markAsRead: (matchId) => request(`/matches/${matchId}/messages/read`, { method: 'PUT' }),

  // Safety
  blockUser: (id) => request(`/safety/block/${id}`, { method: 'POST' }),
  unblockUser: (id) => request(`/safety/block/${id}`, { method: 'DELETE' }),
  getBlockedUsers: () => request('/safety/blocked'),
  reportUser: (id, reason, description) => request(`/safety/report/${id}`, { method: 'POST', body: { reason, description } })
};

export { ApiError };

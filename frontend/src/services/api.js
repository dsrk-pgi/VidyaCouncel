const API_BASE = '/api';
const TOKEN_KEY = 'counselflow_token';

function getToken() {
  return sessionStorage.getItem(TOKEN_KEY);
}

function setToken(token) {
  if (token) sessionStorage.setItem(TOKEN_KEY, token);
  else sessionStorage.removeItem(TOKEN_KEY);
}

async function request(path, options = {}) {
  const headers = { ...options.headers };
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = headers['Content-Type'] || 'application/json';
  }

  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || 'Request failed');
    error.status = response.status;
    error.payload = data;
    throw error;
  }
  return data;
}

export const auth = {
  getToken,
  setToken,
  clearToken: () => setToken(null),
  adminLogin: (password) =>
    request('/auth/admin/login', { method: 'POST', body: JSON.stringify({ password }) }),
  candidateRegister: (body) =>
    request('/auth/candidate/register', { method: 'POST', body: JSON.stringify(body) }),
  candidateLogin: (body) =>
    request('/auth/candidate/login', { method: 'POST', body: JSON.stringify(body) }),
  getMe: () => request('/auth/me'),
};

export const api = {
  getCandidates: () => request('/candidates'),
  getCandidate: (id) => request(`/candidates/${id}`),
  getMyProfile: () => request('/candidates/me'),
  updateMyProfile: (body) =>
    request('/candidates/me', { method: 'PUT', body: JSON.stringify(body) }),
  submitApplication: () => request('/candidates/me/submit', { method: 'POST' }),
  uploadDocument: (type, file) => {
    const formData = new FormData();
    formData.append('type', type);
    formData.append('file', file);
    return request('/candidates/me/documents', { method: 'POST', body: formData });
  },
  uploadCnetDocument: (candidateId, type, file) => {
    const formData = new FormData();
    formData.append('type', type);
    formData.append('file', file);
    return request(`/candidates/${candidateId}/cnet-documents`, {
      method: 'POST',
      body: formData,
    });
  },
  verifyDocuments: (candidateId) =>
    request(`/candidates/${candidateId}/verify-documents`, { method: 'POST' }),
  confirmPhotoMatch: (candidateId) =>
    request(`/candidates/${candidateId}/confirm-photo-match`, { method: 'POST' }),
  downloadAdminDocument: (candidateId, docId) =>
    `${API_BASE}/candidates/${candidateId}/documents/${docId}/download`,
  updateCandidate: (id, body) =>
    request(`/candidates/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  validateCandidate: (id) => request(`/candidates/${id}/validate`, { method: 'POST' }),
  approveCandidate: (id, body = {}) =>
    request(`/candidates/${id}/approve`, { method: 'POST', body: JSON.stringify(body) }),
  rejectCandidate: (id, reason) =>
    request(`/candidates/${id}/reject`, { method: 'POST', body: JSON.stringify({ reason }) }),
  getSeatMatrix: () => request('/seat-matrix'),
  checkSeatAvailability: (mainCategory, subCategory) =>
    request(
      `/seat-matrix/availability?mainCategory=${mainCategory}&subCategory=${subCategory}`
    ),
  exportDailySummary: () => request('/exports/daily-summary', { method: 'POST' }),
  listExports: () => request('/exports/files'),
};

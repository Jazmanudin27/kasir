const API_BASE = '/api';
const TOKEN_KEY = 'kasir_haji_aah_token';

let unauthorizedHandler = null;

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith('/auth/login') && !path.startsWith('/auth/change-pin')) {
      clearToken();
      if (unauthorizedHandler) unauthorizedHandler();
    }
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data;
}

export const api = {
  login: (pin) => request('/auth/login', { method: 'POST', body: JSON.stringify({ pin }) }),
  checkAuth: () => request('/auth/me'),
  logout: () => request('/auth/logout', { method: 'POST' }),
  changePin: (old_pin, new_pin) =>
    request('/auth/change-pin', { method: 'POST', body: JSON.stringify({ old_pin, new_pin }) }),
  getSettings: () => request('/settings'),
  updateSettings: (payload) =>
    request('/settings', { method: 'PUT', body: JSON.stringify(payload) }),

  getProducts: () => request('/products'),
  createProduct: (payload) =>
    request('/products', { method: 'POST', body: JSON.stringify(payload) }),
  updateProduct: (id, payload) =>
    request(`/products/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteProduct: (id) =>
    request(`/products/${id}`, { method: 'DELETE' }),
  getNextOrderNo: () => request('/next-order-no'),
  getTransactions: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    ).toString();
    return request(`/transactions${qs ? `?${qs}` : ''}`);
  },
  deleteTransaction: (id) =>
    request(`/transactions/${id}`, { method: 'DELETE' }),
  getDashboard: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    ).toString();
    return request(`/dashboard${qs ? `?${qs}` : ''}`);
  },
  createTransaction: (payload) =>
    request('/transactions', { method: 'POST', body: JSON.stringify(payload) })
};

import axios from 'axios';
import { tokens } from './tokens.js';

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

export const client = axios.create({ baseURL });

// Attach the access token to every request.
client.interceptors.request.use((cfg) => {
  const token = tokens.access;
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

// Single-flight refresh: if several requests 401 at once, only one refresh runs.
let refreshing = null;

async function runRefresh() {
  const refreshToken = tokens.refresh;
  if (!refreshToken) throw new Error('No refresh token');
  const res = await axios.post(`${baseURL}/auth/refresh`, { refreshToken });
  tokens.set(res.data);
  return res.data.accessToken;
}

client.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;

    // Never try to refresh the refresh call itself.
    const isAuthEndpoint = original?.url?.includes('/auth/');

    if (status === 401 && !original._retry && !isAuthEndpoint) {
      original._retry = true;
      try {
        refreshing = refreshing || runRefresh();
        const newToken = await refreshing;
        refreshing = null;
        original.headers.Authorization = `Bearer ${newToken}`;
        return client(original);
      } catch (e) {
        refreshing = null;
        tokens.clear();
        // Let the app redirect to login.
        window.dispatchEvent(new Event('auth:logout'));
        return Promise.reject(e);
      }
    }
    return Promise.reject(error);
  }
);

// Normalizes the backend's structured error into a readable message.
export function apiErrorMessage(error, fallback = 'Something went wrong') {
  return error?.response?.data?.error?.message || error?.message || fallback;
}

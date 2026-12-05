import axios from 'axios';
import { getToken, clearSession } from './auth';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001',
  headers: { 'Content-Type': 'application/json' },
  // Render's free tier sleeps and can take 30-60s to wake. The old 15s
  // timeout made the first request after idle fail even though it would
  // have succeeded a moment later.
  timeout: 60_000,
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;

  // The instance-wide JSON Content-Type above makes axios serialise a FormData
  // body to JSON (transformRequest), so multer never receives a file and the
  // upload fails with 400 "No file uploaded". Drop the header for FormData
  // bodies so the browser sets multipart/form-data with a boundary.
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    config.headers.delete('Content-Type');
  }

  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const config: any = error?.config;
    const status = error?.response?.status;
    const method = (config?.method ?? 'get').toLowerCase();

    // Retry safe (GET) requests once when the backend is cold-starting or
    // briefly unreachable. Never retry mutations — that could duplicate data.
    const retryable =
      method === 'get' &&
      (!error?.response || (status >= 500 && status < 600));

    if (config && retryable && (config.__retryCount ?? 0) < 1) {
      config.__retryCount = (config.__retryCount ?? 0) + 1;
      await new Promise((resolve) => setTimeout(resolve, 700));
      return api(config);
    }

    if (status === 401 && typeof window !== 'undefined') {
      const onLogin = window.location.pathname.startsWith('/login');
      if (!onLogin) {
        clearSession();
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  },
);
export function unwrap<T>(res: { data: { data: T } }): T {
  return res.data.data;
}

export function unwrapMessage(
  res: { data: { message?: string } },
  fallback = 'Done',
): string {
  return res.data?.message ?? fallback;
}
export function apiError(error: any, fallback = 'Something went wrong'): string {
  const msg = error?.response?.data?.message;
  if (Array.isArray(msg)) return msg[0];
  if (typeof msg === 'string') return msg;
  return fallback;
}

export default api;

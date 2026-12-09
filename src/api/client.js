import axios from 'axios';
import { env } from '../config/env';
import { sessionStore, receiptStore } from '../utils/storage';

const api = axios.create({ baseURL: env.apiBaseUrl, timeout: 20000 });
const CLOSED_OK = ['/customer/bill', '/customer/feedback'];
const PUBLIC = ['/customer/verify', '/customer/info'];

api.interceptors.request.use((config) => {
  const token = sessionStore.read()?.token || (CLOSED_OK.some((p) => config.url.includes(p)) ? receiptStore.read()?.token : null);
  if (token && !PUBLIC.some((p) => config.url.includes(p))) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// The host closed the session, or the token expired: the app shows a friendly "session ended" screen.
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const url = err.config?.url || '';
    if (err.response?.status === 401 && !PUBLIC.some((p) => url.includes(p)) && sessionStore.read()) {
      window.dispatchEvent(new CustomEvent('dine:session-lost', { detail: { code: err.response.data?.code } }));
    }
    return Promise.reject(err);
  }
);

export default api;

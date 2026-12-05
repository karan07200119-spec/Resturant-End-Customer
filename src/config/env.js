const api = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

export const env = {
  apiBaseUrl: api,
  socketUrl: import.meta.env.VITE_SOCKET_URL || new URL(api).origin,
};

export const unwrap = (res) => res.data?.data ?? res.data;

export const apiError = (err, fallback = 'Something went wrong. Please try again.') => {
  const data = err?.response?.data;
  if (err?.response?.status === 429) return data?.message || 'Too many attempts. Please wait a moment or ask the staff for help.';
  if (data?.message) return err.response.status >= 500 && data.requestId ? `${data.message} (Ref: ${data.requestId.slice(0, 8)})` : data.message;
  if (err?.code === 'ECONNABORTED') return 'This is taking too long. Check your connection and try again.';
  return err?.request ? 'No internet connection. Please check your network.' : fallback;
};

export const formatCurrency = (n = 0) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(n || 0);

export const firstName = (n = '') => n.trim().split(/\s+/)[0] || '';

export const humanize = (s = '') => s.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export const formatTime = (d) => (d ? new Date(d).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '');

export const gstOn = (subtotal, rate) => Math.round(((subtotal || 0) * (rate || 0)) / 100);

export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

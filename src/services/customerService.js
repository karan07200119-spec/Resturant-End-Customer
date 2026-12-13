import api from '../api/client';
import { unwrap } from '../utils/apiResponse';

export const getInfo = async (slug, code) => unwrap(await api.get('/customer/info', { params: { slug, code } }));
export const verifyVisit = async (payload) => unwrap(await api.post('/customer/verify', payload));
export const getMenu = async () => unwrap(await api.get('/customer/menu'));
export const getOrders = async () => unwrap(await api.get('/customer/orders'));
export const placeOrder = async (items, orderType = 'dine_in') => unwrap(await api.post('/customer/orders', { items, orderType }));
export const sendRequest = async (type) => unwrap(await api.post('/customer/requests', { type }));
export const getMyBill = async () => unwrap(await api.get('/customer/bill'));
export const startOnlinePay = async () => unwrap(await api.post('/customer/bill/pay'));
export const releaseBill = async () => unwrap(await api.post('/customer/bill/release'));
export const verifyOnlinePay = async (payload) => unwrap(await api.post('/customer/bill/verify', payload));
export const sendFeedback = async (payload) => unwrap(await api.post('/customer/feedback', payload));
export const escalate = async (payload) => unwrap(await api.post('/customer/escalate', payload));
export const getMyRequests = async () => unwrap(await api.get('/customer/requests'));
export const getOffers = async () => unwrap(await api.get('/customer/offers'));
export const applyPromo = async (code) => unwrap(await api.post('/customer/promo', { code }));
export const cancelOrder = async (id) => unwrap(await api.post(`/customer/orders/${id}/cancel`));
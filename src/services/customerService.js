import api from '../api/client';
import { unwrap } from '../utils/apiResponse';

export const getInfo = async (slug, code) => unwrap(await api.get('/customer/info', { params: { slug, code } }));
export const verifyVisit = async (payload) => unwrap(await api.post('/customer/verify', payload));
export const getMenu = async () => unwrap(await api.get('/customer/menu'));
export const getOrders = async () => unwrap(await api.get('/customer/orders'));
export const placeOrder = async (items) => unwrap(await api.post('/customer/orders', { items }));
export const sendRequest = async (type) => unwrap(await api.post('/customer/requests', { type }));
export const cancelOrder = async (id) => unwrap(await api.post(`/customer/orders/${id}/cancel`));
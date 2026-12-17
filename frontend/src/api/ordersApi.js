import { request } from './client';

export const ordersApi = {
  list: (params) => request('/orders', { params }),
  create: (order) => request('/orders', { method: 'POST', body: order }),
  updateStatus: (id, status) => request(`/orders/${id}`, { method: 'PATCH', body: { status } }),
};

export const authApi = {
  config: () => request('/auth/config'),
  login: (credentials) => request('/auth/login', { method: 'POST', body: credentials }),
};

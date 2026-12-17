import { describe, it, expect, vi, beforeEach } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';

vi.mock('../src/api/ordersApi', () => ({
  ordersApi: { list: vi.fn(), create: vi.fn(), updateStatus: vi.fn() },
  authApi: {},
}));

import { ordersApi } from '../src/api/ordersApi';
import { useOrdersStore, actionsForStatus } from '../src/stores/orders';

const order = { id: 1, orderId: 'PO-0001', productName: 'Pump', quantity: 5, status: 'Pending', dueDate: '2026-12-30' };
const page = (data) => ({ data, meta: { total: data.length, page: 1, pageSize: 10, totalPages: 1, summary: { Pending: data.length, 'In Progress': 0, Completed: 0 } } });

describe('orders store', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.resetAllMocks();
  });

  it('loads orders and meta from the API', async () => {
    ordersApi.list.mockResolvedValue(page([order]));
    const store = useOrdersStore();
    await store.fetchOrders(1);
    expect(store.orders).toEqual([order]);
    expect(store.meta.total).toBe(1);
    expect(store.loading).toBe(false);
  });

  it('sends the due-date range filter and resets to page 1', async () => {
    ordersApi.list.mockResolvedValue(page([order]));
    const store = useOrdersStore();
    await store.setFilter({ dueFrom: '2026-12-01', dueTo: '2026-12-31' });
    expect(ordersApi.list).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1, dueFrom: '2026-12-01', dueTo: '2026-12-31' }),
    );
  });

  it('captures API failures as a user-facing error', async () => {
    ordersApi.list.mockRejectedValue(new Error('Cannot reach the server'));
    const store = useOrdersStore();
    await store.fetchOrders(1);
    expect(store.error).toBe('Cannot reach the server');
  });

  it('updates status then refreshes the list', async () => {
    ordersApi.list.mockResolvedValue(page([{ ...order, status: 'In Progress' }]));
    ordersApi.updateStatus.mockResolvedValue({ ...order, status: 'In Progress' });
    const store = useOrdersStore();
    store.orders = [order];
    await store.changeStatus(order, 'In Progress');
    expect(ordersApi.updateStatus).toHaveBeenCalledWith(1, 'In Progress');
    expect(store.orders[0].status).toBe('In Progress');
    expect(store.updatingIds).toEqual([]);
  });

  it('exposes the status workflow actions', () => {
    expect(actionsForStatus('Pending').map((a) => a.status)).toEqual(['In Progress']);
    expect(actionsForStatus('Completed')).toEqual([]);
  });
});

import { defineStore } from 'pinia';
import { ordersApi } from '../api/ordersApi';

const NEXT_ACTIONS = {
  Pending: [{ status: 'In Progress', label: 'Start' }],
  'In Progress': [
    { status: 'Pending', label: 'Back to Pending' },
    { status: 'Completed', label: 'Complete' },
  ],
  Completed: [],
};

export const actionsForStatus = (status) => NEXT_ACTIONS[status] ?? [];

export const useOrdersStore = defineStore('orders', {
  state: () => ({
    orders: [],
    meta: { total: 0, page: 1, pageSize: 10, totalPages: 1, summary: { Pending: 0, 'In Progress': 0, Completed: 0 } },
    filters: { status: '', dueFrom: '', dueTo: '', sortBy: 'dueDate', direction: 'asc' },
    loading: false,
    error: null,
    updatingIds: [],
  }),
  getters: {
    isUpdating: (state) => (id) => state.updatingIds.includes(id),
    isEmpty: (state) => !state.loading && state.orders.length === 0,
  },
  actions: {
    async fetchOrders(page = this.meta.page) {
      this.loading = true;
      this.error = null;
      try {
        const { data, meta } = await ordersApi.list({
          page,
          pageSize: this.meta.pageSize,
          status: this.filters.status,
          dueFrom: this.filters.dueFrom,
          dueTo: this.filters.dueTo,
          sortBy: this.filters.sortBy,
          direction: this.filters.direction,
        });
        this.orders = data;
        this.meta = meta;
      } catch (err) {
        this.error = err.message;
      } finally {
        this.loading = false;
      }
    },

    setFilter(patch) {
      this.filters = { ...this.filters, ...patch };
      return this.fetchOrders(1);
    },

    /** Throws ApiError so the form can render field-level validation messages. */
    async createOrder(payload) {
      await ordersApi.create(payload);
      await this.fetchOrders(1);
    },

    async changeStatus(order, status) {
      this.updatingIds.push(order.id);
      try {
        const updated = await ordersApi.updateStatus(order.id, status);
        const index = this.orders.findIndex((o) => o.id === updated.id);
        if (index !== -1) this.orders.splice(index, 1, updated);
        await this.fetchOrders();
      } finally {
        this.updatingIds = this.updatingIds.filter((id) => id !== order.id);
      }
    },
  },
});

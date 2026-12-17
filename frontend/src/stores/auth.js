import { defineStore } from 'pinia';
import { authApi } from '../api/ordersApi';
import { tokenStorage, setUnauthorizedHandler } from '../api/client';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    authEnabled: true,
    token: tokenStorage.get(),
    ready: false,
  }),
  getters: {
    isAuthenticated: (state) => !state.authEnabled || Boolean(state.token),
  },
  actions: {
    async init() {
      setUnauthorizedHandler(() => this.logout());
      try {
        const { authEnabled } = await authApi.config();
        this.authEnabled = authEnabled;
      } finally {
        this.ready = true;
      }
    },
    async login(credentials) {
      const { token } = await authApi.login(credentials);
      tokenStorage.set(token);
      this.token = token;
    },
    logout() {
      tokenStorage.clear();
      this.token = null;
    },
  },
});

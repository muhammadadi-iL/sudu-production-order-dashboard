<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { useAuthStore } from './stores/auth';
import { useOrdersStore } from './stores/orders';
import LoginForm from './components/LoginForm.vue';
import OrderForm from './components/OrderForm.vue';
import OrderTable from './components/OrderTable.vue';
import SummaryCards from './components/SummaryCards.vue';

const auth = useAuthStore();
const orders = useOrdersStore();
const notice = ref('');

onMounted(async () => {
  await auth.init().catch(() => {});
});

watch(
  () => auth.isAuthenticated && auth.ready,
  (ready) => ready && orders.fetchOrders(1),
  { immediate: true },
);

const sortValue = computed({
  get: () => `${orders.filters.sortBy}:${orders.filters.direction}`,
  set: (value) => {
    const [sortBy, direction] = value.split(':');
    orders.setFilter({ sortBy, direction });
  },
});

async function createOrder(payload, { resolve, reject }) {
  try {
    await orders.createOrder(payload);
    notice.value = `Order for "${payload.productName}" created.`;
    resolve();
  } catch (err) {
    reject(err);
  }
}

async function changeStatus(order, status) {
  try {
    await orders.changeStatus(order, status);
    notice.value = `${order.orderId} is now ${status}.`;
  } catch (err) {
    notice.value = '';
    orders.error = err.message;
  }
}
</script>

<template>
  <a class="skip-link" href="#main">Skip to content</a>

  <template v-if="!auth.ready">
    <p class="center muted" role="status">Loading...</p>
  </template>

  <LoginForm v-else-if="!auth.isAuthenticated" />

  <template v-else>
    <header class="topbar">
      <div>
        <p class="eyebrow">SuDu AI ERP</p>
        <h1>Production Order Dashboard</h1>
      </div>
      <button v-if="auth.authEnabled" type="button" class="btn" @click="auth.logout()">Sign out</button>
    </header>

    <main id="main" class="layout">
      <div class="sr-live visually-hidden" role="status" aria-live="polite">{{ notice }}</div>

      <aside>
        <OrderForm @submit="createOrder" />
      </aside>

      <section aria-labelledby="orders-heading" class="card">
        <div class="toolbar">
          <h2 id="orders-heading">Orders <span class="muted">({{ orders.meta.total }})</span></h2>
          <div class="toolbar__controls">
            <label for="sort">Sort by</label>
            <select id="sort" v-model="sortValue">
              <option value="dueDate:asc">Due date (soonest)</option>
              <option value="dueDate:desc">Due date (latest)</option>
              <option value="quantity:desc">Quantity (high to low)</option>
              <option value="id:desc">Newest first</option>
            </select>
          </div>
        </div>

        <SummaryCards
          :summary="orders.meta.summary"
          :active-status="orders.filters.status"
          @select="(status) => orders.setFilter({ status })"
        />

        <p v-if="orders.error" class="banner banner--error" role="alert">
          {{ orders.error }}
          <button type="button" class="btn btn--small" @click="orders.fetchOrders()">Retry</button>
        </p>
        <p v-else-if="orders.loading && !orders.orders.length" class="muted" role="status">Loading orders...</p>
        <p v-else-if="orders.isEmpty" class="muted" role="status">No production orders found.</p>

        <OrderTable
          v-if="orders.orders.length"
          :orders="orders.orders"
          :loading="orders.loading"
          :is-updating="orders.isUpdating"
          @change-status="changeStatus"
        />

        <nav v-if="orders.meta.totalPages > 1" class="pager" aria-label="Orders pagination">
          <button type="button" class="btn btn--small" :disabled="orders.meta.page <= 1" @click="orders.fetchOrders(orders.meta.page - 1)">
            Previous
          </button>
          <span aria-current="page">Page {{ orders.meta.page }} of {{ orders.meta.totalPages }}</span>
          <button
            type="button"
            class="btn btn--small"
            :disabled="orders.meta.page >= orders.meta.totalPages"
            @click="orders.fetchOrders(orders.meta.page + 1)"
          >
            Next
          </button>
        </nav>
      </section>
    </main>
  </template>
</template>

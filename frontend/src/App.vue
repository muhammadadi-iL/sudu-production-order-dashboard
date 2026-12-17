<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { useAuthStore } from './stores/auth';
import { useOrdersStore } from './stores/orders';
import LoginForm from './components/LoginForm.vue';
import OrderForm from './components/OrderForm.vue';
import OrderDialog from './components/OrderDialog.vue';
import OrderTable from './components/OrderTable.vue';
import SummaryCards from './components/SummaryCards.vue';
import DateRangePicker from './components/DateRangePicker.vue';
import ThemeToggle from './components/ThemeToggle.vue';
import LoadingScreen from './components/LoadingScreen.vue';
import OrderSkeleton from './components/OrderSkeleton.vue';

const auth = useAuthStore();
const orders = useOrdersStore();
const notice = ref('');
const showCreate = ref(false);
const initialLoading = computed(() => orders.loading && !orders.orders.length);

onMounted(async () => {
  await auth.init().catch(() => {});
});

watch(
  () => auth.isAuthenticated && auth.ready,
  (ready) => ready && orders.fetchOrders(1),
  { immediate: true },
);

const dueRange = computed({
  get: () => ({ from: orders.filters.dueFrom, to: orders.filters.dueTo }),
  set: ({ from, to }) => orders.setFilter({ dueFrom: from, dueTo: to }),
});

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
    showCreate.value = false;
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

  <LoadingScreen v-if="!auth.ready" />

  <LoginForm v-else-if="!auth.isAuthenticated" />

  <template v-else>
    <header class="topbar">
      <div class="brand">
        <img class="brand__logo" src="/sudu-logo.png" alt="SuDu AI" width="1024" height="244" />
        <span class="brand__name">ERP</span>
      </div>
      <div class="topbar__actions">
        <ThemeToggle />
        <button v-if="auth.authEnabled" type="button" class="btn btn--ghost btn--small" @click="auth.logout()">Sign out</button>
      </div>
    </header>

    <main id="main" class="shell">
      <div class="sr-live visually-hidden" role="status" aria-live="polite">{{ notice }}</div>

      <section class="hero" aria-labelledby="page-title">
        <div class="hero__top">
          <div class="hero__copy">
            <p class="eyebrow">Manufacturing &middot; Live orders</p>
            <h1 id="page-title">Production Order Dashboard</h1>
            <p class="lede">Create orders, move them through the workflow and let the priority score tell you what to build first.</p>
          </div>
          <button type="button" class="btn btn--primary btn--lg hero__cta" aria-haspopup="dialog" @click="showCreate = true">
            <span aria-hidden="true" class="hero__plus">+</span> New order
          </button>
        </div>
        <SummaryCards
          :summary="orders.meta.summary"
          :active-status="orders.filters.status"
          :loading="initialLoading"
          @select="(status) => orders.setFilter({ status })"
        />
      </section>

      <OrderDialog v-if="showCreate" labelledby="create-heading" @close="showCreate = false">
        <OrderForm @submit="createOrder" @cancel="showCreate = false" />
      </OrderDialog>

      <section aria-labelledby="orders-heading" class="board" :aria-busy="orders.loading">
        <span v-if="orders.loading && orders.orders.length" class="board__progress" aria-hidden="true" />
        <div class="toolbar">
          <h2 id="orders-heading">
            Orders
            <span v-if="initialLoading" class="skeleton skeleton--pill" aria-hidden="true" />
            <span v-else class="count">{{ orders.meta.total }}</span>
          </h2>
          <div class="toolbar__controls">
            <DateRangePicker v-model="dueRange" label="Due date" />
            <div class="sort-field">
              <label for="sort">Sort by</label>
              <select id="sort" v-model="sortValue">
                <option value="dueDate:asc">Due date (soonest)</option>
                <option value="dueDate:desc">Due date (latest)</option>
                <option value="quantity:desc">Quantity (high to low)</option>
                <option value="id:desc">Newest first</option>
              </select>
            </div>
          </div>
        </div>

        <p v-if="orders.error" class="banner banner--error" role="alert">
          {{ orders.error }}
          <button type="button" class="btn btn--small" @click="orders.fetchOrders()">Retry</button>
        </p>
        <OrderSkeleton v-else-if="initialLoading" />
        <p v-else-if="orders.isEmpty" class="muted pad" role="status">No production orders found.</p>

        <OrderTable
          v-if="orders.orders.length"
          :orders="orders.orders"
          :loading="orders.loading"
          :is-updating="orders.isUpdating"
          @change-status="changeStatus"
        />

        <nav v-if="orders.meta.totalPages > 1" class="pager" aria-label="Orders pagination">
          <button type="button" class="btn btn--ghost btn--small" :disabled="orders.meta.page <= 1" @click="orders.fetchOrders(orders.meta.page - 1)">
            Previous
          </button>
          <span aria-current="page">Page {{ orders.meta.page }} of {{ orders.meta.totalPages }}</span>
          <button
            type="button"
            class="btn btn--ghost btn--small"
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

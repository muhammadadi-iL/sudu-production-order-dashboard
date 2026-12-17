<script setup>
import StatusBadge from './StatusBadge.vue';
import PriorityBadge from './PriorityBadge.vue';
import LoadingIndicator from './LoadingIndicator.vue';
import { actionsForStatus } from '../stores/orders';
import { dueHint } from '../utils/dueDate';

defineProps({
  orders: { type: Array, required: true },
  loading: { type: Boolean, default: false },
  isUpdating: { type: Function, default: () => false },
});
defineEmits(['change-status']);

const formatDate = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });

const actionClass = (status) => ({
  'btn--start': status === 'In Progress',
  'btn--complete': status === 'Completed',
  'btn--ghost': status === 'Pending',
});
</script>

<template>
  <div class="table-wrap" role="region" aria-label="Production orders table" tabindex="0">
    <table class="orders" :aria-busy="loading">
      <caption class="visually-hidden">
        Production orders with status, due date and AI priority score
      </caption>
      <thead>
        <tr>
          <th scope="col">Order ID</th>
          <th scope="col">Product Name</th>
          <th scope="col" class="num">Quantity</th>
          <th scope="col">Status</th>
          <th scope="col">Due Date</th>
          <th scope="col">Priority</th>
          <th scope="col" class="col-actions">Actions</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="(order, index) in orders"
          :key="order.id"
          data-testid="order-row"
          :class="{ 'is-done': order.status === 'Completed' }"
          :style="{ '--i': Math.min(index, 12) }"
        >
          <th scope="row" data-label="Order ID" class="cell-id">{{ order.orderId }}</th>
          <td data-label="Product" class="cell-name">{{ order.productName }}</td>
          <td data-label="Quantity" class="num">{{ order.quantity.toLocaleString() }}</td>
          <td data-label="Status"><StatusBadge :status="order.status" /></td>
          <td data-label="Due" class="cell-due">
            <time :datetime="order.dueDate">{{ formatDate(order.dueDate) }}</time>
            <span
              v-if="dueHint(order.dueDate, order.status)"
              class="due-hint"
              :class="`due-hint--${dueHint(order.dueDate, order.status).tone}`"
            >{{ dueHint(order.dueDate, order.status).text }}</span>
          </td>
          <td data-label="Priority">
            <PriorityBadge :score="order.priorityScore" :label="order.priorityLabel" />
          </td>
          <td data-label="Actions" class="cell-actions">
            <div class="actions">
              <button
                v-for="action in actionsForStatus(order.status)"
                :key="action.status"
                type="button"
                class="btn btn--small"
                :class="[actionClass(action.status), { 'is-busy': isUpdating(order.id) }]"
                :disabled="isUpdating(order.id)"
                :aria-busy="isUpdating(order.id)"
                :aria-label="`${action.label}: ${order.orderId} ${order.productName}`"
                @click="$emit('change-status', order, action.status)"
              >
                <span class="btn__label">{{ action.label }}</span>
                <LoadingIndicator v-if="isUpdating(order.id)" class="btn__spinner" size="xs" />
              </button>
              <span v-if="order.status === 'Completed'" class="done-mark">Done</span>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

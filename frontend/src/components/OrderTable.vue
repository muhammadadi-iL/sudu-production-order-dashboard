<script setup>
import StatusBadge from './StatusBadge.vue';
import PriorityBadge from './PriorityBadge.vue';
import { actionsForStatus } from '../stores/orders';

defineProps({
  orders: { type: Array, required: true },
  loading: { type: Boolean, default: false },
  isUpdating: { type: Function, default: () => false },
});
defineEmits(['change-status']);

const formatDate = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
</script>

<template>
  <div class="table-wrap" role="region" aria-labelledby="orders-heading" tabindex="0">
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
          <th scope="col">Actions</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="order in orders" :key="order.id" data-testid="order-row">
          <th scope="row" data-label="Order ID">{{ order.orderId }}</th>
          <td data-label="Product Name">{{ order.productName }}</td>
          <td data-label="Quantity" class="num">{{ order.quantity.toLocaleString() }}</td>
          <td data-label="Status"><StatusBadge :status="order.status" /></td>
          <td data-label="Due Date"><time :datetime="order.dueDate">{{ formatDate(order.dueDate) }}</time></td>
          <td data-label="Priority">
            <PriorityBadge :score="order.priorityScore" :label="order.priorityLabel" />
          </td>
          <td data-label="Actions">
            <div class="actions">
            <button
              v-for="action in actionsForStatus(order.status)"
              :key="action.status"
              type="button"
              class="btn btn--small"
              :class="{ 'btn--primary': action.status !== 'Pending' }"
              :disabled="isUpdating(order.id)"
              :aria-label="`${action.label}: ${order.orderId} ${order.productName}`"
              @click="$emit('change-status', order, action.status)"
            >
              {{ action.label }}
            </button>
            <span v-if="order.status === 'Completed'" class="muted">Done</span>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

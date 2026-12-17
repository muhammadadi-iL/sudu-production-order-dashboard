<script setup>
import { computed } from 'vue';

const props = defineProps({
  summary: { type: Object, required: true },
  activeStatus: { type: String, default: '' },
  loading: { type: Boolean, default: false },
});
defineEmits(['select']);

const total = computed(() => Object.values(props.summary).reduce((a, b) => a + b, 0));
const tabs = computed(() => [
  { status: '', label: 'All orders', count: total.value },
  ...Object.entries(props.summary).map(([status, count]) => ({ status, label: status, count })),
]);
const slug = (s) => (s ? s.toLowerCase().replace(/\s+/g, '-') : 'all');
</script>

<template>
  <ul class="stats" aria-label="Filter orders by status">
    <li v-for="tab in tabs" :key="tab.label">
      <button
        type="button"
        class="stat"
        :class="[`stat--${slug(tab.status)}`, { 'stat--active': activeStatus === tab.status }]"
        :aria-pressed="activeStatus === tab.status"
        @click="$emit('select', tab.status)"
      >
        <span v-if="loading" class="skeleton skeleton--count" aria-hidden="true" />
        <span v-else class="stat__count">{{ tab.count }}</span>
        <span class="stat__label">{{ tab.label }}</span>
      </button>
    </li>
  </ul>
</template>

<script setup>
defineProps({
  summary: { type: Object, required: true },
  activeStatus: { type: String, default: '' },
});
defineEmits(['select']);
</script>

<template>
  <ul class="summary" aria-label="Orders by status">
    <li v-for="(count, status) in summary" :key="status">
      <button
        type="button"
        class="summary__card"
        :class="{ 'summary__card--active': activeStatus === status }"
        :aria-pressed="activeStatus === status"
        @click="$emit('select', activeStatus === status ? '' : status)"
      >
        <span class="summary__count">{{ count }}</span>
        <span class="summary__label">{{ status }}</span>
      </button>
    </li>
  </ul>
</template>

<script setup>
defineProps({ rows: { type: Number, default: 8 } });
</script>

<template>
  <div class="skeleton-table" role="status" aria-live="polite">
    <span class="visually-hidden">Loading orders</span>
    <div v-for="n in rows" :key="n" class="skeleton-row" aria-hidden="true" :style="{ '--n': n }">
      <span class="skeleton skeleton--id" />
      <span class="skeleton skeleton--name" />
      <span class="skeleton skeleton--short" />
      <span class="skeleton skeleton--badge" />
      <span class="skeleton skeleton--date" />
      <span class="skeleton skeleton--meter" />
      <span class="skeleton skeleton--action" />
    </div>
  </div>
</template>

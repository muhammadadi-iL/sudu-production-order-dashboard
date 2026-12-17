<script setup>
defineProps({ status: { type: String, required: true } });
const slug = (s) => s.toLowerCase().replace(/\s+/g, '-');
</script>

<template>
  <span class="badge" :class="`badge--${slug(status)}`">{{ status }}</span>
</template>

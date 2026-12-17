<script setup>
defineProps({ status: { type: String, required: true } });
const slug = (s) => s.toLowerCase().replace(/\s+/g, '-');
</script>

<template>
  <span class="badge" :class="`badge--${slug(status)}`">
    <span class="badge__dot" aria-hidden="true" />
    {{ status }}
  </span>
</template>

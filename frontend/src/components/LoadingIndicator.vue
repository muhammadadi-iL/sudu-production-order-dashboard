<script setup>
defineProps({
  size: { type: String, default: 'md', validator: (v) => ['xs', 'sm', 'md', 'lg'].includes(v) },
  label: { type: String, default: '' },
});
</script>

<template>
  <span class="spinner" :class="`spinner--${size}`" :role="label ? 'status' : undefined" :aria-hidden="label ? undefined : 'true'">
    <svg class="spinner__svg" viewBox="0 0 50 50" focusable="false" aria-hidden="true">
      <circle class="spinner__track" cx="25" cy="25" r="20" fill="none" stroke-width="4" />
      <circle class="spinner__arc" cx="25" cy="25" r="20" fill="none" stroke-width="4" stroke-linecap="round" />
    </svg>
    <span v-if="label" class="visually-hidden">{{ label }}</span>
  </span>
</template>

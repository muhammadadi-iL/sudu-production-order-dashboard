<script setup>
import LoadingIndicator from './LoadingIndicator.vue';

defineProps({ label: { type: String, default: 'Loading dashboard' } });
</script>

<template>
  <div class="boot" role="status" aria-live="polite">
    <div class="boot__inner">
      <img class="boot__logo brand__logo" src="/sudu-logo.png" alt="SuDu AI" width="1024" height="244" style="height: 34px; width: auto" />
      <LoadingIndicator size="lg" />
      <p class="boot__label">{{ label }}&hellip;</p>
      <span class="boot__bar" aria-hidden="true" />
    </div>
  </div>
</template>

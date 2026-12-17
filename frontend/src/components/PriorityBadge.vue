<script setup>
defineProps({
  score: { type: Number, required: true },
  label: { type: String, required: true },
});
</script>

<template>
  <span
    class="priority"
    :class="`priority--${label.toLowerCase()}`"
    :title="`AI priority score ${score}/100`"
    :aria-label="`${label} priority, score ${score} out of 100`"
  >
    <span class="priority__meter" aria-hidden="true">
      <span class="priority__fill" :style="{ '--score': `${score}%` }" />
    </span>
    <span class="priority__num">{{ score }}</span>
  </span>
</template>

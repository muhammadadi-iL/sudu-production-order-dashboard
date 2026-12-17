<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';

defineProps({
  labelledby: { type: String, required: true },
});
const emit = defineEmits(['close']);

const dialog = ref(null);
let opener = null;

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const focusables = () => [...dialog.value.querySelectorAll(FOCUSABLE)];

function onKeydown(event) {
  if (event.key === 'Escape') {
    event.stopPropagation();
    emit('close');
    return;
  }
  if (event.key !== 'Tab') return;

  const items = focusables();
  if (items.length === 0) {
    event.preventDefault();
    return;
  }
  const first = items[0];
  const last = items[items.length - 1];
  if (event.shiftKey && (document.activeElement === first || !dialog.value.contains(document.activeElement))) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

onMounted(() => {
  opener = document.activeElement;
  document.body.classList.add('has-modal');
  (dialog.value.querySelector('[data-autofocus]') || focusables()[0])?.focus();
});

onBeforeUnmount(() => {
  document.body.classList.remove('has-modal');
  if (opener && typeof opener.focus === 'function') opener.focus();
});
</script>

<template>
  <Teleport to="body">
    <div class="modal" @mousedown.self="emit('close')">
      <div
        ref="dialog"
        class="modal__dialog"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="labelledby"
        @keydown="onKeydown"
      >
        <button type="button" class="modal__close" aria-label="Close dialog" @click="emit('close')">
          <span aria-hidden="true">&times;</span>
        </button>
        <slot />
      </div>
    </div>
  </Teleport>
</template>

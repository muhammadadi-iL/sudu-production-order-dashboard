<script setup>
import { reactive, ref, computed } from 'vue';
import { ApiError } from '../api/client';
import DateRangePicker from './DateRangePicker.vue';
import LoadingIndicator from './LoadingIndicator.vue';

const emit = defineEmits(['submit', 'cancel']);

/** Local calendar YYYY-MM-DD (not UTC) so the date picker matches the manager's timezone. */
const todayLocal = (d = new Date()) => {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};
const blank = () => ({ productName: '', quantity: '', dueDate: '' });

const form = reactive(blank());
const errors = reactive({});
const submitting = ref(false);
const formError = ref('');
const minDate = computed(() => todayLocal());

function validate() {
  const found = {};
  if (!form.productName.trim()) found.productName = 'Product name is required';
  const qty = Number(form.quantity);
  if (form.quantity === '' || !Number.isInteger(qty) || qty <= 0) found.quantity = 'Quantity must be a whole number greater than 0';
  if (!form.dueDate) found.dueDate = 'Due date is required';
  else if (form.dueDate < todayLocal()) found.dueDate = 'Due date cannot be in the past';
  return found;
}

async function onSubmit() {
  formError.value = '';
  Object.keys(errors).forEach((k) => delete errors[k]);
  Object.assign(errors, validate());
  if (Object.keys(errors).length > 0) {
    document.getElementById(`order-${Object.keys(errors)[0]}`)?.focus();
    return;
  }

  submitting.value = true;
  try {
    await new Promise((resolve, reject) =>
      emit('submit', { productName: form.productName.trim(), quantity: Number(form.quantity), dueDate: form.dueDate }, { resolve, reject }),
    );
    Object.assign(form, blank());
  } catch (err) {
    if (err instanceof ApiError && err.status === 400) Object.assign(errors, err.fieldErrors);
    else formError.value = err.message;
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <form class="order-form" novalidate aria-labelledby="create-heading" @submit.prevent="onSubmit">
    <div class="order-form__head">
      <p class="eyebrow">Production &middot; New</p>
      <h2 id="create-heading">New production order</h2>
      <p class="muted">Add an order to the queue. It starts as Pending and gets a priority score automatically.</p>
    </div>

    <div class="field">
      <label for="order-productName">Product name</label>
      <input
        id="order-productName"
        v-model="form.productName"
        type="text"
        maxlength="120"
        autocomplete="off"
        placeholder="e.g. Hydraulic Pump HP-200"
        required
        data-autofocus
        :aria-invalid="Boolean(errors.productName)"
        :aria-describedby="errors.productName ? 'err-productName' : undefined"
      />
      <p v-if="errors.productName" id="err-productName" class="field__error" role="alert">{{ errors.productName }}</p>
    </div>

    <div class="order-form__row">
      <div class="field">
        <label for="order-quantity">Quantity</label>
        <input
          id="order-quantity"
          v-model="form.quantity"
          type="number"
          inputmode="numeric"
          min="1"
          step="1"
          placeholder="0"
          required
          :aria-invalid="Boolean(errors.quantity)"
          :aria-describedby="errors.quantity ? 'err-quantity' : undefined"
        />
        <p v-if="errors.quantity" id="err-quantity" class="field__error" role="alert">{{ errors.quantity }}</p>
      </div>

      <div class="field">
        <label id="order-dueDate-label" for="order-dueDate">Due date</label>
        <DateRangePicker
          v-model="form.dueDate"
          single
          label="Due date"
          placeholder="Pick a due date"
          input-id="order-dueDate"
          labelledby="order-dueDate-label"
          :describedby="errors.dueDate ? 'err-dueDate' : ''"
          :invalid="Boolean(errors.dueDate)"
          :min="minDate"
        />
        <p v-if="errors.dueDate" id="err-dueDate" class="field__error" role="alert">{{ errors.dueDate }}</p>
      </div>
    </div>

    <p v-if="formError" class="field__error" role="alert">{{ formError }}</p>

    <div class="order-form__actions">
      <button type="button" class="btn btn--ghost" @click="emit('cancel')">Cancel</button>
      <button type="submit" class="btn btn--primary" :class="{ 'is-busy': submitting }" :disabled="submitting" :aria-busy="submitting">
        <span class="btn__label">Create order</span>
        <LoadingIndicator v-if="submitting" class="btn__spinner" size="xs" label="Creating order" />
      </button>
    </div>
  </form>
</template>

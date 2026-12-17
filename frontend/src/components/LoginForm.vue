<script setup>
import { reactive, ref } from 'vue';
import { useAuthStore } from '../stores/auth';

const auth = useAuthStore();
const form = reactive({ username: 'manager', password: '' });
const error = ref('');
const submitting = ref(false);

async function onSubmit() {
  error.value = '';
  submitting.value = true;
  try {
    await auth.login({ ...form });
  } catch (err) {
    error.value = err.message;
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <main class="login">
    <form class="login__panel form" aria-labelledby="login-heading" @submit.prevent="onSubmit">
      <p class="eyebrow">SuDu AI &middot; ERP</p>
      <h1 id="login-heading">Sign in</h1>
      <p class="muted">Demo credentials are pre-filled: <code>manager</code> / <code>manager123</code></p>
      <div class="field">
        <label for="username">Username</label>
        <input id="username" v-model="form.username" autocomplete="username" required />
      </div>
      <div class="field">
        <label for="password">Password</label>
        <input id="password" v-model="form.password" type="password" autocomplete="current-password" required />
      </div>
      <p v-if="error" class="field__error" role="alert">{{ error }}</p>
      <button type="submit" class="btn btn--primary" :disabled="submitting">Sign in</button>
    </form>
  </main>
</template>

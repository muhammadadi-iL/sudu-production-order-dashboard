<script setup>
import { reactive, ref } from 'vue';
import { useAuthStore } from '../stores/auth';
import ThemeToggle from './ThemeToggle.vue';
import LoadingIndicator from './LoadingIndicator.vue';

const auth = useAuthStore();
const form = reactive({ username: 'manager', password: '' });
const fillDemo = () => Object.assign(form, { username: 'manager', password: 'manager123' });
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
  <main id="main" class="login">
    <div class="login__theme"><ThemeToggle /></div>
    <form class="login__panel" aria-labelledby="login-heading" @submit.prevent="onSubmit">
      <header class="login__head">
        <img class="brand__logo login__logo" src="/sudu-logo.png" alt="SuDu AI" width="1024" height="244" />
        <p class="eyebrow">SuDu AI &middot; ERP</p>
        <h1 id="login-heading">Sign in</h1>
        <p class="muted">to the Production Order Dashboard</p>
      </header>

      <div class="login__hint">
        <p>
          <span class="login__hint-label">Demo account</span>
          <span class="login__creds"><code>manager</code> <span aria-hidden="true">/</span> <code>manager123</code></span>
        </p>
        <button type="button" class="btn btn--ghost btn--small" @click="fillDemo">Fill</button>
      </div>

      <div class="field">
        <label for="username">Username</label>
        <input id="username" v-model="form.username" autocomplete="username" required />
      </div>
      <div class="field">
        <label for="password">Password</label>
        <input id="password" v-model="form.password" type="password" autocomplete="current-password" required />
      </div>
      <p v-if="error" class="field__error" role="alert">{{ error }}</p>
      <button type="submit" class="btn btn--primary btn--lg login__submit" :class="{ 'is-busy': submitting }" :disabled="submitting" :aria-busy="submitting">
        <span class="btn__label">Sign in</span>
        <LoadingIndicator v-if="submitting" class="btn__spinner" size="xs" label="Signing in" />
      </button>
    </form>
  </main>
</template>

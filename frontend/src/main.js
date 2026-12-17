import { createApp } from 'vue';
import { createPinia } from 'pinia';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/instrument-sans';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/600.css';
import App from './App.vue';
import { useThemeStore } from './stores/theme';
import './assets/styles.css';

const app = createApp(App).use(createPinia());
useThemeStore().init();
app.mount('#app');

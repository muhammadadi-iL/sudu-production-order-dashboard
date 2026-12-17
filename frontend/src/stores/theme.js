import { defineStore } from 'pinia';

export const THEME_KEY = 'sudu.theme';
const THEME_COLORS = { light: '#e9eff4', dark: '#060c13' };

const isTheme = (value) => value === 'light' || value === 'dark';

function readStored() {
  try {
    const value = localStorage.getItem(THEME_KEY);
    return isTheme(value) ? value : null;
  } catch {
    return null;
  }
}

const systemQuery = () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null);
const systemTheme = () => (systemQuery()?.matches ? 'light' : 'dark');
const prefersReducedMotion = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

function paint(theme) {
  const root = document.documentElement;
  root.setAttribute('data-theme', theme);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[theme]);
}

export const useThemeStore = defineStore('theme', {
  state: () => ({
    theme: 'dark',
    userChoice: null,
  }),
  getters: {
    isDark: (state) => state.theme === 'dark',
    nextTheme: (state) => (state.theme === 'dark' ? 'light' : 'dark'),
  },
  actions: {
    /** Stored choice wins; otherwise follow the OS, and keep following it until the user picks. */
    init() {
      this.userChoice = readStored();
      this.theme = this.userChoice || systemTheme();
      paint(this.theme);
      systemQuery()?.addEventListener?.('change', () => {
        if (this.userChoice) return;
        this.theme = systemTheme();
        paint(this.theme);
      });
    },
    toggle() {
      const next = this.nextTheme;
      this.userChoice = next;
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch {
        /* storage unavailable (private mode): the choice still applies for this session */
      }
      const apply = () => {
        this.theme = next;
        paint(next);
      };
      if (prefersReducedMotion()) {
        apply();
      } else if (typeof document.startViewTransition === 'function') {
        document.startViewTransition(apply);
      } else {
        const root = document.documentElement;
        root.classList.add('theme-switching');
        apply();
        window.setTimeout(() => root.classList.remove('theme-switching'), 450);
      }
    },
  },
});

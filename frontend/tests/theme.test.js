import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { useThemeStore, THEME_KEY } from '../src/stores/theme';
import ThemeToggle from '../src/components/ThemeToggle.vue';

function mockMatchMedia({ light = false, reduced = false } = {}) {
  const listeners = [];
  window.matchMedia = vi.fn((query) => ({
    matches: query.includes('prefers-color-scheme: light') ? light : query.includes('reduced-motion') ? reduced : false,
    addEventListener: (_, cb) => listeners.push(cb),
    removeEventListener: () => {},
  }));
  return listeners;
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
  document.head.innerHTML = '<meta name="theme-color" content="#060c13">';
  setActivePinia(createPinia());
  delete document.startViewTransition;
});

describe('theme store', () => {
  it('defaults to dark when the OS has no light preference', () => {
    mockMatchMedia({ light: false });
    const theme = useThemeStore();
    theme.init();
    expect(theme.theme).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('respects prefers-color-scheme: light on the first visit', () => {
    mockMatchMedia({ light: true });
    const theme = useThemeStore();
    theme.init();
    expect(theme.theme).toBe('light');
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(document.querySelector('meta[name="theme-color"]').content).toBe('#e9eff4');
  });

  it('a stored choice beats the OS preference', () => {
    mockMatchMedia({ light: true });
    localStorage.setItem(THEME_KEY, 'dark');
    const theme = useThemeStore();
    theme.init();
    expect(theme.theme).toBe('dark');
  });

  it('ignores corrupt stored values', () => {
    mockMatchMedia({ light: false });
    localStorage.setItem(THEME_KEY, 'purple');
    const theme = useThemeStore();
    theme.init();
    expect(theme.theme).toBe('dark');
  });

  it('toggle flips the theme, repaints the page and persists the choice', () => {
    mockMatchMedia({ reduced: true });
    const theme = useThemeStore();
    theme.init();
    theme.toggle();
    expect(theme.theme).toBe('light');
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem(THEME_KEY)).toBe('light');
    theme.toggle();
    expect(localStorage.getItem(THEME_KEY)).toBe('dark');
  });

  it('uses a view transition when available and motion is allowed', () => {
    mockMatchMedia();
    document.startViewTransition = vi.fn((cb) => cb());
    const theme = useThemeStore();
    theme.init();
    theme.toggle();
    expect(document.startViewTransition).toHaveBeenCalledTimes(1);
    expect(theme.theme).toBe('light');
  });

  it('follows OS changes until the user picks a theme', () => {
    const listeners = mockMatchMedia({ light: false });
    const theme = useThemeStore();
    theme.init();
    window.matchMedia = vi.fn(() => ({ matches: true, addEventListener: () => {} }));
    listeners.forEach((cb) => cb());
    expect(theme.theme).toBe('light');
    theme.userChoice = 'light';
    window.matchMedia = vi.fn(() => ({ matches: false, addEventListener: () => {} }));
    listeners.forEach((cb) => cb());
    expect(theme.theme).toBe('light');
  });
});

describe('ThemeToggle', () => {
  it('offers the opposite theme with a clear label and toggles on click', async () => {
    mockMatchMedia({ reduced: true });
    const wrapper = mount(ThemeToggle);
    useThemeStore().init();
    await wrapper.vm.$nextTick();
    const button = wrapper.find('button');
    expect(button.attributes('aria-label')).toBe('Switch to light theme');
    expect(button.classes()).toContain('is-dark');
    expect(wrapper.find('.theme-toggle__icon--sun').exists()).toBe(true);
    await button.trigger('click');
    expect(button.attributes('aria-label')).toBe('Switch to dark theme');
    expect(button.classes()).not.toContain('is-dark');
    expect(wrapper.find('.theme-toggle__icon--moon').exists()).toBe(true);
  });
});

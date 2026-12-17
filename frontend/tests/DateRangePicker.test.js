import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import DateRangePicker from '../src/components/DateRangePicker.vue';

const mountPicker = (modelValue = { from: '', to: '' }) =>
  mount(DateRangePicker, { props: { modelValue }, attachTo: document.body });

const clickText = async (wrapper, selector, text) => {
  const el = wrapper.findAll(selector).find((b) => b.text() === text);
  expect(el, `${text} not found`).toBeTruthy();
  await el.trigger('click');
};

describe('DateRangePicker', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 17, 10, 0));
  });
  afterEach(() => vi.useRealTimers());

  it('shows "All dates" and opens a dialog with presets, two calendars and Clear/Apply', async () => {
    const wrapper = mountPicker();
    expect(wrapper.find('.drp__value').text()).toBe('All dates');

    await wrapper.find('.drp__trigger').trigger('click');
    expect(wrapper.find('[role="dialog"]').exists()).toBe(true);
    expect(wrapper.findAll('.drp__preset').map((b) => b.text())).toEqual([
      'Today', 'Yesterday', 'Last 7 Days', 'Last 30 Days', 'This Month', 'Last Month', 'Next 7 Days', 'Next 30 Days', 'Custom Range',
    ]);
    expect(wrapper.findAll('.drp__cal')).toHaveLength(2);
    expect(wrapper.text()).toContain('Clear');
    expect(wrapper.find('.btn--primary').text()).toBe('Apply');
    wrapper.unmount();
  });

  it('applies a preset only after pressing Apply', async () => {
    const wrapper = mountPicker();
    await wrapper.find('.drp__trigger').trigger('click');
    await clickText(wrapper, '.drp__preset', 'Next 7 Days');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();

    await wrapper.find('.btn--primary').trigger('click');
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual({ from: '2026-12-17', to: '2026-12-23' });
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false);
    wrapper.unmount();
  });

  it('builds a custom range from two day clicks (in either order)', async () => {
    const wrapper = mountPicker();
    await wrapper.find('.drp__trigger').trigger('click');
    await clickText(wrapper, '.drp__preset', 'Custom Range');

    await wrapper.find('button[aria-label="Friday, December 25, 2026"]').trigger('click');
    await wrapper.find('button[aria-label="Monday, December 21, 2026"]').trigger('click');
    expect(wrapper.find('.drp__summary').text()).toContain('Dec 21, 2026');

    await wrapper.find('.btn--primary').trigger('click');
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual({ from: '2026-12-21', to: '2026-12-25' });
    wrapper.unmount();
  });

  it('Clear resets the filter, and the trigger shows the active range', async () => {
    const wrapper = mountPicker({ from: '2026-12-01', to: '2026-12-31' });
    expect(wrapper.find('.drp__value').text()).toBe('Dec 1, 2026 \u2013 Dec 31, 2026');

    await wrapper.find('.drp__trigger').trigger('click');
    expect(wrapper.find('.drp__preset.is-active').text()).toBe('This Month');
    await clickText(wrapper, '.btn', 'Clear');
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual({ from: '', to: '' });
    wrapper.unmount();
  });

  it('closes on Escape', async () => {
    const wrapper = mountPicker();
    await wrapper.find('.drp__trigger').trigger('click');
    await wrapper.find('.drp__panel').trigger('keydown', { key: 'Escape' });
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false);
    wrapper.unmount();
  });
});

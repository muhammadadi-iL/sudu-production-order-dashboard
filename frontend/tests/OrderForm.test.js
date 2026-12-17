import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import OrderForm from '../src/components/OrderForm.vue';

const futureDate = () => {
  const d = new Date();
  d.setDate(d.getDate() + 10);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

describe('OrderForm', () => {
  it('shows field errors and does not submit when invalid', async () => {
    const wrapper = mount(OrderForm, { attachTo: document.body });
    await wrapper.find('form').trigger('submit');
    expect(wrapper.emitted('submit')).toBeUndefined();
    const alerts = wrapper.findAll('[role="alert"]').map((a) => a.text());
    expect(alerts).toEqual([
      'Product name is required',
      'Quantity must be a whole number greater than 0',
      'Due date is required',
    ]);
    expect(wrapper.find('#order-productName').attributes('aria-invalid')).toBe('true');
    wrapper.unmount();
  });

  it('rejects past dates and zero quantity', async () => {
    const wrapper = mount(OrderForm);
    await wrapper.find('#order-productName').setValue('Pump');
    await wrapper.find('#order-quantity').setValue('0');
    await wrapper.find('#order-dueDate').setValue('2020-01-01');
    await wrapper.find('form').trigger('submit');
    expect(wrapper.text()).toContain('Quantity must be a whole number greater than 0');
    expect(wrapper.text()).toContain('Due date cannot be in the past');
    expect(wrapper.emitted('submit')).toBeUndefined();
  });

  it('emits a clean payload with promise callbacks when valid, and supports cancel', async () => {
    const wrapper = mount(OrderForm);
    await wrapper.find('#order-productName').setValue('  Hydraulic Pump  ');
    await wrapper.find('#order-quantity').setValue('25');
    await wrapper.find('#order-dueDate').setValue(futureDate());
    await wrapper.find('form').trigger('submit');

    const [payload, callbacks] = wrapper.emitted('submit')[0];
    expect(payload).toEqual({ productName: 'Hydraulic Pump', quantity: 25, dueDate: futureDate() });
    expect(typeof callbacks.resolve).toBe('function');

    await wrapper.find('.order-form__actions .btn--ghost').trigger('click');
    expect(wrapper.emitted('cancel')).toHaveLength(1);
  });
});

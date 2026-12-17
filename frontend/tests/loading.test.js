import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import LoadingIndicator from '../src/components/LoadingIndicator.vue';
import LoadingScreen from '../src/components/LoadingScreen.vue';
import OrderSkeleton from '../src/components/OrderSkeleton.vue';
import OrderTable from '../src/components/OrderTable.vue';
import SummaryCards from '../src/components/SummaryCards.vue';

describe('loading states', () => {
  it('spinner is decorative unless it has a label', () => {
    expect(mount(LoadingIndicator).attributes('aria-hidden')).toBe('true');
    const labelled = mount(LoadingIndicator, { props: { label: 'Saving' } });
    expect(labelled.attributes('role')).toBe('status');
    expect(labelled.text()).toBe('Saving');
  });

  it('boot screen announces itself and shows the brand and a spinner', () => {
    const wrapper = mount(LoadingScreen);
    expect(wrapper.attributes('role')).toBe('status');
    expect(wrapper.text()).toContain('Loading dashboard');
    expect(wrapper.find('.boot__logo').attributes('alt')).toBe('SuDu AI');
    expect(wrapper.find('.spinner').exists()).toBe(true);
    expect(wrapper.text()).not.toBe('Loading...');
  });

  it('order skeleton renders placeholder rows with a single accessible announcement', () => {
    const wrapper = mount(OrderSkeleton, { props: { rows: 5 } });
    expect(wrapper.findAll('.skeleton-row')).toHaveLength(5);
    expect(wrapper.find('.visually-hidden').text()).toBe('Loading orders');
    expect(wrapper.findAll('.skeleton-row').every((r) => r.attributes('aria-hidden') === 'true')).toBe(true);
  });

  it('summary tabs show placeholders instead of zeros while loading', () => {
    const wrapper = mount(SummaryCards, {
      props: { summary: { Pending: 0, 'In Progress': 0, Completed: 0 }, loading: true },
    });
    expect(wrapper.findAll('.skeleton--count')).toHaveLength(4);
    expect(wrapper.find('.stat__count').exists()).toBe(false);
  });

  it('a row being updated shows a spinner in its button without changing the label', () => {
    const order = { id: 1, orderId: 'PO-0001', productName: 'Pump', quantity: 5, status: 'Pending', dueDate: '2099-01-01', priorityScore: 10, priorityLabel: 'Low' };
    const wrapper = mount(OrderTable, { props: { orders: [order], isUpdating: (id) => id === 1 } });
    const button = wrapper.find('.cell-actions button');
    expect(button.classes()).toContain('is-busy');
    expect(button.attributes('disabled')).toBeDefined();
    expect(button.find('.btn__label').text()).toBe('Start');
    expect(button.find('.spinner').exists()).toBe(true);
  });
});

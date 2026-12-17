import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import OrderTable from '../src/components/OrderTable.vue';

const orders = [
  { id: 1, orderId: 'PO-0001', productName: 'Pump HP-200', quantity: 1200, status: 'Pending', dueDate: '2026-12-30', priorityScore: 72, priorityLabel: 'High' },
  { id: 2, orderId: 'PO-0002', productName: 'Valve SV-12', quantity: 50, status: 'In Progress', dueDate: '2027-01-15', priorityScore: 35, priorityLabel: 'Low' },
  { id: 3, orderId: 'PO-0003', productName: 'Motor SM-450', quantity: 300, status: 'Completed', dueDate: '2026-12-01', priorityScore: 0, priorityLabel: 'Low' },
];

describe('OrderTable', () => {
  it('renders one row per order with the required columns', () => {
    const wrapper = mount(OrderTable, { props: { orders } });

    const headers = wrapper.findAll('thead th').map((th) => th.text());
    expect(headers).toEqual(expect.arrayContaining(['Order ID', 'Product Name', 'Quantity', 'Status', 'Due Date']));

    const rows = wrapper.findAll('[data-testid="order-row"]');
    expect(rows).toHaveLength(3);
    expect(rows[0].text()).toContain('PO-0001');
    expect(rows[0].text()).toContain('Pump HP-200');
    expect(rows[0].text()).toContain('Pending');
  });

  it('offers workflow-appropriate actions and emits change-status', async () => {
    const wrapper = mount(OrderTable, { props: { orders } });
    const rows = wrapper.findAll('[data-testid="order-row"]');

    expect(rows[0].findAll('button').map((b) => b.text())).toEqual(['Start']);
    expect(rows[1].findAll('button').map((b) => b.text())).toEqual(['Back to Pending', 'Complete']);
    expect(rows[2].findAll('button')).toHaveLength(0);

    await rows[0].find('button').trigger('click');
    expect(wrapper.emitted('change-status')[0]).toEqual([orders[0], 'In Progress']);
  });

  it('labels action buttons for screen readers', () => {
    const wrapper = mount(OrderTable, { props: { orders } });
    expect(wrapper.find('button').attributes('aria-label')).toBe('Start: PO-0001 Pump HP-200');
  });
});

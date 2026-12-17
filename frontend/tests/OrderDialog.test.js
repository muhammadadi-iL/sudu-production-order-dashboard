import { describe, it, expect, afterEach } from 'vitest';
import { mount } from '@vue/test-utils';
import OrderDialog from '../src/components/OrderDialog.vue';

const slot = `
  <h2 id="t">Title</h2>
  <input id="first" data-autofocus />
  <button id="mid" type="button">Mid</button>
  <button id="last" type="button">Last</button>`;

const mountDialog = () =>
  mount(OrderDialog, {
    props: { labelledby: 't' },
    slots: { default: slot },
    attachTo: document.body,
    global: { stubs: { teleport: true } },
  });

let wrapper;
afterEach(() => wrapper?.unmount());

describe('OrderDialog', () => {
  it('is an accessible modal dialog that focuses the first field and locks scroll', () => {
    wrapper = mountDialog();
    const dialog = wrapper.find('[role="dialog"]');
    expect(dialog.attributes('aria-modal')).toBe('true');
    expect(dialog.attributes('aria-labelledby')).toBe('t');
    expect(document.activeElement.id).toBe('first');
    expect(document.body.classList.contains('has-modal')).toBe(true);
  });

  it('closes on Escape, backdrop press and the close button', async () => {
    wrapper = mountDialog();
    await wrapper.find('[role="dialog"]').trigger('keydown', { key: 'Escape' });
    await wrapper.find('.modal').trigger('mousedown');
    await wrapper.find('.modal__close').trigger('click');
    expect(wrapper.emitted('close')).toHaveLength(3);
  });

  it('does not close when pressing inside the dialog', async () => {
    wrapper = mountDialog();
    await wrapper.find('.modal__dialog').trigger('mousedown');
    expect(wrapper.emitted('close')).toBeUndefined();
  });

  it('traps Tab / Shift+Tab inside the dialog', async () => {
    wrapper = mountDialog();
    const dialog = wrapper.find('[role="dialog"]');
    const items = [...document.querySelectorAll('[role="dialog"] button, [role="dialog"] input')];
    const last = items[items.length - 1];
    const first = items[0];

    last.focus();
    await dialog.trigger('keydown', { key: 'Tab' });
    expect(document.activeElement).toBe(first);

    first.focus();
    await dialog.trigger('keydown', { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(last);
  });

  it('restores scroll and focus when it closes', () => {
    const opener = document.createElement('button');
    document.body.appendChild(opener);
    opener.focus();
    wrapper = mountDialog();
    wrapper.unmount();
    wrapper = null;
    expect(document.body.classList.contains('has-modal')).toBe(false);
    expect(document.activeElement).toBe(opener);
    opener.remove();
  });
});

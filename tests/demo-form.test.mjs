import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';

const require = createRequire(import.meta.url);
const { createDemoForm, enhanceDemoForms } = require('../demo-form.js');

function createTarget() {
  const listeners = new Map();
  return {
    listeners,
    addEventListener(type, handler) { listeners.set(type, handler); },
    removeEventListener(type) { listeners.delete(type); },
    dispatch(type, event = {}) { listeners.get(type)?.(event); },
  };
}

function createFixture({ valid = true } = {}) {
  const form = { ...createTarget(), reportValidity: () => valid };
  const status = { textContent: '' };
  const controller = createDemoForm({ form, status });
  return { controller, form, status };
}

test('valid submissions stay local and explain that no information was sent', () => {
  const { form, status } = createFixture();
  let prevented = 0;

  form.dispatch('submit', { preventDefault: () => prevented += 1 });

  assert.equal(prevented, 1);
  assert.match(status.textContent, /does not send or store/i);
});

test('invalid submissions use native validation without showing success', () => {
  const { form, status } = createFixture({ valid: false });

  form.dispatch('submit', { preventDefault() {} });

  assert.equal(status.textContent, '');
});

test('editing after validation clears the stale result', () => {
  const { form, status } = createFixture();
  form.dispatch('submit', { preventDefault() {} });

  form.dispatch('input');

  assert.equal(status.textContent, '');
});

test('document enhancement skips forms without a matching status region', () => {
  const completeForm = {
    ...createTarget(),
    reportValidity: () => true,
    querySelector: () => ({ textContent: '' }),
  };
  const incompleteForm = {
    ...createTarget(),
    querySelector: () => null,
  };
  const controllers = enhanceDemoForms({
    querySelectorAll: () => [completeForm, incompleteForm],
  });

  assert.equal(controllers.length, 1);
  assert.equal(completeForm.listeners.size, 2);
  assert.equal(incompleteForm.listeners.size, 0);
});

test('cleanup removes every form listener', () => {
  const { controller, form } = createFixture();

  controller.destroy();

  assert.equal(form.listeners.size, 0);
});

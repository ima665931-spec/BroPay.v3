import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clearAllAndroidBackHandlers,
  registerAndroidBackHandler,
  runRegisteredBackHandlers,
} from './androidBack';

test('runRegisteredBackHandlers invokes newest active modal handler first (LIFO)', () => {
  clearAllAndroidBackHandlers();
  const order: string[] = [];

  const unsubSubScreen = registerAndroidBackHandler(() => {
    order.push('sub-screen');
    return true;
  });
  const unsubModal = registerAndroidBackHandler(() => {
    order.push('top-modal');
    return true;
  });

  const handledFirst = runRegisteredBackHandlers();
  assert.equal(handledFirst, true);
  assert.deepEqual(order, ['top-modal']);

  unsubModal();
  const handledSecond = runRegisteredBackHandlers();
  assert.equal(handledSecond, true);
  assert.deepEqual(order, ['top-modal', 'sub-screen']);

  unsubSubScreen();
  const handledThird = runRegisteredBackHandlers();
  assert.equal(handledThird, false);
});

test('runRegisteredBackHandlers falls through when a handler returns false', () => {
  clearAllAndroidBackHandlers();
  const calls: string[] = [];

  registerAndroidBackHandler(() => {
    calls.push('fallback-handler');
    return true;
  });
  registerAndroidBackHandler(() => {
    calls.push('non-consuming-handler');
    return false;
  });

  const handled = runRegisteredBackHandlers();
  assert.equal(handled, true);
  assert.deepEqual(calls, ['non-consuming-handler', 'fallback-handler']);
  clearAllAndroidBackHandlers();
});

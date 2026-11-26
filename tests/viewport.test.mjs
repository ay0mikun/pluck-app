import { test } from 'node:test';
import assert from 'node:assert/strict';
import { visibleViewport } from '../viewport.mjs';

test('overlay keyboard lifts the drawer above the obscured area', () => {
  assert.deepEqual(visibleViewport(844, { height: 480, offsetTop: 0, scale: 1 }),
    { height: 480, top: 0, bottom: 364 });
});
test('Safari panning is included rather than counted twice as keyboard height', () => {
  assert.deepEqual(visibleViewport(844, { height: 420, offsetTop: 80, scale: 1 }),
    { height: 420, top: 80, bottom: 344 });
});
test('a browser that resizes its layout viewport does not get a second lift', () => {
  assert.deepEqual(visibleViewport(480, { height: 480, offsetTop: 0, scale: 1 }),
    { height: 480, top: 0, bottom: 0 });
});
test('closing the keyboard restores the original drawer position', () => {
  assert.equal(visibleViewport(844, { height: 844, offsetTop: 0, scale: 1 }).bottom, 0);
});
test('pinch zoom and browsers without visualViewport retain normal layout', () => {
  const expected = { height: 844, top: 0, bottom: 0 };
  assert.deepEqual(visibleViewport(844, { height: 422, offsetTop: 20, scale: 2 }), expected);
  assert.deepEqual(visibleViewport(844, null), expected);
});

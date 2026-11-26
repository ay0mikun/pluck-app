import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHold } from '../hold-to-delete.mjs';

function fixture(commit = () => {}) {
  let time = 0, callback, latest;
  const hold = createHold({ commit, duration: 1200, now: () => time,
    schedule: cb => { callback = cb; return 1; }, cancel: () => { callback = undefined; },
    progress: (amount, holding) => { latest = { amount, holding }; } });
  return { hold, step(ms) { time += ms; const cb = callback; callback = undefined; cb?.(); },
    progress: () => latest };
}
test('release cancels before completion and a new hold starts from zero', async () => {
  let commits = 0;
  const f = fixture(() => { commits++; });
  f.hold.start(); f.step(600);
  assert.deepEqual(f.progress(), { amount: .5, holding: true });
  f.hold.stop(); f.step(1200);
  assert.equal(commits, 0);
  f.hold.start(); f.step(600);
  assert.equal(f.progress().amount, .5);
  f.hold.stop();
});
test('a completed hold commits once, despite repeats while request is pending', async () => {
  let commits = 0, finish;
  const f = fixture(() => { commits++; return new Promise(resolve => { finish = resolve; }); });
  f.hold.start(); f.hold.start(); f.step(1200);
  await Promise.resolve();
  assert.equal(commits, 1);
  f.hold.start(); f.step(2400);
  assert.equal(commits, 1);
  finish(); await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(f.progress(), { amount: 0, holding: false });
  f.hold.start(); f.step(1200); await Promise.resolve();
  assert.equal(commits, 2);
  finish();
});
test('cancel exactly before threshold never commits', async () => {
  let commits = 0;
  const f = fixture(() => { commits++; });
  f.hold.start(); f.step(1199); f.hold.stop(); f.step(1);
  await Promise.resolve(); assert.equal(commits, 0);
});

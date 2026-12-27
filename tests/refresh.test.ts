import test from 'node:test';
import assert from 'node:assert/strict';
import { createRefresh } from '../src/refresh';

test('activation checks ten minutes since the last successful refresh, including manual pulls', async () => {
  let time = 0;
  let calls = 0;
  const resource = createRefresh(async () => {
    calls++;
    return true;
  }, () => time);
  await resource.refresh();
  time = 599999;
  await resource.onActive();
  assert.equal(calls, 1);
  await resource.refresh();
  time = 600000;
  await resource.onActive();
  assert.equal(calls, 2);
  time = 1199999;
  await resource.onActive();
  assert.equal(calls, 3);
});

test('a cached fallback does not postpone retry on activation', async () => {
  let calls = 0;
  const resource = createRefresh(async () => ++calls > 1);
  await resource.refresh();
  await resource.onActive();
  await resource.onActive();
  assert.equal(calls, 2);
});

test('pull and activation share an in-flight request', async () => {
  let calls = 0;
  const resource = createRefresh(async () => {
    calls++;
    return true;
  });
  const pending = resource.refresh();
  assert.equal(resource.onActive(), pending);
  assert.equal(resource.refresh(), pending);
  await pending;
  assert.equal(calls, 1);
});

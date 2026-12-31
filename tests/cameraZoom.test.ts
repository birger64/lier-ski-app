import test from 'node:test';
import assert from 'node:assert/strict';
import { moveImage, original } from '../src/cameraZoom';

const portrait = { width: 300, height: 600 };
const landscape = { width: 600, height: 300 };
const photo = { width: 1600, height: 900 };

test('pinching keeps the focal point under the fingers', () => {
  const start = { scale: 100, x: 40, y: 0 };
  const end = { scale: 200, x: 50, y: 0 };
  assert.deepEqual(moveImage(portrait, photo, original, start, end), { scale: 2, x: -30, y: 0 });
});

test('panning respects the fitted photo edges in both orientations', () => {
  const zoom = { ...original, scale: 2 };
  const drag = { ...original, x: 900, y: -900 };
  assert.deepEqual(moveImage(portrait, photo, zoom, original, drag), { scale: 2, x: 150, y: 0 });
  const moved = moveImage(landscape, photo, zoom, original, drag);
  assert.ok(Math.abs(moved.x - 700 / 3) < 0.001);
  assert.equal(moved.y, -150);
});

test('zoom is capped and zooming all the way out recenters the image', () => {
  const large = { scale: 10, x: 80, y: 20 };
  const zoom = moveImage(portrait, photo, original, original, large);
  assert.equal(zoom.scale, 5);
  assert.deepEqual(moveImage(portrait, photo, zoom, large, original), original);
});

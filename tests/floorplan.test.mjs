import test from 'node:test';
import assert from 'node:assert/strict';
import { clearAt, elevation, move, passage, roomAt } from '../js/floorplan.js';

test('all three main-floor rooms are walkable from the hall and back', () => {
  const p = { x: -0.45, z: 0.3 };
  for (const [z, dx, id] of [[-2.4, -2, 'about'], [-6.9, -2, 'education'], [-8.5, 3, 'experience']]) {
    move('main', p, 0, z - p.z);
    move('main', p, dx, 0);
    assert.equal(roomAt('main', p), id);
    move('main', p, -dx, 0);
    assert.equal(roomAt('main', p), null);
  }
});

test('long moves stop at walls, furniture and parapets, and allow sliding', () => {
  const p = { x: -0.45, z: 0.3 };
  move('main', p, -4, -0.8);
  assert.ok(p.x > -1 && p.z < -0.49);
  move('main', p, 0, -2.1);
  move('main', p, -6, 0);
  assert.ok(p.x < -3.6 && p.x > -3.69);
  assert.ok(clearAt('main', p.x, p.z));
  const roof = { x: 0, z: 2 };
  move('roof', roof, 20, 0);
  assert.ok(roof.x > 5.5 && roof.x < 5.6);
});

test('climb the stairs but stay on the ground on the other side of the rail', () => {
  const p = { x: 0.6, z: 0 };
  move('main', p, 0, -4.3);
  assert.ok(Math.abs(elevation('main', p) - 2) < 0.001);
  move('main', p, -1, 0);
  assert.ok(p.x > 0.45);
  assert.equal(elevation('main', { x: -0.4, z: -4.3 }), 0);
  move('main', p, 0, -1.5);
  assert.equal(passage('main', p, 0, -1), 'roof');
  assert.equal(passage('roof', { x: -0.4, z: 3.3 }, 0, 1), 'downstairs');
});

test('passing a door does not trigger a floor change', () => {
  const p = { x: -0.18, z: -5.4 };
  assert.equal(passage('main', p, 0.1, -1), null);
  assert.equal(passage('main', p, 1, 0), 'basement');
  assert.equal(passage('basement', { x: 0, z: 0.1 }, 0, 1), 'upstairs');
  assert.equal(passage('roof', { x: 0.4, z: 3.3 }, 0, 1), null);
});

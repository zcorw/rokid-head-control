import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createHeadControl,
  createGesture,
  moveFocus,
  DIRECTIONS,
  DIRECTION_LABELS,
  MODES,
  sector
} from '../head-control.js';

const vectors = [[1, 0], [0, -1], [-1, 0], [0, 1]]; // 0 up, 1 right, 2 down, 3 left

function drive(feedFn, step = 10) {
  let ms = 0;
  function run(pitch, yaw, frames) {
    for (let i = 0; i < frames; i++) {
      feedFn(ms, pitch, yaw);
      ms += step;
    }
  }
  function move(id, degrees, frames = 15) {
    const [p, y] = vectors[id];
    const gain = degrees * Math.PI / 180 * 1000 / (frames * step * Math.hypot(p, y));
    run(p * gain, y * gain, frames);
  }
  function moveVec(p, y, degrees, frames = 15) {
    const gain = degrees * Math.PI / 180 * 1000 / (frames * step * Math.hypot(p, y));
    run(p * gain, y * gain, frames);
  }
  function rest(n = 20) { run(0, 0, n); }
  rest(Math.ceil(400 / step) + 1);
  return { move, moveVec, rest, run, time: () => ms };
}

test('exports expected constants and cardinal sector mapping', () => {
  assert.deepEqual(DIRECTIONS, ['up', 'right', 'down', 'left']);
  assert.deepEqual(DIRECTION_LABELS, ['上', '右', '下', '左']);
  assert.deepEqual(MODES, ['four', 'lr', 'ud']);
  assert.equal(sector(0, -10), 0);
  assert.equal(sector(10, 0), 1);
  assert.equal(sector(0, 10), 2);
  assert.equal(sector(-10, 0), 3);
});

test('createHeadControl high-level four-way mode emits direction events and allows up -> down-right', () => {
  const events = [];
  const states = [];
  const ctrl = createHeadControl({
    mode: 'four',
    threshold: 10,
    onDirection: e => events.push(e),
    onStateChange: s => states.push(s)
  });
  const d = drive((ms, p, y) => ctrl.feed(ms, p, y));
  assert.equal(ctrl.getState().status, 'ready');

  d.move(0, 15, 20); // up
  d.rest(20);
  assert.equal(events.length, 1);
  assert.equal(events[0].direction, 'up');
  assert.equal(events[0].label, '上');

  // Diagonal down-right immediately triggers right without waiting for full vertical return
  d.moveVec(-8, -18, Math.hypot(8, 18), 25);
  d.rest(20);
  assert.equal(events.length, 2);
  assert.equal(events[1].direction, 'right');
  assert.equal(events[1].label, '右');
  assert.ok(states.length >= 3);
});

test('createHeadControl lr mode ignores vertical nodding and triggers only left/right', () => {
  const dirs = [];
  const ctrl = createHeadControl({
    mode: 'lr',
    onDirection: e => dirs.push(e.direction)
  });
  const d = drive((ms, p, y) => ctrl.feed(ms, p, y));
  d.move(0, 22, 20);
  d.rest(15);
  d.move(2, 44, 30);
  d.rest(15);
  assert.deepEqual(dirs, []);
  d.move(1, 16, 20);
  d.rest(20);
  d.move(3, 32, 30);
  d.rest(20);
  assert.deepEqual(dirs, ['right', 'left']);
});

test('createHeadControl ud mode ignores horizontal turning and triggers only up/down', () => {
  const dirs = [];
  const ctrl = createHeadControl({
    mode: 'ud',
    onDirection: e => dirs.push(e.direction)
  });
  const d = drive((ms, p, y) => ctrl.feed(ms, p, y));
  d.move(1, 22, 20);
  d.rest(15);
  d.move(3, 44, 30);
  d.rest(15);
  assert.deepEqual(dirs, []);
  d.move(0, 16, 20);
  d.rest(20);
  d.move(2, 32, 30);
  d.rest(20);
  assert.deepEqual(dirs, ['up', 'down']);
});

test('createHeadControl manages Gyroscope lifecycle, handleKey, error and release', () => {
  const sensors = [];
  const errors = [];
  let released = 0;
  const ctrl = createHeadControl({
    timeoutMs: 0,
    createSensor: () => {
      const s = {
        timestamp: 0, x: 0, y: 0,
        start() { this.started = true; },
        stop() { this.stopped = true; },
        addEventListener(type, fn) { this[type] = fn; },
        removeEventListener(type) { delete this[type]; }
      };
      sensors.push(s);
      return s;
    },
    onError: msg => errors.push(msg),
    onRelease: () => { released++; }
  });

  assert.equal(ctrl.start(), true);
  assert.equal(ctrl.isRunning(), true);
  assert.equal(ctrl.handleKey('ArrowRight'), null);
  assert.equal(ctrl.getState().mode, 'four');
  assert.equal(ctrl.handleKey('ArrowDown'), 'nextMode');
  assert.equal(ctrl.getState().mode, 'lr');
  assert.equal(ctrl.handleKey('ArrowDown'), 'nextMode');
  assert.equal(ctrl.getState().mode, 'ud');
  assert.equal(ctrl.handleKey('ArrowUp'), 'prevMode');
  assert.equal(ctrl.getState().mode, 'lr');
  assert.equal(ctrl.handleKey('Enter'), 'calibrate');

  sensors[0].error({ message: 'sensor fault' });
  assert.equal(errors[0], 'sensor fault');
  assert.equal(ctrl.isRunning(), false);
  assert.equal(released, 1);

  assert.equal(ctrl.handleKey('Enter'), 'start');
  assert.equal(ctrl.isRunning(), true);
  assert.equal(ctrl.handleKey('Backspace'), 'stop');
  assert.equal(ctrl.isRunning(), false);
  assert.equal(sensors[1].stopped, true);
});

test('moveFocus supports string and numeric directions across all three modes', () => {
  assert.equal(moveFocus(4, 'up', 'four', 3, 3), 1);
  assert.equal(moveFocus(4, 'right', 'four', 3, 3), 5);
  assert.equal(moveFocus(4, 'down', 'four', 3, 3), 7);
  assert.equal(moveFocus(4, 'left', 'four', 3, 3), 3);
  assert.equal(moveFocus(2, 'right', 'lr', 3, 3), 3);
  assert.equal(moveFocus(8, 'right', 'lr', 3, 3), 0);
  assert.equal(moveFocus(6, 'down', 'ud', 3, 3), 1);
  assert.equal(moveFocus(0, 'up', 'ud', 3, 3), 8);
});

test('drift recovery under natural head micro-sway unlocks held pose', () => {
  const g = createGesture(false, 'four');
  const d = drive((ms, p, y) => g.sample(ms, p, y));
  d.move(3, 22, 25);
  d.rest(110);
  assert.equal(g.state.mode, 'held');
  for (let n = 0; n < 150; n++) {
    d.run(0.05 * Math.sin(n / 6), 0.05 * Math.cos(n / 7), 1);
  }
  assert.equal(g.state.mode, 'ready');
  assert.equal(g.state.total, 1);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { motion, sample, touchSpeed, TouchMotion, SimulatedMotion } from '../../src/input/motion.js';

const RUN = { bike: false, max: 3.9, cruise: 3.9, up: false, down: false, brake: false };
const go = (v, o, s) => {
  for (let i = 0; i < s * 60; i++) v = touchSpeed(v, { ...RUN, ...o }, 1 / 60);
  return v;
};

test('trường không đo được để null, số hỏng cũng thành null', () => {
  assert.deepEqual(sample({ speed: 3, heartRate: NaN, power: '200' }), {
    speed: 3, cadence: null, heartRate: null, power: null, distance: null, time: null,
  });
});
test('chạm: tăng tốc tới mức tối đa rồi giữ', () => {
  assert.ok(Math.abs(go(0, { up: true }, 10) - 3.9) < 1e-9);
});
test('chạm: buông tay thì chậm dần rồi dừng, xe trôi lâu hơn người', () => {
  assert.equal(go(3.9, {}, 4), 0);
  assert.ok(go(3.9, { bike: true }, 4) > 1);
});
test('chạm: phanh dừng hẳn, không giật lùi; nút lùi có giới hạn', () => {
  assert.equal(go(8, { bike: true, max: 8.9, brake: true }, 3), 0);
  assert.equal(go(0, { down: true }, 5), -0.9);
});
test('nguồn giả lập cộng dồn quãng đường và thời gian', () => {
  const s = new SimulatedMotion((t) => ({ speed: t < 5 ? 3 : null, heartRate: 140 }));
  let m;
  for (let i = 0; i < 100; i++) m = s.update(0.1);
  assert.ok(Math.abs(m.distance - 15) < 0.4 && Math.abs(m.time - 10) < 1e-6);
  assert.equal(m.speed, null);
  assert.equal(m.heartRate, 140);
});
test('đổi nguồn: dừng nguồn cũ, chạy nguồn mới', () => {
  const log = [];
  motion.use({ kind: 'a', stop: () => log.push('dừng a'), update: () => sample() });
  motion.use({ kind: 'b', start: () => log.push('chạy b'), update: () => sample({ speed: 2 }) });
  assert.deepEqual(log, ['dừng a', 'chạy b']);
  assert.equal(motion.update(0.1, {}).speed, 2);
  motion.use(new TouchMotion());
});

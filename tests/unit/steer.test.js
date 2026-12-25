import test from 'node:test';
import assert from 'node:assert/strict';
import { holdSteer, joySteer, yawRate, smoothSteer, SENS } from '../../src/input/steer.js';

// Góc quay (độ) khi giữ nút trong `hold` giây rồi thả
const turn = (bike, v, hold, sens = 1) => {
  let s = 0, h = 0;
  for (let t = 0; t < hold + 1; t += 1 / 60) {
    s = smoothSteer(s, holdSteer(t < hold ? 1 : 0, t), 1 / 60);
    h += s * yawRate(bike, v, sens) / 60;
  }
  return (h * 180) / Math.PI;
};
// Cách lái cũ của v8, để đối chiếu
const old = (bike, v, hold) => {
  let s = 0, h = 0;
  for (let t = 0; t < hold + 1; t += 1 / 60) {
    s += ((t < hold ? 1 : 0) - s) * 0.1;
    h += (s * (bike ? Math.min(1.35, 0.55 + v * 0.3) / (1 + Math.max(0, v - 5) * 0.12) : 2.1)) / 60;
  }
  return (h * 180) / Math.PI;
};

test('chạm nhẹ 0,15 giây chỉ lách vài độ, dưới 1/3 so với cũ', () => {
  for (const [b, v] of [[false, 3.5], [true, 6]]) assert.ok(turn(b, v, 0.15) > 0.5 && turn(b, v, 0.15) < old(b, v, 0.15) / 3);
});
test('giữ lâu vẫn rẽ được góc vuông trong 2,5 giây', () => {
  assert.ok(turn(false, 3.5, 2.5) > 90);
  assert.ok(turn(true, 5, 2.5) > 90);
});
test('kéo tay: vùng chết, đối xứng, tăng dần, có trần', () => {
  assert.equal(Math.abs(joySteer(10)), 0);
  assert.equal(joySteer(-40), -joySteer(40));
  assert.ok(joySteer(30) < 0.1 && joySteer(50) < 0.35 && joySteer(70) < 0.7);
  assert.equal(joySteer(300), 1);
});
test('mức Êm quay ít hơn Vừa, Vừa ít hơn Nhanh', () => {
  const [a, b, c] = SENS.map((s) => turn(true, 5, 1, s));
  assert.ok(a < b && b < c);
});
if (process.env.IN) for (const [b, v] of [[false, 3.5], [true, 6]]) for (const h of [0.15, 0.5, 1, 2]) console.log(b ? 'xe' : 'chạy', h + 's', old(b, v, h).toFixed(0), '->', turn(b, v, h).toFixed(0));

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BD, KEYS, normal, sizes } from '../../src/character/body.js';
test('số đo chuẩn đúng bảng ở chiều cao chuẩn, cao hơn thì vòng to hơn', () => {
  const a = normal('m', 'fit', 170);
  assert.deepEqual([a.vai, a.nguc, a.eo], [41.5, 91, 75]);
  assert.ok(normal('m', 'fit', 185).nguc > a.nguc && normal('m', 'fit', 155).vai < a.vai);
});
test('nam bình thường không còn dáng thể hình: ngực trừ eo dưới 20 cm', () => {
  for (const t of ['slim', 'run', 'fit', 'cyc']) { const a = normal('m', t, 170); assert.ok(a.nguc - a.eo <= 18 && a.vai < 42, t); }
});
test('chỉnh tay được giữ, ngoài khoảng thì kéo về giới hạn', () => {
  const s = sizes({ g: 'f', body: 'fit', h: 158, m_eo: 70, m_vai: 99 });
  assert.equal(s.eo, 70); assert.equal(s.vai, BD.keys.vai.max); assert.equal(s.mong, 90);
});
test('mọi kiểu người có đủ số đo trong khoảng cho phép', () => {
  for (const g of ['m', 'f']) for (const t in BD[g].types) { const n = normal(g, t, BD[g].ref); assert.equal(BD[g].types[t].cm.length, KEYS.length); for (const k of KEYS) assert.ok(n[k] >= BD.keys[k].min && n[k] <= BD.keys[k].max, g + t + k); }
});

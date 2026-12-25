import test from 'node:test';
import assert from 'node:assert/strict';
import { createSave, upgrade, KEY, VERSION } from '../../src/storage/save.js';

const box = (o = {}) => {
  const m = new Map(Object.entries(o));
  return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) };
};

test('lưu rồi mở lại', () => {
  const b = box();
  createSave(b).set('tod', 3);
  assert.equal(createSave(b).get('tod', 0), 3);
  assert.equal(JSON.parse(b.m.get(KEY)).v, VERSION);
});
test('nhận lại cài đặt và trang phục của bản web cũ', () => {
  const s = createSave(box({ cvq: '1', cvl: '{"hair":"pony"}', cvs: '{"v":0.4}', cvp: 'hỏng' }));
  assert.equal(s.get('quality'), 1);
  assert.deepEqual(s.get('look'), { hair: 'pony' });
  assert.equal(s.get('sound').v, 0.4);
  assert.equal(s.get('pads', 0), 0);
});
test('file hỏng thì về mặc định, không sập', () => {
  for (const x of ['{', '[]', 'null', '{"v":"x"}']) assert.equal(createSave(box({ [KEY]: x })).get('tod', 7), 7);
});
test('file của app mới hơn: không ghi đè', () => {
  const t = JSON.stringify({ v: 99, settings: { tod: 2 } });
  const b = box({ [KEY]: t });
  assert.equal(createSave(b).set('tod', 1), false);
  assert.equal(b.m.get(KEY), t);
  assert.throws(() => upgrade({ v: 99 }));
});
test('xuất, nhập; file sai không làm mất dữ liệu', () => {
  const a = createSave(box());
  a.set('watch', 2);
  const b = createSave(box());
  b.set('watch', 1);
  for (const x of ['abc', '{}', 'null', '{"v":99,"settings":{}}']) assert.throws(() => b.importText(x));
  assert.equal(b.get('watch'), 1);
  b.importText(a.exportText());
  assert.equal(b.get('watch'), 2);
});
test('bộ nhớ bị chặn vẫn chơi được', () => {
  const s = createSave({ getItem() { throw 1; }, setItem() { throw 1; } });
  assert.equal(s.set('tod', 2), false);
  assert.equal(s.get('tod'), 2);
});
test('nâng từ bản 2: giữ đồ đang mặc, thưởng xu theo quãng đường', () => {
  const look = { top: 'jersey', bike: 'mtb', shoe: 'sneak' };
  const d = upgrade({ v: 2, settings: { look }, game: { level: 4, total: { runKm: 20, bikeKm: 10 } } });
  assert.equal(d.v, VERSION); assert.equal(d.game.eq.bike, 'mtb'); assert.ok(d.game.own.includes('top:jersey')); assert.equal(d.game.xu, 300); assert.equal(d.game.level, 4);
  assert.equal(upgrade({ v: 2, settings: {}, game: null }).game, null);
});

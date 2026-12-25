import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../../src/game/rules.js';
import * as shop from '../../src/shop/shop.js';
import * as coach from '../../src/coach/coach.js';
const { S } = shop;
const go = (g, km, o = {}) => {
  const { effort = 0.76, bike = false, walk = false } = o, v = bike ? 5 : 2.6, n = Math.ceil(km / 0.02);
  for (let i = 0; i < n; i++) R.move(g, { km: km / n, v, effort, bike, walk, sec: ((km / n) * 1000) / v });
};
test('xu theo km và nhiệm vụ', () => {
  const g = R.newGame(), x = g.xu;
  go(g, 2); assert.ok(Math.abs(g.xu - x - 20) < 1e-6);
  go(g, 5, { bike: true }); assert.ok(Math.abs(g.xu - x - 40) < 1e-6);
  const y = g.xu; g.today.runKm = 99; g.today.fastKm = 9; const d = R.checkQuests(g).done.length; assert.equal(Math.round(g.xu - y), 20 * d);
});
test('mua đồ: thiếu xu thì không mua, đủ thì trừ đúng và chỉ trả một lần', () => {
  const g = R.newGame(), look = { ...g.eq, shoe: 'tempo', hat: 'cap' };
  assert.equal(shop.buyWear(g, look), false); assert.equal(g.xu, S.start.xu); assert.equal(g.own.length, 0);
  g.xu = 1100; assert.ok(shop.buyWear(g, look)); assert.equal(g.xu, 80);
  assert.equal(shop.missing(g, look).length, 0); assert.equal(shop.buyWear(g, look), false); assert.equal(g.xu, 80);
});
test('giày tốt đỡ tốn sức, giày mòn tốn hơn; thay đôi mới thì hết', () => {
  const cost = (eq, km = 0) => { const g = R.newGame(); Object.assign(g.eq, eq); g.wear.shoe[g.eq.shoe] = km; const e = g.energy; go(g, 2); return e - g.energy; };
  const a = cost({ shoe: 'run' }), b = cost({ shoe: 'race' }), c = cost({ shoe: 'run' }, 200);
  assert.ok(b < a * 0.9 && c > a * 1.08);
  const g = R.newGame(); g.wear.shoe.run = 200; g.xu = 200; assert.ok(shop.renewShoe(g)); assert.equal(shop.shoeWear(g), 0); assert.equal(g.xu, 80);
});
test('xe: đạp thì mòn, hết lốp thì chậm một nửa, sửa xong lại như cũ', () => {
  const g = R.newGame(); g.wear.tire = 100; g.wear.chain = 100; const v = R.speedK(g, true);
  go(g, 20, { bike: true }); assert.ok(g.wear.tire < 75 && g.wear.chain < 65);
  g.energy = 100; g.food = g.water = 100; g.wear.tire = 0; assert.ok(R.speedK(g, true) < v * 0.6);
  g.xu = 100; assert.ok(shop.service(g, 'tire') && shop.service(g, 'chain')); assert.equal(g.xu, 50);
  assert.equal(shop.service(g, 'tire'), false); assert.ok(Math.abs(R.speedK(g, true) - v) < 0.02);
});
test('túi có hạn, món ăn ngay có tác dụng ngay, cà phê một lần mỗi ngày', () => {
  const g = R.newGame(); g.xu = 1000; let n = 0; while (shop.buyFood(g, 'gel', R.give)) n++;
  assert.equal(shop.bagUsed(g), S.slots.base); assert.equal(shop.cantFood(g, 'gel'), 'Túi đã đầy');
  g.food = 20; g.energy = 30; assert.ok(shop.buyFood(g, 'pho', R.give)); assert.equal(g.food, 65); assert.equal(g.energy, 50);
  assert.ok(shop.buyFood(g, 'coffee', R.give)); assert.equal(shop.buyFood(g, 'coffee', R.give), false);
});
test('đồ trong nhà và dịch vụ hồi phục', () => {
  const s = (h) => { const g = R.newGame(); g.house = h; g.energy = 10; g.min = 1200; R.sleep(g); return g.energy; };
  assert.equal(Math.round(s(['bed']) - s([])), 10);
  const g = R.newGame(); g.xu = 100; g.sore = 60; assert.ok(shop.buyCare(g, 'massage', R.give)); assert.equal(g.sore, 28); assert.equal(shop.buyCare(g, 'massage', R.give), false);
  g.xu = 600; assert.ok(shop.buyOnce(g, 'house', 'trophy')); assert.equal(shop.buyOnce(g, 'house', 'trophy'), false); assert.equal(g.xu, 100);
});
test('giao đồ: tối đa 2 lần mỗi ngày, trễ giờ còn nửa tiền', () => {
  const g = R.newGame(), x = g.xu; const j = shop.takeJob(g, 0, 1, 150, false); assert.ok(j.pay >= 30 && j.pay <= 80);
  assert.equal(shop.takeJob(g, 0, 1, 150), null); assert.equal(shop.endJob(g), j.pay);
  shop.takeJob(g, 1, 0, 150); g.job.left = 0; assert.equal(shop.endJob(g), Math.round(j.pay / 2)); assert.equal(shop.canJob(g), false); assert.ok(g.xu > x);
});
test('xin nghỉ: bài hôm nay thành ngày nghỉ', () => {
  const g = R.newGame(); assert.equal(coach.session(g).type, 'easy'); g.off = 1; assert.equal(coach.session(g).type, 'rest'); assert.equal(coach.session(g, 3).type, 'tempo');
});
test('nhân vật từ bản trước: thiếu trường mới vẫn đủ', () => {
  const o = R.newGame(); for (const k of ['xu', 'own', 'eq', 'wear', 'part', 'house', 'job', 'off', 'chat', 'unread']) delete o[k]; o.bag = { banana: 2, drink: 1 };
  const g = R.repair(JSON.parse(JSON.stringify(o))); assert.equal(g.xu, S.start.xu); assert.equal(g.eq.shoe, 'run'); assert.equal(g.bag.banana, 2); go(g, 1); R.sleep(g);
});
test('mọi lựa chọn trong phòng thay đồ đều có giá', async () => {
  const src = (await import('node:fs')).readFileSync(new URL('../../src/character/wear.js', import.meta.url), 'utf8');
  for (const [slot, L] of Object.entries(S.wear)) for (const v in L) if (!/^[01]$/.test(v)) assert.ok(src.includes(`['${v}',`), slot + ':' + v);
});
// 8 tuần chơi đều: theo giáo án, đủ nhiệm vụ phần lớn, một chuyến giao đồ mỗi ngày tập
test('cân bằng 8 tuần: khoảng 1.000 xu mỗi tuần, mua dần được đồ, không dư thừa', () => {
  const g = R.newGame({ per: 4, goal: 10 }), log = []; let sum = 0, food = 0;
  const wish = [['shoe', 'run', 0], ['top', 'singlet'], ['hat', 'cap'], ['shoe', 'tempo'], ['watch', 1], ['bike', 'fixie'], ['shoe', 'race'], ['bike', 'road']];
  let wi = 1;
  for (let i = 0; i < 56; i++) {
    R.doAct(g, 'breakfast'); const s = coach.session(g), x0 = g.xu;
    if (s.type === 'bike') go(g, s.km, { bike: true }); else if (s.km) { go(g, s.km - s.fast + 0.02); if (s.fast) go(g, s.fast + 0.02, { effort: 1 }); }
    if (s.type !== 'rest') { shop.takeJob(g, 0, 1, 180, false); shop.endJob(g); }
    R.doAct(g, 'work'); R.event(g, 'tap'); for (let j = 0; j < 8; j++) R.event(g, 'jump'); for (let j = 0; j < 4; j++) R.event(g, 'greet');
    go(g, 1, { walk: true }); R.doAct(g, 'stretch'); R.checkQuests(g); sum += g.xu - x0;
    for (const f of ['pho', 'gel']) if (g.xu > 60 && s.type !== 'rest') { const y = g.xu; if (shop.buyFood(g, f, R.give)) food += y - g.xu; }
    if (g.wear.tire < 30) shop.service(g, 'tire'); if (g.wear.chain < 30) shop.service(g, 'chain'); if (shop.shoeWear(g) > 1) shop.renewShoe(g);
    while (wi < wish.length) { const look = { ...g.eq, [wish[wi][0]]: wish[wi][1] }; if (shop.missing(g, look).length && !shop.buyWear(g, look)) break; g.eq = shop.eqOf(look); log.push(`ngày ${g.day}: ${wish[wi].join(' ')}`); wi++; }
    R.doAct(g, 'dinner'); sum += 0; R.sleep(g);
  }
  if (process.env.IN) console.log('mỗi tuần', Math.round(sum / 8), 'xu; ăn uống', Math.round(food / 8), 'xu;', log.join(' | '), '; còn', Math.round(g.xu));
  assert.ok(sum / 8 > 700 && sum / 8 < 1400, 'mỗi tuần ' + sum / 8);
  assert.ok(wi >= 5 && wi < wish.length, 'mua được ' + wi);
});

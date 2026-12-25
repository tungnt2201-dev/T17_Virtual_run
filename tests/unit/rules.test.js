import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../../src/game/rules.js';
import * as coach from '../../src/coach/coach.js';
import { createSave } from '../../src/storage/save.js';

const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} khác ${b}`);
// Đi `km` với mức gắng sức cho trước, tốc độ m/s
const go = (g, km, { effort = 0.76, bike = false, walk = false, v = bike ? 5.5 : 2.6 } = {}) => {
  const n = Math.ceil(km / 0.01), d = km / n;
  for (let i = 0; i < n; i++) R.move(g, { km: d, v, effort, bike, walk, sec: (d * 1000) / v });
};
const plain = (o) => ({ ...R.newGame(o), });

test('XP lên cấp: 100 + 40 × (cấp − 1), dư thì chuyển tiếp', () => {
  assert.equal(R.xpNeed(1), 100);
  assert.equal(R.xpNeed(29), 1220);
  const g = plain();
  assert.equal(R.addXp(g, 250), 2);
  assert.deepEqual([g.level, g.xp], [3, 10]);
  R.addXp(g, 1e6);
  assert.equal(g.level, 30);
});
test('XP theo km: chạy 10, đạp 4', () => {
  const a = plain(), b = plain();
  go(a, 3); go(b, 5, { bike: true });
  near(a.today.xp, 30, 1e-6); near(b.today.xp, 20, 1e-6);
});
test('năng lượng tối đa +2 mỗi cấp', () => {
  const g = plain(); g.level = 11;
  assert.equal(R.energyMax(g), 120);
});
test('chạy nhanh tốn hơn chạy nhẹ, đạp xe tốn ít nhất, sức bền cao thì đỡ tốn', () => {
  const cost = (o, s = 10) => { const g = plain(); g.stats.endurance = s; const e = g.energy; go(g, 2, o); return (e - g.energy) / 2; };
  const easy = cost({}), fast = cost({ effort: 1 }), bike = cost({ bike: true });
  assert.ok(easy > 7.5 && easy < 9.5 && fast > 11 && fast < 14 && bike > 2.5 && bike < 3.6, [easy, fast, bike].join());
  assert.ok(cost({}, 90) < easy * 0.75);
});
test('hết năng lượng: không âm, tính là đi bộ, không "chết"', () => {
  const g = plain(); g.energy = 5;
  go(g, 5);
  assert.equal(g.energy, 0);
  assert.ok(R.exhausted(g) && g.today.walkKm > 3 && g.today.runKm < 1.5);
});
test('tốc độ: tăng theo chỉ số, giảm khi mệt và thiếu nước', () => {
  const g = plain(), k = R.speedK(g, false);
  g.stats.speed = 90; const fit = R.speedK(g, false);
  assert.ok(k > 0.7 && k < 0.85 && fit > 1 && fit < 1.15);
  g.energy = 2; assert.ok(R.speedK(g, false) < fit * 0.9);
  g.energy = 100; g.water = 10; assert.ok(R.speedK(g, false) < fit);
});
test('ăn uống: chuối có hạn, bữa sáng một lần, đúng giờ', () => {
  const g = plain(); g.energy = 50; g.bag.banana = 2;
  assert.ok(R.eat(g, 'banana') && R.eat(g, 'banana'));
  assert.equal(R.eat(g, 'banana'), false);
  assert.equal(g.energy, 70);
  assert.ok(R.doAct(g, 'breakfast'));
  assert.equal(R.doAct(g, 'breakfast'), false);
  assert.equal(R.canDo(g, 'dinner'), false);
  assert.equal(R.canSleep(g), false);
  assert.ok(R.doAct(g, 'work'));
  assert.equal(R.clock(g.min), '17:00');
  assert.ok(R.canDo(g, 'dinner') && R.canSleep(g));
});
test('ngủ đủ hồi 70, thức khuya hồi 45', () => {
  const f = (min) => { const g = plain(); g.level = 30; g.stats.recovery = 1; g.energy = 60; g.min = min; R.sleep(g); return g.energy - 60; };
  near(f(1260), 70, 1); near(f(1330), 45, 1);
});
test('chạy liền: dừng lâu thì tính lại từ đầu', () => {
  const g = plain();
  go(g, 1);
  R.move(g, { km: 0, v: 0, effort: 0, sec: 60 });
  go(g, 0.4);
  near(g.today.longest, 1, 1e-6); near(g.today.cont, 0.4, 1e-6);
});
test('lên hạng cần cả cấp và cột mốc chạy liền', () => {
  const g = plain(); g.level = 7;
  assert.equal(R.rankOf(g), 0);
  g.best.longest = 2; assert.equal(R.rankOf(g), 1);
  g.best.longest = 50; assert.equal(R.rankOf(g), 1);
});
test('nhiệm vụ: 3 cái, cố định theo ngày, thưởng một lần, bài tốc độ đòi đoạn nhanh', () => {
  for (const per of [3, 4, 5])
    for (let d = 1; d <= 70; d++) {
      const g = plain({ per }); g.day = d;
      const q = R.pickQuests(g);
      assert.equal(q.length, 3); assert.equal(new Set(q.map((x) => x.id)).size, 3);
      assert.deepEqual(q, R.pickQuests(g));
      assert.ok(q.every((x) => x.n > 0 && x.xp >= 20 && x.xp <= 100 && !x.text.includes('{')));
    }
  const g = plain(); g.day = 3; g.quests = R.pickQuests(g);
  const c = g.quests[0];
  go(g, c.n + 0.01); assert.equal(R.checkQuests(g).done.includes(c), false);
  go(g, c.fast + 0.01, { effort: 1, v: 3.2 }); assert.ok(R.checkQuests(g).done.includes(c));
  assert.equal(R.checkQuests(g).done.length, 0);
});
test('mỏi quá thì tập không lên sức', () => {
  const g = plain(); go(g, 6);
  const a = R.trainGain(g).endurance; g.sore = 85;
  assert.ok(a > 0.3); assert.equal(R.trainGain(g).endurance, 0);
});
test('huấn luyện viên: chê chạy nhanh trong bài nhẹ, khen đúng bài', () => {
  const g = plain(); go(g, 5.2, { effort: 1, v: 3.2 }); R.checkQuests(g);
  assert.equal(coach.cue(g, { fastSec: 20 }), 'tooFast');
  assert.match(coach.review(g, { ses: coach.session(g) }).fix, /100%/);
  const h = plain(); go(h, h.quests[0].n + 0.1); R.checkQuests(h);
  const r = coach.review(h, { ses: coach.session(h) });
  assert.equal(r.fix, coach.C.fix.ok[0]); assert.ok(r.stars >= 2);
  h.energy = 0; assert.equal(coach.cue(h, {}), 'empty');
});
test('mọi câu huấn luyện đủ 3 giọng', () => {
  for (const g of ['live', 'good', 'fix']) for (const k in coach.C[g]) assert.equal(coach.C[g][k].length, 3, k);
});
const week = (g, km) => { for (let i = 0; i < 7; i++) g.log.push({ d: g.day - 6 + i, run: km / 7, fast: 0, walk: 0, bike: 0, xp: 0, type: 'easy', ok: true }); };
test('tổng kết tuần: tăng quá 10% thì cảnh báo và không tăng tiếp', () => {
  const g = plain(); g.day = 7; week(g, 14); g.day = 14; week(g, 20); g.plan.weekKm = 15;
  const w = coach.weekly(g);
  assert.match(w.tips[0], /43%/); assert.equal(w.next, 15);
  const h = plain(); h.day = 7; week(h, 14); h.day = 14; week(h, 14.7); h.plan.weekKm = 14.7;
  assert.ok(coach.weekly(h).next <= 14.7 * 1.1);
});
test('tuần cuối mùa giảm tải', () => {
  const g = plain(); g.day = 49; g.plan.weekKm = 20; week(g, 20);
  assert.equal(coach.weekly(g).next, 12);
});
test('lưu giữa chừng, mở lại: chơi tiếp cho kết quả như nhau', () => {
  const b = new Map(), st = { getItem: (k) => b.get(k) ?? null, setItem: (k, v) => void b.set(k, v) };
  const a = plain(); go(a, 2);
  createSave(st).setGame(a);
  const c = R.repair(createSave(st).game());
  assert.deepEqual(c, a);
  for (const g of [a, c]) { go(g, 1); R.checkQuests(g); R.doAct(g, 'work'); R.sleep(g); }
  assert.deepEqual(c, a);
});
test('dữ liệu hỏng hoặc thiếu vẫn sửa được', () => {
  for (const x of [null, 5, {}, { day: 'x' }]) assert.equal(R.repair(x), null);
  const g = R.repair({ day: 4, energy: null, stats: { speed: 33 }, plan: { goal: 7 }, quests: [], level: 99 });
  assert.equal(g.stats.speed, 33); assert.equal(g.stats.will, 10); assert.equal(g.energy, 100); assert.equal(g.plan.goal, 5); assert.equal(g.level, 30); assert.equal(g.quests.length, 3);
});

// Người chơi đều đặn: theo giáo án, ăn đủ, ngủ đúng giờ
function play(days, o, log) {
  const g = R.newGame(o);
  let low = 100;
  for (let i = 0; i < days; i++) {
    R.doAct(g, 'breakfast');
    const s = coach.session(g);
    if (s.type === 'bike') go(g, s.km, { bike: true });
    else if (s.km) { go(g, s.km - s.fast + 0.02); if (s.fast) go(g, s.fast + 0.02, { effort: 1, v: 3.2 }); }
    low = Math.min(low, g.energy);
    R.doAct(g, 'work'); R.event(g, 'tap');
    go(g, 1.5, { walk: true, v: 1.4 }); for (let j = 0; j < 6; j++) R.event(g, 'jump');
    for (let j = 0; j < 4; j++) R.event(g, 'greet');
    R.doAct(g, 'stretch'); R.doAct(g, 'dinner'); R.checkQuests(g);
    R.sleep(g);
    if (log && g.day % 14 === 1) console.log(`ngày ${g.day} cấp ${g.level} hạng ${g.rank} tuần ${g.plan.weekKm}km bền ${g.stats.endurance.toFixed(0)} tốc ${g.stats.speed.toFixed(0)} chân ${g.stats.legs.toFixed(0)} kt ${g.stats.tech.toFixed(0)} hp ${g.stats.recovery.toFixed(0)} yc ${g.stats.will.toFixed(0)} sức ${g.energy.toFixed(0)} thấp nhất ${low.toFixed(0)} mỏi ${g.sore.toFixed(0)}`);
  }
  return { g, low };
}
test('cân bằng: 140 ngày đều đặn thì gần cấp cao nhất, không kiệt sức kinh niên', () => {
  const { g, low } = play(140, { goal: 42, per: 5 }, process.env.IN);
  assert.ok(g.level >= 20 && g.level <= 30, 'cấp ' + g.level);
  assert.ok(g.stats.endurance > 45 && g.stats.endurance < 95);
  assert.ok(low > 0 && g.sore < 60);
  const w = play(7, {}).g;
  assert.ok(w.level >= 3 && w.level <= 7, 'tuần đầu cấp ' + w.level);
});

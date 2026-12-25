// Luật chơi: hàm thuần trên một đối tượng g (lưu được bằng JSON). Không đụng tới đồ họa, giờ máy hay số ngẫu nhiên.
// Quãng đường tính bằng km trong game, giờ trong ngày tính bằng phút.
import B from '../../data/balance.json' with { type: 'json' };
import LV from '../../data/levels.json' with { type: 'json' };
import Q from '../../data/quests.json' with { type: 'json' };
import * as coach from '../coach/coach.js';
import * as shop from '../shop/shop.js';

export { B, LV, Q };
const FOOD = shop.S.food;
export const clamp = (x, a = 0, b = 100) => Math.max(a, Math.min(b, x));
const lerp = (a, b, k) => a + (b - a) * clamp(k, 0, 1);

const today = () => ({
  runKm: 0,
  easyKm: 0,
  fastKm: 0,
  walkKm: 0,
  bikeKm: 0,
  bikeFastKm: 0,
  longest: 0,
  cont: 0,
  still: 0,
  steadyMin: 0,
  steadyV: 0,
  jumps: 0,
  climbs: 0,
  greets: 0,
  taps: 0,
  sits: 0,
  stretch: 0,
  xp: 0,
  minWater: 100,
  acts: {},
  xu: 0,
  jobs: 0,
});

export function newGame({ goal = 5, per = 4, voice = 0 } = {}) {
  const g = {
    day: 1,
    min: B.wake,
    level: 1,
    xp: 0,
    rank: 0,
    stats: Object.fromEntries(Object.keys(LV.stats).map((k) => [k, LV.statStart])),
    energy: B.energy.base,
    food: 70,
    water: 85,
    sore: 0,
    form: B.form.start,
    bag: bagFull(),
    today: today(),
    quests: [],
    streak: 0,
    idle: 0,
    best: { longest: 0 },
    total: { runKm: 0, bikeKm: 0, days: 0 },
    plan: { goal, per, voice, weekKm: coach.C.firstWeekKm },
    log: [],
    report: null,
    lastWeek: null,
    xu: shop.S.start.xu,
    own: [],
    eq: { ...shop.S.start.eq },
    wear: { shoe: { run: shop.S.start.shoeKm }, tire: shop.S.start.tire, chain: shop.S.start.chain },
    part: [],
    house: [],
    job: null,
    off: 0, // ngày xin nghỉ gần nhất
    chat: [],
    unread: 0,
  };
  g.quests = pickQuests(g);
  return g;
}
const bagFull = (g) =>
  Object.fromEntries(
    Object.entries(FOOD)
      .filter(([, v]) => v.daily)
      .map(([k, v]) => [k, v.daily + (g?.house.includes('fridge') ? 1 : 0)]),
  );

// Ghép dữ liệu đã lưu với cấu trúc đầy đủ, để bản cũ thiếu trường hoặc số hỏng vẫn chạy
export function repair(x) {
  if (!x || typeof x !== 'object' || !Number.isInteger(x.day) || x.day < 1) return null;
  const mix = (a, b) => {
    for (const k in a) {
      const u = a[k],
        v = b?.[k];
      if (Array.isArray(u) || u === null) a[k] = Array.isArray(u) ? (Array.isArray(v) ? v : u) : (v ?? u);
      else if (typeof u === 'object') a[k] = mix(u, v);
      else if (typeof v === typeof u && (typeof v !== 'number' || Number.isFinite(v))) a[k] = v;
    }
    return a;
  };
  const g = mix(newGame(), x);
  g.level = clamp(Math.floor(g.level), 1, LV.max);
  g.today.acts = { ...(x.today?.acts ?? {}) };
  if (!coach.C.goals[g.plan.goal]) g.plan.goal = 5;
  if (!coach.C.weeks[g.plan.per]) g.plan.per = 4;
  g.wear.shoe = { ...g.wear.shoe, ...(x.wear?.shoe ?? {}) };
  for (const k in FOOD) if (x.bag?.[k] >= 0) g.bag[k] = x.bag[k];
  if (!g.quests.length) g.quests = pickQuests(g);
  return g;
}

// ---- cấp, hạng
export const xpNeed = (level) => LV.xpBase + LV.xpStep * (level - 1);
export const energyMax = (g) => B.energy.base + B.energy.perLevel * (g.level - 1);
export function addXp(g, n) {
  g.xp += n;
  g.today.xp += n;
  let up = 0;
  while (g.level < LV.max && g.xp >= xpNeed(g.level)) {
    g.xp -= xpNeed(g.level);
    g.level++;
    up++;
    g.energy = Math.min(energyMax(g), g.energy + 10);
  }
  if (g.level >= LV.max) g.xp = Math.min(g.xp, xpNeed(LV.max));
  return up;
}
export function rankOf(g) {
  let r = 0;
  LV.ranks.forEach((k, i) => {
    if (i === r + 1 && g.level >= k.level && g.best.longest >= k.run) r = i;
  });
  return Math.max(r, g.rank);
}

// ---- thể lực khi vận động
export function speedK(g, bike) {
  const s = bike ? (g.stats.speed + g.stats.legs) / 2 : g.stats.speed;
  return (
    (B.speed.floor + (B.speed.span * s) / 100) *
    lerp(0.85, 1, g.energy / B.energy.tired) *
    shop.effects(g)[bike ? 'bv' : 'v'] *
    (g.water < 20 ? 0.92 : 1) *
    (g.food < 15 ? 0.95 : 1) *
    (0.97 + (0.06 * g.form) / 100)
  );
}
export const exhausted = (g) => g.energy <= 0;

const costK = (g) =>
  (1.12 - (0.42 * g.stats.endurance) / 100) *
  (1 - (0.12 * g.stats.tech) / 100) *
  (g.water < 25 ? 1.2 : 1) *
  (g.food < 20 ? 1.15 : 1) *
  (g.sore > B.sore.warn ? 1.15 : 1);

// Một khung hình: km đã đi, v tốc độ (m/s), effort = v / tốc độ tối đa hiện có, sec = giây trong game
export function move(g, { km, v, effort, bike, walk, sec }) {
  const t = g.today,
    E = B.energy;
  pass(g, sec / 60);
  if (v < 0.3) {
    if ((t.still += sec) > 40) t.cont = 0;
    t.steadyV = 0;
    return 0;
  }
  t.still = 0;
  const fast = effort >= B.speed.fastFrom,
    K = costK(g),
    F = shop.effects(g);
  if (bike) {
    t.bikeKm += km;
    if (fast) t.bikeFastKm += km;
    g.energy -= km * (fast ? E.bikeFast : E.bikeEasy) * K * F.be;
    g.sore += km * B.sore.bike * F.bsore;
  } else if (walk || exhausted(g)) {
    t.walkKm += km;
    g.energy -= km * E.walk;
    g.sore += km * B.sore.walk;
  } else {
    t.runKm += km;
    t[fast ? 'fastKm' : 'easyKm'] += km;
    t.cont += km;
    if (t.cont > t.longest) t.longest = t.cont;
    g.energy -= km * (fast ? E.runFast : E.runEasy) * K * F.e;
    g.sore += km * (fast ? B.sore.runFast : B.sore.runEasy) * F.sore * (1 - (0.4 * g.stats.endurance) / 100);
  }
  const w = bike ? 'bike' : 'run',
    half = walk && !bike ? 0.4 : 1;
  g.food = clamp(g.food - km * B.food[w] * half);
  g.water = clamp(g.water - km * B.water[w] * half * F.water);
  shop.useUp(g, km, bike);
  shop.earn(g, km * shop.S.earn[bike ? 'bikeKm' : walk || exhausted(g) ? 'walkKm' : 'runKm']);
  t.minWater = Math.min(t.minWater, g.water);
  g.energy = Math.max(0, g.energy);
  g.sore = clamp(g.sore);
  // nhịp đều: tốc độ không lệch quá 12%
  if (!t.steadyV || Math.abs(v - t.steadyV) > t.steadyV * 0.12) t.steadyV = v;
  else t.steadyMin += sec / 60;
  const night = bike && g.min >= 1080 && g.part.includes('light') ? 1.2 : 1;
  return addXp(g, km * night * (bike ? B.xp.bike : walk || exhausted(g) ? B.xp.walk : B.xp.run));
}
// Thời gian trôi
export function pass(g, minutes) {
  g.min = Math.min(1439, g.min + minutes);
  g.food = clamp(g.food - (B.food.hour * minutes) / 60);
  g.water = clamp(g.water - (B.water.hour * minutes) / 60);
}
export const give = (g, a) => {
  g.energy = clamp(g.energy + (a.energy ?? 0), 0, energyMax(g));
  g.food = clamp(Math.max(g.food + (a.food ?? 0), a.foodTo ?? 0));
  g.water = clamp(Math.max(g.water + (a.water ?? 0), a.waterTo ?? 0));
  g.sore = clamp(g.sore - (a.sore ?? 0));
};
export function event(g, name) {
  const t = g.today;
  if (name === 'jump') (t.jumps++, (g.sore = clamp(g.sore + B.sore.jump)));
  else if (name === 'climb') t.climbs++;
  else if (name === 'greet') t.greets++;
  else if (name === 'tap') (t.taps++, give(g, { water: B.water.tap }));
  else if (name === 'sit' && t.sits < B.sit.perDay) (t.sits++, give(g, B.sit));
}
export function eat(g, item) {
  if (!FOOD[item] || !(g.bag[item] > 0)) return false;
  g.bag[item]--;
  give(g, FOOD[item]);
  return true;
}

// ---- việc ở nhà
export function canDo(g, id) {
  const a = B.acts[id];
  return !!a && (g.today.acts[id] ?? 0) < (a.perDay ?? 1) && g.min >= a.from && g.min < a.to;
}
export function doAct(g, id) {
  if (!canDo(g, id)) return false;
  const a = B.acts[id];
  if (id === 'work') g.min = B.workUntil;
  else pass(g, a.minutes);
  give(g, a);
  if (/breakfast|dinner/.test(id) && g.house.includes('kitchen')) give(g, { energy: 6 });
  if (id === 'stretch' && g.house.includes('roller')) give(g, { sore: 7 });
  g.today.acts[id] = (g.today.acts[id] ?? 0) + 1;
  if (id === 'stretch') g.today.stretch++;
  return true;
}
export const canSleep = (g) => g.min >= B.sleepFrom;

// ---- nhiệm vụ
const seed = (n) => {
  let s = (n * 2654435761) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
export function pickQuests(g) {
  const s = coach.session(g),
    out = [coach.sessionQuest(s)],
    used = new Set();
  // không trùng với bài của huấn luyện viên, và ngày nghỉ thì không giao việc nặng
  if (s.type === 'rest') ['run', 'bike', 'skill'].forEach((k) => used.add(k));
  else used.add(s.type === 'bike' ? 'bike' : 'run');
  const r = seed(g.day),
    pool = Q.pool.filter(
      (q) =>
        !(s.type === 'rest' && (q.id === 'stretch' || q.id === 'climb')) &&
        !(q.id === 'fast' && (s.type === 'easy' || s.type === 'long')),
    );
  while (out.length < Q.daily) {
    const left = pool.filter(
      (q) =>
        !used.has(q.group) ||
        (s.type === 'rest' && !out.some((o) => o.id === q.id) && (q.group === 'fun' || q.group === 'care')),
    );
    const q = left[Math.floor(r() * left.length)];
    used.add(q.group);
    const n = Math.max(q.step, Math.round((q.base + q.perLevel * (g.level - 1)) / q.step) * q.step);
    out.push({
      id: q.id,
      text: q.text.replace('{n}', String(n).replace('.', ',')),
      key: q.key,
      n,
      xp: q.xp,
      done: false,
    });
  }
  return out;
}
export const progress = (g, q) => Math.min(q.n, g.today[q.key] ?? 0);
// Trả về các nhiệm vụ vừa xong
export function checkQuests(g) {
  const done = [];
  for (const q of g.quests)
    if (!q.done && progress(g, q) >= q.n - 1e-9 && (!q.fast || g.today.fastKm >= q.fast)) {
      q.done = true;
      done.push(q);
    }
  let up = 0;
  for (const q of done) {
    up += addXp(g, q.xp);
    shop.earn(g, shop.S.earn.quest);
  }
  return { done, up };
}

// ---- ngủ, sang ngày
export function trainGain(g, late) {
  const t = g.today,
    src = {
      ...t,
      slept: late ? 0 : 1,
      quests: g.quests.filter((q) => q.done).length,
      streakDay: g.streak > 0 ? 1 : 0,
      jumps: Math.min(20, t.jumps),
    };
  const tired = g.sore >= B.sore.max ? 0 : g.sore > B.sore.warn ? 0.5 : 1,
    out = {};
  for (const k in LV.stats) {
    let s = 0;
    for (const f in LV.gain[k]) s += LV.gain[k][f] * src[f];
    if (k !== 'recovery' && k !== 'will') s *= tired;
    s *= shop.effects(g)[k] ?? 1;
    out[k] = Math.min(LV.gain.dayMax, s) * Math.max(0, 1 - g.stats[k] / 105);
  }
  return out;
}
export function sleep(g) {
  const t = g.today,
    late = g.min >= B.lateFrom,
    ses = coach.session(g);
  const trained = t.runKm + t.walkKm * 0.5 + t.bikeKm / 3 >= 1.5;
  g.streak = trained || ses.type === 'rest' ? g.streak + 1 : 0;
  g.idle = trained ? 0 : g.idle + 1;
  const bonus = g.streak > 0 && g.streak % 7 === 0 ? shop.S.earn.streak7 : 0;
  if (bonus) shop.earn(g, bonus);
  const gain = trainGain(g, late),
    record = t.longest > g.best.longest + 0.05;
  for (const k in gain) g.stats[k] = clamp(g.stats[k] + gain[k], 1, 100);
  if (record) g.best.longest = t.longest;
  const r0 = g.rank;
  g.rank = rankOf(g);
  const rec = {
    d: g.day,
    run: t.runKm,
    fast: t.fastKm,
    walk: t.walkKm,
    bike: t.bikeKm,
    xp: Math.round(t.xp),
    xu: Math.round(t.xu),
    type: ses.type,
    ok: g.quests[0].done,
    q: g.quests.filter((q) => q.done).length,
    sore: Math.round(g.sore),
  };
  for (const k of ['run', 'fast', 'walk', 'bike']) rec[k] = Math.round(rec[k] * 100) / 100;
  g.log.push(rec);
  if (g.log.length > 7 * coach.C.seasonWeeks) g.log.shift();
  g.total.runKm += t.runKm;
  g.total.bikeKm += t.bikeKm;
  g.total.days++;
  const report = {
    day: g.day,
    rec,
    gain,
    late,
    bonus,
    rankUp: g.rank > r0 ? LV.ranks[g.rank].name : '',
    review: coach.review(g, { ses, late, record }),
    week: g.day % 7 === 0 ? coach.weekly(g) : null,
    season: g.day % (7 * coach.C.seasonWeeks) === 0 ? coach.season(g) : null,
  };
  if (report.week) g.plan.weekKm = report.week.next;
  // qua đêm
  g.form = clamp(g.form + (trained ? B.form.train : g.idle > B.form.idleAfter ? -B.form.idle : 0));
  g.energy = clamp(
    g.energy +
      (late ? B.energy.sleepLate : B.energy.sleep) +
      0.15 * g.stats.recovery +
      (g.house.includes('bed') ? 10 : 0),
    B.energy.wakeMin,
    energyMax(g),
  );
  g.sore = clamp(
    g.sore - (late ? B.sore.sleepLate : B.sore.sleep) - 0.1 * g.stats.recovery - (g.house.includes('chair') ? 8 : 0),
  );
  g.food = clamp(g.food - B.food.night, 15);
  g.water = clamp(g.water - B.water.night, 25);
  g.day++;
  g.min = B.wake;
  g.today = today();
  const free = bagFull(g);
  for (const k in free) g.bag[k] = Math.max(g.bag[k] ?? 0, free[k]);
  g.job = null;
  g.quests = pickQuests(g);
  g.report = report;
  return report;
}
export const todOf = (min) => (min < 510 ? 0 : min < 990 ? 1 : min < 1080 ? 2 : 3);
export const clock = (min) => `${Math.floor(min / 60)}:${String(Math.floor(min % 60)).padStart(2, '0')}`;
export const km = (x, d = 1) => x.toFixed(d).replace(/\.0+$/, '').replace('.', ',');

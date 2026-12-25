// Huấn luyện viên: giáo án và nhận xét theo luật, chạy trên máy. Hàm thuần.
import C from '../../data/coach.json' with { type: 'json' };
export { C };

const f1 = (x) => (Math.round(x * 10) / 10).toString().replace('.', ',');
const say = (g, group, key, x) => C[group][key][g.plan.voice].replace('{x}', x ?? '');
export const weekOf = (day) => Math.floor((day - 1) / 7); // tuần thứ mấy, từ 0
export const isTaper = (week) => week % C.seasonWeeks === C.seasonWeeks - 1;

// Bài của ngày: loại, số km, phần chạy nhanh
export function session(g, day = g.day) {
  const type = g.off === day ? 'rest' : C.weeks[g.plan.per][(day - 1) % 7],
    s = C.sessions[type];
  const runs = C.weeks[g.plan.per].filter((t) => C.share[t]);
  const sum = runs.reduce((a, t) => a + C.share[t], 0);
  const half = (x) => Math.max(1, Math.round(x * 2) / 2);
  const n = type === 'rest' ? 0 : type === 'bike' ? C.bikeKm : half((g.plan.weekKm * C.share[type]) / sum);
  return {
    type,
    name: s.name,
    how: s.how,
    xp: s.xp,
    km: n,
    fast: type === 'tempo' ? Math.round(n * C.tempoFastShare * 10) / 10 : 0,
  };
}
export function sessionQuest(s) {
  if (s.type === 'rest')
    return { id: 'coach', text: 'Nghỉ: giãn cơ 1 lần', key: 'stretch', n: 1, xp: s.xp, done: false };
  const text = `${s.name} ${f1(s.km)} km` + (s.fast ? `, ${f1(s.fast)} km nhanh` : '');
  return {
    id: 'coach',
    text,
    key: s.type === 'bike' ? 'bikeKm' : 'runKm',
    n: s.km,
    ...(s.fast && { fast: s.fast }),
    xp: s.xp,
    done: false,
  };
}

// Nhắc trong buổi tập: trả về khóa của câu nhắc, hoặc '' nếu không có gì đáng nói
export function cue(g, { fastSec, late }) {
  const s = session(g),
    t = g.today;
  if (g.energy <= 0) return 'empty';
  if (g.energy < 20) return 'low';
  if (g.water < 25) return 'thirsty';
  if (g.food < 20) return 'hungry';
  if (g.sore >= 80) return 'sore';
  if (late) return 'late';
  if ((s.type === 'easy' || s.type === 'long') && fastSec > 8) return 'tooFast';
  if (s.type === 'tempo' && t.runKm > s.km * 0.35 && t.fastKm < 0.05) return 'goFast';
  return '';
}
export const live = (g, key) => say(g, 'live', key);

export function review(g, { ses, late, record }) {
  const t = g.today,
    dist = ses.type === 'bike' ? t.bikeKm : t.runKm,
    fastP = t.runKm ? t.fastKm / t.runKm : 0;
  const any = t.runKm + t.bikeKm + t.walkKm > 0.5;
  let good, fix;
  if (record && t.longest >= 1) good = say(g, 'good', 'long', f1(t.longest));
  else if (ses.type === 'rest' && t.runKm < 1) good = say(g, 'good', 'restOk');
  else if (g.quests[0].done) good = say(g, 'good', 'done');
  else if (t.steadyMin >= 5) good = say(g, 'good', 'steady');
  else good = say(g, 'good', any ? 'moved' : 'none');
  if (g.sore > 60) fix = say(g, 'fix', 'sore', Math.round(g.sore));
  else if (ses.type === 'rest' && t.runKm >= 1) fix = say(g, 'fix', 'restBroken', f1(t.runKm));
  else if ((ses.type === 'easy' || ses.type === 'long') && t.runKm > 1 && fastP > 0.25)
    fix = say(g, 'fix', 'tooFast', Math.round(fastP * 100));
  else if (t.minWater < 20) fix = say(g, 'fix', 'water');
  else if (ses.type !== 'rest' && any && dist < ses.km * 0.95) fix = say(g, 'fix', 'short', f1(ses.km - dist));
  else if (ses.type === 'tempo' && any && t.fastKm < ses.fast) fix = say(g, 'fix', 'tempoShort', f1(t.fastKm));
  else if (ses.km && dist > ses.km * 1.5) fix = say(g, 'fix', 'over', Math.round((dist / ses.km - 1) * 100));
  else if (late) fix = say(g, 'fix', 'late');
  else fix = say(g, 'fix', 'ok');
  const stars = (g.quests[0].done ? 2 : any ? 1 : 0) + (g.quests.every((q) => q.done) ? 1 : 0);
  return { good, fix, stars };
}

const sum = (a, k) => a.reduce((s, r) => s + r[k], 0);
export function weekly(g) {
  const W = weekOf(g.day),
    of = (w) => g.log.filter((r) => weekOf(r.d) === w),
    a = of(W),
    b = of(W - 1);
  const run = sum(a, 'run'),
    prev = sum(b, 'run'),
    fast = sum(a, 'fast');
  const plan = a.filter((r) => r.type !== 'rest').length,
    done = a.filter((r) => r.type !== 'rest' && r.ok).length;
  const T = C.week,
    tips = [],
    up = prev >= 3 ? run / prev - 1 : null,
    pc = (x) => Math.round(Math.abs(x) * 100);
  const put = (k, x) => tips.push(T[k].replace('{x}', x ?? ''));
  if (up === null) W === 0 && put('first');
  else if (up > C.warnGrowth) put('jump', pc(up));
  else put(up < -0.1 ? 'down' : 'steady', pc(up));
  const easy = run ? 1 - fast / run : 1;
  if (run > 3) put(easy < C.easyShare - 0.1 ? 'hard' : 'easyOk', Math.round(easy * 100));
  if (plan - done >= 2) put('missed', plan - done);
  else if (plan === done) put('full');
  // Khối lượng tuần tới: tăng tối đa 8% so với giáo án, dựa trên mức thực tập; tăng quá nhanh thì giữ nguyên
  const cap = C.goals[g.plan.goal].cap;
  let next;
  if (isTaper(W + 1)) {
    next = g.plan.weekKm * C.taper;
    put('taper');
  } else if (isTaper(W)) next = g.plan.weekKm / C.taper;
  else {
    const base = Math.max(g.plan.weekKm * 0.8, Math.min(g.plan.weekKm, run));
    next = up !== null && up > C.warnGrowth ? g.plan.weekKm : base * C.growth;
  }
  next = Math.round(Math.max(C.firstWeekKm * 0.6, Math.min(cap, next)) * 10) / 10;
  return {
    n: W + 1,
    run,
    bike: sum(a, 'bike'),
    prev,
    easy: Math.round(easy * 100),
    plan,
    done,
    xp: sum(a, 'xp'),
    tips,
    next,
  };
}
export function season(g) {
  const a = g.log,
    first = a.slice(0, 7),
    last = a.slice(-14, -7);
  return {
    n: Math.floor(g.day / (7 * C.seasonWeeks)),
    run: sum(a, 'run'),
    bike: sum(a, 'bike'),
    sessions: a.filter((r) => r.ok && r.type !== 'rest').length,
    from: sum(first, 'run'),
    to: sum(last, 'run'),
    longest: g.best.longest,
    level: g.level,
  };
}

// Kinh tế: giá, sở hữu, tác dụng của đồ, hao mòn. Hàm thuần trên nhân vật g.
import S from '../../data/shop.json' with { type: 'json' };
export { S };

export const SLOTS = Object.keys(S.wear);
export const eqOf = (look) => Object.fromEntries(SLOTS.map((k) => [k, look[k] ?? S.start.eq[k]]));
export const price = (slot, v) => S.wear[slot]?.[v] ?? 0;
export const owned = (g, slot, v) => price(slot, v) === 0 || S.start.eq[slot] === v || g.own.includes(slot + ':' + v);
// Món trong bộ đồ đang thử mà chưa mua
export const missing = (g, look) =>
  SLOTS.filter((k) => !owned(g, k, look[k])).map((k) => ({ slot: k, v: look[k], price: price(k, look[k]) }));

const pay = (g, n) => {
  if (!(g.xu >= n)) return false;
  g.xu -= n;
  return true;
};
export const earn = (g, n) => {
  g.xu += n;
  g.today.xu += n;
};
export function buyWear(g, look) {
  const L = missing(g, look);
  if (
    !L.length ||
    !pay(
      g,
      L.reduce((s, x) => s + x.price, 0),
    )
  )
    return false;
  for (const x of L) {
    g.own.push(x.slot + ':' + x.v);
    if (x.slot === 'shoe') g.wear.shoe[x.v] = 0;
    if (x.slot === 'bike') g.wear.tire = g.wear.chain = 100;
  }
  return true;
}
export const shoeWear = (g, v = g.eq.shoe) => (g.wear.shoe[v] ?? 0) / (S.fx.shoe[v]?.life ?? 100);
export const renewPrice = (v) => (v === 'run' ? price('shoe', v) : Math.round(price('shoe', v) * S.renew));
export function renewShoe(g, v = g.eq.shoe) {
  if (v === 'bare' || !pay(g, renewPrice(v))) return false;
  g.wear.shoe[v] = 0;
  return true;
}
export function service(g, k) {
  if (!S.service[k] || g.wear[k] >= 99 || !pay(g, S.service[k].price)) return false;
  g.wear[k] = 100;
  return true;
}
export function buyOnce(g, kind, k) {
  const it = S[kind][k];
  if (!it || g[kind].includes(k) || !pay(g, it.price)) return false;
  g[kind].push(k);
  return true;
}
export const bagSize = (g) => S.slots.base + (S.slots[g.eq.pack] ?? 0);
export const bagUsed = (g) => Object.values(g.bag).reduce((a, b) => a + b, 0);
const used = (g, k) => g.today.acts[k] ?? 0;
// '' nếu mua được, không thì lý do
export function cantFood(g, k) {
  const f = S.food[k];
  if (!f) return 'Không có món này';
  if (g.xu < f.price) return 'Chưa đủ xu';
  if (f.perDay && used(g, 'food_' + k) >= f.perDay) return 'Hôm nay dùng rồi';
  if (f.pocket) return bagUsed(g) >= bagSize(g) ? 'Túi đã đầy' : '';
  return f.food > 20 && g.food > 95 ? 'Đang no rồi' : '';
}
export const buyFood = (g, k, give) => {
  if (cantFood(g, k)) return false;
  const f = S.food[k];
  pay(g, f.price);
  if (f.pocket) g.bag[k] = (g.bag[k] ?? 0) + 1;
  else {
    give(g, f);
    g.today.acts['food_' + k] = used(g, 'food_' + k) + 1;
  }
  return true;
};
export const cantCare = (g, k) =>
  g.xu < S.care[k].price ? 'Chưa đủ xu' : used(g, 'care_' + k) ? 'Hôm nay dùng rồi' : '';
export function buyCare(g, k, give) {
  if (!S.care[k] || cantCare(g, k)) return false;
  const c = S.care[k];
  pay(g, c.price);
  give(g, { sore: c.sore });
  if (c.recovery) g.stats.recovery = Math.min(100, g.stats.recovery + c.recovery);
  g.today.acts['care_' + k] = 1;
  return true;
}

// Tác dụng gộp của đồ đang dùng: hệ số nhân, 1 là không đổi
const memo = { key: null, v: null };
export function effects(g) {
  const q = g.eq,
    w = g.wear,
    worn = shoeWear(g),
    st = worn > 1 ? 2 : worn > 0.8 ? 1 : 0,
    tr = w.tire <= 0 ? 2 : w.tire < 30 ? 1 : 0,
    ch = w.chain < 30 ? 1 : 0,
    key = SLOTS.map((k) => q[k]).join() + st + tr + ch + g.part.length + g.house.length;
  if (memo.key === key) return memo.v;
  const F = { v: 1, e: 1, bv: 1, be: 1, water: 1, sore: 1, bsore: 1, tech: 1, will: 1 };
  for (const k of SLOTS) {
    const f = S.fx[k]?.[q[k]];
    if (!f) continue;
    if (k === 'bike') {
      F.bv *= f.v;
      F.be *= f.e;
    } else for (const n in F) if (typeof f[n] === 'number') F[n] *= f[n];
  }
  F.e *= [1, 1.05, 1.12][st];
  F.sore *= [1, 1.1, 1.35][st];
  F.bv *= [1, 0.92, 0.5][tr] * (ch ? 0.95 : 1);
  F.be *= [1, 1.08, 1.3][tr] * (ch ? 1.1 : 1);
  if (g.part.includes('saddle')) F.bsore *= 0.6;
  if (g.house.includes('trophy')) F.will *= 1.2;
  memo.key = key;
  return (memo.v = F);
}
export function useUp(g, km, bike) {
  const w = g.wear;
  if (bike) {
    const f = S.fx.bike[g.eq.bike]?.wear ?? 1;
    w.tire = Math.max(0, w.tire - km * 1.5 * f * (g.part.includes('tire2') ? 0.5 : 1));
    w.chain = Math.max(0, w.chain - km * 2 * f);
  } else w.shoe[g.eq.shoe] = (w.shoe[g.eq.shoe] ?? 0) + km;
}

// ---- giao đồ: nhận ở ki-ốt này, mang tới ki-ốt kia
export const canJob = (g) => !g.job && g.today.jobs < S.earn.jobsPerDay;
export function takeJob(g, from, to, metres, bike) {
  if (!canJob(g)) return null;
  const [a, b] = S.earn.job;
  g.today.jobs++;
  return (g.job = {
    from,
    to,
    pay: Math.round(Math.min(b, Math.max(a, 20 + metres * 0.22)) / 5) * 5,
    left: Math.round(metres / (bike ? 2.6 : 1.7) + 25),
  });
}
// trễ giờ vẫn được nửa tiền
export function endJob(g) {
  const j = g.job;
  g.job = null;
  if (!j) return 0;
  const n = j.left > 0 ? j.pay : Math.round(j.pay / 2);
  earn(g, n);
  return n;
}

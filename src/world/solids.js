import { M } from '../maps/index.js';
import * as G from './geo.js';

export const { paths, roads, lake, park, plaza, fountain, east, forecourt, discs } = M;
export const axN = (() => {
  const d = [M.axisB[0] - M.axisA[0], M.axisB[1] - M.axisA[1]],
    L = Math.hypot(...d);
  return [d[0] / L, d[1] / L];
})();
export const axis = M.smooth([M.axisA, M.axisB], false, 1);
export const AXW = 8.5;
export const inC = (x, z, o, k = 0) => Math.hypot(x - o.c[0], z - o.c[1]) < o.r + k;
export const bb = (p) => [
  Math.min(...p.map((a) => a[0])),
  Math.min(...p.map((a) => a[1])),
  Math.max(...p.map((a) => a[0])),
  Math.max(...p.map((a) => a[1])),
];
paths.forEach((p) => (p.bb = bb(p.pts)));
roads.forEach((p) => (p.bb = bb(p.pts)));
export const nearL = (x, z, p, k) =>
  x > p.bb[0] - k && z > p.bb[1] - k && x < p.bb[2] + k && z < p.bb[3] + k && G.dist(x, z, p.pts, p.closed) < k;
export const onRoad = (x, z, k = 0) => roads.some((r) => nearL(x, z, r, r.w / 2 + k));
const avoid = (M.avoid || []).map((p) => ({ p, bb: bb(p) }));
export const inAvoid = (x, z, k = 0) =>
  avoid.some(
    (a) =>
      x > a.bb[0] - k &&
      z > a.bb[1] - k &&
      x < a.bb[2] + k &&
      z < a.bb[3] + k &&
      (G.inside(x, z, a.p) || (k > 0 && G.dist(x, z, a.p, true) < k)),
  );
export function hard(x, z, k = 0, skip) {
  if (inAvoid(x, z, k)) return true;
  for (const p of paths) if (p !== skip && nearL(x, z, p, p.w / 2 + k)) return true;
  return (
    inC(x, z, plaza, k) ||
    inC(x, z, east, k) ||
    discs.some((d) => inC(x, z, d, k)) ||
    (skip !== 'f' && G.inside(x, z, forecourt)) ||
    (k > 0 && G.dist(x, z, forecourt, true) < k && skip !== 'f') ||
    (skip !== 'a' && G.dist(x, z, axis) < AXW / 2 + 3 + k)
  );
}

export const lakeOut = M.offset(lake, M.edge ?? 3.4);
export const solids = [];
export const tcol = [];
// Bờ hồ hai tầng (Thanh Xuân): sàn nhô ra mặt nước, bờ dốc, đường thấp
export const bank = M.bank ?? null;
if (bank) bank.steps = []; // bank.js điền khi dựng bậc
if (bank) bank.pier.bb = bb(bank.pier.pts);
// chỉ những sàn chạm mép hồ
export const decks = bank ? [plaza, ...discs].filter((d) => lake.some((p) => inC(p[0], p[1], d, 2))) : [];
// Đường thấp: gần sàn tròn thì dốc dần lên cho liền với mặt sàn
export const lowY = (x, z) => {
  let d = 11;
  for (const o of decks) d = Math.min(d, Math.max(0, Math.hypot(x - o.c[0], z - o.c[1]) - o.r));
  const t = 1 - d / 11;
  return bank.y + (0.05 - bank.y) * t * t * (3 - 2 * t);
};
if (bank) bank.low.yAt = lowY;
export const onDeck = (x, z, k = 0) =>
  !!bank && (decks.some((d) => inC(x, z, d, k)) || nearL(x, z, bank.pier, bank.pier.w / 2 + k));
const flat = (x, z) => (G.inside(x, z, lakeOut) ? 0.112 : 0.05);
export function groundY(x, z) {
  if (inC(x, z, plaza)) return 0.125;
  if (!bank) return flat(x, z);
  if (!G.inside(x, z, lake)) return 0.05;
  if (onDeck(x, z)) return 0.06;
  const y = lowY(x, z);
  if (G.inside(x, z, bank.water)) return y;
  const d = G.dist(x, z, bank.water, true) - 3.4;
  if (d <= 0) return y;
  for (const s of bank.steps) {
    const a = (x - s.q[0]) * s.n[0] + (z - s.q[1]) * s.n[1],
      b = (x - s.q[0]) * -s.n[1] + (z - s.q[1]) * s.n[0];
    if (a > -0.1 && a < s.L && Math.abs(b) < 1.25)
      return 0.1 + ((bank.y - 0.05) * Math.max(0, Math.floor((a / s.L) * 9))) / 9;
  }
  const r = G.dist(x, z, lake, true);
  return y + ((0.05 - y) * d) / (d + r + 1e-6);
}

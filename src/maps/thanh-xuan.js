// Công viên Thanh Xuân (hồ điều hòa Nhân Chính). Đường nét lấy từ OpenStreetMap, xem tools/ban_do_thanh_xuan.py
import D from '../../data/maps/thanh-xuan.json' with { type: 'json' };
import { smooth, offset } from './geo.js';
export { smooth, offset };

export const id = 'thanhxuan';
export const mask = { c: [0, 0], s: 640 };
export const R = 380;
export const HC = 900;
export const thumb = [140, 300, 1520];
const poly = (a, step) => smooth(a, true, step);
export const park = D.fence;
export const lake = poly(D.rim, 1.6); // mép trên của bờ dốc
const water = poly(D.lake, 2);
export const plaza = D.plaza;
export const east = D.east;
export const fountain = { c: D.spray, r: 3.2, y: -1.9 }; // đài phun nổi giữa hồ
export const forecourt = D.forecourt;
export const discs = D.discs.map((d) => ({ ...d, k: 'light' }));
export const axisA = D.axisA,
  axisB = D.axisB;
const path = (p) => ({ ...p, pts: smooth(p.pts, false, 1), closed: false });
export const ring = { pts: poly(D.ring, 1), w: 3.4, kind: 'track', closed: true, ring: 1 };
export const paths = [{ pts: poly(D.loop, 1), w: 5, kind: 'paver', flat: 1, closed: true }, ...D.paths.map(path), ring];
export const links = [];
export const roads = D.roads.map((r) => ({ ...r, pts: smooth(r.pts, false, 2) }));
export const fence = D.fence;
export const buildings = D.buildings;
export const rows = [];
export const lots = [];
// Bờ hồ hai tầng: đường trên, dốc cỏ, đường thấp sát nước
export const bank = {
  water,
  y: -1.5,
  level: -2.05,
  low: { pts: offset(water, 2.1), w: 2.6, kind: 'paver', closed: true, y: -1.5 },
  stairs: D.stairs,
  pier: { pts: smooth(D.pier, false, 1), w: 2.4, closed: false },
};
export const edge = 0.9;
const rect = (c, w, h, a) =>
  [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([u, v]) => [
    c[0] + (u * w * Math.cos(a) - v * h * Math.sin(a)) / 2,
    c[1] + (u * w * Math.sin(a) + v * h * Math.cos(a)) / 2,
  ]);
export const hall = D.hall;
export const pool = D.pool;
export const stage = D.stage;
export const courts = D.courts;
export const viaduct = { pts: smooth(D.viaduct, false, 4), w: 24, y: 9.6 };
export const avoid = [
  hall,
  pool,
  ...courts.map((k) => rect(k.c, k.w + 1.5, k.h + 1.5, k.a)),
  rect(stage, 19, 19, 0.64),
];
const K = D.kids;
export const playground = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * 6.283,
    r = 15 + 2.4 * Math.sin(a * 3 + 1);
  return [K[0] + Math.cos(a) * r, K[1] + Math.sin(a) * r];
});
// bãi cỏ thoáng phía bắc
export const lawn = [
  [-60, -165],
  [15, -225],
  [28, -190],
  [10, -168],
  [-30, -140],
];
const nx = axisB[0] - axisA[0],
  nz = axisB[1] - axisA[1],
  nl = Math.hypot(nx, nz),
  n = [nx / nl, nz / nl],
  u = [-n[1], n[0]],
  G = D.gate,
  at = (a, b) => [G[0] + n[0] * a + u[0] * b, G[1] + n[1] * a + u[1] * b];
export const gate = { p: G, a: Math.atan2(-n[0], -n[1]), name: 'CÔNG VIÊN THANH XUÂN' };
export const cross = { p: at(-16, 0), a: Math.atan2(n[0], -n[1]) };
export const scooters = { p: at(-4.5, 19), a: Math.atan2(-u[1], u[0]) };
export const traffic = {
  park: [
    [1, 1],
    [4, 1],
    [5, 1],
    [6, -1],
  ],
};
export const kiosk = [...at(14, 11.5), at(16, 0)];
export const bus = { p: at(-7.6, -21), r: Math.atan2(n[0], n[1]) };
export const photo = { c: at(20, 5), r: 0 };
export const chat = [east.c[0] + 4, east.c[1] - 9];
const near = (i, k, d) => {
  const p = roads[i].pts,
    a = p[Math.floor(p.length * k)],
    b = p[Math.floor(p.length * k) + 1],
    L = Math.hypot(b[0] - a[0], b[1] - a[1]),
    s = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L],
    f = s[0] * -a[0] + s[1] * -a[1] > 0 ? 1 : -1;
  return [[a[0] + s[0] * f * d, a[1] + s[1] * f * d], -Math.atan2(b[1] - a[1], b[0] - a[0])];
};
export const signs = [
  ['PHỐ HOÀNG MINH GIÁM', ...near(0, 0.24, 9.4)],
  ['PHỐ HOÀNG NGÂN', ...near(1, 0.62, 6)],
  ['ĐƯỜNG KHUẤT DUY TIẾN', ...near(2, 0.42, 7.4)],
  ['ĐƯỜNG LÊ VĂN LƯƠNG', ...near(3, 0.36, 13.4)],
];
export const far = [330, 300, 60];
export const white = true; // cao ốc quanh hồ chủ yếu màu trắng

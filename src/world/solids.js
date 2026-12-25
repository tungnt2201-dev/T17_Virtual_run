import * as M from '../maps/cau-giay.js';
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
export function hard(x, z, k = 0, skip) {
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

export const lakeOut = M.offset(lake, 3.4);
export const solids = [];
export const tcol = [];
export const groundY = (x, z) => (inC(x, z, plaza) ? 0.125 : G.inside(x, z, lakeOut) ? 0.112 : 0.05);

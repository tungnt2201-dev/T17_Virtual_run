import * as T from 'three';

const len = (p) => p.length;
export const o3 = new T.Object3D();
export const samp = (pts, s, closed) => {
  const n = pts.length;
  if (closed) s = ((s % n) + n) % n;
  else s = Math.max(0, Math.min(n - 1.001, s));
  const i = Math.floor(s),
    f = s - i,
    a = pts[i],
    b = pts[(i + 1) % n];
  return { x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, dx: b[0] - a[0], dz: b[1] - a[1] };
};
export const wrap = (e) => Math.atan2(Math.sin(e), Math.cos(e));
export const ease = (v, to, k, dt) => v + (to - v) * (1 - Math.exp(-dt * k));

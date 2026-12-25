// Cơ thể theo số đo: trộn dáng gốc MakeHuman (CC0) rồi chỉnh từng vòng cho đúng cm. Hàm thuần, không dùng đồ họa.
import BD from '../../data/body.json' with { type: 'json' };
import { bodyShift } from './grow.js';
export { BD };
export const KEYS = Object.keys(BD.keys);
const VAI = 5; // từ khoảng cách hai khớp vai ra bề rộng vai đo ngoài, cm ở người cao 170

// Số đo chuẩn của một kiểu người ở chiều cao h (cm)
export function normal(g, type, h) {
  const B = BD[g],
    q = h / B.ref,
    c = (B.types[type] ?? B.types.fit).cm;
  return Object.fromEntries(KEYS.map((k, i) => [k, Math.round(c[i] * (i ? q ** 0.6 : q) * 2) / 2]));
}
// Số đo đang chọn: phần nào chưa chỉnh thì theo chuẩn
export function sizes(o) {
  const n = normal(o.g, o.body, o.h);
  for (const k of KEYS) {
    const v = +o['m_' + k],
      L = BD.keys[k];
    n[k] = Math.min(L.max, Math.max(L.min, v > 0 ? v : n[k] + bodyShift(o, k)));
  }
  return n;
}

// Mỗi vòng đổi bao nhiêu cm khi biến dạng tương ứng tăng 1, ở người cao 170 (hàng: số đo, cột: biến dạng)
const A = [
  [3.9, 0, 0, 0, 0, 0, 0],
  [5.2, 16.2, 0, 0, 0, 0, 0],
  [0, 0, 10.2, 0, 0, 0, 0],
  [0, 0, 0, 14.1, 0, 1.9, 0],
  [0, 0, 0, 0, 9.8, 0, 0],
  [0, 0, 0, 2.5, 0, 11, 0],
  [0, 0, 0, 0, 0, 0, 10.3],
];
const INV = invert(A);
function invert(M) {
  const n = M.length,
    a = M.map((r, i) => [...r, ...r.map((_, j) => +(i === j))]);
  for (let i = 0; i < n; i++) {
    const p = a[i][i];
    for (let j = 0; j < 2 * n; j++) a[i][j] /= p;
    for (let k = 0; k < n; k++)
      if (k !== i) {
        const f = a[k][i];
        if (f) for (let j = 0; j < 2 * n; j++) a[k][j] -= f * a[i][j];
      }
  }
  return a.map((r) => r.slice(n));
}

const hull = (P) => {
  // chu vi bao lồi, giống thước dây kéo căng
  P.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (L) => {
    const h = [];
    for (const p of L) {
      while (h.length > 1) {
        const a = h[h.length - 2],
          b = h[h.length - 1];
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
        h.pop();
      }
      h.push(p);
    }
    h.pop();
    return h;
  };
  const H = [...half(P), ...half(P.slice().reverse())];
  let s = 0;
  for (let i = 0; i < H.length; i++) {
    const a = H[i],
      b = H[(i + 1) % H.length];
    s += Math.hypot(a[0] - b[0], a[1] - b[1]);
  }
  return s;
};
// Cắt lưới bằng mặt phẳng qua p, pháp tuyến n rồi đo vòng
function girth(v, tri, p, n) {
  const l = Math.hypot(...n),
    [a, b, c] = n.map((x) => x / l),
    u = Math.abs(a) < 0.8 ? [0, c, -b] : [-c, 0, a],
    ul = Math.hypot(...u),
    U = u.map((x) => x / ul),
    W = [b * U[2] - c * U[1], c * U[0] - a * U[2], a * U[1] - b * U[0]],
    P = [],
    d = (i) => (v[i] - p[0]) * a + (v[i + 1] - p[1]) * b + (v[i + 2] - p[2]) * c;
  for (let t = 0; t < tri.length; t += 3) {
    const I = [tri[t] * 3, tri[t + 1] * 3, tri[t + 2] * 3],
      D = [d(I[0]), d(I[1]), d(I[2])];
    if ((D[0] > 0 && D[1] > 0 && D[2] > 0) || (D[0] < 0 && D[1] < 0 && D[2] < 0)) continue;
    for (let k = 0; k < 3; k++) {
      const m = (k + 1) % 3;
      if (D[k] * D[m] >= 0) continue;
      const f = D[k] / (D[k] - D[m]),
        x = v[I[k]] + (v[I[m]] - v[I[k]]) * f,
        y = v[I[k] + 1] + (v[I[m] + 1] - v[I[k] + 1]) * f,
        z = v[I[k] + 2] + (v[I[m] + 2] - v[I[k] + 2]) * f;
      P.push([x * U[0] + y * U[1] + z * U[2], x * W[0] + y * W[1] + z * W[2]]);
    }
  }
  return P.length < 5 ? 0 : hull(P);
}

// v: tọa độ thô; S: { tri: {torso,dui,tay,bapchan}, joint(v, tên), body: tam giác da, span(v): [y thấp, y cao] }
export function measure(v, S, h) {
  const [y0, y1] = S.span(v),
    k = h / (y1 - y0), // cm trên mỗi đơn vị thô
    J = (n) => S.joint(v, n),
    s = J('upperarm_l'),
    t = J('thigh_l'),
    up = [0, 1, 0],
    at = (q) => girth(v, S.tri.torso, [0, t[1] + (s[1] - t[1]) * q, 0], up),
    lin = (a, b, n, f) => {
      const L = [];
      for (let i = 0; i < n; i++) L.push(f(a + ((b - a) * i) / (n - 1)));
      return L;
    },
    limb = (tri, a, b, q) => {
      const A = J(a),
        B = J(b),
        N = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
      return girth(v, tri, [A[0] + N[0] * q, A[1] + N[1] * q, A[2] + N[2] * q], N);
    };
  return {
    vai: 2 * s[0] * k + (VAI * h) / 170,
    nguc: Math.max(...lin(0.6, 0.78, 7, at)) * k,
    eo: Math.min(...lin(0.2, 0.55, 12, at)) * k,
    mong: Math.max(...lin(-0.1, 0.16, 9, at)) * k,
    tay: limb(S.tri.tay, 'upperarm_l', 'lowerarm_l', 0.55) * k,
    dui: Math.max(...[0.36, 0.42].map((q) => limb(S.tri.dui, 'thigh_l', 'calf_l', q))) * k,
    bapchan: Math.max(...[0.2, 0.28, 0.36].map((q) => limb(S.tri.bapchan, 'calf_l', 'foot_l', q))) * k,
  };
}
export function weight(v, S, h) {
  const [y0, y1] = S.span(v),
    k = h / 100 / (y1 - y0),
    T = S.body;
  let s = 0;
  for (let t = 0; t < T.length; t += 3) {
    const a = T[t] * 3,
      b = T[t + 1] * 3,
      c = T[t + 2] * 3;
    s +=
      v[a] * (v[b + 1] * v[c + 2] - v[b + 2] * v[c + 1]) +
      v[a + 1] * (v[b + 2] * v[c] - v[b] * v[c + 2]) +
      v[a + 2] * (v[b] * v[c + 1] - v[b + 1] * v[c]);
  }
  return (Math.abs(s) / 6) * k ** 3 * 1000;
}
const add = (v, [I, D], w) => {
  if (w) for (let k = 0; k < I.length; k++) for (let c = 0; c < 3; c++) v[I[k] * 3 + c] += (D[k * 3 + c] / 20000) * w;
};
// Chỉnh v tại chỗ tới khi đúng số đo; mo[k] = [chỉ số đỉnh, độ dời]
export function shape(v, S, mo, want, h) {
  const x = KEYS.map(() => 0);
  let m = measure(v, S, h);
  for (let it = 0; it < 5; it++) {
    const e = KEYS.map((k) => want[k] - m[k]);
    if (Math.max(...e.map(Math.abs)) < 0.4) break;
    KEYS.forEach((k, i) => {
      let d = 0;
      for (let j = 0; j < KEYS.length; j++) d += INV[i][j] * e[j];
      const n = Math.min(3, Math.max(-2.2, x[i] + (d * 170) / h));
      add(v, mo[k], n - x[i]);
      x[i] = n;
    });
    m = measure(v, S, h);
  }
  return { m, kg: weight(v, S, h), x };
}
export const mix = add;

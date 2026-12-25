// Dáng đi/chạy lấy từ dữ liệu ghi chuyển động người thật (CMU Graphics Lab Motion Capture Database), mã hoá bằng chuỗi Fourier.
import GC from '../../assets/gaits.json';
const H = 8,
  NC = 25,
  NF = 1 + 2 * H,
  N = NC * NF;
const CL = {};
for (const k in GC) {
  const c = GC[k],
    f = new Float32Array(N);
  c.C.forEach((a, i) => a.forEach((x, j) => (f[i * NF + j] = x)));
  CL[k] = { v: c.v * 0.86, S: c.v * c.T * 0.86, D: c.D, a0: c.a0, f };
}
const sst = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
// kiểu chạy và kiểu đi: [tên, clip, hệ số bước, tay, gối, nghiêng]
export const RUNS = {
  end: ['Chạy bền', 'r_end', 1, 1.05, 1, 0],
  jog: ['Thả lỏng', 'r_jog', 0.96, 1, 1, 0],
  fast: ['Bứt tốc', 'r_fast', 1.06, 1.12, 1.08, 0.02],
  light: ['Nhẹ chân', 'r_light', 0.98, 1, 1, -0.02],
  short: ['Bước ngắn, nhịp nhanh', 'r_end', 0.8, 0.92, 0.86, 0],
  long: ['Bước dài', 'r_fast', 1.2, 1.15, 1.05, 0.01],
};
export const WALKS = {
  norm: ['Đi bộ', 'w_norm', 1, 1, 1, 0],
  easy: ['Thong dong', 'w_easy', 1, 1, 1, 0],
  brisk: ['Đi nhanh', 'w_brisk', 1.02, 1.1, 1, 0.02],
  short: ['Bước ngắn', 'w_slow', 0.8, 0.85, 0.95, 0],
  long: ['Sải dài', 'w_long', 1, 1, 1, 0],
};
export const GS0 = { run: 'end', walk: 'norm', step: 1, arm: 1, knee: 1, lean: 0 };
const par = (g, v) => {
  const R = RUNS[g.run] || RUNS.end,
    W = WALKS[g.walk] || WALKS.norm,
    k = sst(1.75, 2.35, v);
  return { R, W, k };
};
export function stride(v, g = GS0) {
  v = Math.max(0, v);
  const { R, W, k } = par(g, v),
    cr = CL[R[1]],
    cw = CL[W[1]],
    lo = 0.75,
    vw = Math.max(v, lo);
  const sw = cw.S * Math.pow(vw / cw.v, 0.5) * W[2],
    sr = cr.S * Math.pow(Math.max(v, 1.6) / cr.v, 0.68) * R[2];
  let S = (sw + (sr - sw) * k) * g.step;
  if (v < lo) S *= Math.pow(v / lo, 0.62);
  return Math.max(0.05, S);
}
// trộn hệ số cho một tốc độ và một kiểu
export class Gait {
  constructor(g) {
    this.g = { ...GS0, ...g };
    this.f = new Float32Array(N);
    this.o = new Float32Array(NC);
    this.o2 = new Float32Array(NC);
    this.v = -1;
  }
  set(v) {
    if (Math.abs(v - this.v) < 0.004 && this.key === this.g) return;
    this.v = v;
    this.key = this.g;
    const g = this.g,
      { R, W, k } = par(g, v),
      a = CL[W[1]].f,
      b = CL[R[1]].f,
      f = this.f,
      q = sst(0, 0.7, v),
      A = CL[W[1]],
      B = CL[R[1]];
    for (let i = 0; i < N; i++) f[i] = a[i] + (b[i] - a[i]) * k;
    const arm = (W[3] + (R[3] - W[3]) * k) * g.arm,
      kn = (W[4] + (R[4] - W[4]) * k) * g.knee,
      S = stride(v, g),
      S0 = A.S + (B.S - A.S) * k,
      ss = S / S0;
    this.S = S;
    this.D = A.D + (B.D - A.D) * k;
    this.D += (ss > 1 ? -0.12 : -0.05) * (ss - 1) * (k > 0.5 ? 1 : 0.4);
    this.D = Math.min(this.D, (0.97 + (0.69 - 0.97) * k) / S);
    this.a0 = A.a0 + (B.a0 - A.a0) * k;
    this.q = q;
    this.k = k;
    this.lean = W[5] + (R[5] - W[5]) * k + g.lean * 0.16;
    const amp = (c, s) => {
      for (let j = 1; j < NF; j++) f[c * NF + j] *= s;
    };
    for (let c = 0; c < 3; c++) amp(c, q * (c === 1 ? 0.8 : 1));
    for (let c = 3; c < 12; c++) amp(c, q * (0.75 + 0.25 * ss));
    // khi đứng lại: thân thẳng, tay buông
    const st = (c, x) => {
      f[c * NF] = x + (f[c * NF] - x) * q;
    };
    for (let c = 0; c < 12; c++) if (c !== 1) st(c, 0);
    st(1, 0.992 + this.a0);
    amp(12, q);
    amp(13, q * kn);
    f[13 * NF] *= q * kn;
    amp(14, ss);
    f[14 * NF] *= ss;
    amp(15, q);
    f[15 * NF] *= q;
    for (let c = 16; c < 19; c++) amp(c, q);
    for (let c = 19; c < 22; c++) amp(c, q * arm);
    for (let c = 22; c < 25; c++) amp(c, q * (1 + (arm - 1) * 0.6));
    [0.13, -0.985, 0.02, 0.06, -0.97, 0.2].forEach((x, i) => st(19 + i, x));
  }
  ev(p, o, c0, c1) {
    const f = this.f,
      w = p * 2 * Math.PI,
      cs = (this.cs ??= new Float32Array(2 * H));
    for (let k = 1; k <= H; k++) {
      cs[2 * k - 2] = Math.cos(w * k);
      cs[2 * k - 1] = Math.sin(w * k);
    }
    for (let c = c0; c < c1; c++) {
      const b = c * NF;
      let s = f[b];
      for (let j = 0; j < 2 * H; j++) s += f[b + 1 + j] * cs[j];
      o[c] = s;
    }
    return o;
  }
}

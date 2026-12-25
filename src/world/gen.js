// Âm thanh tạo bằng code (không dùng bản thu): mỗi hàm trả về Float32Array 24 kHz
export const SR = 24000;
let sd = 7;
const R = () => {
    sd = (sd * 16807) % 2147483647;
    return sd / 2147483647;
  },
  N = () => R() * 2 - 1;
const buf = (s) => new Float32Array(Math.round(s * SR));
// lọc hai cực
function bq(x, type, f, q = 0.7) {
  const w = (2 * Math.PI * f) / SR,
    c = Math.cos(w),
    a = Math.sin(w) / (2 * q);
  let b0, b1, b2;
  if (type === 'lp') {
    b1 = 1 - c;
    b0 = b2 = b1 / 2;
  } else if (type === 'hp') {
    b1 = -(1 + c);
    b0 = b2 = -b1 / 2;
  } else {
    b0 = a;
    b1 = 0;
    b2 = -a;
  }
  const a0 = 1 + a,
    a1 = -2 * c,
    a2 = 1 - a,
    y = new Float32Array(x.length);
  let x1 = 0,
    x2 = 0,
    y1 = 0,
    y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1;
    x1 = x[i];
    y2 = y1;
    y1 = v;
    y[i] = v;
  }
  return y;
}
const noise = (s) => {
  const b = buf(s);
  for (let i = 0; i < b.length; i++) b[i] = N();
  return b;
};
const norm = (b, rms) => {
  let s = 0;
  for (const v of b) s += v * v;
  s = rms / Math.sqrt(s / b.length || 1);
  let p = 0;
  for (let i = 0; i < b.length; i++) {
    b[i] *= s;
    p = Math.max(p, Math.abs(b[i]));
  }
  if (p > 0.95) for (let i = 0; i < b.length; i++) b[i] *= 0.95 / p;
  return b;
};
// nối đầu cuối cho vòng lặp không nghe vết cắt
const loop = (b, x = 0.35) => {
  const n = Math.round(x * SR),
    L = b.length - n,
    o = b.slice(0, L);
  for (let i = 0; i < n; i++) {
    const k = i / n;
    o[i] = b[i] * Math.sin((k * Math.PI) / 2) + b[L + i] * Math.cos((k * Math.PI) / 2);
  }
  return o;
};
const wob = (b, f) => {
  for (let i = 0; i < b.length; i++) b[i] *= f(i / SR);
  return b;
};
const mix = (a, b, g = 1, o = 0) => {
  for (let i = 0; i < b.length && i + o < a.length; i++) a[i + o] += b[i] * g;
  return a;
};
export const G = {
  road: () => norm(loop(mix(bq(bq(noise(5.35), 'lp', 420), 'hp', 50), bq(noise(5.35), 'bp', 900, 0.5), 0.12)), 0.16),
  // xe máy: nổ máy một xi lanh
  moto() {
    const b = buf(2.3),
      f = 46;
    let p = 0;
    for (let i = 0; i < b.length; i++) {
      p += (f * (1 + 0.012 * Math.sin((i / SR) * 9))) / SR;
      const k = p % 1;
      b[i] = Math.exp(-k * 9) * Math.sin(k * 38) + 0.5 * Math.exp(-k * 16) * N() + 0.22 * Math.sin(p * 2 * Math.PI);
    }
    const e = bq(bq(b, 'lp', 1900), 'hp', 70);
    return norm(loop(mix(e, bq(noise(2.3), 'bp', 1300, 0.6), 0.1), 0.3), 0.17);
  },
  car() {
    const b = buf(3.35);
    let p = 0;
    for (let i = 0; i < b.length; i++) {
      p += 72 / SR;
      b[i] = 0.35 * Math.sin(p * 6.283) + 0.2 * Math.sin(p * 12.566 + 1) + 0.1 * Math.sin(p * 18.85);
    }
    return norm(loop(mix(mix(b, bq(noise(3.35), 'bp', 750, 0.5), 1.5), bq(noise(3.35), 'lp', 250), 0.9)), 0.16);
  },
  horn() {
    const b = buf(0.62);
    for (let i = 0; i < b.length; i++) {
      const t = i / SR,
        on = t < 0.2 || (t > 0.3 && t < 0.6) ? 1 : 0,
        a = on * Math.min(1, (t < 0.25 ? t : t - 0.3) * 90) * Math.min(1, ((t < 0.25 ? 0.2 : 0.6) - t) * 60);
      const s = (f) => Math.sign(Math.sin(t * f * 6.283)) * 0.4 + Math.sin(t * f * 6.283);
      b[i] = a * (s(415) + s(523)) * 0.3;
    }
    return norm(bq(b, 'lp', 2800), 0.2);
  },
  // sóng vỗ bờ nhỏ
  lake() {
    const T = 9.4,
      b = bq(bq(noise(T), 'lp', 900), 'hp', 180);
    const w = [];
    for (let t = 0; t < T; t += 0.5 + R() * 0.9) w.push([t, 0.25 + R() * 0.75, 0.25 + R() * 0.35]);
    wob(
      b,
      (t) =>
        0.1 + w.reduce((s, [a, g, d]) => s + (t > a ? g * Math.min(1, (t - a) / 0.12) * Math.exp(-(t - a) / d) : 0), 0),
    );
    for (let k = 0; k < 34; k++) {
      const o = Math.floor(R() * (T - 0.5) * SR),
        f = 380 + R() * 900,
        n = Math.floor((0.03 + R() * 0.06) * SR),
        g = 0.03 + R() * 0.09;
      for (let i = 0; i < n; i++)
        b[o + i] += g * Math.sin((6.283 * f * (1 + (0.6 * i) / n) * i) / SR) * Math.sin((Math.PI * i) / n);
    }
    return norm(loop(b, 0.4), 0.13);
  },
  fountain() {
    const T = 5.4,
      b = mix(bq(noise(T), 'hp', 1100), bq(noise(T), 'bp', 480, 0.6), 0.9);
    for (let k = 0; k < 900; k++) {
      const o = Math.floor(R() * (T - 0.1) * SR),
        f = 700 + R() * 2600,
        n = Math.floor((0.006 + R() * 0.02) * SR),
        g = 0.3 + R() * 0.6;
      for (let i = 0; i < n; i++) b[o + i] += g * Math.sin((6.283 * f * i) / SR) * Math.exp((-4 * i) / n);
    }
    return norm(loop(bq(b, 'lp', 6500), 0.4), 0.14);
  },
  leaves() {
    const T = 8.4,
      b = mix(bq(noise(T), 'bp', 3400, 0.45), bq(noise(T), 'bp', 1300, 0.5), 0.55);
    for (let i = 0, e = 0; i < b.length; i++) {
      if (i % 260 === 0) e = 0.6 + R() * 0.8;
      b[i] *= 0.75 + 0.25 * e;
    }
    return norm(loop(bq(b, 'lp', 7000), 0.5), 0.12);
  },
  wind: () => norm(loop(bq(noise(4.4), 'bp', 330, 0.5), 0.4), 0.14),
  bird(k) {
    const S = [
        [
          0.55,
          [
            [0, 0.07, 4300, 5200],
            [0.12, 0.07, 4200, 5300],
            [0.26, 0.12, 5200, 3700],
          ],
        ],
        [
          0.75,
          [
            [0, 0.16, 2900, 3500],
            [0.24, 0.24, 3700, 2700],
          ],
        ],
        [
          0.8,
          [
            [0, 0.045, 5600, 4800],
            [0.08, 0.045, 5600, 4800],
            [0.16, 0.045, 5600, 4800],
            [0.24, 0.045, 5700, 4800],
            [0.34, 0.2, 4300, 5600],
          ],
        ],
        [
          0.5,
          [
            [0, 0.1, 3300, 4700],
            [0.18, 0.1, 3300, 4700],
          ],
        ],
      ][k],
      b = buf(S[0]);
    for (const [o, d, f, g] of S[1]) {
      let p = 0;
      const n = Math.floor(d * SR),
        s = Math.floor(o * SR);
      for (let i = 0; i < n; i++) {
        const u = i / n;
        p += (f + (g - f) * u + 160 * Math.sin(u * 40)) / SR;
        b[s + i] += Math.sin(p * 6.283) * Math.sin(Math.PI * u) ** 1.3 * 0.5;
      }
    }
    return norm(b, 0.09);
  },
  // bước chân: 0 nhựa, 1 gạch, 2 cỏ
  step(k) {
    const b = buf(0.2),
      a = noise(0.2),
      h = bq(a, 'bp', [1500, 2300, 3100][k], 0.6),
      l = bq(a, 'lp', [210, 260, 150][k]);
    for (let i = 0; i < b.length; i++) {
      const t = i / SR;
      b[i] =
        l[i] * Math.exp(-t * 38) * [5, 5.5, 5][k] +
        h[i] *
          [
            Math.exp(-t * 60) * 0.9 + (t > 0.05 ? Math.exp(-(t - 0.05) * 45) * 0.28 : 0),
            Math.exp(-t * 95) * 1.5,
            Math.sin(Math.PI * Math.min(1, t / 0.16)) ** 2 * 0.9,
          ][k];
      b[i] *= Math.min(1, t * 500) * Math.min(1, (0.2 - t) * 60);
    }
    return norm(b, 0.11);
  },
  breath(o) {
    const T = o ? 0.42 : 0.34,
      b = buf(T),
      a = bq(noise(T), 'bp', o ? 1050 : 1900, 0.8);
    for (let i = 0; i < b.length; i++) b[i] = a[i] * Math.sin(Math.PI * Math.pow(i / b.length, o ? 0.55 : 0.9)) ** 1.5;
    return norm(b, 0.09);
  },
  chain() {
    const b = buf(2),
      n = 88;
    for (let k = 0; k < n; k++) {
      const o = Math.floor((k / n) * b.length),
        g = 0.5 + R() * 0.5,
        f = 2600 + R() * 1500;
      for (let i = 0; i < 200; i++)
        b[(o + i) % b.length] +=
          g * N() * Math.exp(-i / 28) * 0.4 + g * 0.35 * Math.sin((6.283 * f * i) / SR) * Math.exp(-i / 40);
    }
    return norm(mix(b, loop(bq(noise(2.3), 'bp', 2100, 0.7), 0.3), 0.1), 0.07);
  },
  // líp kêu khi thả trôi: 60 tiếng tách mỗi giây ở tốc độ gốc
  free() {
    const b = buf(1);
    for (let k = 0; k < 60; k++) {
      const o = (k * SR) / 60;
      for (let i = 0; i < 150; i++)
        b[(o + i) % b.length] +=
          (Math.sin((6.283 * 4100 * i) / SR) + 0.6 * Math.sin((6.283 * 6700 * i) / SR) + 0.5 * N()) *
          Math.exp(-i / 16) *
          (0.8 + 0.4 * R());
    }
    return norm(b, 0.09);
  },
  tyre: () => norm(loop(mix(bq(noise(3.3), 'lp', 520), bq(noise(3.3), 'bp', 1700, 0.6), 0.35), 0.3), 0.12),
  brake() {
    const T = 1.6,
      b = bq(noise(T), 'bp', 2300, 1.2);
    let p = 0;
    for (let i = 0; i < b.length; i++) {
      p += (1480 + 25 * Math.sin((i / SR) * 37)) / SR;
      b[i] = b[i] * 0.8 + 0.1 * Math.sin(p * 6.283) * (1 + 0.5 * N());
    }
    return norm(loop(b, 0.3), 0.1);
  },
  // chim đập cánh bay lên
  flap() {
    const b = buf(1.1);
    let t = 0,
      k = 0;
    while (t < 1) {
      const o = Math.floor(t * SR),
        n = Math.floor(0.045 * SR),
        g = Math.exp(-t * 1.6) * (0.7 + 0.5 * R());
      for (let i = 0; i < n && o + i < b.length; i++) b[o + i] += N() * g * Math.sin((Math.PI * i) / n) ** 2;
      t += 0.062 + 0.012 * R();
      k++;
    }
    return norm(mix(bq(b, 'bp', 1500, 0.5), bq(b, 'lp', 500), 0.7), 0.12);
  },
  thud() {
    const b = buf(0.32),
      a = bq(noise(0.32), 'lp', 420);
    for (let i = 0; i < b.length; i++) {
      const t = i / SR;
      b[i] = (a[i] * 3 + Math.sin(6.283 * (95 - 90 * t) * t) * 0.8) * Math.exp(-t * 19) * Math.min(1, t * 400);
    }
    return norm(b, 0.2);
  },
  gulp() {
    const b = buf(0.24);
    let p = 0;
    for (let i = 0; i < b.length; i++) {
      const u = i / b.length;
      p += (210 + 260 * Math.sin(Math.PI * u * 0.8)) / SR;
      b[i] = Math.sin(p * 6.283) * Math.sin(Math.PI * u) ** 2 * 0.6 + N() * 0.03 * Math.exp(-u * 9);
    }
    return norm(b, 0.13);
  },
  pour() {
    const T = 3.3,
      b = bq(noise(T), 'bp', 2600, 0.6);
    for (let k = 0; k < 260; k++) {
      const o = Math.floor(R() * (T - 0.1) * SR),
        f = 900 + R() * 1800,
        n = Math.floor((0.01 + R() * 0.02) * SR);
      for (let i = 0; i < n; i++)
        b[o + i] += 0.7 * Math.sin((6.283 * f * (1 + (0.5 * i) / n) * i) / SR) * Math.exp((-3 * i) / n);
    }
    return norm(loop(b, 0.3), 0.09);
  },
  // dế kêu ban đêm
  cricket() {
    const b = buf(4),
      add = (t0, f, per, n, g) => {
        for (let t = t0; t < 3.9; t += per)
          for (let k = 0; k < n; k++) {
            const o = Math.floor((t + k * 0.03) * SR);
            for (let i = 0; i < 480 && o + i < b.length; i++)
              b[o + i] += g * Math.sin((6.283 * f * i) / SR) * Math.sin((Math.PI * i) / 480);
          }
      };
    add(0, 4300, 1, 4, 0.6);
    add(0.37, 4820, 0.8, 3, 0.35);
    add(0.6, 3900, 1.33, 5, 0.3);
    add(0.15, 5300, 0.5, 2, 0.14);
    return norm(b, 0.07);
  },
  // nhạc tập: giai điệu ngũ cung tự soạn, 112 nhịp/phút, 8 ô nhịp
  music(cnt) {
    const B = 60 / 112,
      b = buf(B * 32),
      L = b.length,
      nt = (m) => 440 * 2 ** ((m - 69) / 12),
      pl = (t, m, d, g, h) => {
        const o = Math.round(t * B * SR),
          n = Math.round(d * B * SR) + 3000,
          f = nt(m);
        let p = 0;
        for (let i = 0; i < n; i++) {
          const u = i / SR;
          p += (f * (1 + 0.004 * Math.sin(u * 34) * Math.min(1, u * 5))) / SR;
          let s = 0;
          for (let k = 0; k < h.length; k++) s += h[k] * Math.sin(p * 6.283 * (k + 1));
          b[(o + i) % L] += g * s * Math.min(1, u * 60) * (i > n - 3000 ? (n - i) / 3000 : 1) * Math.exp(-u * 1.1);
        }
      };
    const mel = [
      [0, 74, 1],
      [1, 76, 1],
      [2, 79, 1.5],
      [3.5, 76, 0.5],
      [4, 81, 1],
      [5, 79, 1],
      [6, 76, 2],
      [8, 74, 1],
      [9, 76, 1],
      [10, 79, 1],
      [11, 81, 1],
      [12, 83, 1.5],
      [13.5, 81, 0.5],
      [14, 79, 2],
      [16, 86, 1],
      [17, 83, 1],
      [18, 81, 1.5],
      [19.5, 79, 0.5],
      [20, 81, 1],
      [21, 79, 1],
      [22, 76, 2],
      [24, 74, 1],
      [25, 79, 1],
      [26, 76, 1],
      [27, 74, 1],
      [28, 71, 1],
      [29, 74, 1],
      [30, 67, 2],
    ];
    for (const [t, m, d] of mel) pl(t, m, d, 0.2, [1, 0.45, 0.3, 0.14, 0.08]);
    const ch = [43, 47, 40, 43, 48, 45, 38, 43];
    for (let i = 0; i < 8; i++) {
      for (const k of [0, 2]) {
        pl(i * 4 + k, ch[i] + (k ? 7 : 0), 0.9, 0.3, [1, 0.4, 0.1]);
        for (const q of [12, 16, 19])
          pl(
            i * 4 + k + 1,
            ch[i] + q + (ch[i] === 40 || ch[i] === 45 || ch[i] === 47 ? (q === 16 ? -1 : 0) : 0),
            0.35,
            0.06,
            [1, 0.5, 0.25],
          );
      }
    }
    const hh = bq(noise(0.08), 'hp', 6000);
    for (let i = 0; i < 32; i++) {
      mix(
        b,
        wob(hh.slice(), (t) => Math.exp(-t * 70)),
        i % 2 ? 0.5 : 0.2,
        Math.round(i * B * SR),
      );
      if (i % 2 === 0) {
        const o = Math.round(i * B * SR);
        for (let j = 0; j < 3600; j++)
          b[(o + j) % L] +=
            0.55 * Math.sin(6.283 * ((52 * j) / SR + (18 * (1 - Math.exp(-j / 500))) / 6.283)) * Math.exp(-j / 900);
      }
    }
    const m = norm(bq(bq(b, 'hp', 160), 'lp', 5200), 0.11);
    if (cnt) for (const bar of [0, 1, 4, 5]) cnt.forEach((c, i) => mix(m, c, 0.75, Math.round((bar * 4 + i) * B * SR)));
    for (let i = 0; i < L; i++) m[i] = Math.tanh(m[i] * 1.1);
    return m;
  },
};

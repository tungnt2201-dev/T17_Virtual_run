import * as T from 'three';
let sd = 1;
export const seed = (s) => {
  sd = s;
};
export const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
const H = new Float32Array(65536);
{
  let q = 99;
  for (let i = 0; i < 65536; i++) {
    q = (q * 16807) % 2147483647;
    H[i] = q / 2147483647;
  }
}
export function vn(x, y, p) {
  // nhiễu lặp theo chu kỳ p
  const xi = Math.floor(x),
    yi = Math.floor(y),
    fx = x - xi,
    fy = y - yi,
    u = fx * fx * (3 - 2 * fx),
    v = fy * fy * (3 - 2 * fy);
  const h = (a, b) => H[((((a % p) + p) % p) * 157 + (((b % p) + p) % p) * 971 + p * 13) & 65535];
  return (h(xi, yi) * (1 - u) + h(xi + 1, yi) * u) * (1 - v) + (h(xi, yi + 1) * (1 - u) + h(xi + 1, yi + 1) * u) * v;
}
export const fbm = (x, y, p, o = 4) => {
  let s = 0,
    a = 0.5,
    t = 0;
  for (let i = 0; i < o; i++) {
    s += a * vn(x * p, y * p, p);
    t += a;
    a *= 0.5;
    p *= 2;
  }
  return s / t;
};
export let ANISO = 8;
export const setAniso = (v) => (ANISO = v);
function tx(data, n, srgb) {
  const t = new T.DataTexture(data, n, n, T.RGBAFormat);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = ANISO;
  if (srgb) t.colorSpace = T.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}
// f(u,v,px)-> [r,g,b,height,rough]  0..1
export function pbr(n, f, bump = 2) {
  const c = new Uint8Array(n * n * 4),
    nr = new Uint8Array(n * n * 4),
    ro = new Uint8Array(n * n * 4),
    h = new Float32Array(n * n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = y * n + x,
        r = f(x / n, y / n, i);
      c[i * 4] = Math.min(255, Math.max(0, r[0] * 255));
      c[i * 4 + 1] = Math.min(255, Math.max(0, r[1] * 255));
      c[i * 4 + 2] = Math.min(255, Math.max(0, r[2] * 255));
      c[i * 4 + 3] = 255;
      h[i] = r[3];
      ro[i * 4] = 255;
      ro[i * 4 + 1] = r[4] * 255;
      ro[i * 4 + 3] = 255;
    }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = y * n + x,
        dx = (h[y * n + ((x + 1) % n)] - h[y * n + ((x + n - 1) % n)]) * bump,
        dy = (h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x]) * bump,
        L = Math.hypot(dx, dy, 1);
      nr[i * 4] = ((-dx / L) * 0.5 + 0.5) * 255;
      nr[i * 4 + 1] = ((-dy / L) * 0.5 + 0.5) * 255;
      nr[i * 4 + 2] = ((1 / L) * 0.5 + 0.5) * 255;
      nr[i * 4 + 3] = 255;
    }
  return { map: tx(c, n, true), normalMap: tx(nr, n), roughnessMap: tx(ro, n) };
}
const hh = (a, b) => H[(a * 7919 + b * 104729 + 17) & 65535];
export const asphalt = () =>
  pbr(
    512,
    (u, v, i) => {
      const g = H[(i * 31) & 65535],
        g2 = vn(u * 170, v * 170, 170),
        b = fbm(u, v, 4, 4),
        s = 0.27 + 0.07 * g2 + 0.09 * g * g + 0.07 * (b - 0.5);
      const cr = Math.abs(fbm(u + 0.3, v, 3, 5) - 0.5) < 0.0035 ? -0.09 : 0;
      return [s + cr, s + cr, s * 1.05 + cr, g2 * 0.7 + g * 0.3, 0.84 + 0.12 * b];
    },
    0.7,
  );
export const paver = (tone = [0.6, 0.59, 0.57], nx = 4, ny = 8, n = 512) =>
  pbr(
    n,
    (u, v, i) => {
      const r = Math.floor(v * ny),
        uu = u * nx + (r % 2) * 0.5,
        cx = Math.floor(uu) % nx,
        fx = uu - Math.floor(uu),
        fy = v * ny - r,
        ex = (Math.min(fx, 1 - fx) * n) / nx,
        ey = (Math.min(fy, 1 - fy) * n) / ny,
        e = Math.min(ex, ey),
        j = e < 1.6 ? 0 : e < 4 ? 0.7 + (0.3 * (e - 1.6)) / 2.4 : 1,
        t = 0.86 + 0.26 * hh(cx + 3, r + 9),
        g = 0.93 + 0.14 * H[(i * 37) & 65535],
        b = 0.86 + 0.28 * fbm(u, v, 5, 4),
        k = j * t * g * b + (1 - j) * 0.42;
      return [
        tone[0] * k,
        tone[1] * k,
        tone[2] * k,
        j * 0.8 + 0.15 * hh(cx, r) + 0.04 * g,
        0.62 + 0.2 * b + (1 - j) * 0.2,
      ];
    },
    3,
  );
export const grassTex = () =>
  pbr(
    1024,
    (u, v, i) => {
      const a = vn(u * 190, v * 60, 60) * 0.5 + vn(u * 60, v * 190, 60) * 0.5,
        b = fbm(u, v, 6, 5),
        g = H[(i * 13) & 65535],
        k = 0.45 + 0.75 * a + 0.18 * (g - 0.5);
      return [(0.31 + 0.12 * b) * k, (0.42 + 0.08 * b) * k, (0.14 + 0.05 * b) * k, a, 0.95];
    },
    4,
  );
export const soilTex = () =>
  pbr(
    512,
    (u, v, i) => {
      const b = fbm(u, v, 7, 5),
        g = vn(u * 120, v * 120, 120),
        l = vn(u * 46 + 0.5, v * 46, 46) > 0.8 ? 1 : 0,
        k = 0.55 + 0.5 * b + 0.3 * g;
      return [(0.42 + 0.16 * l) * k, (0.33 + 0.09 * l) * k, (0.23 + 0.02 * l) * k, g * 0.6 + b + 0.3 * l, 0.95];
    },
    3,
  );
export const barkTex = () =>
  pbr(
    256,
    (u, v) => {
      const w = fbm(u, v, 4, 3),
        r = Math.abs(vn(u * 14 + w * 3, v * 3, 14) - 0.5) * 2,
        g = fbm(u, v, 24, 3),
        k = 0.4 + 0.65 * r + 0.25 * g;
      return [0.5 * k, 0.44 * k, 0.37 * k, r + 0.3 * g, 0.95];
    },
    3,
  );
export const stucco = () =>
  pbr(
    256,
    (u, v, i) => {
      const b = fbm(u, v, 4, 5),
        g = H[(i * 41) & 65535],
        k = 0.88 + 0.16 * b + 0.04 * g;
      return [k, k, k * 0.99, g * 0.4 + b, 0.88];
    },
    0.8,
  );
export const cv = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
};
export function ctex(c, srgb = true, rep = false) {
  const t = new T.CanvasTexture(c);
  if (srgb) t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = ANISO;
  if (rep) t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}
// cụm lá
export function leafTex(hue = 95, n = 130, len = 52, wid = 19, s = 3) {
  seed(s);
  const [c, g] = cv(512, 512);
  g.strokeStyle = '#4a3c26';
  g.lineWidth = 3;
  for (let i = 0; i < 9; i++) {
    const a = rnd() * 6.28;
    g.beginPath();
    g.moveTo(256, 256);
    g.quadraticCurveTo(
      256 + Math.cos(a) * 90,
      256 + Math.sin(a) * 90 + 20,
      256 + Math.cos(a + 0.3) * 190,
      256 + Math.sin(a + 0.3) * 190,
    );
    g.stroke();
  }
  for (let i = 0; i < n; i++) {
    const a = rnd() * 6.28,
      r = Math.sqrt(rnd()) * 205,
      x = 256 + Math.cos(a) * r,
      y = 256 + Math.sin(a) * r,
      d = i / n,
      L = len * (0.7 + rnd() * 0.5),
      W = wid * (0.7 + rnd() * 0.5);
    g.save();
    g.translate(x, y);
    g.rotate(a + (rnd() - 0.5) * 1.6);
    const l = 17 + d * 17 + rnd() * 9,
      h = hue + (rnd() - 0.5) * 22,
      q = g.createLinearGradient(0, -W / 2, 0, W / 2);
    q.addColorStop(0, `hsl(${h},${46 + rnd() * 14}%,${l + 6}%)`);
    q.addColorStop(0.49, `hsl(${h},50%,${l}%)`);
    q.addColorStop(0.52, `hsl(${h},48%,${l - 5}%)`);
    q.addColorStop(1, `hsl(${h},50%,${l - 2}%)`);
    g.fillStyle = q;
    g.beginPath();
    g.moveTo(-L / 2, 0);
    g.bezierCurveTo(-L / 5, -W * 0.75, L / 4, -W * 0.6, L / 2, 0);
    g.bezierCurveTo(L / 4, W * 0.6, -L / 5, W * 0.75, -L / 2, 0);
    g.fill();
    g.strokeStyle = `hsla(${h - 12},45%,${l + 18}%,.6)`;
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(-L / 2, 0);
    g.lineTo(L / 2, 0);
    g.stroke();
    g.restore();
  }
  bleed(g, 512, 512, `hsl(${hue},45%,24%)`);
  const t = ctex(c);
  return t;
}
export function bleed(g, w, h, col) {
  // tô màu vùng trong suốt để không viền đen
  const d = g.getImageData(0, 0, w, h),
    [c2, g2] = cv(1, 1);
  g2.fillStyle = col;
  g2.fillRect(0, 0, 1, 1);
  const q = g2.getImageData(0, 0, 1, 1).data,
    a = d.data;
  for (let i = 0; i < a.length; i += 4)
    if (a[i + 3] < 8) {
      a[i] = q[0];
      a[i + 1] = q[1];
      a[i + 2] = q[2];
      a[i + 3] = 1;
    }
  g.putImageData(d, 0, 0);
}
export function frondTex() {
  const [c, g] = cv(256, 1024);
  seed(5);
  g.lineCap = 'round';
  for (let i = 0; i < 150; i++) {
    const y = 1010 - i * 6.6,
      s = Math.sin(Math.min(1, i / 150 + 0.06) * Math.PI) ** 0.55 * 118;
    for (const k of [-1, 1]) {
      const l = 20 + rnd() * 14;
      g.strokeStyle = `hsl(${84 + rnd() * 18},45%,${l}%)`;
      g.lineWidth = 5.5 - i * 0.018;
      g.beginPath();
      g.moveTo(128, y);
      g.quadraticCurveTo(128 + k * s * 0.6, y - 22, 128 + k * s, y - 52 - rnd() * 14);
      g.stroke();
    }
  }
  g.strokeStyle = '#7d8a45';
  g.lineWidth = 7;
  g.beginPath();
  g.moveTo(128, 1024);
  g.lineTo(128, 20);
  g.stroke();
  bleed(g, 256, 1024, 'hsl(90,45%,24%)');
  return ctex(c);
}
// mặt tiền nhà: 4 gian x 4 tầng
export function facade(type, s) {
  seed(s);
  const N = 1024,
    [c, g] = cv(N, N),
    [r, q] = cv(N, N),
    [b, e] = cv(N, N),
    W = N / 4;
  const wall = { apt: '#d9d0bd', glass: '#5d7480', office: '#c9ccce', school: '#e3cf98', tube: '#e9e4da' }[type];
  g.fillStyle = wall;
  g.fillRect(0, 0, N, N);
  q.fillStyle = 'rgb(0,225,0)';
  q.fillRect(0, 0, N, N);
  e.fillStyle = '#808080';
  e.fillRect(0, 0, N, N);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '60,50,40'},${rnd() * 0.05})`;
    g.fillRect(rnd() * N, rnd() * N, 2 + rnd() * 40, 2 + rnd() * 60);
  }
  const glass = (x, y, w, h, m = 1) => {
    const l = g.createLinearGradient(x, y, x + w * 0.3, y + h),
      t = rnd() * 16;
    l.addColorStop(0, `rgb(${52 + t},${72 + t},${88 + t})`);
    l.addColorStop(1, `rgb(${20 + t},${28 + t},${34 + t})`);
    g.fillStyle = l;
    g.fillRect(x, y, w, h);
    if (rnd() > 0.55 && m) {
      g.fillStyle = `rgba(${200 + rnd() * 50},${190 + rnd() * 50},${165 + rnd() * 50},.55)`;
      const k = rnd() * 0.7 + 0.2;
      rnd() > 0.5 ? g.fillRect(x, y, w * k * 0.5, h) : g.fillRect(x, y, w, h * k * 0.6);
    }
    q.fillStyle = 'rgb(0,22,0)';
    q.fillRect(x, y, w, h);
    e.fillStyle = '#404040';
    e.fillRect(x, y, w, h);
  };
  const frame = (x, y, w, h, col, lw = 6) => {
    g.strokeStyle = col;
    g.lineWidth = lw;
    g.strokeRect(x, y, w, h);
    e.strokeStyle = '#a0a0a0';
    e.lineWidth = lw;
    e.strokeRect(x, y, w, h);
  };
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 4; i++) {
      const x = i * W,
        y = j * W;
      if (type === 'glass') {
        for (let k = 0; k < 2; k++) {
          glass(x + (k * W) / 2 + 3, y + 3, W / 2 - 6, W * 0.7, 0);
          g.fillStyle = '#47606c';
          g.fillRect(x + (k * W) / 2 + 3, y + W * 0.72, W / 2 - 6, W * 0.25);
          q.fillStyle = 'rgb(0,60,0)';
          q.fillRect(x + (k * W) / 2 + 3, y + W * 0.72, W / 2 - 6, W * 0.25);
        }
        g.fillStyle = '#aab4b8';
        g.fillRect(x, y, 5, W);
        g.fillRect(x, y + W * 0.7, W, 5);
        e.fillStyle = '#e0e0e0';
        e.fillRect(x, y, 6, W);
      } else if (type === 'office') {
        glass(x + 18, y + 46, W - 36, W * 0.58);
        frame(x + 18, y + 46, W - 36, W * 0.58, '#e8eaea', 7);
        for (const k of [0.33, 0.66]) {
          g.fillStyle = '#dfe2e2';
          g.fillRect(x + 18 + (W - 36) * k, y + 46, 5, W * 0.58);
        }
        g.fillStyle = '#a9adb0';
        g.fillRect(x, y + W - 24, W, 24);
        e.fillStyle = '#b8b8b8';
        e.fillRect(x, y + W - 24, W, 24);
      } else if (type === 'school') {
        glass(x + 34, y + 58, W - 68, W * 0.46);
        frame(x + 34, y + 58, W - 68, W * 0.46, '#3d6e8c', 8);
        for (const k of [0.25, 0.5, 0.75]) {
          g.fillStyle = '#3d6e8c';
          g.fillRect(x + 34 + (W - 68) * k - 3, y + 58, 6, W * 0.46);
        }
        g.fillStyle = '#b9563c';
        g.fillRect(x, y + W - 26, W, 26);
        e.fillStyle = '#d0d0d0';
        e.fillRect(x, y + W - 26, W, 26);
      } else {
        // chung cư & nhà ống
        const bal = type === 'tube' || i % 2 === 0;
        if (bal) {
          g.fillStyle = 'rgba(40,34,28,.42)';
          g.fillRect(x + 18, y + 26, W - 36, W - 60);
          glass(x + 38, y + 44, W * 0.42, W - 86);
          frame(
            x + 38,
            y + 44,
            W * 0.42,
            W - 86,
            type === 'tube' ? ['#6b4226', '#e9e9e6', '#3e5d49'][s % 3] : '#ece9e2',
            7,
          );
          g.fillStyle = frameCol(s);
          g.fillRect(x + 38 + W * 0.21 - 3, y + 44, 6, W - 86);
          glass(x + W * 0.62, y + 60, W * 0.24, W * 0.34);
          frame(x + W * 0.62, y + 60, W * 0.24, W * 0.34, '#ece9e2', 5);
          g.fillStyle = '#cfc8b8';
          g.fillRect(x + 10, y + W - 34, W - 20, 14);
          e.fillStyle = '#e0e0e0';
          e.fillRect(x + 10, y + W - 34, W - 20, 14);
          g.strokeStyle = type === 'tube' ? '#2d2d2d' : '#74797a';
          g.lineWidth = 4;
          for (let k = 0; k < 17; k++) {
            const X = x + 16 + (k * (W - 32)) / 16;
            g.beginPath();
            g.moveTo(X, y + W - 92);
            g.lineTo(X, y + W - 34);
            g.stroke();
          }
          g.lineWidth = 7;
          g.beginPath();
          g.moveTo(x + 12, y + W - 92);
          g.lineTo(x + W - 12, y + W - 92);
          g.stroke();
          if (rnd() > 0.6)
            for (let k = 0; k < 30; k++) {
              g.fillStyle = `hsl(${85 + rnd() * 50},45%,${18 + rnd() * 22}%)`;
              g.beginPath();
              g.arc(x + 30 + rnd() * 90, y + W - 96 - rnd() * 26, 4 + rnd() * 8, 0, 7);
              g.fill();
            }
        } else {
          glass(x + 52, y + 58, W - 112, W * 0.46);
          frame(x + 52, y + 58, W - 112, W * 0.46, '#ece9e2', 8);
          g.fillStyle = '#ece9e2';
          g.fillRect(x + W / 2 - 6, y + 58, 6, W * 0.46);
          g.fillStyle = '#b9b09c';
          g.fillRect(x + 44, y + 58 + W * 0.46, W - 96, 9);
          if (rnd() > 0.35) {
            g.fillStyle = '#e6e6e2';
            g.fillRect(x + W - 60, y + W - 74, 52, 40);
            g.fillStyle = '#55585a';
            g.beginPath();
            g.arc(x + W - 42, y + W - 54, 15, 0, 7);
            g.fill();
            e.fillStyle = '#fff';
            e.fillRect(x + W - 60, y + W - 74, 52, 40);
          }
          g.fillStyle = 'rgba(70,60,45,.12)';
          g.fillRect(x + 60 + rnd() * 60, y + 58 + W * 0.46, 6 + rnd() * 14, W * 0.3);
        }
      }
    }
  const n = nrm(e, N, 3);
  return { map: ctex(c, true, true), roughnessMap: ctex(r, false, true), normalMap: n };
}
const frameCol = (s) => ['#ece9e2', '#e9e9e6', '#3e5d49'][s % 3];
function nrm(g, N, b) {
  const d = g.getImageData(0, 0, N, N).data,
    o = new Uint8Array(N * N * 4),
    h = (x, y) => d[(((y + N) % N) * N + ((x + N) % N)) * 4] / 255;
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = (y * N + x) * 4,
        dx = (h(x + 1, y) - h(x - 1, y)) * b,
        dy = (h(x, y + 1) - h(x, y - 1)) * b,
        L = Math.hypot(dx, dy, 1);
      o[i] = ((-dx / L) * 0.5 + 0.5) * 255;
      o[i + 1] = ((dy / L) * 0.5 + 0.5) * 255;
      o[i + 2] = ((1 / L) * 0.5 + 0.5) * 255;
      o[i + 3] = 255;
    }
  // canvas lật trục Y nên lật lại từng hàng
  const f = new Uint8Array(o.length);
  for (let y = 0; y < N; y++) f.set(o.subarray((N - 1 - y) * N * 4, (N - y) * N * 4), y * N * 4);
  return tx(f, N);
}
export function shopTex() {
  seed(11);
  const [c, g] = cv(2048, 256),
    names = [
      'PHỞ BÒ HÀ NỘI',
      'CÀ PHÊ HỒ',
      'NHÀ THUỐC AN',
      'TẠP HOÁ MINH',
      'BÚN CHẢ PHỐ',
      'TRÀ ĐÁ 5K',
      'SÁCH & BÚT',
      'BÁNH MÌ SỚM',
    ],
    cols = ['#b3261e', '#3b2a20', '#0f7a43', '#1d57a5', '#c96a12', '#28666e', '#5a2d82', '#d09a10'];
  for (let i = 0; i < 8; i++) {
    const x = i * 256;
    g.fillStyle = '#8b8478';
    g.fillRect(x, 0, 256, 256);
    const l = g.createLinearGradient(x, 70, x, 256);
    l.addColorStop(0, '#2b2723');
    l.addColorStop(1, '#5b4a35');
    g.fillStyle = l;
    g.fillRect(x + 12, 72, 232, 184);
    for (let k = 0; k < 26; k++) {
      g.fillStyle = `hsl(${rnd() * 360},40%,${25 + rnd() * 35}%)`;
      g.fillRect(x + 18 + rnd() * 205, 120 + rnd() * 110, 6 + rnd() * 22, 8 + rnd() * 26);
    }
    g.fillStyle = 'rgba(255,214,140,.55)';
    g.fillRect(x + 40, 82, 176, 7);
    g.fillStyle = '#bfc3c4';
    g.fillRect(x + 124, 72, 7, 184);
    g.fillStyle = cols[i];
    g.fillRect(x + 4, 6, 248, 60);
    g.fillStyle = '#fff';
    g.font = 'bold 27px Arial,sans-serif';
    g.textAlign = 'center';
    g.fillText(names[i], x + 128, 46, 236);
  }
  return ctex(c, true, true);
}
export function plazaTex() {
  const [c, g] = cv(2048, 2048),
    C = 1024;
  g.translate(C, C);
  seed(8);
  const ring = (r, f) => {
    g.fillStyle = f;
    g.beginPath();
    g.arc(0, 0, r, 0, 7);
    g.fill();
  };
  ring(1024, '#cfc8be');
  for (let i = 0; i < 48; i++) {
    g.fillStyle = i % 2 ? '#b98d84' : '#d8d0c6';
    g.beginPath();
    g.arc(0, 0, 1010, (i / 48) * 6.2832, ((i + 1) / 48) * 6.2832);
    g.arc(0, 0, 800, ((i + 1) / 48) * 6.2832, (i / 48) * 6.2832, true);
    g.fill();
  }
  ring(790, '#8f7a74');
  ring(778, '#ddd7ce');
  const star = (n, R, r0, o, a, b) => {
    for (let i = 0; i < n; i++) {
      const t = o + (i / n) * 6.2832,
        h = Math.PI / n;
      for (const s of [-1, 1]) {
        g.fillStyle = s > 0 ? a : b;
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(Math.cos(t) * R, Math.sin(t) * R);
        g.lineTo(Math.cos(t + s * h) * r0, Math.sin(t + s * h) * r0);
        g.fill();
      }
    }
  };
  star(16, 600, 260, Math.PI / 16, '#c7a59b', '#e6dfd6');
  star(8, 700, 250, Math.PI / 8, '#a9766c', '#d6bcb2');
  star(8, 770, 230, 0, '#8d5148', '#f0ebe3');
  ring(90, '#b98d84');
  ring(74, '#efe9e0');
  g.strokeStyle = 'rgba(70,60,55,.35)';
  g.lineWidth = 2;
  for (let r = 100; r < 1024; r += 50) {
    g.beginPath();
    g.arc(0, 0, r, 0, 7);
    g.stroke();
  }
  for (let i = 0; i < 64; i++) {
    const t = (i / 64) * 6.2832;
    g.beginPath();
    g.moveTo(Math.cos(t) * 200, Math.sin(t) * 200);
    g.lineTo(Math.cos(t) * 1020, Math.sin(t) * 1020);
    g.stroke();
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < 60000; i++) {
    g.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '70,55,50'},${rnd() * 0.16})`;
    g.fillRect(rnd() * 2048, rnd() * 2048, 2, 2);
  }
  return ctex(c);
}

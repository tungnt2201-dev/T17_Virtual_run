import * as T from 'three';
import { loft, paint, merge, at, tube } from '../world/geo.js';
const V = (x, y, z) => new T.Vector3(x, y, z),
  Q = T.MathUtils;
const cap = (r0, r1, r2, k = 0.0) =>
  loft(
    [
      [0.035, r0 * 0.6, r0 * 0.6],
      [0.02, r0 * 0.92, r0 * 0.92],
      [0, r0, r0],
      [-0.12, r0 * 1.06, r0 * 1.08, k],
      [-0.4, ((r0 + r1) / 2) * 1.04, ((r0 + r1) / 2) * 1.06, k],
      [-0.75, r1, r1],
      [-0.97, r2, r2],
      [-1.03, r2 * 0.95, r2 * 0.95],
      [-1.07, r2 * 0.6, r2 * 0.6],
    ],
    14,
    true,
  );
const G = {};
G.thigh = cap(0.083, 0.066, 0.055, -0.008);
G.shin = cap(0.056, 0.047, 0.036, 0.012);
G.uarm = cap(0.052, 0.042, 0.038);
G.farm = cap(0.041, 0.035, 0.026, -0.004);
G.sleeve = cap(0.068, 0.063, 0.062).scale(1, 0.58, 1).translate(0, 0.045, 0);
G.shorts = cap(0.098, 0.098, 0.1).scale(1, 0.62, 1);
G.torso = loft(
  [
    [0, 0.135, 0.095],
    [0.06, 0.148, 0.105],
    [0.18, 0.132, 0.098],
    [0.32, 0.158, 0.112, -0.01],
    [0.42, 0.172, 0.108, -0.008],
    [0.485, 0.15, 0.085],
    [0.52, 0.08, 0.06],
    [0.535, 0.045, 0.045],
  ],
  20,
);
G.pelvis = loft(
  [
    [-0.09, 0.09, 0.085],
    [-0.05, 0.15, 0.115],
    [0.03, 0.152, 0.112],
    [0.1, 0.137, 0.098],
  ],
  18,
);
// đầu: hộp sọ + cằm + mũi + tai
{
  const h = loft(
      [
        [-0.13, 0.034, 0.036, -0.035],
        [-0.115, 0.048, 0.056, -0.03],
        [-0.08, 0.062, 0.074, -0.016],
        [-0.03, 0.072, 0.086, -0.006],
        [0.03, 0.076, 0.094],
        [0.075, 0.07, 0.088, 0.004],
        [0.105, 0.046, 0.06, 0.008],
        [0.118, 0.012, 0.016, 0.01],
      ],
      20,
    ),
    nose = loft(
      [
        [0.012, 0.006, 0.008, -0.088],
        [-0.02, 0.013, 0.018, -0.096],
        [-0.034, 0.016, 0.017, -0.092],
        [-0.042, 0.007, 0.008, -0.086],
      ],
      8,
    );
  G.head = merge([
    paint(h),
    paint(
      loft(
        [
          [-0.24, 0.052, 0.05, 0.012],
          [-0.16, 0.046, 0.046, 0.005],
          [-0.1, 0.046, 0.046, 0.004],
        ],
        12,
      ),
    ),
    paint(nose),
    ...[-1, 1].map((s) => paint(at(new T.SphereGeometry(0.02, 8, 6).scale(0.45, 1.2, 0.8), s * 0.076, -0.012, 0.006))),
  ]);
  G.hair = merge([
    paint(
      loft(
        [
          [-0.085, 0.052, 0.03, 0.066],
          [-0.05, 0.08, 0.066, 0.036],
          [0.0, 0.083, 0.08, 0.024],
          [0.05, 0.083, 0.092, 0.012],
          [0.09, 0.069, 0.082, 0.008],
          [0.12, 0.042, 0.052, 0.008],
          [0.132, 0.01, 0.012, 0.008],
        ],
        20,
      ),
    ),
  ]);
  G.bun = paint(new T.SphereGeometry(0.045, 12, 8).translate(0, 0.03, 0.125));
  G.eyes = merge(
    [-1, 1].flatMap((s) => [
      paint(at(new T.SphereGeometry(0.0085, 8, 6).scale(1.2, 0.8, 0.5), s * 0.029, 0.004, -0.0835)),
      paint(at(new T.BoxGeometry(0.028, 0.005, 0.006), s * 0.03, 0.024, -0.084, s * -0.25)),
    ]),
  );
  G.helmet = merge([
    paint(
      loft(
        [
          [0.02, 0.098, 0.122, 0.004],
          [0.05, 0.1, 0.124, 0.004],
          [0.1, 0.085, 0.106, 0.004],
          [0.14, 0.05, 0.064, 0.006],
          [0.152, 0.01, 0.012, 0.006],
        ],
        20,
      ),
    ),
  ]);
}
G.shoe = merge([
  paint(
    at(
      loft(
        [
          [-0.17, 0.03, 0.022, 0.0],
          [-0.15, 0.042, 0.03],
          [-0.08, 0.046, 0.036],
          [0, 0.036, 0.045, 0.006],
          [0.06, 0.034, 0.05, 0.008],
          [0.09, 0.026, 0.034, 0.006],
        ],
        12,
      ),
      0,
      -0.035,
      -0.02,
      0,
      1.57,
    ),
  ),
]);
G.sole = paint(
  at(
    loft(
      [
        [-0.175, 0.034, 0.008],
        [-0.15, 0.045, 0.013],
        [-0.05, 0.044, 0.013],
        [0.06, 0.038, 0.014],
        [0.095, 0.03, 0.01],
      ],
      12,
    ),
    0,
    -0.072,
    -0.02,
    0,
    1.57,
  ),
);
G.hand = merge([
  paint(
    loft(
      [
        [0.02, 0.022, 0.018],
        [-0.03, 0.036, 0.02],
        [-0.075, 0.038, 0.018],
        [-0.09, 0.03, 0.014],
      ],
      10,
    ),
  ),
  ...[0, 1, 2, 3].map((i) =>
    paint(tube([-0.028 + i * 0.018, -0.08, 0], [-0.03 + i * 0.019, -0.125, -0.022], 0.0095, 0.008, 6)),
  ),
  paint(tube([0.03, -0.03, 0], [0.05, -0.075, -0.02], 0.011, 0.009, 6)),
]);
// tay nắm ghi đông
G.fist = merge([
  paint(
    at(
      loft(
        [
          [0.03, 0.026, 0.024],
          [0, 0.04, 0.034],
          [-0.045, 0.043, 0.036],
          [-0.07, 0.03, 0.026],
        ],
        12,
      ),
      0,
      0,
      0,
    ),
  ),
  ...[0, 1, 2, 3].map((i) =>
    paint(new T.TorusGeometry(0.024, 0.0125, 8, 10, 4.4).rotateY(1.57).translate(-0.033 + i * 0.022, -0.062, -0.028)),
  ),
  paint(tube([0.03, -0.02, 0], [0.02, -0.07, 0.03], 0.013, 0.011, 8)),
]);
const parts = [
  'thigh',
  'shin',
  'uarm',
  'farm',
  'sleeve',
  'shorts',
  'torso',
  'pelvis',
  'head',
  'hair',
  'bun',
  'eyes',
  'helmet',
  'shoe',
  'sole',
  'hand',
  'fist',
];
const two = new Set(['thigh', 'shin', 'uarm', 'farm', 'sleeve', 'shorts', 'shoe', 'sole', 'hand', 'fist']);
const Z0 = new T.Matrix4().makeScale(0, 0, 0);
export class People {
  constructor(scene, n, fab) {
    this.n = n;
    this.m = {};
    for (const p of parts) {
      const c = two.has(p) ? 2 * n : n;
      const cloth = ['sleeve', 'shorts', 'torso', 'pelvis'].includes(p);
      const M = new T.MeshStandardMaterial({
        side: two.has(p) ? T.DoubleSide : T.FrontSide,
        roughness: p === 'helmet' ? 0.25 : cloth ? 0.92 : p === 'eyes' ? 0.2 : 0.62,
        normalMap: cloth ? fab : null,
      });
      M.shadowSide = T.BackSide;
      if (cloth) M.normalScale.set(0.35, 0.35);
      const im = new T.InstancedMesh(G[p].index ? G[p] : G[p], M, c);
      im.castShadow = p !== 'eyes';
      im.receiveShadow = true;
      im.frustumCulled = false;
      for (let i = 0; i < c; i++) {
        im.setMatrixAt(i, Z0);
        im.setColorAt(i, new T.Color(1, 1, 1));
      }
      this.m[p] = im;
      scene.add(im);
    }
    this.look = [];
    this.vis = new Uint8Array(n);
    this.src = {};
    this.csrc = {};
    for (const p of parts) {
      this.src[p] = new Float32Array(this.m[p].instanceMatrix.array.length);
      this.csrc[p] = new Float32Array(this.m[p].instanceColor.array.length);
    }
  }
  dress(i, o) {
    this.look[i] = o;
    const c = new T.Color(),
      s = (p, col) => {
        c.set(col);
        if (two.has(p)) {
          c.toArray(this.csrc[p], i * 6);
          c.toArray(this.csrc[p], i * 6 + 3);
        } else c.toArray(this.csrc[p], i * 3);
      };
    s('head', o.skin);
    s('uarm', o.long ? o.top : o.skin);
    s('farm', o.long ? o.top : o.skin);
    s('hand', o.skin);
    s('fist', o.glove || o.skin);
    s('thigh', o.short ? o.skin : o.pants);
    s('shin', o.short ? o.skin : o.pants);
    s('shorts', o.pants);
    s('pelvis', o.pants);
    s('torso', o.top);
    s('sleeve', o.top);
    s('hair', o.hair || '#15110f');
    s('bun', o.hair || '#15110f');
    s('eyes', '#120d0a');
    s('helmet', o.helmet || '#fff');
    s('shoe', o.shoe || '#e8e8e8');
    s('sole', '#f3f3f0');
  }
  // pose: hip,chest(tilt),knee.. tính theo hệ toạ độ người (tiến = -z)
  put(i, M, p, hide = {}) {
    this.vis[i] = 1;
    const L = this.look[i],
      X = V(),
      Y = V(),
      Zz = V(),
      b = new T.Matrix4(),
      right = V(1, 0, 0);
    const seg = (part, k, A, B, sc = 1) => {
      Y.copy(A).sub(B);
      const l = Y.length();
      Y.divideScalar(l);
      Zz.crossVectors(right, Y).normalize();
      X.crossVectors(Y, Zz);
      b.makeBasis(X.multiplyScalar(sc), Y.multiplyScalar(l), Zz.multiplyScalar(sc));
      b.setPosition(A);
      b.premultiply(M);
      b.toArray(this.src[part], k * 16);
    };
    const free = (part, k, A, rx, ry = 0, sc = 1) => {
      b.makeRotationFromEuler(new T.Euler(rx, ry, 0, 'YXZ'));
      b.scale(V(sc, sc, sc));
      b.setPosition(A);
      b.premultiply(M);
      b.toArray(this.src[part], k * 16);
    };
    const none = (part, k) => this.src[part].fill(0, k * 16, k * 16 + 16);
    const w = L.w || 1;
    for (const s of [0, 1]) {
      const k = i * 2 + s,
        g = s ? 1 : -1,
        H = p.hip.clone().add(V(g * 0.082, -0.03, 0));
      seg('thigh', k, H, p.knee[s], w);
      seg('shin', k, p.knee[s], p.ank[s], w);
      free('shoe', k, p.ank[s], p.foot[s]);
      free('sole', k, p.ank[s], p.foot[s]);
      if (L.short) seg('shorts', k, H, p.knee[s], w);
      else none('shorts', k);
      const S = p.sho.clone().add(V(g * 0.17 * w, 0, 0));
      seg('uarm', k, S, p.elb[s], w);
      seg('farm', k, p.elb[s], p.wri[s], w);
      L.long ? none('sleeve', k) : seg('sleeve', k, S, p.elb[s], w);
      if (hide.body) {
        none('sleeve', k);
        none('uarm', k);
      }
      const d = p.wri[s].clone().sub(p.elb[s]).normalize().multiplyScalar(0.99).add(p.wri[s]);
      if (p.grip) {
        none('hand', k);
        free('fist', k, p.wri[s], p.grip, 0, 1);
      } else {
        none('fist', k);
        seg('hand', k, p.wri[s], d, 1);
      }
    }
    if (hide.body) {
      for (const q of ['torso', 'pelvis', 'head', 'hair', 'eyes', 'bun', 'helmet']) none(q, i);
      for (const s of [0, 1]) {
      }
      return;
    }
    free('torso', i, p.hip.clone().add(V(0, 0.02, 0)), p.lean, 0, w);
    free('pelvis', i, p.hip, p.lean * 0.4, 0, w);
    const hd = p.sho.clone().add(V(0, 0.198, -0.02 - Math.sin(-p.lean) * 0.05));
    free('head', i, hd, p.nod || 0, p.turn || 0);
    free('eyes', i, hd, p.nod || 0, p.turn || 0);
    if (L.helmet) {
      free('helmet', i, hd, p.nod || 0, p.turn || 0);
      none('hair', i);
    } else {
      none('helmet', i);
      free('hair', i, hd, p.nod || 0, p.turn || 0);
    }
    L.bun && !L.helmet ? free('bun', i, hd, p.nod || 0, p.turn || 0) : none('bun', i);
  }
  flush() {
    for (const p of parts) {
      const I = this.m[p],
        w = two.has(p) ? 2 : 1,
        s = this.src[p],
        c = this.csrc[p],
        m = I.instanceMatrix.array,
        q = I.instanceColor.array;
      let k = 0;
      for (let i = 0; i < this.n * w; i++) {
        const o = i * 16;
        if (!this.vis[(i / w) | 0] || (s[o] === 0 && s[o + 1] === 0 && s[o + 2] === 0)) continue;
        for (let j = 0; j < 16; j++) m[k * 16 + j] = s[o + j];
        q[k * 3] = c[i * 3];
        q[k * 3 + 1] = c[i * 3 + 1];
        q[k * 3 + 2] = c[i * 3 + 2];
        k++;
      }
      I.count = k;
      I.instanceMatrix.needsUpdate = true;
      I.instanceColor.needsUpdate = true;
    }
  }
  hide(i) {
    this.vis[i] = 0;
  }
}
function ik(A, B, l1, l2, bend) {
  const d = B.clone().sub(A);
  let L = Math.min(d.length(), (l1 + l2) * 0.999);
  d.normalize();
  const a = (l1 * l1 - l2 * l2 + L * L) / (2 * L),
    h = Math.sqrt(Math.max(0, l1 * l1 - a * a)),
    n = bend.clone().addScaledVector(d, -bend.dot(d)).normalize();
  return A.clone().addScaledVector(d, a).addScaledVector(n, h);
}
export function gait(ph, run) {
  const amp = run ? 0.72 : 0.42,
    fl = run ? 1.55 : 0.85,
    k = [],
    an = [],
    ft = [],
    el = [],
    wr = [];
  let low = 9;
  const lean = run ? -0.13 : -0.03,
    y0 = 0.9;
  for (const s of [0, 1]) {
    const p = ph + s * Math.PI,
      g = s ? 1 : -1,
      th = amp * Math.sin(p) + (run ? 0.16 : 0.06),
      kn = (run ? 0.28 : 0.1) + fl * Math.pow(Math.max(0, Math.cos(p + 0.55)), 1.4),
      H = V(g * 0.082, y0 - 0.03, 0),
      K = H.clone().add(V(0, -0.43 * Math.cos(th), -0.43 * Math.sin(th))),
      A = K.clone().add(V(0, -0.42 * Math.cos(th - kn), -0.42 * Math.sin(th - kn)));
    k.push(K);
    an.push(A);
    const fr = Math.max(-0.9, Math.min(0.35, (th - kn) * 0.85 + (run ? 0.12 : 0.12)));
    ft.push(fr);
    low = Math.min(low, A.y - 0.075 - Math.max(0, -fr) * 0.1);
    const af = -amp * (run ? 0.85 : 0.75) * Math.sin(p) - (run ? 0.12 : 0),
      be = run ? 1.55 : 0.28,
      S = V(g * (run ? 0.19 : 0.178), 1.38, lean * 0.45),
      E = S.clone().add(V(g * 0.05, -0.285 * Math.cos(af), -0.285 * Math.sin(af)));
    el.push(E);
    wr.push(E.clone().add(V(run ? -g * 0.07 : 0, -0.25 * Math.cos(af + be), -0.25 * Math.sin(af + be))));
  }
  const dy = -low + (run ? 0.045 * Math.abs(Math.sin(ph + 0.6)) : 0);
  const up = (v) => {
    v.y += dy;
    return v;
  };
  return {
    hip: V(0, y0 + dy, 0),
    sho: V(0, 1.38 + dy, lean * 0.45),
    lean,
    knee: k.map(up),
    ank: an.map(up),
    foot: ft,
    elb: el.map(up),
    wri: wr.map(up),
  };
}
export const CR = 0.17,
  BB = V(0, 0.29, 0.03);
export function cycle(ph) {
  const hip = V(0, 0.99, 0.27),
    sho = V(0, 1.42, -0.05),
    k = [],
    a = [],
    f = [],
    e = [],
    w = [];
  for (const s of [0, 1]) {
    const g = s ? 1 : -1,
      t = ph + s * Math.PI,
      P = V(g * 0.115, BB.y + Math.cos(t) * CR + 0.115, BB.z - Math.sin(t) * CR + 0.05),
      H = hip.clone().add(V(g * 0.082, -0.03, 0));
    a.push(P);
    k.push(ik(H, P, 0.43, 0.42, V(g * 0.12, 0.4, -1)));
    f.push(-0.18 - 0.14 * Math.sin(t));
    const S = sho.clone().add(V(g * 0.178, 0, 0)),
      W = V(g * 0.265, 1.075, -0.4);
    w.push(W);
    e.push(ik(S, W, 0.285, 0.26, V(g * 0.7, -1, 0.25)));
  }
  return { hip, sho, lean: -0.62, knee: k, ank: a, foot: f, elb: e, wri: w, grip: -0.5, nod: 0.05 };
}
export function stand(o = {}) {
  const d = o.drop || 0,
    H = 0.955 - d,
    k = [],
    a = [],
    e = [],
    w = [];
  for (const g of [-1, 1]) {
    const h = V(g * 0.082 + (o.side || 0), H - 0.03, 0),
      A = V(g * 0.1, 0.075, 0);
    k.push(ik(h, A, 0.43, 0.42, V(g * 0.1, 0, -1)));
    a.push(A);
    e.push(V(g * 0.22 + (o.side || 0), 1.17 - d, 0.02));
    w.push(V(g * 0.215 + (o.side || 0), 0.93 - d, -0.05));
  }
  const p = {
    hip: V(o.side || 0, H, 0),
    sho: V((o.side || 0) * 1.1, 1.435 - d, 0),
    lean: -0.02,
    knee: k,
    ank: a,
    foot: [0, 0],
    elb: e,
    wri: w,
    turn: o.look || 0,
    nod: -(o.nod || 0) * 0.4,
  };
  if (o.raise !== undefined)
    for (const i of [0, 1]) {
      const g = i ? 1 : -1,
        q = o.raise,
        S = p.sho.clone().add(V(g * 0.17, 0, 0));
      p.elb[i] = S.clone().add(V(g * Math.sin(q) * 0.285, -Math.cos(q) * 0.285, -0.02));
      p.wri[i] = p.elb[i].clone().add(V(g * Math.sin(q + 0.12) * 0.25, -Math.cos(q + 0.12) * 0.25, -0.03));
    }
  if (o.fwd)
    for (const i of [0, 1]) {
      const g = i ? 1 : -1;
      p.elb[i] = V(g * 0.2, 1.24, -0.17);
      p.wri[i] = V(g * 0.07, 1.47, -0.34);
    }
  return p;
}
export function wave(p, k, t) {
  const y = p.sho.y;
  p.elb[1].lerp(V(0.36, y + 0.02, -0.1), k);
  p.wri[1].lerp(V(0.34 + 0.07 * Math.sin(t * 11), y + 0.27, -0.16), k);
  return p;
}
export function sit(t = 0) {
  const k = [],
    a = [],
    e = [],
    w = [];
  for (const g of [-1, 1]) {
    k.push(V(g * 0.1, 0.5, -0.42));
    a.push(V(g * 0.11, 0.08, -0.4 + g * 0.05));
    e.push(V(g * 0.22, 0.74, -0.02));
    w.push(V(g * 0.08, 0.6, -0.27));
  }
  return {
    hip: V(0, 0.53, 0),
    sho: V(0, 1.01, 0.03),
    lean: 0.05,
    knee: k,
    ank: a,
    foot: [0, 0],
    elb: e,
    wri: w,
    turn: Math.sin(t * 0.4) * 0.5,
  };
}
export function scoot() {
  const k = [],
    a = [],
    e = [],
    w = [];
  for (const g of [-1, 1]) {
    k.push(V(g * 0.15, 0.74, -0.38));
    a.push(V(g * 0.13, 0.37, -0.36));
    e.push(V(g * 0.27, 1.0, -0.12));
    w.push(V(g * 0.29, 1.02, -0.38));
  }
  return {
    hip: V(0, 0.8, 0.1),
    sho: V(0, 1.28, 0.02),
    lean: -0.12,
    knee: k,
    ank: a,
    foot: [0, 0],
    elb: e,
    wri: w,
    grip: -0.6,
  };
}
export function tai(t) {
  const p = gait((Math.PI / 2) * 0.0, false),
    s = Math.sin(t),
    c = Math.cos(t * 0.5);
  for (const i of [0, 1]) {
    const g = i ? 1 : -1;
    p.elb[i] = V(g * (0.36 + 0.05 * s), 1.32 + 0.14 * s, -0.1);
    p.wri[i] = V(g * (0.5 - 0.1 * s), 1.36 + 0.3 * s, -0.24);
  }
  p.turn = c * 0.3;
  return p;
}

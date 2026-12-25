import * as T from 'three';
import { M } from '../maps/index.js';
import * as X from './tex.js';
import * as G from './geo.js';
import { state } from '../state.js';
import { rnd, seed, PI, Q, U, SUN, scene, cam, sun, std } from './core.js';
import {
  paths,
  roads,
  park,
  lake,
  plaza,
  fountain,
  forecourt,
  axN,
  axis,
  AXW,
  inC,
  bb,
  nearL,
  onRoad,
  hard,
  lakeOut,
  onDeck,
  solids,
  tcol,
} from './solids.js';
import { mat, patch, WP, MC, MS, foliage } from './materials.js';
import { inst } from './furniture.js';
import { obst } from '../game/physics.js';
import { perf } from './render.js';

export const FN = [];
export function makeFence() {
  const L = M.fence,
    g = [],
    bar = (x, h) =>
      g.push(
        G.paint(new T.BoxGeometry(0.018, h, 0.018).translate(x, 0.32 + h / 2, 0), 0x1f3d31),
        G.paint(new T.ConeGeometry(0.022, 0.09, 4).translate(x, 0.36 + h, 0), 0x1f3d31),
      );
  for (let i = 0; i < 7; i++) bar(-0.43 + i * 0.143, 1.08 + 0.07 * Math.sin(((i + 0.5) / 7) * PI));
  for (const y of [0.46, 1.28]) g.push(G.paint(new T.BoxGeometry(1.03, 0.035, 0.03).translate(0, y, 0), 0x1f3d31));
  g.push(G.paint(new T.BoxGeometry(1.06, 0.34, 0.16).translate(0, 0.15, 0), 0xb9b2a2));
  const pn = [],
    ps = [];
  for (let i = 0; i < L.length; i++) {
    const a = L[i],
      b = L[(i + 1) % L.length],
      x = (a[0] + b[0]) / 2,
      z = (a[1] + b[1]) / 2;
    if (
      paths.some((p) => nearL(x, z, p, p.w / 2 + 0.9)) ||
      onRoad(x, z, 0.5) ||
      G.dist(x, z, forecourt, true) < 0.8 ||
      G.inside(x, z, forecourt) ||
      M.lots.some((l) => G.inside(x, z, l)) ||
      solids.some((s) => s.p && G.inside(x, z, s.p))
    )
      continue;
    const r = -Math.atan2(b[1] - a[1], b[0] - a[0]);
    pn.push([x, z, r, 0]);
    FN.push({ x, z, nx: -Math.sin(-r), nz: Math.cos(-r) });
    for (const k of [-0.33, 0, 0.33]) obst(x + Math.cos(r) * k, z - Math.sin(r) * k, 0.13, 1.55);
    if (i % 5 === 0) ps.push([x, z, r, 0]);
  }
  inst(G.merge(g), mat.props, pn).castShadow = state.quality > 1;
  inst(
    G.merge([
      G.paint(new T.BoxGeometry(0.3, 1.62, 0.3).translate(0, 0.8, 0), 0xc2ab84),
      G.paint(new T.BoxGeometry(0.38, 0.09, 0.38).translate(0, 1.64, 0), 0xe2d8c2),
    ]),
    mat.props,
    ps,
  );
}

export const props = []; // gốc cây cần giá đỡ
export const trees = [];
export const LOD = [];
export const small = [];
state.wf = 0;
export function vegetation(mk) {
  seed(77);
  const lawnSide = (x, z) => {
      const d = G.dist(x, z, axis);
      return d < 24;
    },
    ok = (x, z) =>
      G.inside(x, z, park) &&
      G.dist(x, z, park, true) > 1.6 &&
      !hard(x, z, 1.5) &&
      !G.inside(x, z, lakeOut) &&
      !inC(x, z, plaza, 7);
  const grid = new Map(),
    key = (x, z) => Math.floor(x / 7) + ',' + Math.floor(z / 7),
    clear = (x, z, r) => {
      for (let i = -1; i < 2; i++)
        for (let j = -1; j < 2; j++)
          for (const t of grid.get(key(x + i * 7, z + j * 7)) || []) if (Math.hypot(t.x - x, t.z - z) < r) return false;
      return true;
    },
    put = (x, z, v, s) => {
      const t = { x, z, v, s: s * (0.85 + rnd() * 0.35), r: rnd() * 6.28 };
      trees.push(t);
      const k = key(x, z);
      (grid.get(k) || grid.set(k, []).get(k)).push(t);
      tcol.push([x, z]);
    };
  // cọ dọc trục chính
  for (const s of [-1, 1])
    for (let i = 12; i < axis.length - 4; i += 7) {
      const p = axis[i],
        x = p[0] - axN[1] * s * (AXW / 2 + 3.9),
        z = p[1] + axN[0] * s * (AXW / 2 + 3.9);
      if (!paths.some((w) => nearL(x, z, w, w.w / 2 + 0.6))) put(x, z, 4, 1);
    }
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 6.28 + 0.4,
      p = [plaza.c[0] + Math.cos(a) * (plaza.r + 4.2), plaza.c[1] + Math.sin(a) * (plaza.r + 4.2)];
    if (!G.inside(p[0], p[1], lakeOut) && !hard(p[0], p[1], 1)) put(p[0], p[1], 4, 0.9);
  }
  if (M.bank) {
    // hàng cây có giá đỡ dọc đường trên, bách tán quanh các quảng trường
    const L = paths[0].pts,
      N = G.norms(L, true),
      s = G.inside(L[0][0] + N[0][0] * 4, L[0][1] + N[0][1] * 4, lake) ? -1 : 1;
    for (let i = 3; i < L.length; i += 8) {
      const x = L[i][0] + N[i][0] * s * 5.3,
        z = L[i][1] + N[i][1] * s * 5.3;
      if (!hard(x, z, 0.8) && G.inside(x, z, park) && clear(x, z, 4)) {
        put(x, z, i % 5 ? 3 : 0, 0.92);
        props.push([x, z, rnd() * 6]);
      }
    }
    for (const [o, d, n] of [[plaza, 1.7, 26], [M.east, 1.9, 18], ...M.discs.map((q) => [q, 1.6, 13])])
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.283,
          x = o.c[0] + Math.cos(a) * (o.r + d),
          z = o.c[1] + Math.sin(a) * (o.r + d);
        if (!hard(x, z, 0.9) && !G.inside(x, z, lakeOut) && G.inside(x, z, park) && clear(x, z, 2.2)) put(x, z, 7, 0.9);
      }
  }
  const b = bb(park);
  for (let i = 0; i < 14000 && trees.length < 560; i++) {
    const x = b[0] + rnd() * (b[2] - b[0]),
      z = b[1] + rnd() * (b[3] - b[1]);
    if (!ok(x, z)) continue;
    const L = G.inside(x, z, M.lawn);
    if ((L && rnd() > 0.05) || (lawnSide(x, z) && rnd() > 0.06)) continue;
    if (G.inside(x, z, M.playground)) continue;
    if (!clear(x, z, 6.3)) continue;
    const c = X.vn(x * 0.03 + 9, z * 0.03 + 9, 64);
    put(x, z, c > 0.62 ? 2 : c > 0.42 ? 0 : rnd() > 0.5 ? 1 : 3, 1);
  }
  roads.slice(0, 5).forEach((r) => {
    const N = G.norms(r.pts, false);
    for (const s of [-1, 1])
      for (let i = 3; i < r.pts.length; i += 5) {
        const x = r.pts[i][0] + N[i][0] * s * (r.w / 2 + 1),
          z = r.pts[i][1] + N[i][1] * s * (r.w / 2 + 1);
        if (!onRoad(x, z, 0.6) && !hard(x, z, 2) && clear(x, z, 6) && Math.hypot(x, z) < M.R - 90)
          put(x, z, rnd() > 0.4 ? 0 : 3, 0.85);
      }
  });
  for (const t of trees)
    if (t.v < 4) {
      const d = G.dist(t.x, t.z, lakeOut, true);
      if (d < 7 && rnd() < 0.42) t.v = 5;
      else if (d > 12 && Math.hypot(t.x, t.z) < 230 && rnd() < 0.035) t.v = 6;
    }
  const lf = [
      X.leafTex(98, 150, 50, 20, 3),
      X.leafTex(84, 190, 40, 13, 4),
      X.leafTex(108, 130, 60, 25, 5),
      X.leafTex(76, 170, 42, 16, 6),
    ],
    mats = [
      foliage(lf[0]),
      foliage(lf[1]),
      foliage(lf[2]),
      foliage(lf[3]),
      foliage(X.frondTex(), { w: 1.3, y0: 3, at: 0.35 }),
      foliage(willowTex(), { w: 2.6, y0: 1.2, at: 0.3, c: 0xb9c2a4 }),
      foliage(flameTex()),
      foliage(lf[3], { w: 0.5, y0: 0.6, c: 0x86a884 }),
    ];
  const V = [
    G.tree(11, { h: 3.1, r: 0.21, lv: 3, b0: 5, k0: 0.86, spread: 0.72, jit: 1.5, n: 560, s: 1.22 }),
    G.tree(23, { h: 3.7, r: 0.17, lv: 3, b0: 5, k0: 0.74, spread: 0.55, jit: 1.4, n: 520, s: 1.15 }),
    G.tree(37, { h: 3.4, r: 0.3, lv: 3, b0: 6, k0: 1.02, spread: 0.86, jit: 1.7, n: 680, s: 1.35 }),
    G.tree(52, { h: 2.7, r: 0.14, lv: 3, b0: 4, k0: 0.8, spread: 0.66, jit: 1.3, n: 440, s: 1.1 }),
    G.palm(9, 4.6),
    G.willow(71),
    G.tree(88, { h: 2.9, r: 0.2, lv: 3, b0: 5, k0: 1.05, spread: 0.98, jit: 1.5, n: 520, s: 1.2 }),
    G.conifer(17),
  ];
  V.forEach((v, i) => {
    const T0 = trees.filter((t) => t.v === i),
      n = T0.length;
    if (!n) return;
    const mkI = (g, m, cs = true) => {
      const x = new T.InstancedMesh(g, m, n);
      x.castShadow = cs;
      x.receiveShadow = true;
      x.frustumCulled = false;
      scene.add(x);
      return x;
    };
    const o = new T.Object3D();
    T0.forEach((t) => {
      o.position.set(t.x, 0, t.z);
      o.rotation.y = t.r;
      o.scale.set(t.s, t.s * (0.92 + rnd() * 0.2), t.s);
      o.updateMatrix();
      t.m = o.matrix.clone();
    });
    const lt = state.quality < 2,
      sh = lt ? mkI(v.lo, mats[i]) : null,
      sw = lt && v.wlo ? mkI(v.wlo, mat.bark) : null;
    for (const q of [sh, sw])
      if (q) {
        q.count = 0;
        q.k = 0;
        q.onBeforeShadow = function () {
          this.count = this.k;
        };
        q.onAfterShadow = function () {
          this.count = 0;
        };
      }
    LOD.push({
      T0,
      sh,
      sw,
      wood: mkI(v.wood, mat.bark, !lt || !v.wlo),
      wlo: v.wlo ? mkI(v.wlo, mat.bark, false) : null,
      hi: mkI(v.hi, mats[i], !lt),
      lo: v.lo === v.hi ? null : mkI(v.lo, mats[i], false),
    });
  });
  const { g, px, f, c } = mk;
  g.globalCompositeOperation = 'lighter';
  for (const t of trees) {
    const p = px([t.x, t.z]),
      R = 4.6 * t.s * f * (t.v === 4 ? 0.5 : 1),
      q = g.createRadialGradient(...p, 0, ...p, R);
    q.addColorStop(0, 'rgba(0,215,0,1)');
    q.addColorStop(0.5, 'rgba(0,130,0,1)');
    q.addColorStop(1, 'rgba(0,0,0,1)');
    g.fillStyle = q;
    g.fillRect(p[0] - R, p[1] - R, 2 * R, 2 * R);
  }
  g.globalCompositeOperation = 'source-over';
  const t = new T.CanvasTexture(c);
  t.flipY = false;
  t.anisotropy = 4;
  U.mask.value = t;
  // bụi cây, hàng rào hoa
  const sh = [],
    red = [],
    push = (a, x, z, s) => a.push([x, z, s * (0.85 + rnd() * 0.35), rnd() * 6.28]);
  for (const s of [-1, 1])
    for (let i = 10; i < axis.length - 3; i += 0.62) {
      const p = axis[Math.floor(i)],
        q = [
          p[0] - axN[1] * s * (AXW / 2 + 5) + axN[0] * (i % 1),
          p[1] + axN[0] * s * (AXW / 2 + 5) + axN[1] * (i % 1),
        ];
      if (!paths.some((p) => nearL(q[0], q[1], p, p.w / 2 + 0.55))) push(sh, ...q, 0.95);
    }
  for (let i = 0; i < 2600 && sh.length < 640; i++) {
    const x = b[0] + rnd() * (b[2] - b[0]),
      z = b[1] + rnd() * (b[3] - b[1]);
    if (ok(x, z) && !G.inside(x, z, M.lawn) && X.vn(x * 0.05, z * 0.05, 64) > 0.52) push(sh, x, z, 0.8 + rnd() * 0.9);
  }
  for (let i = 0; i < (M.bank ? 0 : 150); i++) {
    const a = rnd() * 6.28,
      r = Math.sqrt(rnd()) * 2.1;
    push(red, fountain.c[0] + Math.cos(a) * r, fountain.c[1] + Math.sin(a) * r, 0.5);
  }
  for (const s of [-1, 1])
    for (let i = 14; i < axis.length - 6; i += 1) {
      if (i % 7 < 2) continue;
      const p = axis[i],
        rx = p[0] - axN[1] * s * (AXW / 2 + 3.7),
        rz = p[1] + axN[0] * s * (AXW / 2 + 3.7);
      if (!paths.some((w) => nearL(rx, rz, w, w.w / 2 + 0.4))) push(red, rx, rz, 0.48);
    }
  const sg = G.shrub(3),
    inst = (a, m, y) => {
      const I = new T.InstancedMesh(sg, m, a.length),
        o = new T.Object3D();
      a.forEach(([x, z, s, r], i) => {
        o.position.set(x, y(i), z);
        o.rotation.y = r;
        o.scale.setScalar(s);
        o.updateMatrix();
        I.setMatrixAt(i, o.matrix);
      });
      I.castShadow = state.quality > 1;
      I.receiveShadow = true;
      I.frustumCulled = false;
      scene.add(I);
      culled(I, [45, 65, 200][state.quality]);
      small.push(I);
    };
  for (const [x, z, k] of sh) obst(x, z, 0.3 * k, 0.82 * k, 1);
  inst(sh, foliage(X.leafTex(92, 260, 34, 13, 8), { y0: 0 }), () => -0.03);
  inst(red, foliage(flower(), { y0: 0 }), (i) => (i < 150 && !M.bank ? 0.92 : 0.05));
  if (M.bank) {
    // hoa ngũ sắc cam dọc hàng cọc xích
    const org = [],
      N = G.norms(lake, true),
      s = G.inside(lake[0][0] + N[0][0], lake[0][1] + N[0][1], lake) ? -1 : 1;
    for (let i = 0; i < lake.length; i++)
      for (const k of [0, 0.5]) {
        const j = (i + 1) % lake.length,
          x = lake[i][0] + (lake[j][0] - lake[i][0]) * k + N[i][0] * s * 0.62,
          z = lake[i][1] + (lake[j][1] - lake[i][1]) * k + N[i][1] * s * 0.62;
        if (!onDeck(x, z, 0.5) && !M.bank.stairs.some((q) => Math.hypot(q[0] - x, q[1] - z) < 1.9))
          push(org, x, z, 0.5);
      }
    inst(org, foliage(flower(26), { y0: 0 }), () => 0.02);
  }
}

function willowTex() {
  seed(12);
  const [c, g] = X.cv(256, 512);
  for (let i = 0; i < 17; i++) {
    let x = 10 + i * 15 + rnd() * 8;
    const L = 330 + rnd() * 170,
      y0 = 18 + rnd() * 150 * Math.pow(Math.abs(i - 8) / 8, 1.2) + rnd() * 46;
    g.strokeStyle = '#5d6b2a';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(x, y0);
    g.lineTo(x + 4, L);
    g.stroke();
    for (let y = y0; y < L; y += 9) {
      for (const s of [-1, 1]) {
        g.fillStyle = `hsl(${78 + rnd() * 18},${42 + rnd() * 16}%,${24 + rnd() * 20}%)`;
        g.save();
        g.translate(x + (y / L) * 4, y + rnd() * 5);
        g.rotate(s * (0.35 + rnd() * 0.35));
        g.beginPath();
        g.ellipse(0, 11, 2.6, 12, 0, 0, 7);
        g.fill();
        g.restore();
      }
    }
  }
  const t = X.ctex(c);
  X.bleed(g, 256, 512, 'hsl(84,45%,26%)');
  return t;
}

function flameTex() {
  seed(31);
  const [c, g] = X.cv(512, 512);
  for (let i = 0; i < 520; i++) {
    const a = rnd() * 6.28,
      r = Math.sqrt(rnd()) * 215,
      x = 256 + Math.cos(a) * r,
      y = 256 + Math.sin(a) * r,
      f = i > 300;
    g.fillStyle = f
      ? `hsl(${4 + rnd() * 16},${82 + rnd() * 14}%,${36 + rnd() * 22}%)`
      : `hsl(${92 + rnd() * 18},45%,${18 + rnd() * 18}%)`;
    g.beginPath();
    if (f)
      for (let k = 0; k < 5; k++)
        g.ellipse(x + Math.cos(k * 1.26) * 7, y + Math.sin(k * 1.26) * 7, 7, 4.5, k * 1.26, 0, 7);
    else g.ellipse(x, y, 17, 4, rnd() * 3, 0, 7);
    g.fill();
  }
  X.bleed(g, 512, 512, 'hsl(12,70%,34%)');
  return X.ctex(c);
}

function flower(hue = 352) {
  seed(4);
  const [c, g] = X.cv(256, 256);
  for (let i = 0; i < 150; i++) {
    const a = rnd() * 6.28,
      r = Math.sqrt(rnd()) * 110;
    g.fillStyle =
      i < 80
        ? `hsl(${95 + rnd() * 20},45%,${17 + rnd() * 14}%)`
        : `hsl(${hue + rnd() * (hue < 90 ? 20 : 10)},${75 + rnd() * 20}%,${(hue < 90 ? 46 : 34) + rnd() * 18}%)`;
    g.beginPath();
    g.ellipse(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 4 + rnd() * 8, 3 + rnd() * 4, rnd() * 3, 0, 7);
    g.fill();
  }
  return X.ctex(c);
}

export const vf = new T.Vector3();

// chỉ gửi card đồ hoạ những vật đủ gần và nằm phía trước
const CU = [];
export function culled(I, max) {
  I.src = I.instanceMatrix.array.slice();
  I.csrc = I.instanceColor ? I.instanceColor.array.slice() : null;
  I.max = max;
  CU.push(I);
  return I;
}

export const vw = { x: 0, z: 0, fx: 0, fz: 1 };
export function setVw() {
  cam.getWorldDirection(vf);
  const L = Math.hypot(vf.x, vf.z) || 1;
  vw.x = cam.position.x;
  vw.z = cam.position.z;
  vw.fx = vf.x / L;
  vw.fz = vf.z / L;
  vw.hi = cam.position.y > 12;
}

export const seen = (x, z, max, b = 5) => {
  const dx = x - vw.x,
    dz = z - vw.z,
    d = Math.hypot(dx, dz);
  return d < max * (vw.hi ? 3 : 1) && (d < b || dx * vw.fx + dz * vw.fz > d * 0.3 - b);
};
export function pack(I) {
  const s = I.src,
    m = I.instanceMatrix.array,
    c = I.csrc,
    q = I.instanceColor?.array,
    n = s.length / 16;
  let k = 0;
  for (let i = 0; i < n; i++) {
    const o = i * 16;
    if (!seen(s[o + 12], s[o + 14], I.max, 8)) continue;
    for (let j = 0; j < 16; j++) m[k * 16 + j] = s[o + j];
    if (c) for (let j = 0; j < 3; j++) q[k * 3 + j] = c[i * 3 + j];
    k++;
  }
  I.count = k;
  I.instanceMatrix.needsUpdate = true;
  if (c) I.instanceColor.needsUpdate = true;
}

export function lod(px, pz, all) {
  setVw();
  for (const I of CU) pack(I);
  cam.getWorldDirection(vf);
  const L = Math.hypot(vf.x, vf.z) || 1,
    fx = vf.x / L,
    fz = vf.z / L,
    hd = [13, 22, 55][state.quality] * [1, 0.8, 0.65, 0.5][perf],
    cx = cam.position.x,
    cz = cam.position.z;
  for (const g of LOD) {
    if (g.sh) {
      let k = 0;
      const sx = sun.target.position.x + SUN.x * 9,
        sz = sun.target.position.z + SUN.z * 9,
        sr = Q.far * 1.42 + 12;
      for (const t of g.T0)
        if (Math.hypot(t.x - sx, t.z - sz) < sr) {
          g.sh.setMatrixAt(k, t.m);
          g.sw?.setMatrixAt(k, t.m);
          k++;
        }
      g.sh.k = k;
      g.sh.instanceMatrix.needsUpdate = true;
      if (g.sw) {
        g.sw.k = k;
        g.sw.instanceMatrix.needsUpdate = true;
      }
    }
    let a = 0,
      b = 0,
      w = 0;
    for (const t of g.T0) {
      const dx = t.x - cx,
        dz = t.z - cz,
        d = Math.hypot(dx, dz);
      if (!all && d > 26 && (dx * fx + dz * fz) / d < 0.42) continue;
      if (!g.lo || d < hd) {
        g.wood.setMatrixAt(w++, t.m);
        g.hi.setMatrixAt(a++, t.m);
      } else {
        g.wlo.setMatrixAt(b, t.m);
        g.lo.setMatrixAt(b++, t.m);
      }
    }
    g.wood.count = w;
    g.hi.count = a;
    g.wood.instanceMatrix.needsUpdate = g.hi.instanceMatrix.needsUpdate = true;
    if (g.lo) {
      g.wlo.count = b;
      g.wlo.instanceMatrix.needsUpdate = true;
      g.lo.count = b;
      g.lo.instanceMatrix.needsUpdate = true;
    }
  }
}

export let grass;
export function makeGrass() {
  seed(5);
  const bl = [];
  for (let i = 0; i < 4; i++) {
    const a = rnd() * 6.28,
      x = (rnd() - 0.5) * 0.16,
      z = (rnd() - 0.5) * 0.16,
      h = 0.075 + rnd() * 0.075,
      w = 0.006 + rnd() * 0.004,
      l = 0.03 + rnd() * 0.05,
      ca = Math.cos(a),
      sa = Math.sin(a),
      v = [
        [-w, 0, 0],
        [w, 0, 0],
        [-w * 0.8, h * 0.55, l * 0.35],
        [w * 0.8, h * 0.55, l * 0.35],
        [0, h, l],
      ],
      p = v.map(([X, Y, Z]) => [x + X * ca + Z * sa, Y, z - X * sa + Z * ca]);
    for (const k of [0, 1, 2, 2, 1, 3, 2, 3, 4]) bl.push(...p[k]);
  }
  const g = new T.InstancedBufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(bl, 3));
  const n = new Float32Array(bl.length);
  for (let i = 1; i < n.length; i += 3) n[i] = 1;
  g.setAttribute('normal', new T.BufferAttribute(n, 3));
  const o = new Float32Array(Q.gr * 4);
  for (let i = 0; i < o.length; i++) o[i] = rnd();
  g.setAttribute('off', new T.InstancedBufferAttribute(o, 4));
  g.instanceCount = Q.gr;
  const m = std({ color: 0xffffff, roughness: 0.8, side: T.DoubleSide, envMapIntensity: 0.6 }),
    R = (Q.R * 2).toFixed(1);
  patch(
    m,
    (s) => {
      s.vertexShader = s.vertexShader
        .replace(
          '#include <begin_vertex>',
          `vec2 wp=mod(off.xy*${R}-uCam.xz,${R})-${R}*.5;vec3 vW0=vec3(wp.x+uCam.x,0.,wp.y+uCam.z);vec4 mk=texture2D(uMask,(vW0.xz-vec2(${MC[0]}.,${MC[1]}.))/${MS}.+.5);
   float fd=1.-smoothstep(${R}*.3,${R}*.5,length(wp)),sc=step(.5,mk.r)*fd*(.7+.75*off.z)*smoothstep(.95,.35,mk.g+off.w*.35);float ca=cos(off.w*6.28),sa=sin(off.w*6.28);vec3 transformed=vec3(position.x*ca+position.z*sa,position.y,position.z*ca-position.x*sa)*vec3(1.+(1.-fd)*1.5,1.,1.+(1.-fd)*1.5)*sc;
   transformed.xz+=WD*gust()*(.35+.55*sin(uT*1.9-dot(vW0.xz,WD)*.7)+.2*sin(uT*4.1+off.z*6.))*position.y*.42*sc;vec2 dp=vW0.xz-uPl;float tr=exp(-dot(dp,dp)*4.);transformed.xz+=normalize(dp+.001)*tr*position.y*.9*sc;transformed.y*=1.-.65*tr;transformed+=vW0;vH=position.y*8.;vR=off.z;if(sc<.02)transformed=vec3(0.,-50.,0.);`,
        )
        .replace('#include <project_vertex>', WP);
    },
    (s) => {
      s.fragmentShader = s.fragmentShader
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);')
        .replace(
          '#include <map_fragment>',
          'diffuseColor.rgb=mix(vec3(.030,.062,.010),mix(vec3(.13,.22,.035),vec3(.25,.27,.06),vR*vR),clamp(vH,0.,1.));',
        )
        .replace(
          '#include <opaque_fragment>',
          'float bl=pow(max(dot(-normalize(vViewPosition),uSunV),0.),2.);outgoingLight+=(1.-.97*uNt)*diffuseColor.rgb*vec3(1.1,1.1,.4)*(.15+bl);\n#include <opaque_fragment>',
        );
    },
    'varying float vH,vR;',
    'attribute vec4 off;varying float vH,vR;',
  );
  grass = new T.Mesh(g, m);
  grass.frustumCulled = false;
  grass.receiveShadow = true;
  scene.add(grass);
}

import * as T from 'three';
import { M } from '../maps/index.js';
import * as G from './geo.js';
import { state } from '../state.js';
import { rnd, seed, PI, std, add } from './core.js';
import { park, bb, onRoad, solids } from './solids.js';
import { mat } from './materials.js';

export function city() {
  const bk = {},
    put = (k, g) => (bk[k] ??= []).push(g),
    V = [],
    WH = 0xffffff;
  const wall = (k, a, b, y0, y1, col = WH, bays, vh = 13.2, c0) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = bays ?? Math.max(1, Math.round(L / 4)),
      u0 = Math.floor(rnd() * 4) / 4,
      u1 = u0 + n / 4,
      v0 = 0,
      v1 = (y1 - y0) / vh,
      g = new T.BufferGeometry();
    let nx = -(b[1] - a[1]) / L,
      nz = (b[0] - a[0]) / L,
      mx = (a[0] + b[0]) / 2 - c0[0],
      mz = (a[1] + b[1]) / 2 - c0[1],
      f = nx * mx + nz * mz < 0;
    if (f) {
      nx = -nx;
      nz = -nz;
    }
    const q = [
        [a, y0, u0, v0],
        [b, y0, u1, v0],
        [b, y1, u1, v1],
        [a, y1, u0, v1],
      ],
      id = f ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
    const p = [],
      u = [],
      N = [];
    for (const i of id) {
      p.push(q[i][0][0], q[i][1], q[i][0][1]);
      u.push(q[i][2], q[i][3]);
      N.push(nx, 0, nz);
    }
    // chiều mặt phải khớp pháp tuyến
    const A = new T.Vector3(p[3] - p[0], p[4] - p[1], p[5] - p[2]),
      B = new T.Vector3(p[6] - p[0], p[7] - p[1], p[8] - p[2]);
    if (A.cross(B).dot(new T.Vector3(nx, 0, nz)) < 0)
      for (const [s, arr] of [
        [3, p],
        [2, u],
      ])
        for (let t = 0; t < 2; t++)
          for (let c = 0; c < s; c++) {
            const i = (t * 3 + 1) * s + c,
              j = (t * 3 + 2) * s + c;
            [arr[i], arr[j]] = [arr[j], arr[i]];
          }
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
    put(k, G.paint(g, col));
  };
  const cen = (p) => [p.reduce((s, a) => s + a[0], 0) / p.length, p.reduce((s, a) => s + a[1], 0) / p.length];
  const slab = (p, d, y, h, col) => {
    const c = cen(p),
      e = p.map((a) => {
        const L = Math.hypot(a[0] - c[0], a[1] - c[1]);
        return [c[0] + (a[0] - c[0]) * (1 + d / L), c[1] + (a[1] - c[1]) * (1 + d / L)];
      }),
      g = new T.ExtrudeGeometry(new T.Shape(e.map((a) => new T.Vector2(a[0], -a[1]))), {
        depth: h,
        bevelEnabled: false,
      });
    g.rotateX(-PI / 2);
    g.translate(0, y, 0);
    put('plaster', G.paint(g, col));
  };
  const tank = (x, z, y) => {
    put('steel', G.paint(new T.CylinderGeometry(0.55, 0.55, 1.5, 16).rotateZ(PI / 2).translate(x, y + 1.2, z)));
    put('plaster', G.paint(new T.BoxGeometry(1.2, 0.5, 0.8).translate(x, y + 0.25, z), 0x7a7d80));
  };
  const tower = (p, fl, k, near, col = WH) => {
    const c = cen(p),
      n = p.length,
      base = near ? 4.2 : 0,
      H = base + fl * 3.3;
    for (let i = 0; i < n; i++) {
      const a = p[i],
        b = p[(i + 1) % n];
      if (base)
        wall(
          k === 'school' ? 'school' : 'shop',
          a,
          b,
          0,
          4.2,
          WH,
          Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5)) * (k === 'school' ? 1 : 0.5),
          4.2,
          c,
        );
      wall(k, a, b, base, H, col, undefined, 13.2, c);
    }
    if (near) {
      slab(p, 0.9, 4.0, 0.35, 0xcfcac0);
      if (k !== 'glass')
        for (let f = 1; f <= fl; f++) slab(p, 0.28, base + f * 3.3 - 0.1, 0.2, k === 'school' ? 0xb9563c : 0xe2ddd2);
    }
    slab(p, 0.35, H, 1.1, k === 'glass' ? 0x8c979c : 0xd8d2c4);
    for (let i = 0; i < (near ? 4 : 1); i++) {
      const x = c[0] + (rnd() - 0.5) * 7,
        z = c[1] + (rnd() - 0.5) * 4;
      near ? tank(x, z, H + 1) : 0;
    }
    put('plaster', G.paint(new T.BoxGeometry(6, 3.6, 5).translate(c[0], H + 2.6, c[1]), 0xcac4b6));
    return H;
  };
  for (const b of M.buildings) {
    tower(
      b.p,
      b.f,
      b.t,
      true,
      b.t === 'apt' && !M.white ? [0xfff4de, 0xffffff, 0xf6e2c6, 0xf4ecec][Math.floor(rnd() * 4)] : WH,
    );
    solids.push({ p: b.p, bb: bb(b.p) });
  }
  const pal = [0xfff2cf, 0xffe3a8, 0xf6f3ea, 0xdfeadb, 0xffd9bd, 0xd7e4ee, 0xf3d6cc, 0xffffff, 0xeec98a];
  const house = (a, b, d, fl, near) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = [((b[1] - a[1]) / L) * d, (-(b[0] - a[0]) / L) * d],
      c = [b[0] + n[0], b[1] + n[1]],
      e = [a[0] + n[0], a[1] + n[1]],
      p = [a, b, c, e],
      o = cen(p),
      H = 4 + fl * 3.3,
      col = pal[Math.floor(rnd() * pal.length)];
    wall('shop', a, b, 0, 4, WH, 0.5, 4, o);
    wall('tube', a, b, 4, H, col, 1, 13.2, o);
    wall('tube', e, c, 0, H, col, 1, 13.2, o);
    const pc = new T.Color(col).multiplyScalar(0.8).getHex();
    for (const [s, t] of [
      [b, c],
      [a, e],
    ])
      wall('plaster', s, t, 0, H, pc, 3, 8, o);
    const q = (s, y, h, out) => {
      const x = (a[0] + b[0]) / 2 - (n[0] / Math.abs(d)) * out,
        z = (a[1] + b[1]) / 2 - (n[1] / Math.abs(d)) * out;
      return G.at(new T.BoxGeometry(L * s, h, out * 2), x, y, z, -Math.atan2(b[1] - a[1], b[0] - a[0]));
    };
    if (near) {
      for (let f = 1; f <= fl; f++) put('plaster', G.paint(q(0.96, 4 + (f - 1) * 3.3 + 0.02, 0.16, 0.45), 0xe9e4d8));
      put('plaster', G.paint(q(1, 3.75, 0.12, 0.75), [0x9c2a22, 0x1d5b86, 0x2f6b45, 0x8a6a3a][Math.floor(rnd() * 4)]));
    }
    if (rnd() > 0.55) {
      const g = new T.CylinderGeometry(0.01, 1, 1, 4, 1).rotateY(PI / 4);
      g.scale(L * 0.78, 2.4, Math.abs(d) * 0.76);
      G.at(g, o[0], H + 1.2, o[1], -Math.atan2(b[1] - a[1], b[0] - a[0]));
      g.computeVertexNormals();
      put('plaster', G.paint(g, [0xa83a26, 0x8c2f22, 0xb5492d][Math.floor(rnd() * 3)]));
    } else {
      slab(p, 0.12, H, 0.9, pc);
      const g = G.at(
        new T.BoxGeometry(L * 0.8, 2.6, Math.abs(d) * 0.4),
        o[0] + n[0] * 0.2,
        H + 1.3,
        o[1] + n[1] * 0.2,
        -Math.atan2(b[1] - a[1], b[0] - a[0]),
      );
      put('plaster', G.paint(g, pc));
      near && tank(o[0], o[1], H + 2.5);
    }
    return p;
  };
  for (const r of M.rows) {
    const L = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]),
      n = Math.round(L / 4.8),
      pt = (t) => [r.a[0] + (r.b[0] - r.a[0]) * t, r.a[1] + (r.b[1] - r.a[1]) * t];
    for (let i = 0; i < n; i++) house(pt(i / n), pt((i + 1) / n - 0.004), r.d, 3 + Math.floor(rnd() * 3), true);
    const d = r.d / L,
      nx = (r.b[1] - r.a[1]) * d,
      nz = -(r.b[0] - r.a[0]) * d,
      p = [r.a, r.b, [r.b[0] + nx, r.b[1] + nz], [r.a[0] + nx, r.a[1] + nz]];
    solids.push({ p, bb: bb(p) });
  }
  // khu phố xa (ước đoán)
  seed(303);
  let n = 0;
  const occ = [
    ...M.buildings.map((b) => cen(b.p)),
    ...M.rows.map((r) => [(r.a[0] + r.b[0]) / 2, (r.a[1] + r.b[1]) / 2]),
  ];
  for (let i = 0; i < 9000 && n < 420; i++) {
    const a = rnd() * 6.28,
      r = M.far[0] + rnd() * M.far[1],
      x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    if (
      G.inside(x, z, park) ||
      G.dist(x, z, park, true) < M.far[2] ||
      onRoad(x, z, 9) ||
      (M.viaduct && G.dist(x, z, M.viaduct.pts) < 26) ||
      occ.some((o) => Math.hypot(o[0] - x, o[1] - z) < 15)
    )
      continue;
    occ.push([x, z]);
    const t = 0.21 + (Math.floor(rnd() * 2) * PI) / 2,
      L = 5 + rnd() * 5,
      ax = [(Math.cos(t) * L) / 2, (Math.sin(t) * L) / 2];
    house([x - ax[0], z - ax[1]], [x + ax[0], z + ax[1]], 10 + rnd() * 5, 2 + Math.floor(rnd() * 4), false);
    n++;
  }
  n = 0;
  for (let i = 0; i < 4000 && n < 74; i++) {
    const a = rnd() * 6.28,
      r = M.far[0] + 95 + rnd() * 620,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    if (
      onRoad(x, z, 16) ||
      (M.viaduct && G.dist(x, z, M.viaduct.pts) < 40) ||
      occ.some((o) => Math.hypot(o[0] - x, o[1] - z) < 24)
    )
      continue;
    occ.push([x, z]);
    const w = 11 + rnd() * 9,
      d = 10 + rnd() * 7,
      t = 0.21 + rnd() * 0.2,
      R = (u, v) => [x + u * Math.cos(t) - v * Math.sin(t), z + u * Math.sin(t) + v * Math.cos(t)];
    tower(
      [R(-w, -d), R(w, -d), R(w, d), R(-w, d)],
      14 + Math.floor(rnd() * 24),
      ['apt', 'glass', 'office', 'apt'][Math.floor(rnd() * 4)],
      false,
      [0xfff4de, 0xffffff, 0xf0dcc0][Math.floor(rnd() * 3)],
    );
    n++;
  }
  for (const k in bk)
    add(
      G.merge(bk[k]),
      k === 'steel' ? std({ color: 0xd5d9dc, metalness: 1, roughness: 0.25 }) : mat[k],
      state.quality > 1,
    );
  // lô đất trống: hàng rào tôn
  if (!M.lots.length) return;
  const f = [];
  for (const l of M.lots)
    for (let i = 0; i < 4; i++) {
      const a = l[i],
        b = l[(i + 1) % 4],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      f.push(
        G.paint(
          G.at(
            new T.BoxGeometry(L, 2.2, 0.06),
            (a[0] + b[0]) / 2,
            1.1,
            (a[1] + b[1]) / 2,
            -Math.atan2(b[1] - a[1], b[0] - a[0]),
          ),
          0x3f7f96,
        ),
      );
    }
  add(G.merge(f), mat.props);
}

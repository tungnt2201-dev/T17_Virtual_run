// Bờ hồ hai tầng: đường trên có cọc xích, dốc cỏ, bậc xuống, đường thấp sát nước, sàn tròn nhô ra hồ
import * as T from 'three';
import { M } from '../maps/index.js';
import * as G from './geo.js';
import { state } from '../state.js';
import { PI, std, add } from './core.js';
import { lake, bank, onDeck, decks, lowY } from './solids.js';
import { mat } from './materials.js';
import { inst } from './furniture.js';
import { obst } from '../game/physics.js';

// Pháp tuyến hướng ra khỏi đa giác
export const outward = (p) => {
  const N = G.norms(p, true),
    s = G.inside(p[0][0] + N[0][0] * 0.5, p[0][1] + N[0][1] * 0.5, p) ? -1 : 1;
  return N.map((n) => [n[0] * s, n[1] * s]);
};
// Dải khép kín giữa hai vòng điểm [x, y, z]
function strip(A, B, sc) {
  const v = [],
    u = [],
    n = A.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n,
      a = new T.Vector3(...A[i]),
      f = new T.Vector3(...A[j]).sub(a).cross(new T.Vector3(...B[i]).sub(a)).y > 0;
    for (const p of f ? [A[i], A[j], B[i], B[i], A[j], B[j]] : [A[i], B[i], A[j], B[i], B[j], A[j]]) {
      v.push(...p);
      u.push(p[0] / sc, p[2] / sc);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
  g.computeVertexNormals();
  return g;
}

export function bankGround() {
  const W = bank.water,
    N = outward(W),
    y = bank.y,
    lv = (d, h) =>
      W.map((p, i) => {
        const q = [p[0] + N[i][0] * d, p[1] + N[i][1] * d];
        return [q[0], h - y + (h < y - 1 ? y : lowY(...q)), q[1]];
      }),
    rim = W.map((p, i) => {
      const q = [p[0] + N[i][0] * 7.6, p[1] + N[i][1] * 7.6];
      let b = 1e9,
        r = q;
      for (const l of lake) {
        const d = (l[0] - q[0]) ** 2 + (l[1] - q[1]) ** 2;
        if (d < b) {
          b = d;
          r = l;
        }
      }
      return [r[0], 0.03, r[1]];
    });
  add(strip(lv(3.4, y), rim, 3.2), mat.ground, false);
  add(strip(lv(0.8, y), lv(3.4, y), 1.8), mat.light, false);
  const st = [
    G.paint(strip(lv(-1.4, y - 1.6), lv(0.55, y - 0.14), 2)),
    G.paint(strip(lv(0.55, y - 0.14), lv(0.8, y), 2)),
  ];
  // bó vỉa hai mép đường thấp
  for (const d of [0.86, 3.4])
    st.push(
      G.paint(strip(lv(d - 0.08, y + 0.07), lv(d + 0.08, y + 0.07), 1)),
      G.paint(strip(lv(d - 0.1, y - 0.02), lv(d - 0.08, y + 0.07), 1)),
      G.paint(strip(lv(d + 0.08, y + 0.07), lv(d + 0.1, y - 0.02), 1)),
    );
  // thành sàn tròn và cột đỡ
  for (const o of decks) {
    st.push(G.paint(new T.CylinderGeometry(o.r + 0.05, o.r + 0.05, 0.5, 72, 1, true).translate(o.c[0], -0.19, o.c[1])));
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * 2 * PI,
        x = o.c[0] + Math.cos(a) * (o.r - 0.8),
        z = o.c[1] + Math.sin(a) * (o.r - 0.8);
      if (G.inside(x, z, lake)) st.push(G.paint(new T.CylinderGeometry(0.24, 0.24, 3.4, 12).translate(x, -1.8, z)));
    }
    // mặt dưới tối để không nhìn xuyên lên
    st.push(G.paint(new T.CircleGeometry(o.r, 60).rotateX(PI / 2).translate(o.c[0], -0.42, o.c[1])));
  }
  const p = bank.pier;
  add(
    G.paint(G.ribbon(p.pts, p.w, 0.06, false, 1.2, 0, true), 0x9a7a56),
    std({ vertexColors: true, roughness: 0.8, normalMap: mat.light.normalMap }),
    true,
  );
  for (const s of [-1, 1]) st.push(G.paint(G.curb(p.pts, false, (s * p.w) / 2, 0.14, 0.12)));
  for (let i = 4; i < p.pts.length; i += 6)
    st.push(G.paint(new T.CylinderGeometry(0.16, 0.16, 3.2, 10).translate(p.pts[i][0], -1.6, p.pts[i][1])));
  // bậc xuống
  const Rn = outward(lake);
  for (const q of bank.stairs) {
    let k = 0,
      b = 1e9;
    lake.forEach((l, i) => {
      const d = Math.hypot(l[0] - q[0], l[1] - q[1]);
      if (d < b) {
        b = d;
        k = i;
      }
    });
    const n = [-Rn[k][0], -Rn[k][1]],
      r = Math.atan2(n[0], n[1]),
      L = Math.max(2.4, G.dist(lake[k][0], lake[k][1], W, true) - 3.3),
      S = 9;
    bank.steps.push({ q, n, L });
    for (let i = 0; i < S; i++) {
      const d = ((i + 0.5) / S) * L,
        h = 0.1 + (y - 0.05) * (i / S);
      st.push(G.paint(G.at(new T.BoxGeometry(2.5, 0.5, L / S + 0.06), q[0] + n[0] * d, h - 0.25, q[1] + n[1] * d, r)));
    }
    for (const s of [-1, 1]) {
      const sh = new T.Shape(
        [
          [0, 0.62],
          [L, y + 0.62],
          [L, y - 0.3],
          [0, -0.4],
        ].map((v) => new T.Vector2(...v)),
      );
      const g = new T.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: false })
        .rotateY(-PI / 2)
        .translate(s * 1.36 + 0.1, 0, 0);
      st.push(G.paint(G.at(g, q[0], 0, q[1], r)));
      for (const d of [0, L])
        st.push(
          G.paint(
            G.at(
              new T.BoxGeometry(0.36, 0.95, 0.36),
              q[0] + n[0] * d + Math.cos(r) * s * 1.36,
              (d ? y : 0) + 0.42,
              q[1] + n[1] * d - Math.sin(r) * s * 1.36,
              r,
            ),
          ),
        );
    }
  }
  const all = st.map((g) => {
    const q = g.index ? g.toNonIndexed() : g;
    for (const k of Object.keys(q.attributes)) if (!/^(position|normal|uv|color)$/.test(k)) q.deleteAttribute(k);
    return q;
  });
  const m = mat.curb.clone();
  m.side = T.DoubleSide;
  add(G.merge(all), m, state.quality > 0);
}

// Cọc trắng và xích quanh mép dốc, quanh sàn nhô ra hồ và cầu bến
export function chains() {
  const out = [];
  const run = (pts, closed, ok) => {
    for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) {
      const a = pts[i],
        b = pts[(i + 1) % pts.length],
        x = (a[0] + b[0]) / 2,
        z = (a[1] + b[1]) / 2,
        L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (!ok(x, z) || !ok(...a) || !ok(...b)) continue;
      out.push([a[0], a[1], -Math.atan2(b[1] - a[1], b[0] - a[0]), 0, 1]);
      for (let t = 0.12; t < 1; t += 0.25) obst(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0.15, 0.5);
    }
  };
  const step = (pts, d) => {
    // chia đều 1,6 m
    const o = [pts[0]];
    let acc = 0;
    for (let i = 1; i < pts.length; i++) {
      acc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      if (acc >= d) {
        o.push(pts[i]);
        acc = 0;
      }
    }
    return o;
  };
  run(
    step(lake, 1.5),
    true,
    (x, z) => !onDeck(x, z, 0.1) && !bank.stairs.some((s) => Math.hypot(s[0] - x, s[1] - z) < 1.55),
  );
  for (const o of decks) {
    const n = Math.round((o.r * 2 * PI) / 1.6);
    run(
      Array.from({ length: n }, (_, i) => [
        o.c[0] + Math.cos((i / n) * 2 * PI) * (o.r - 0.25),
        o.c[1] + Math.sin((i / n) * 2 * PI) * (o.r - 0.25),
      ]),
      true,
      (x, z) => G.inside(x, z, lake) && !(G.dist(x, z, bank.pier.pts) < 1.25) && G.dist(x, z, bank.low.pts, true) > 1.9,
    );
  }
  const c = 0xe9ebec,
    a = [
      G.paint(new T.CylinderGeometry(0.075, 0.075, 0.9, 12).translate(0, 0.45, 0), 0xb9c0c4),
      G.paint(new T.CylinderGeometry(0.06, 0.078, 0.03, 12).translate(0, 0.915, 0), 0xd4d9dc),
    ];
  for (const [y, sag] of [
    [0.76, 0.17],
    [0.48, 0.14],
  ])
    a.push(
      G.paint(
        G.curve(
          Array.from({ length: 7 }, (_, i) => [(i / 6) * 1.6, y - sag * (1 - (i / 3 - 1) ** 2), 0]),
          0.017,
          10,
          4,
        ),
        c,
      ),
    );
  return inst(G.merge(a), mat.props, out);
}

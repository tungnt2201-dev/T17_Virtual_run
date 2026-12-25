import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rnd, seed } from './tex.js';
const C = new T.Color();
export function paint(g, col) {
  if (g.index) g = g.toNonIndexed();
  const n = g.attributes.position.count;
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) g.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 2), 2));
  for (const k in g.attributes) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
  if (col !== undefined) {
    C.set(col);
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      a[i * 3] = C.r;
      a[i * 3 + 1] = C.g;
      a[i * 3 + 2] = C.b;
    }
    g.setAttribute('color', new T.BufferAttribute(a, 3));
  }
  return g;
}
export const merge = (a) => mergeGeometries(a);
export function at(g, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
  const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ'));
  m.setPosition(x, y, z);
  return g.applyMatrix4(m);
}
export function tube(a, b, r, r2 = r, seg = 10, open = false) {
  const A = new T.Vector3(...a),
    B = new T.Vector3(...b),
    d = B.clone().sub(A),
    L = d.length(),
    g = new T.CylinderGeometry(r2, r, L, seg, 1, open);
  g.translate(0, L / 2, 0);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()));
  g.translate(...a);
  return g;
}
export const curve = (pts, r, seg = 24, rs = 8, closed = false) =>
  new T.TubeGeometry(
    new T.CatmullRomCurve3(
      pts.map((p) => new T.Vector3(...p)),
      closed,
    ),
    seg,
    r,
    rs,
    closed,
  );
export function loft(rows, seg = 16, cap = false) {
  // rows: [y,rx,rz,z0]
  const p = [],
    ix = [],
    uv = [];
  rows.forEach(([y, rx, rz, z = 0], j) => {
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * 6.28318;
      p.push(Math.cos(a) * rx, y, Math.sin(a) * rz + z);
      uv.push(i / seg, j / rows.length);
    }
  });
  if (cap) {
    for (const j of [0, rows.length - 1]) {
      const c = p.length / 3,
        [y, , , z = 0] = rows[j];
      p.push(0, y, z);
      uv.push(0.5, 0.5);
      for (let i = 0; i < seg; i++) {
        const a = j * (seg + 1) + i;
        j ? ix.push(a, c, a + 1) : ix.push(a, a + 1, c);
      }
    }
  }
  for (let j = 0; j < rows.length - 1; j++)
    for (let i = 0; i < seg; i++) {
      const a = j * (seg + 1) + i,
        b = a + seg + 1;
      ix.push(a, a + 1, b, b, a + 1, b + 1);
    }
  if (rows[0][0] < rows.at(-1)[0]) for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]];
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}
export const inside = (x, z, p) => {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const a = p[i],
      d = p[j];
    if (a[1] > z !== d[1] > z && x < ((d[0] - a[0]) * (z - a[1])) / (d[1] - a[1]) + a[0]) c = !c;
  }
  return c;
};
export function dist(x, z, pts, closed) {
  let b = 1e9;
  for (let i = closed ? 0 : 1, j = closed ? pts.length - 1 : 0; i < pts.length; j = i++) {
    const p = pts[j],
      q = pts[i],
      dx = q[0] - p[0],
      dz = q[1] - p[1],
      t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz || 1))),
      d = (x - p[0] - t * dx) ** 2 + (z - p[1] - t * dz) ** 2;
    if (d < b) b = d;
  }
  return Math.sqrt(b);
}
export function area(poly, y, sc = 1) {
  const g = new T.ShapeGeometry(new T.Shape(poly.map((p) => new T.Vector2(p[0], -p[1]))));
  g.rotateX(-Math.PI / 2);
  g.translate(0, y, 0);
  wuv(g, sc);
  return paint(g);
}
export function wuv(g, sc) {
  const p = g.attributes.position,
    u = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    u[i * 2] = p.getX(i) / sc;
    u[i * 2 + 1] = p.getZ(i) / sc;
  }
  g.setAttribute('uv', new T.BufferAttribute(u, 2));
}
export function norms(pts, closed) {
  const n = pts.length;
  return pts.map((p, i) => {
    const a = pts[closed ? (i + n - 1) % n : Math.max(0, i - 1)],
      b = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)],
      dx = b[0] - a[0],
      dz = b[1] - a[1],
      L = Math.hypot(dx, dz) || 1;
    return [-dz / L, dx / L];
  });
}
export function ribbon(pts, w, y, closed, sc, off = 0, along = false) {
  const N = norms(pts, closed),
    v = [],
    u = [],
    k = pts.length;
  let L = 0;
  for (let i = 0; i < (closed ? k : k - 1); i++) {
    const j = (i + 1) % k,
      a = pts[i],
      b = pts[j],
      q = (p, n, s) => [p[0] + n[0] * (off + (s * w) / 2), p[1] + n[1] * (off + (s * w) / 2)],
      A = q(a, N[i], -1),
      B = q(a, N[i], 1),
      D = q(b, N[j], -1),
      E = q(b, N[j], 1),
      l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (const [c, uu, vv] of [
      [A, 0, 0],
      [D, 0, 1],
      [B, 1, 0],
      [B, 1, 0],
      [D, 0, 1],
      [E, 1, 1],
    ]) {
      v.push(c[0], y, c[1]);
      along ? u.push(uu, (L + vv * l) / sc) : u.push(c[0] / sc, c[1] / sc);
    }
    L += l;
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
  const n = new Float32Array(v.length);
  for (let i = 1; i < n.length; i += 3) n[i] = 1;
  g.setAttribute('normal', new T.BufferAttribute(n, 3));
  // bảo đảm mặt ngửa lên
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i += 3) {
    const ax = p.getX(i),
      az = p.getZ(i),
      cr = (p.getZ(i + 1) - az) * (p.getX(i + 2) - ax) - (p.getX(i + 1) - ax) * (p.getZ(i + 2) - az);
    if (cr < 0) {
      const U = g.attributes.uv;
      for (const at of [p, U]) {
        const s = at.itemSize;
        for (let c = 0; c < s; c++) {
          const t = at.array[(i + 1) * s + c];
          at.array[(i + 1) * s + c] = at.array[(i + 2) * s + c];
          at.array[(i + 2) * s + c] = t;
        }
      }
    }
  }
  return g;
}
// bó vỉa: hộp chạy dọc đường, bỏ đoạn bị skip
export function curb(pts, closed, off, w, h, skip) {
  const N = norms(pts, closed),
    v = [],
    nn = [],
    k = pts.length;
  const quad = (a, b, c, d, n) => {
    for (const p of [a, b, c, a, c, d]) {
      v.push(...p);
      nn.push(...n);
    }
  };
  for (let i = 0; i < (closed ? k : k - 1); i++) {
    const j = (i + 1) % k,
      o = off,
      q = (p, n, s, y) => [p[0] + n[0] * (o + (s * w) / 2), y, p[1] + n[1] * (o + (s * w) / 2)];
    const mx = (pts[i][0] + pts[j][0]) / 2 + N[i][0] * o,
      mz = (pts[i][1] + pts[j][1]) / 2 + N[i][1] * o;
    if (skip && skip(mx, mz)) continue;
    const a = pts[i],
      b = pts[j],
      n = N[i],
      e = N[j];
    quad(q(a, n, -1, h), q(a, n, 1, h), q(b, e, 1, h), q(b, e, -1, h), [0, 1, 0]);
    quad(q(a, n, 1, -0.1), q(b, e, 1, -0.1), q(b, e, 1, h), q(a, n, 1, h), [n[0], 0, n[1]]);
    quad(q(b, e, -1, -0.1), q(a, n, -1, -0.1), q(a, n, -1, h), q(b, e, -1, h), [-n[0], 0, -n[1]]);
  }
  if (!v.length) return null;
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nn, 3));
  const u = [];
  for (let i = 0; i < v.length; i += 3) u.push((v[i] + v[i + 1]) / 1.2, (v[i + 2] + v[i + 1]) / 1.2);
  g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
  return g;
}
// ---- cây ----
export function tree(sd, o) {
  seed(sd);
  const wood = [],
    wlo = [],
    tips = [],
    up = new T.Vector3(0, 1, 0);
  const seg = (a, b, r, r2, s) => {
    const b2 = b.clone().addScaledVector(b.clone().sub(a).normalize(), r * 0.3),
      g = tube(a.toArray(), b2.toArray(), r, r2 * 0.97, s, true),
      u = g.attributes.uv,
      L = a.distanceTo(b);
    for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * Math.max(1, Math.round(r * 8)), (u.getY(i) * L) / 1.2);
    wood.push(paint(g));
    if (s >= 6) wlo.push(paint(g.clone()));
  };
  const grow = (p, d, len, r, lv) => {
    let a = p.clone();
    const n = lv === 0 ? 4 : 3;
    for (let i = 0; i < n; i++) {
      d.add(new T.Vector3((rnd() - 0.5) * 0.32, (rnd() - 0.3) * 0.18, (rnd() - 0.5) * 0.32)).normalize();
      const b = a.clone().addScaledVector(d, len / n),
        r1 = r * (1 - (i / n) * 0.4),
        r2 = r * (1 - ((i + 1) / n) * 0.4);
      seg(a, b, r1, r2, lv < 1 ? 9 : lv < 2 ? 6 : lv < 3 ? 4 : 3);
      a = b;
      if (lv >= o.lv - 1) tips.push(a.clone());
    }
    if (lv < o.lv) {
      const k = lv === 0 ? o.b0 : 3,
        ph = rnd() * 6.28;
      for (let i = 0; i < k; i++) {
        const an = ph + (i / k) * 6.28 + (rnd() - 0.5) * 0.6,
          sp = o.spread * (0.8 + rnd() * 0.5),
          q = d
            .clone()
            .multiplyScalar(Math.cos(sp))
            .add(new T.Vector3(Math.cos(an) * Math.sin(sp), 0.12, Math.sin(an) * Math.sin(sp)))
            .normalize();
        grow(a, q, len * (lv === 0 ? o.k0 : 0.72) * (0.8 + rnd() * 0.4), r * 0.56, lv + 1);
      }
    } else tips.push(a.clone());
  };
  grow(new T.Vector3(0, -0.1, 0), up.clone(), o.h, o.r, 0);
  // gốc loe
  wood.push(
    paint(
      loft(
        [
          [-0.1, o.r * 1.7, o.r * 1.6],
          [0.15, o.r * 1.3, o.r * 1.25],
          [0.45, o.r * 1.06, o.r * 1.06],
          [0.8, o.r * 0.8, o.r * 0.8],
        ],
        10,
      ),
    ),
  );
  const c = new T.Vector3();
  tips.forEach((t) => c.add(t));
  c.divideScalar(tips.length);
  c.y -= 0.8;
  let R = 0;
  tips.forEach((t) => (R = Math.max(R, t.distanceTo(c))));
  const leaves = (num, size) => {
    const p = [],
      n = [],
      u = [],
      col = [];
    seed(sd + 5);
    for (let i = 0; i < num; i++) {
      const t = tips[Math.floor(rnd() * tips.length)],
        j = o.jit,
        q = new T.Vector3(t.x + (rnd() - 0.5) * j, t.y + (rnd() - 0.5) * j * 0.7 + 0.1, t.z + (rnd() - 0.5) * j),
        s = size * (0.7 + rnd() * 0.6),
        e = new T.Euler((rnd() - 0.5) * 2.2, rnd() * 6.28, (rnd() - 0.5) * 2.2),
        X = new T.Vector3(s / 2, 0, 0).applyEuler(e),
        Y = new T.Vector3(0, s / 2, 0).applyEuler(e);
      const rel = q.clone().sub(c),
        d = Math.min(1, rel.length() / R),
        ao = (0.38 + 0.62 * d * d) * (0.72 + 0.28 * Math.min(1, Math.max(0, rel.y / R + 0.6))),
        hv = 0.9 + rnd() * 0.2,
        N = rel.clone().normalize();
      N.y += 0.35;
      N.normalize();
      const v = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([a, b]) => q.clone().addScaledVector(X, a).addScaledVector(Y, b));
      for (const k of [0, 1, 2, 0, 2, 3]) {
        p.push(...v[k].toArray());
        const nk = v[k].clone().sub(c).normalize().add(N).normalize();
        n.push(nk.x, nk.y, nk.z);
        u.push([0, 1, 1, 0][k], [0, 0, 1, 1][k]);
        col.push(ao * hv * (1 + (hv - 1)), ao * hv, ao * hv * 0.92);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    return g;
  };
  return {
    tips,
    wood: merge(wood),
    wlo: merge(wlo),
    hi: leaves(o.n, o.s),
    lo: leaves(Math.round(o.n * 0.24), o.s * 1.75),
  };
}
export function palm(sd, h) {
  seed(sd);
  const wood = [
    paint(
      loft(
        [
          [-0.1, 0.34, 0.34],
          [0.3, 0.27, 0.27],
          [h * 0.3, 0.2, 0.2],
          [h * 0.55, 0.21, 0.21],
          [h * 0.8, 0.16, 0.16],
          [h, 0.13, 0.13],
        ],
        12,
      ),
    ),
  ];
  wood.push(
    paint(
      loft(
        [
          [h, 0.13, 0.13],
          [h + 0.7, 0.1, 0.1],
          [h + 1, 0.03, 0.03],
        ],
        10,
      ),
    ),
  );
  const u = wood[0].attributes.uv;
  for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 2, (u.getY(i) * h) / 3);
  const p = [],
    n = [],
    uv = [],
    col = [];
  const top = h + 0.75;
  for (let f = 0; f < 17; f++) {
    const a = f * 2.4,
      el = 1.25 - f * 0.105,
      L = 2.5 + rnd() * 0.5,
      sg = 7;
    const pts = [];
    let x = 0,
      y = 0,
      e = el;
    for (let i = 0; i <= sg; i++) {
      pts.push([x, y]);
      x += (Math.cos(e) * L) / sg;
      y += (Math.sin(e) * L) / sg;
      e -= 0.27;
    }
    const ca = Math.cos(a),
      sa = Math.sin(a),
      w = 0.5,
      V = (i, s) => {
        const [r, yy] = pts[i];
        return [ca * r - sa * s * w, top + yy - Math.abs(s) * 0.16, sa * r + ca * s * w];
      };
    for (let i = 0; i < sg; i++)
      for (const s of [-1, 0])
        for (const [k, t] of [
          [i, s],
          [i + 1, s],
          [i, s + 1],
          [i, s + 1],
          [i + 1, s],
          [i + 1, s + 1],
        ]) {
          const q = V(k, t);
          p.push(...q);
          const N = new T.Vector3(ca * 0.35 - sa * t * 0.4, 1, sa * 0.35 + ca * t * 0.4).normalize();
          n.push(N.x, N.y, N.z);
          uv.push(t / 2 + 0.5, k / sg);
          const c = 0.75 + (0.25 * k) / sg;
          col.push(c, c, c * 0.9);
        }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  return { wood: merge(wood), wlo: null, hi: g, lo: g };
}
// bách tán: tháp lá hẹp
export function conifer(sd) {
  seed(sd);
  const p = [],
    n = [],
    u = [],
    col = [];
  const build = (N) => {
    p.length = n.length = u.length = col.length = 0;
    for (let i = 0; i < N; i++) {
      const t = i / N,
        y = 0.35 + t * 3.35,
        R = 0.78 * Math.pow(1 - t, 0.8) + 0.04,
        a = i * 2.39996,
        r = R * (0.72 + rnd() * 0.3),
        s = 0.3 + 0.34 * (1 - t),
        c0 = new T.Vector3(Math.cos(a) * r, y, Math.sin(a) * r),
        e = new T.Euler(-0.5 + rnd() * 0.5, -a + Math.PI / 2 + (rnd() - 0.5) * 0.7, (rnd() - 0.5) * 0.6),
        v = [
          [-1, -1],
          [1, -1],
          [1, 1.3],
          [-1, 1.3],
        ].map(([x, z]) => new T.Vector3((x * s) / 1.6, (z * s) / 1.3, 0).applyEuler(e).add(c0)),
        c = 0.55 + 0.45 * Math.min(1, r / 0.7) * (0.7 + 0.3 * t);
      for (const k of [0, 1, 2, 0, 2, 3]) {
        p.push(...v[k].toArray());
        n.push(Math.cos(a), 0.35, Math.sin(a));
        u.push([0, 1, 1, 0][k], [0, 0, 1, 1][k]);
        col.push(c, c, c);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    return g;
  };
  const trunk = () => merge([paint(tube([0, -0.1, 0], [0, 3.3, 0], 0.07, 0.02, 7))]);
  return { wood: trunk(), wlo: trunk(), hi: build(230), lo: build(90) };
}
export function shrub(sd) {
  seed(sd);
  const p = [],
    n = [],
    u = [],
    col = [];
  for (let i = 0; i < 46; i++) {
    const a = rnd() * 6.28,
      el = rnd() * 1.5,
      R = 0.52,
      q = new T.Vector3(Math.cos(a) * Math.cos(el) * R, 0.12 + Math.sin(el) * R * 1.1, Math.sin(a) * Math.cos(el) * R),
      s = 0.52,
      e = new T.Euler((rnd() - 0.5) * 1.6, rnd() * 6.28, (rnd() - 0.5) * 1.6),
      N = q.clone().normalize();
    const v = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([x, y]) => new T.Vector3((x * s) / 2, (y * s) / 2, 0).applyEuler(e).add(q));
    const c = 0.5 + 0.5 * Math.min(1, q.y / 0.6);
    for (const k of [0, 1, 2, 0, 2, 3]) {
      p.push(...v[k].toArray());
      n.push(N.x, N.y + 0.3, N.z);
      u.push([0, 1, 1, 0][k], [0, 0, 1, 1][k]);
      col.push(c, c, c);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  return g;
}

export function willow(sd) {
  const b = tree(sd, { h: 2.7, r: 0.2, lv: 2, b0: 6, k0: 0.95, spread: 0.8, jit: 1.2, n: 10, s: 1 }),
    tp = b.tips;
  seed(sd + 3);
  const mk = (num, W, H) => {
    const p = [],
      n = [],
      u = [],
      c = [];
    for (let i = 0; i < num; i++) {
      const t = tp[Math.floor(rnd() * tp.length)],
        x = t.x * (0.75 + rnd() * 0.5) + (rnd() - 0.5) * 1.3,
        z = t.z * (0.75 + rnd() * 0.5) + (rnd() - 0.5) * 1.3,
        r = Math.hypot(x, z),
        y = t.y + 1.0 - r * r * 0.085 + (rnd() - 0.5) * 0.9,
        a = rnd() * 6.28,
        w = (W * (0.7 + rnd() * 0.6)) / 2,
        h = Math.min(y - 0.5, H * (0.7 + rnd() * 0.6)),
        cx = Math.cos(a) * w,
        cz = Math.sin(a) * w,
        bx = (x / (r || 1)) * 0.25,
        bz = (z / (r || 1)) * 0.25,
        k = 0.55 + 0.45 * Math.min(1, r / 2.6);
      const v = [
        [x - cx + bx, y - h, z - cz + bz],
        [x + cx + bx, y - h, z + cz + bz],
        [x + cx, y, z + cz],
        [x - cx, y, z - cz],
      ];
      for (const q of [0, 1, 2, 0, 2, 3]) {
        p.push(...v[q]);
        const N = new T.Vector3(x, 0.9, z).normalize();
        n.push(N.x, N.y, N.z);
        u.push([0, 1, 1, 0][q], [0, 0, 1, 1][q]);
        col3(c, k);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    return g;
  };
  return { wood: b.wood, wlo: b.wlo, hi: mk(420, 0.62, 2.5), lo: mk(90, 1.7, 2.6) };
}
const col3 = (c, k) => c.push(k, k, k * 0.95);

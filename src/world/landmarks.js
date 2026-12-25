// Công trình riêng của từng bản đồ và bến xe buýt (dùng chung)
import * as T from 'three';
import { M } from '../maps/index.js';
import * as X from './tex.js';
import * as G from './geo.js';
import * as K from './things.js';
import { state } from '../state.js';
import { PI, rnd, scene, std, add } from './core.js';
import { bb, solids, roads, onRoad, plaza, east, discs, hard, inC, lake } from './solids.js';
import { mat } from './materials.js';
import { inst } from './furniture.js';
import { props } from './plants.js';
import { chains } from './bank.js';
import { obst } from '../game/physics.js';

const box = (w, h, d, x, y, z, c, ry = 0) => G.paint(G.at(new T.BoxGeometry(w, h, d), x, y, z, ry), c);
const place = (g, x, z, r, m = mat.props) => {
  const o = add(g, m);
  o.position.set(x, 0, z);
  o.rotation.y = r;
  return o;
};

export const BUS = { x: 0, z: 0, fx: 0, fz: 0 };
export function busStop() {
  const { p, r } = M.bus,
    c = 0x2a6f57,
    a = [
      box(4.2, 0.1, 1.7, 0, 0.05, 0, 0xa7a398),
      box(4.4, 0.09, 1.9, 0, 2.5, 0.05, c),
      box(4.0, 0.05, 0.06, 0, 2.42, 1.0, 0xf3c64b),
      box(3.2, 0.06, 0.4, 0, 0.52, -0.45, 0x8a6238),
      box(0.06, 0.45, 0.36, -1.4, 0.3, -0.45, 0x333a38),
      box(0.06, 0.45, 0.36, 1.4, 0.3, -0.45, 0x333a38),
    ];
  for (const x of [-1.95, 1.95])
    a.push(box(0.08, 2.5, 0.08, x, 1.25, -0.7, 0x3a4442), box(0.08, 2.5, 0.08, x, 1.25, 0.75, 0x3a4442));
  place(G.merge(a), p[0], p[1], r);
  const gl = place(
    new T.BoxGeometry(3.8, 1.5, 0.03).translate(0, 1.45, -0.72),
    p[0],
    p[1],
    r,
    new T.MeshPhysicalMaterial({ color: 0xbfd8d6, transparent: true, opacity: 0.32, roughness: 0.05 }),
  );
  gl.castShadow = false;
  const [q, g] = X.cv(256, 384);
  g.fillStyle = '#1b5fae';
  g.fillRect(0, 0, 256, 384);
  g.fillStyle = '#fff';
  g.font = 'bold 60px Arial';
  g.textAlign = 'center';
  g.fillText('XE BUÝT', 128, 300, 232);
  g.fillRect(48, 60, 160, 130);
  g.fillStyle = '#1b5fae';
  g.fillRect(62, 78, 132, 56);
  g.fillStyle = '#fff';
  for (const x of [80, 176]) {
    g.beginPath();
    g.arc(x, 196, 16, 0, 7);
    g.fill();
  }
  const s = place(
    new T.BoxGeometry(0.62, 0.93, 0.04).translate(2.6, 2.35, 0.6),
    p[0],
    p[1],
    r,
    std({ map: X.ctex(q), roughness: 0.4 }),
  );
  s.castShadow = true;
  place(G.paint(G.tube([2.6, 0, 0.57], [2.6, 2.8, 0.57], 0.035), 0x9aa0a2), p[0], p[1], r);
  for (const x of [-1.95, 0, 1.95])
    obst(p[0] + Math.cos(r) * x - Math.sin(r) * 0.6, p[1] - Math.sin(r) * x - Math.cos(r) * 0.6, 0.5);
  Object.assign(BUS, { x: p[0], z: p[1], fx: Math.sin(r), fz: Math.cos(r) });
}

export function landmarks(sign) {
  if (M.id !== 'thanhxuan') return;
  chains();
  inst(K.prop(), mat.props, props);
  gate(sign);
  urns();
  courts();
  hall(sign);
  viaduct();
  stage();
  pool();
  // phao đỡ đài phun giữa hồ
  const F = M.fountain;
  add(
    G.merge([
      G.paint(new T.TorusGeometry(4.1, 0.13, 8, 48).rotateX(PI / 2).translate(F.c[0], F.y, F.c[1]), 0x6d7678),
      G.paint(new T.CylinderGeometry(0.7, 0.9, 0.3, 20).translate(F.c[0], F.y, F.c[1]), 0x8b9496),
    ]),
    mat.props,
    false,
  );
}
function gate(sign) {
  const { p, a, name } = M.gate,
    c = Math.cos(a),
    s = Math.sin(a),
    w = 0xe9e5da,
    g = [];
  for (const k of [-1, 1]) {
    g.push(
      box(1.3, 4.4, 1.3, k * 9.2, 2.2, 0, w),
      box(1.55, 0.22, 1.55, k * 9.2, 4.5, 0, 0xb9b2a2),
      box(1.5, 0.5, 1.5, k * 9.2, 0.25, 0, 0x9d968a),
    );
    g.push(G.paint(new T.SphereGeometry(0.42, 20, 14).translate(k * 9.2, 5.02, 0), 0xf6f4ee));
    solids.push({ c: [p[0] + c * k * 9.2, p[1] - s * k * 9.2], r: 0.95 });
  }
  // tường tên bên phải lối vào
  g.push(
    box(6.6, 1.7, 0.6, 13.6, 0.95, 0, 0x8f1f1c),
    box(6.9, 0.2, 0.8, 13.6, 1.85, 0, w),
    box(6.9, 0.24, 0.9, 13.6, 0.12, 0, 0x9d968a),
  );
  place(G.merge(g), p[0], p[1], a);
  for (const x of [11.4, 12.8, 14.2, 15.6]) obst(p[0] + c * x, p[1] - s * x, 0.75);
  sign(name, 5.9, 0.78, '#8f1f1c', '#f7dc8a', p[0] + c * 13.6 + s * 0.3, 1.05, p[1] - s * 13.6 + c * 0.3, a, 0.5);
  // trụ chắn xe máy, đi bộ và xe đạp lọt qua
  const b = [];
  for (let x = -7.4; x <= 7.5; x += 1.85) {
    b.push([p[0] + c * x, p[1] - s * x, 0]);
    obst(p[0] + c * x, p[1] - s * x, 0.12, 0.6);
  }
  inst(
    G.merge([
      G.paint(new T.CylinderGeometry(0.1, 0.12, 0.62, 14).translate(0, 0.31, 0), 0xd9d4c8),
      G.paint(new T.SphereGeometry(0.11, 14, 10).translate(0, 0.64, 0), 0xd9d4c8),
    ]),
    mat.props,
    b,
  );
}
function urns() {
  const L = [];
  for (const [o, n, d] of [[plaza, 14, 1.3], [east, 10, 1.2], ...discs.filter((q) => q.r > 10).map((q) => [q, 8, 1.2])])
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * 2 * PI,
        x = o.c[0] + Math.cos(a) * (o.r - d),
        z = o.c[1] + Math.sin(a) * (o.r - d);
      if (G.inside(x, z, lake)) continue;
      if (M.paths.some((p) => G.dist(x, z, p.pts, p.closed) < p.w / 2 + 0.8)) continue;
      L.push([x, z, a]);
      obst(x, z, 0.5);
    }
  inst(K.urn(), mat.props, L);
}

function courts() {
  const tex = {};
  const face = (k, w, h) => {
    const W = 512,
      H = Math.round((W * h) / w),
      [c, g] = X.cv(W, H),
      f = W / w,
      R = (x, y, a, b) => g.strokeRect(W / 2 + (x - a / 2) * f, H / 2 + (y - b / 2) * f, a * f, b * f),
      ln = (x, y, a, b) => {
        g.beginPath();
        g.moveTo(W / 2 + x * f, H / 2 + y * f);
        g.lineTo(W / 2 + a * f, H / 2 + b * f);
        g.stroke();
      };
    if (k === 'tennis') {
      g.fillStyle = '#8c3a34';
      g.fillRect(0, 0, W, H);
      g.fillStyle = tex.n++ % 2 ? '#2d7a55' : '#2f6fa3';
      g.fillRect(W / 2 - 11.9 * f, H / 2 - 5.5 * f, 23.8 * f, 11 * f);
      g.strokeStyle = '#f2f2ee';
      g.lineWidth = 2.4;
      R(0, 0, 23.8, 11);
      R(0, 0, 23.8, 8.2);
      R(0, 0, 12.8, 8.2);
      ln(-6.4, 0, 6.4, 0);
    } else {
      g.fillStyle = '#2f6a35';
      g.fillRect(0, 0, W, H);
      for (let i = 0; i < 12; i += 2) {
        g.fillStyle = '#37763c';
        g.fillRect((i * W) / 12, 0, W / 12, H);
      }
      g.strokeStyle = '#eef1ea';
      g.lineWidth = Math.max(1.6, 0.14 * f);
      R(0, 0, w - 4, h - 4);
      ln(0, -h / 2 + 2, 0, h / 2 - 2);
      g.beginPath();
      g.arc(W / 2, H / 2, Math.min(6, h * 0.14) * f, 0, 7);
      g.stroke();
      for (const s of [-1, 1]) R(s * (w / 2 - 2 - 4), 0, 8, h * 0.5);
    }
    return X.ctex(c);
  };
  tex.n = 0;
  const post = [],
    net = [],
    goal = [];
  for (const k of M.courts) {
    let { w, h, a } = k;
    if (h > w) {
      [w, h] = [h, w];
      a += PI / 2;
    }
    const m = add(new T.PlaneGeometry(w, h).rotateX(-PI / 2), std({ map: face(k.k, w, h), roughness: 0.85 }), false);
    m.position.set(k.c[0], 0.05, k.c[1]);
    m.rotation.y = -a;
    const P = (x, z) => [k.c[0] + x * Math.cos(a) - z * Math.sin(a), k.c[1] + x * Math.sin(a) + z * Math.cos(a)],
      top = k.k === 'tennis' ? 3.6 : 6;
    for (const [x0, z0, x1, z1] of [
      [-1, -1, 1, -1],
      [1, -1, 1, 1],
      [1, 1, -1, 1],
      [-1, 1, -1, -1],
    ]) {
      const A = P((x0 * w) / 2, (z0 * h) / 2),
        B = P((x1 * w) / 2, (z1 * h) / 2),
        L = Math.hypot(B[0] - A[0], B[1] - A[1]),
        n = Math.max(2, Math.round(L / 6)),
        r = -Math.atan2(B[1] - A[1], B[0] - A[0]);
      for (let i = 0; i < n; i++)
        post.push(
          G.paint(
            G.tube(
              [A[0] + ((B[0] - A[0]) * i) / n, 0, A[1] + ((B[1] - A[1]) * i) / n],
              [A[0] + ((B[0] - A[0]) * i) / n, top, A[1] + ((B[1] - A[1]) * i) / n],
              0.045,
              0.045,
              6,
            ),
            0x2c5a45,
          ),
        );
      const g = new T.PlaneGeometry(L, top);
      const u = g.attributes.uv;
      for (let i = 0; i < u.count; i++) u.setXY(i, (u.getX(i) * L) / 1.2, (u.getY(i) * top) / 1.2);
      net.push(G.at(g, (A[0] + B[0]) / 2, top / 2, (A[1] + B[1]) / 2, r));
    }
    solids.push({
      p: [P(-w / 2, -h / 2), P(w / 2, -h / 2), P(w / 2, h / 2), P(-w / 2, h / 2)],
      bb: bb([P(-w / 2, -h / 2), P(w / 2, -h / 2), P(w / 2, h / 2), P(-w / 2, h / 2)]),
    });
    if (k.k === 'tennis') goal.push(G.at(box(0.05, 0.95, 11.6, 0, 0.48, 0, 0xe8e8e4), k.c[0], 0, k.c[1], -a));
    else
      for (const s of [-1, 1]) {
        const x = s * (w / 2 - 2);
        goal.push(
          G.at(
            G.merge([
              box(0.1, 2.1, 0.1, x, 1.05, -2.5, 0xffffff),
              box(0.1, 2.1, 0.1, x, 1.05, 2.5, 0xffffff),
              box(0.1, 0.1, 5.1, x, 2.1, 0, 0xffffff),
            ]),
            k.c[0],
            0,
            k.c[1],
            -a,
          ),
        );
      }
  }
  add(G.merge(post), mat.props);
  add(G.merge(goal), mat.props);
  const [c, g] = X.cv(128, 128);
  g.strokeStyle = 'rgba(70,120,95,.95)';
  g.lineWidth = 3;
  for (let i = 0; i <= 128; i += 16) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i, 128);
    g.moveTo(0, i);
    g.lineTo(128, i);
    g.stroke();
  }
  const t = X.ctex(c, true, true);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  const nm = add(
    G.merge(net),
    std({ map: t, transparent: true, side: T.DoubleSide, depthWrite: false, roughness: 0.9 }),
    false,
    false,
  );
  nm.renderOrder = 2;
}

// Nhà văn hóa: khối chữ T, tường sáng, băng kính, mái đỏ sẫm
function hall(sign) {
  const p = M.hall,
    c = [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length],
    ex = (d, y, h, col) => {
      const s = new T.Shape(
          p.map((q) => new T.Vector2(q[0] + Math.sign(q[0] - c[0]) * d, -(q[1] + Math.sign(q[1] - c[1]) * d))),
        ),
        g = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-PI / 2).translate(0, y, 0);
      return G.paint(g, col);
    };
  add(
    G.merge([
      ex(0, 0, 1.1, 0x8b8479),
      ex(-0.25, 1.1, 2.6, 0x24333a),
      ex(0.1, 3.7, 1.3, 0xe9e2d2),
      ex(-0.25, 5, 2.6, 0x24333a),
      ex(0.1, 7.6, 1.6, 0xe9e2d2),
      ex(0.9, 9.2, 0.4, 0x9c3a2c),
      ex(-3, 9.6, 1.8, 0xa84a38),
    ]),
    mat.props,
  );
  // cột trang trí quanh nhà
  const col = [];
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length],
      L = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.round(L / 4);
    for (let k = 1; k < n; k++)
      col.push(box(0.5, 9.2, 0.5, a[0] + ((b[0] - a[0]) * k) / n, 4.6, a[1] + ((b[1] - a[1]) * k) / n, 0xf4efe4));
  });
  add(G.merge(col), mat.props);
  solids.push({ p, bb: bb(p) });
  // bảng tên phía sân
  const a = p[4],
    b = p[5],
    r = -Math.atan2(b[1] - a[1], b[0] - a[0]),
    n = [Math.sin(r), Math.cos(r)],
    f = n[0] * ((a[0] + b[0]) / 2 - c[0]) + n[1] * ((a[1] + b[1]) / 2 - c[1]) > 0 ? 1 : -1;
  sign(
    'NHÀ VĂN HÓA',
    10,
    1.2,
    '#8f1f1c',
    '#f7dc8a',
    (a[0] + b[0]) / 2 + n[0] * f * 0.5,
    8.4,
    (a[1] + b[1]) / 2 + n[1] * f * 0.5,
    f > 0 ? r : r + PI,
    0.62,
  );
}

function viaduct() {
  const v = M.viaduct,
    g = [G.paint(G.ribbon(v.pts, v.w, v.y - 0.02, false, 3), 0x55585a)],
    con = [],
    N = G.norms(v.pts, false),
    L = v.pts;
  const quad = [];
  for (let i = 0; i < L.length - 1; i++)
    for (const s of [-1, 1]) {
      const P = (k, o, y) => [L[k][0] + N[k][0] * o, y, L[k][1] + N[k][1] * o];
      // sườn dầm vát vào trong, lan can bê tông
      for (const [o1, y1, o2, y2] of [
        [v.w / 2, v.y + 0.95, v.w / 2, v.y - 0.7],
        [v.w / 2, v.y - 0.7, v.w / 2 - 5, v.y - 1.9],
        [v.w / 2 - 5, v.y - 1.9, 0, v.y - 1.9],
        [v.w / 2 - 0.35, v.y + 0.95, v.w / 2 - 0.35, v.y],
        [v.w / 2, v.y + 0.95, v.w / 2 - 0.35, v.y + 0.95],
      ]) {
        const a = P(i, s * o1, y1),
          b = P(i + 1, s * o1, y1),
          c = P(i, s * o2, y2),
          d = P(i + 1, s * o2, y2);
        quad.push(...a, ...b, ...c, ...c, ...b, ...d);
      }
    }
  const q = new T.BufferGeometry();
  q.setAttribute('position', new T.Float32BufferAttribute(quad, 3));
  q.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((quad.length / 3) * 2), 2));
  q.computeVertexNormals();
  const m = std({ color: 0xaaa79e, roughness: 0.9, side: T.DoubleSide });
  add(q, m);
  add(G.merge(g), mat.asphalt, false);
  for (let i = 4; i < L.length - 1; i += 9) {
    const [x, z] = L[i],
      r = -Math.atan2(L[i + 1][1] - L[i][1], L[i + 1][0] - L[i][0]);
    if (Math.hypot(x, z) > 620 || roads.some((e, k) => k < 4 && G.dist(x, z, e.pts) < e.w / 2 + 1.5)) continue;
    con.push(
      box(1.8, v.y - 2.6, 3.4, x, (v.y - 2.6) / 2, z, 0xaaa79e, r),
      box(2.2, 1.3, 13, x, v.y - 2.5, z, 0xaaa79e, r),
    );
    solids.push({ c: [x, z], r: 2 });
  }
  add(G.merge(con), mat.props);
}

// Sân khấu ngoài trời, mái trắng cong như vỏ sò
function stage() {
  const [x, z] = M.stage,
    r = Math.atan2(-x, -z),
    v = [],
    ix = [],
    A = 18,
    B = 8;
  for (let j = 0; j <= B; j++)
    for (let i = 0; i <= A; i++) {
      const a = (i / A) * PI,
        k = j / B;
      v.push(Math.cos(a) * 8.4 * (1 - 0.25 * k), Math.sin(a) * 6.2 * (1 - 0.42 * k), 3.6 - 8 * k + 1.4 * Math.sin(a));
    }
  for (let j = 0; j < B; j++)
    for (let i = 0; i < A; i++) {
      const a = j * (A + 1) + i;
      ix.push(a, a + 1, a + A + 1, a + 1, a + A + 2, a + A + 1);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  place(g, x, z, r, std({ color: 0xf3f2ee, roughness: 0.45, side: T.DoubleSide }));
  place(
    G.merge([
      G.paint(new T.CylinderGeometry(9, 9.2, 0.5, 48).translate(0, 0.2, 0), 0xcfc8ba),
      G.paint(new T.CylinderGeometry(10, 10.2, 0.25, 48).translate(0, 0.08, 0), 0xb7afa0),
    ]),
    x,
    z,
    r,
  );
  solids.push({ c: [x, z], r: 9.6 });
}
function pool() {
  const p = M.pool,
    c = [(p[0][0] + p[2][0]) / 2, (p[0][1] + p[2][1]) / 2],
    k = (f) => p.map((q) => [c[0] + (q[0] - c[0]) * f, c[1] + (q[1] - c[1]) * f]);
  add(G.paint(G.area(p, 0.09, 1.2)), mat.light, false);
  add(
    G.area(k(0.84), 0.13, 1),
    new T.MeshPhysicalMaterial({ color: 0x3fb2d6, roughness: 0.06, metalness: 0, clearcoat: 1 }),
    false,
  );
  solids.push({ p, bb: bb(p) });
}

import * as T from 'three';
import { M } from '../maps/index.js';
import * as X from './tex.js';
import * as G from './geo.js';
import * as K from './things.js';
import { state } from '../state.js';
import { PI, scene, std, add } from './core.js';
import {
  paths,
  roads,
  lake,
  park,
  plaza,
  east,
  forecourt,
  discs,
  axN,
  axis,
  AXW,
  inC,
  nearL,
  onRoad,
  hard,
  lakeOut,
  solids,
} from './solids.js';
import { mat, MC, MS } from './materials.js';
import { kidC } from './ambience.js';
import { bankGround } from './bank.js';

const holeGeo = (outer, holes, y, sc) => {
  const s = new T.Shape(outer.map((p) => new T.Vector2(p[0], -p[1])));
  holes.forEach((h) => s.holes.push(new T.Path(h.map((p) => new T.Vector2(p[0], -p[1])))));
  const g = new T.ShapeGeometry(s);
  g.rotateX(-PI / 2);
  g.translate(0, y, 0);
  G.wuv(g, sc);
  return g;
};
const disc = (o, y, sc, n = 64) =>
  G.area(
    Array.from({ length: n }, (_, i) => [
      o.c[0] + Math.cos((i / n) * 6.2832) * o.r,
      o.c[1] + Math.sin((i / n) * 6.2832) * o.r,
    ]),
    y,
    sc,
  );
const circ = (c, r, n = 80) =>
  Array.from({ length: n }, (_, i) => [c[0] + Math.cos((i / n) * 6.2832) * r, c[1] + Math.sin((i / n) * 6.2832) * r]);
function runs(pts, ok) {
  const o = [];
  let c = [];
  for (const p of pts) {
    if (ok(p[0], p[1])) c.push(p);
    else {
      if (c.length > 2) o.push(c);
      c = [];
    }
  }
  if (c.length > 2) o.push(c);
  return o;
}

// Cầu Giấy: lối dạo đá sát mặt nước, lan can thép
function lakeSide(lt, cu) {
  // lối dạo đá quanh hồ
  const N = G.norms(lake, true)[0],
    sg = G.inside(lake[0][0] + N[0], lake[0][1] + N[1], lake) ? -1 : 1;
  lt.push(G.paint(G.ribbon(lake, 3.4, 0.11, true, 1.8, sg * 1.7)));
  cu.push(
    G.paint(
      G.curb(lake, true, sg * 3.45, 0.14, 0.14, (x, z) => paths.some((p, i) => i && nearL(x, z, p, p.w / 2 + 0.05))),
    ),
    G.paint(G.curb(lake, true, sg * 0.12, 0.42, 0.34)),
  );
  const w = [],
    n = lake.length;
  for (let i = 0; i < n; i++) {
    const a = lake[i],
      b = lake[(i + 1) % n];
    w.push(a[0], -1.6, a[1], b[0], -1.6, b[1], b[0], 0.2, b[1], a[0], -1.6, a[1], b[0], 0.2, b[1], a[0], 0.2, a[1]);
  }
  const wg = new T.BufferGeometry();
  wg.setAttribute('position', new T.Float32BufferAttribute(w, 3));
  wg.computeVertexNormals();
  const wm = add(G.paint(wg), std({ color: 0x8c897c, roughness: 0.9, side: T.DoubleSide }), false);
  // lan can hồ
  const rail = std({ color: 0xe9ebe6, roughness: 0.35, metalness: 0.25 }),
    rp = lake.map((p, i) => {
      const e = G.norms(lake, true)[0];
      return p;
    }),
    off = G.norms(lake, true).map((k, i) => [lake[i][0] + k[0] * sg * 0.14, lake[i][1] + k[1] * sg * 0.14]);
  add(
    G.merge(
      [0.62, 0.98].map((y) =>
        G.paint(
          G.curve(
            off.filter((_, i) => i % 2 === 0).map((p) => [p[0], y, p[1]]),
            y > 0.9 ? 0.034 : 0.02,
            700,
            6,
            true,
          ),
        ),
      ),
    ),
    rail,
  );
  const post = G.loft(
      [
        [0.3, 0.05, 0.05],
        [0.36, 0.036, 0.036],
        [0.96, 0.032, 0.032],
        [1.0, 0.05, 0.05],
        [1.06, 0.045, 0.045],
        [1.09, 0.01, 0.01],
      ],
      8,
    ),
    pi = new T.InstancedMesh(post, rail, Math.floor(off.length / 2)),
    o = new T.Object3D();
  for (let i = 0; i < pi.count; i++) {
    const p = off[i * 2];
    o.position.set(p[0], 0, p[1]);
    o.updateMatrix();
    pi.setMatrixAt(i, o.matrix);
  }
  pi.castShadow = true;
  scene.add(pi);
}

export function ground() {
  const big = [
    [-1500, -1500],
    [1500, -1500],
    [1500, 1500],
    [-1500, 1500],
  ];
  add(holeGeo(big, [park], -0.03, 6), mat.city, false);
  add(holeGeo(park, [lake], 0, 3.2), mat.ground, false);
  const tk = [],
    as = [],
    pv = [],
    lt = [],
    pk = [],
    cu = [];
  paths.forEach((p, i) => {
    const a = p.kind === 'asphalt';
    (p.ring ? tk : a ? as : pv).push(
      G.paint(
        G.ribbon(p.pts, p.w, p.ring ? 0.066 : p.link ? 0.105 : a ? 0.045 : 0.03, p.closed, a ? 3 : M.bank ? 1.35 : 2.4),
      ),
    );
    for (const s of [-1, 1]) {
      const c = G.curb(
        p.pts,
        p.closed,
        s * (p.w / 2 + 0.08),
        0.16,
        0.13,
        (x, z) =>
          hard(x, z, 0.45, p) ||
          !G.inside(x, z, park) ||
          G.inside(x, z, lakeOut) ||
          (p.link && nearL(x, z, paths[0], 3)),
      );
      c && cu.push(G.paint(c));
    }
  });
  as.push(G.area(forecourt, 0.05, 3));
  {
    const c = G.curb(
      forecourt,
      true,
      0,
      0.18,
      0.13,
      (x, z) => hard(x, z, 0.6, 'f') || !G.inside(x, z, park) || onRoad(x, z, 4),
    );
    c && cu.push(G.paint(c));
  }
  as.push(G.paint(G.ribbon(axis, AXW, 0.052, false, 3)));
  for (const s of [-1, 1]) {
    lt.push(G.paint(G.ribbon(axis.slice(6), 3, 0.1, false, 1.8, s * (AXW / 2 + 1.5))));
    for (const k of [0, 3]) {
      const c = G.curb(
        axis.slice(6),
        false,
        s * (AXW / 2 + k),
        0.16,
        0.14,
        (x, z) => inC(x, z, plaza, 0.2) || nearL(x, z, paths[0], 2.7),
      );
      c && cu.push(G.paint(c));
    }
  }
  as.push(disc(east, 0.048, 3));
  {
    const c = G.curb(circ(east.c, east.r + 0.08), true, 0, 0.16, 0.13, (x, z) =>
      paths.some((p) => nearL(x, z, p, p.w / 2 + 0.45)),
    );
    c && cu.push(G.paint(c));
  }
  for (const d of discs) {
    (d.k === 'pink' ? pk : lt).push(disc(d, 0.056, d.k === 'pink' ? 2 : 1.8));
    const c = G.curb(circ(d.c, d.r + 0.08), true, 0, 0.16, 0.13, (x, z) =>
      paths.some((p) => nearL(x, z, p, p.w / 2 + 0.45)),
    );
    c && cu.push(G.paint(c));
  }
  if (M.bank) bankGround();
  else lakeSide(lt, cu);
  // đường phố
  const ln = [];
  roads.forEach((r, ri) => {
    as.push(G.paint(G.ribbon(r.pts, r.w, 0.01 + ri * 0.003, false, 3)));
    const N = G.norms(r.pts, false);
    for (let i = 2; i + 2 < r.pts.length; i += 5) {
      if (roads.some((s, k) => k !== ri && nearL(r.pts[i][0], r.pts[i][1], s, s.w / 2 + 2))) continue;
      ln.push(G.paint(G.ribbon(r.pts.slice(i, i + 3), 0.14, 0.04, false, 1)));
    }
    for (const s of [-1, 1]) {
      const e = r.pts.map((p, i) => [p[0] + N[i][0] * s * (r.w / 2 + 1.9), p[1] + N[i][1] * s * (r.w / 2 + 1.9)]);
      for (const c of runs(
        e,
        (x, z) => !roads.some((k, j) => j !== ri && nearL(x, z, k, k.w / 2 + 2.1)) && !hard(x, z, 1.2),
      )) {
        pv.push(G.paint(G.ribbon(c, 3.6, 0.12, false, 2.4)));
        const a = G.curb(c, false, -s * 1.85 * 1, 0.2, 0.15),
          b = G.curb(c, false, s * 1.85, 0.14, 0.13);
        a && cu.push(G.paint(a), G.paint(b));
      }
      ln.push(
        ...runs(
          r.pts.map((p, i) => [p[0] + N[i][0] * s * (r.w / 2 - 0.35), p[1] + N[i][1] * s * (r.w / 2 - 0.35)]),
          (x, z) => !roads.some((k, j) => j !== ri && nearL(x, z, k, k.w / 2 + 1)),
        ).map((c) => G.paint(G.ribbon(c, 0.12, 0.04, false, 1))),
      );
    }
  });
  // vạch qua đường trước cổng
  {
    const { p, a } = M.cross;
    for (let i = 0; i < 11; i++) {
      const g = new T.PlaneGeometry(0.5, 3.6);
      g.rotateX(-PI / 2);
      G.at(g, 0, 0.046, 0, PI / 2 - a);
      const d = (i - 5) * 1.1;
      g.translate(p[0] - Math.sin(a) * d + 3, 0, p[1] + Math.cos(a) * d);
      ln.push(G.paint(g));
    }
  }
  /*as*/ add(G.merge(as), mat.asphalt, false);
  add(G.merge(pv), mat.paver, false);
  add(G.merge(lt), mat.light, false);
  if (pk.length) add(G.merge(pk), mat.pink, false);
  {
    const m = mat.asphalt.clone();
    m.onBeforeCompile = mat.asphalt.onBeforeCompile;
    m.customProgramCacheKey = mat.asphalt.customProgramCacheKey;
    m.color.setRGB(1.75, 0.8, 0.6);
    add(G.merge(tk), m, false);
    const L = M.ring.pts;
    for (const s of [-1, 1]) ln.push(G.paint(G.ribbon(L, 0.09, 0.074, true, 1, s * 1.6)));
    for (let i = 0; i < L.length - 3; i += 6) ln.push(G.paint(G.ribbon(L.slice(i, i + 3), 0.07, 0.074, false, 1)));
  }
  add(G.merge(cu), mat.curb, state.quality > 1);
  add(G.merge(ln), std({ color: 0xdedcd2, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 }), false);
  const pg = new T.CircleGeometry(plaza.r, 96);
  pg.rotateX(-PI / 2);
  const pm = add(pg, std({ map: X.plazaTex(), roughness: 0.34, envMapIntensity: 0.8 }), false);
  pm.position.set(plaza.c[0], 0.12, plaza.c[1]);
  pm.rotation.y = Math.atan2(-axN[0], -axN[1]);
  add(
    G.curb(
      circ(plaza.c, plaza.r + 0.1),
      true,
      0,
      0.24,
      0.13,
      (x, z) => paths.some((p) => nearL(x, z, p, p.w / 2 + 0.05)) || G.dist(x, z, axis) < AXW / 2 + 3,
    ),
    mat.curb,
  );
  // sân chơi cao su
  const blob = (pts, c, y) =>
      add(
        G.area(M.smooth(pts, true, 0.6), y, 1),
        std({ color: c, roughness: 0.95, normalMap: mat.asphalt.normalMap }),
        false,
      ),
    cc = kidC,
    sc = (k, dx = 0, dz = 0) =>
      M.playground.map((p) => [cc[0] + (p[0] - cc[0]) * k + dx, cc[1] + (p[1] - cc[1]) * k + dz]);
  blob(sc(1), 0xe0a800, 0.03);
  blob(sc(0.86, 0.6, -0.5), 0xd8489a, 0.036);
  blob(sc(0.6, 3, -3), 0x1450c8, 0.042);
  blob(circ([cc[0] - 6, cc[1] + 9], 3.4), 0x1450c8, 0.048);
  blob(circ([cc[0] - 6, cc[1] + 9], 2.3), 0xe0a800, 0.054);
  blob(circ([cc[0] - 6, cc[1] + 9], 1.2), 0x5a1c8c, 0.06);
  add(G.at(K.slide(), cc[0] + 4, 0.04, cc[1] - 6, 0.7), mat.props);
  add(G.at(K.swing(), cc[0] - 14, 0, cc[1] + 16, 0.9), mat.props);
  add(G.at(K.swing(), cc[0] + 24, 0, cc[1] + 4, 0.2), mat.props);
  solids.push({ c: [cc[0] + 4, cc[1] - 6], r: 2.6 });
  if (M.id === 'caugiay') {
    // vòng cát vàng
    const D = discs[1];
    add(
      G.merge(
        [0, 1].map((i) =>
          G.paint(
            G.at(new T.TorusGeometry(6.5 - i * 2.6, 0.55, 10, 60), D.c[0], 0.12, D.c[1], 0, PI / 2),
            i ? 0xe88a12 : 0xf2b51d,
          ),
        ),
      ),
      mat.props,
    );
    add(disc({ c: D.c, r: 3.6 }, 0.075, 2), mat.sand, false);
  }
  // mặt nạ cỏ
  const Z = 1840,
    [c, g] = X.cv(Z, Z),
    f = Z / MS,
    px = (p) => [(p[0] - MC[0]) * f + Z / 2, (p[1] - MC[1]) * f + Z / 2],
    pl = (p, cl) => {
      g.beginPath();
      p.forEach((a, i) => (i ? g.lineTo(...px(a)) : g.moveTo(...px(a))));
      cl && g.closePath();
    };
  g.fillStyle = '#000';
  g.fillRect(0, 0, Z, Z);
  g.fillStyle = '#f00';
  pl(park, 1);
  g.fill();
  g.fillStyle = g.strokeStyle = '#000';
  g.lineJoin = 'round';
  pl(lakeOut, 1);
  g.fill();
  pl(forecourt, 1);
  g.fill();
  pl(M.smooth(sc(1.05), true, 0.6), 1);
  g.fill();
  g.beginPath();
  g.arc(...px([cc[0] - 6, cc[1] + 9]), 3.7 * f, 0, 7);
  g.fill();
  g.lineWidth = (AXW + 6.6) * f;
  pl(axis);
  g.stroke();
  for (const p of paths) {
    g.lineWidth = (p.w + 0.5) * f;
    pl(p.pts, p.closed);
    g.stroke();
  }
  for (const d of [plaza, east, ...discs]) {
    g.beginPath();
    g.arc(...px(d.c), (d.r + 0.4) * f, 0, 7);
    g.fill();
  }
  for (const a of M.avoid || []) {
    pl(a, 1);
    g.fill();
  }
  roads.forEach((r) => {
    g.lineWidth = (r.w + 7.8) * f;
    pl(r.pts);
    g.stroke();
  });
  return { c, g, px, f };
}

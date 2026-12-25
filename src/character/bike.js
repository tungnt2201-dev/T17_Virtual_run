import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mat } from './athlete.js';
const V = THREE.Vector3;
const TY = {
  road: {},
  fixie: { barX: 0.215, barY: 0.955, barZ: 0.345, flat: 1, lean: 0.8, st: [0.905, 0.362] },
  mtb: {
    R: 0.352,
    rz: -0.43,
    fz: 0.655,
    bbY: 0.305,
    hipY: 0.975,
    hipZ: -0.19,
    barX: 0.325,
    barY: 1.02,
    barZ: 0.335,
    flat: 1,
    lean: 0.62,
    tire: 0.029,
    sp: 0.075,
    seat: [0.66, -0.135],
    ht: [0.86, 0.355],
    hb: [0.755, 0.392],
    st: [0.955, 0.322],
  },
  city: {
    R: 0.335,
    rz: -0.46,
    fz: 0.6,
    bbY: 0.275,
    hipY: 0.93,
    hipZ: -0.215,
    barX: 0.275,
    barY: 1.075,
    barZ: 0.165,
    flat: 1,
    sweep: 1,
    lean: 0.16,
    tire: 0.019,
    seat: [0.62, -0.14],
    ht: [0.84, 0.335],
    hb: [0.7, 0.385],
    st: [1.055, 0.27],
  },
  fold: {
    R: 0.255,
    rz: -0.4,
    fz: 0.56,
    bbY: 0.285,
    hipY: 0.955,
    hipZ: -0.215,
    barX: 0.265,
    barY: 1.045,
    barZ: 0.245,
    flat: 1,
    lean: 0.32,
    tire: 0.021,
    seat: [0.5, -0.075],
    ht: [0.6, 0.415],
    hb: [0.46, 0.455],
    st: [1.03, 0.262],
  },
};
export function makeBike(screen, { type = 'road', color, k = 1 } = {}) {
  const Y = TY[type] || TY.road,
    road = type === 'road',
    city = type === 'city',
    mtb = type === 'mtb',
    fold = type === 'fold',
    fix = type === 'fixie',
    flat = !!Y.flat;
  const G = {
    R: 0.338,
    rz: -0.405,
    fz: 0.585,
    bbY: 0.272,
    crank: 0.1725,
    hipY: 0.985,
    hipZ: -0.2,
    barX: 0.2,
    barY: 0.975,
    barZ: 0.45,
    lean: 1,
    ...Y,
  };
  const g = new THREE.Group();
  const carbon = mat({ color: color ?? 0x9c0f0c, roughness: 0.22, metalness: color ? 0.12 : 0.35 }),
    black = mat({ color: 0x101112, roughness: 0.4, metalness: 0.3 }),
    rubber = mat({ color: 0x17171a, roughness: 0.85 }),
    alloy = mat({ color: 0xb9bec4, roughness: 0.25, metalness: 0.9 }),
    white = mat({ color: 0xe8e8e8, roughness: 0.3 });
  const put = (parent, geo, m) => {
    const o = new THREE.Mesh(geo, m);
    o.castShadow = o.receiveShadow = true;
    parent.add(o);
    return o;
  };
  const tube = (a, b, r1, r2 = r1, sx = 1) => {
    const d = b.clone().sub(a),
      geo = new THREE.CylinderGeometry(r2, r1, d.length(), 14, 1);
    geo.scale(sx, 1, 1);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), d.normalize()));
    geo.translate(...a.clone().add(b).multiplyScalar(0.5).toArray());
    return geo;
  };
  const path = (pts, r, seg = 24) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, 8);
  const P = (y, z, x = 0) => new V(x, y, z);
  const bb = P(G.bbY, 0),
    seatTop = P(...(Y.seat || [0.755, -0.155])),
    htTop = P(...(Y.ht || [0.855, 0.375])),
    htBot = P(...(Y.hb || [0.71, 0.42])),
    tr = Y.tire || 0.013,
    sp = Y.sp || 0.052,
    rear = P(G.R, G.rz),
    front = P(G.R, G.fz);
  const fr = [
    tube(bb, seatTop, 0.022, 0.017),
    fold
      ? tube(P(0.395, -0.05), htBot.clone().add(P(0.07, -0.018)), 0.03, 0.034, 0.85)
      : city
        ? path([P(0.4, -0.055), P(0.42, 0.08), P(0.55, 0.24), htTop.clone().add(P(-0.05, 0.012))], 0.018)
        : tube(seatTop, htTop.clone().add(P(-0.02, 0.006)), mtb ? 0.02 : 0.017, mtb ? 0.023 : 0.02),
    tube(bb, htBot.clone().add(P(0.012, -0.008)), 0.032, 0.025, 0.8),
    tube(htBot.clone().add(P(-0.012, 0.004)), htTop, 0.028, 0.025),
  ];
  for (const s of [-1, 1]) {
    fr.push(
      tube(P(G.bbY, -0.01, s * 0.03), P(G.R, G.rz, s * 0.062), 0.014, 0.009),
      tube(P(seatTop.y - 0.085, seatTop.z + 0.02, s * 0.016), P(G.R, G.rz, s * 0.062), 0.01, 0.008),
    );
    if (!mtb) {
      const q = htBot,
        y = q.y - G.R,
        z = G.fz - q.z;
      fr.push(
        path(
          [
            P(q.y + 0.005, q.z, s * 0.02),
            P(q.y - y * 0.3, q.z + z * 0.24, s * 0.048),
            P(q.y - y * 0.7, q.z + z * 0.64, s * 0.052),
            P(G.R, G.fz, s * 0.052),
          ],
          0.012,
        ),
      );
    }
  }
  put(g, mergeGeometries(fr.map((f) => (f.index ? f.toNonIndexed() : f))), carbon);
  if (mtb) {
    for (const s of [-1, 1]) {
      const a = P(0.8, 0.402, s * 0.066),
        b = P(G.R, G.fz, s * 0.066),
        m = a.clone().lerp(b, 0.42);
      put(g, tube(a, m, 0.0165), alloy);
      put(g, tube(m, b, 0.022, 0.019), black);
    }
    put(g, tube(P(0.8, 0.402, -0.075), P(0.8, 0.402, 0.075), 0.021), black);
    put(g, tube(htBot, P(0.8, 0.402), 0.022), black);
  }
  if (city || fold) {
    // chắn bùn, gác-ba-ga, chắn xích
    const fend = (z, a0, a1, m) => {
      const R1 = G.R + 0.022,
        n = 22,
        p = [],
        ix = [];
      for (let i = 0; i <= n; i++) {
        const t = a0 + ((a1 - a0) * i) / n;
        for (let j = 0; j <= 6; j++) {
          const w = (j / 6 - 0.5) * 2,
            r = R1 - w * w * 0.012;
          p.push(w * 0.03, G.R + r * Math.sin(t), z + r * Math.cos(t));
          if (i < n && j < 6) {
            const q = i * 7 + j;
            ix.push(q, q + 1, q + 7, q + 1, q + 8, q + 7);
          }
        }
      }
      const e = new THREE.BufferGeometry();
      e.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      e.setIndex(ix);
      e.computeVertexNormals();
      put(g, e, m);
    };
    const fm = carbon.clone();
    fm.side = 2;
    fend(G.rz, 0.55, 3.35, fm);
    fend(G.fz, 0.62, 2.75, fm);
    if (city) {
      const ry = G.R * 2 + 0.055;
      for (const s of [-1, 1]) {
        put(g, tube(P(ry, -0.2, s * 0.055), P(ry, -0.62, s * 0.055), 0.006), black);
        put(g, tube(P(ry, -0.5, s * 0.055), P(G.R, G.rz, s * 0.066), 0.005), black);
      }
      for (let i = 0; i < 5; i++)
        put(g, tube(P(ry, -0.24 - i * 0.09, -0.055), P(ry, -0.24 - i * 0.09, 0.055), 0.004), black);
      const cg = new THREE.BoxGeometry(0.012, 0.075, 0.5);
      cg.translate(-0.064, 0.3, -0.2);
      put(g, cg, fm);
      // giỏ
      const bs = [],
        by = 0.8,
        bz = 0.56,
        hx = 0.165,
        hz = 0.115,
        ht2 = 0.2,
        ring2 = (y, q) => {
          const c = [
            P(y, bz - hz * q, -hx * q),
            P(y, bz - hz * q, hx * q),
            P(y, bz + hz * q, hx * q),
            P(y, bz + hz * q, -hx * q),
          ];
          c.forEach((a, i) => bs.push(tube(a, c[(i + 1) % 4], 0.004)));
        };
      for (let i = 0; i <= 5; i++) ring2(by + (ht2 * i) / 5, 0.82 + (0.18 * i) / 5);
      for (let i = 0; i <= 7; i++)
        for (const e of [-1, 1]) {
          const x = (i / 7 - 0.5) * 2 * hx;
          bs.push(tube(P(by, bz + e * hz * 0.82, x * 0.82), P(by + ht2, bz + e * hz, x), 0.0028));
        }
      for (let i = 1; i < 5; i++)
        for (const e of [-1, 1]) {
          const z = (i / 5 - 0.5) * 2 * hz;
          bs.push(tube(P(by, bz + z * 0.82, e * hx * 0.82), P(by + ht2, bz + z, e * hx), 0.0028));
        }
      for (let i = 0; i < 6; i++)
        bs.push(
          tube(
            P(by, bz - hz * 0.8, (i / 5 - 0.5) * 2 * hx * 0.8),
            P(by, bz + hz * 0.8, (i / 5 - 0.5) * 2 * hx * 0.8),
            0.0028,
          ),
        );
      put(g, mergeGeometries(bs), mat({ color: 0x8c6a42, roughness: 0.8 }));
      for (const s of [-1, 1]) put(g, tube(P(by, bz, s * 0.06), P(G.R + 0.02, G.fz, s * 0.066), 0.005), black);
    }
  }
  // seatpost + saddle
  const sY = G.hipY - 0.063,
    sZ = G.hipZ + 0.0,
    sw2 = city || fold ? 1.45 : 1;
  put(g, tube(seatTop, P(sY - 0.022, sZ), 0.0135), fold ? alloy : black);
  const sad = new THREE.SphereGeometry(1, 24, 12),
    a = sad.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i),
      y = a.getY(i),
      z = a.getZ(i);
    const w = 0.02 + 0.052 * Math.pow(Math.max(0, (1 - z) / 2), 2.2);
    a.setXYZ(
      i,
      x * w * sw2,
      sY + y * (sw2 > 1 ? 0.026 : 0.016) - (z > 0.6 ? (z - 0.6) * 0.012 : 0),
      sZ + z * (sw2 > 1 ? 0.125 : 0.135),
    );
  }
  sad.computeVertexNormals();
  put(g, sad, city ? mat({ color: 0x5a3520, roughness: 0.6 }) : black);
  // cockpit
  const st = P(...(Y.st || [0.88, 0.367]));
  put(g, tube(htTop, st, fold ? 0.024 : 0.02, fold ? 0.019 : 0.02), fold || city ? alloy : black);
  if (flat) {
    const cp = P(G.barY, G.barZ + (city ? 0.115 : 0.02));
    put(g, tube(st, cp, 0.016), city ? alloy : black);
    for (const s of [-1, 1]) {
      const x = G.barX;
      put(
        g,
        path(
          city
            ? [
                cp,
                P(G.barY + 0.045, G.barZ + 0.125, s * 0.09),
                P(G.barY + 0.03, G.barZ + 0.09, s * 0.2),
                P(G.barY, G.barZ + 0.035, s * 0.255),
                P(G.barY - 0.01, G.barZ - 0.07, s * 0.29),
              ]
            : [
                cp,
                P(G.barY + (mtb ? 0.018 : 0), G.barZ + 0.018, s * 0.09),
                P(G.barY + (mtb ? 0.012 : 0), G.barZ + 0.006, s * (x - 0.07)),
                P(G.barY, G.barZ - 0.006, s * (x + 0.065)),
              ],
          0.0115,
          40,
        ),
        city ? alloy : black,
      );
      const e1 = city
          ? P(G.barY + 0.004, G.barZ + 0.045, s * 0.25)
          : P(G.barY + 0.001, G.barZ + 0.004, s * (x - 0.055)),
        e2 = city ? P(G.barY - 0.012, G.barZ - 0.08, s * 0.293) : P(G.barY, G.barZ - 0.007, s * (x + 0.07));
      put(g, tube(e1, e2, 0.0165), city ? mat({ color: 0x5a3520, roughness: 0.8 }) : rubber);
      if (!fix || s < 0) {
        const q = e1.clone().lerp(e2, -0.12);
        put(
          g,
          path(
            [
              q,
              P(q.y - 0.012, q.z + 0.05, q.x + s * 0.02),
              P(q.y - 0.02, q.z + 0.055 + (city ? -0.03 : 0), q.x + s * 0.1),
            ],
            0.0045,
            16,
          ),
          alloy,
        );
      }
    }
  } else
    for (const s of [-1, 1]) {
      const bar = [
        P(0.918, 0.45, 0),
        P(0.918, 0.452, s * 0.1),
        P(0.92, 0.455, s * 0.185),
        P(0.935, 0.5, s * 0.2),
        P(0.922, 0.54, s * 0.2),
        P(0.87, 0.56, s * 0.2),
        P(0.805, 0.535, s * 0.2),
        P(0.79, 0.47, s * 0.2),
        P(0.79, 0.43, s * 0.2),
      ];
      put(g, path(bar, 0.0125, 60), black);
      const hood = new THREE.CapsuleGeometry(0.019, 0.055, 4, 12);
      hood.rotateX(1.2);
      hood.translate(s * 0.2, 0.95, 0.515);
      put(g, hood, black);
      put(
        g,
        path(
          [P(0.96, 0.545, s * 0.2), P(0.93, 0.565, s * 0.2), P(0.87, 0.575, s * 0.2), P(0.85, 0.562, s * 0.2)],
          0.006,
        ),
        alloy,
      );
    }
  // wheels
  const wheel = () => {
    const w = new THREE.Group();
    const tor = (R, r, m, sx = 1) => {
      const geo = new THREE.TorusGeometry(R, r, 10, 72);
      geo.rotateY(Math.PI / 2);
      geo.scale(sx, 1, 1);
      put(w, geo, m);
    };
    tor(G.R - tr + 0.001, tr, rubber);
    const rd = G.R - tr * 2 - 0.008;
    tor(rd, fix ? 0.02 : 0.016, fix ? carbon : city ? alloy : black, 0.62);
    tor(rd - 0.014, 0.004, alloy, 2.6);
    if (mtb) {
      const kn = [];
      for (let i = 0; i < 54; i++) {
        const t = (i / 54) * Math.PI * 2;
        for (const x of i % 2 ? [-0.017, 0.017] : [0]) {
          const b = new THREE.BoxGeometry(0.012, 0.009, 0.016);
          b.translate(x, G.R - 0.001 - Math.abs(x) * 0.35, 0);
          b.rotateX(t);
          kn.push(b);
        }
      }
      put(w, mergeGeometries(kn), rubber);
    }
    const sp = [];
    for (let i = 0; i < 20; i++) {
      const t = (i / 20) * Math.PI * 2,
        s = i % 2 ? 1 : -1;
      sp.push(
        tube(
          P(0, 0, s * 0.028),
          P(Math.cos(t + s * 0.25) * (rd - 0.012), Math.sin(t + s * 0.25) * (rd - 0.012), 0),
          0.0012,
        ),
      );
    }
    put(w, mergeGeometries(sp), alloy);
    const hub = new THREE.CylinderGeometry(0.016, 0.016, 0.09, 14);
    hub.rotateZ(Math.PI / 2);
    put(w, hub, black);
    if (road) {
      const dec = new THREE.TorusGeometry(G.R - 0.036, 0.0165, 6, 14, 0.7);
      dec.rotateY(Math.PI / 2);
      dec.scale(0.68, 1, 1);
      put(w, dec, white);
      const d2 = dec.clone();
      d2.rotateX(Math.PI);
      put(w, d2, white);
    }
    if (mtb || fold) {
      const dg = new THREE.RingGeometry(0.045, 0.08, 36);
      dg.rotateY(Math.PI / 2);
      dg.translate(0.044, 0, 0);
      const dm = alloy.clone();
      dm.side = 2;
      put(w, dg, dm);
    }
    return w;
  };
  const rw = wheel(),
    fw = wheel();
  rw.position.copy(rear);
  fw.position.copy(front);
  g.add(rw, fw);
  const disc = (r, x, y, z, m, teeth, parent) => {
    const sh = new THREE.Shape();
    const n = teeth * 2;
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * Math.PI * 2,
        rr = r + (i % 2 ? 0.004 : 0);
      i ? sh.lineTo(Math.cos(t) * rr, Math.sin(t) * rr) : sh.moveTo(rr, 0);
    }
    const h = new THREE.Path();
    h.absarc(0, 0, r * 0.68, 0, Math.PI * 2, true);
    sh.holes.push(h);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.003, bevelEnabled: false });
    geo.rotateY(Math.PI / 2);
    geo.translate(x, y, z);
    return put(parent, geo, m);
  };
  // drivetrain (right side = -x)
  for (let i = 0; i < (city || fix ? 1 : 6); i++)
    disc(0.028 + i * 0.0075, -0.028 - i * 0.005, 0, 0, alloy, 12 + i * 3, rw);
  const ring = new THREE.Group();
  ring.position.copy(bb);
  g.add(ring);
  disc(0.102, -0.052, 0, 0, black, 50, ring);
  for (let i = 0; i < 5; i++) {
    const t = (i / 5) * Math.PI * 2;
    put(ring, tube(P(0, 0, -0.052), P(Math.cos(t) * 0.075, Math.sin(t) * 0.075, -0.052), 0.009, 0.006, 0.4), black);
  }
  const cr = [],
    pedals = [];
  for (const [s, off] of [
    [1, 0],
    [-1, Math.PI],
  ]) {
    const c = new THREE.Group();
    c.position.copy(bb);
    g.add(c);
    put(c, tube(P(0, 0, s * 0.062), P(-G.crank, 0, s * 0.075), 0.015, 0.01, 0.6), black);
    const pd = put(g, new THREE.BoxGeometry(0.075, 0.018, 0.085), black);
    pedals.push({ pd, s, off });
    cr.push({ c, off });
  }
  put(
    g,
    path(
      [
        P(G.bbY + 0.102, 0, -0.052),
        P(G.R + 0.062, G.rz, -0.042),
        P(G.R + 0.01, G.rz - 0.062, -0.042),
        P(G.R - 0.06, G.rz, -0.042),
        P(0.22, G.rz + 0.03, -0.044),
        P(G.bbY - 0.102, -0.01, -0.052),
        P(G.bbY - 0.072, 0.07, -0.052),
        P(G.bbY, 0.104, -0.052),
        P(G.bbY + 0.102, 0, -0.052),
      ],
      0.0042,
      100,
    ),
    mat({ color: 0x55585c, metalness: 0.9, roughness: 0.35 }),
  );
  // bottle
  if (road || mtb) {
    const bd = seatTop.clone();
    const dt = htBot.clone().sub(bb).normalize(),
      bp = bb.clone().addScaledVector(dt, 0.2).add(P(0.062, -0.045));
    put(g, tube(bp, bp.clone().addScaledVector(dt, 0.18), 0.035, 0.034), white);
    put(g, tube(bp.clone().addScaledVector(dt, 0.18), bp.clone().addScaledVector(dt, 0.22), 0.02, 0.015), black);
  }
  const lampM = (c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
  const L = { l: lampM(0x3a2200), r: lampM(0x3a2200), b: lampM(0x4a0503) };
  const lamp = (m, x, y, z, sx = 0.022, sy = 0.016, sz = 0.016) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m);
    o.position.set(x, y, z);
    g.add(o);
  };
  if (road) {
    lamp(L.l, 0.214, 0.79, 0.44, 0.02, 0.02, 0.03);
    lamp(L.r, -0.214, 0.79, 0.44, 0.02, 0.02, 0.03);
  } else {
    const x = G.barX + (city ? 0.02 : 0.075),
      z = G.barZ - (city ? 0.085 : 0.008),
      y = G.barY - (city ? 0.012 : 0);
    lamp(L.l, x, y, z, 0.024, 0.026, 0.026);
    lamp(L.r, -x, y, z, 0.024, 0.026, 0.026);
  }
  const tl = G.hipY - 0.13,
    tz = G.hipZ - 0.05;
  put(g, tube(P(tl, tz + 0.01, -0.085), P(tl, tz + 0.01, 0.085), 0.007), black);
  lamp(L.l, 0.075, tl, tz, 0.034, 0.024, 0.02);
  lamp(L.r, -0.075, tl, tz, 0.034, 0.024, 0.02);
  lamp(L.b, 0, tl, tz - 0.002, 0.044, 0.03, 0.02);
  if (screen) {
    const body = new THREE.BoxGeometry(0.062, 0.09, 0.016);
    body.rotateX(1.1);
    const sy = road ? 0 : G.barY + 0.022 - 0.944 + (city ? 0.045 : 0),
      sz = road ? 0 : G.barZ + (city ? 0.14 : 0.05) - 0.475;
    body.translate(0, 0.944 + sy, 0.475 + sz);
    put(g, body, black);
    const pl = new THREE.PlaneGeometry(0.052, 0.074);
    pl.rotateY(Math.PI);
    pl.rotateX(1.1);
    pl.translate(0, 0.9522 + sy, 0.4712 + sz);
    g.add(new THREE.Mesh(pl, new THREE.MeshBasicMaterial({ map: screen, toneMapped: false })));
  }
  L.f = lampM(0x777777);
  const fy = road ? 0.895 : city ? 0.775 : G.barY - 0.035,
    fz = road ? 0.512 : city ? 0.7 : G.barZ + 0.06;
  lamp(L.f, 0, fy, fz, 0.04, 0.03, 0.03);
  const hc = document.createElement('canvas');
  hc.width = hc.height = 64;
  {
    const q = hc.getContext('2d'),
      r = q.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, '#fff');
    r.addColorStop(0.2, 'rgba(255,255,255,.45)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    q.fillStyle = r;
    q.fillRect(0, 0, 64, 64);
  }
  const ht = new THREE.CanvasTexture(hc),
    hm = (c) =>
      new THREE.SpriteMaterial({
        map: ht,
        color: c,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    h1 = new THREE.Sprite(hm(0xfff2d8)),
    h2 = new THREE.Sprite(hm(0xff3020));
  h1.position.set(0, fy, fz + 0.038);
  h1.scale.setScalar(0.55);
  h2.position.set(0, tl, tz - 0.05);
  h2.scale.setScalar(0.34);
  h1.visible = h2.visible = false;
  g.add(h1, h2);
  g.scale.setScalar(k);
  const GO = { ...G, k };
  for (const n of ['R', 'rz', 'fz', 'bbY', 'crank', 'hipY', 'hipZ', 'barX', 'barY', 'barZ']) GO[n] *= k;
  return {
    g,
    G: GO,
    type,
    dispose() {
      g.parent?.remove(g);
      g.traverse((o) => {
        if (o.isMesh || o.isSprite) {
          o.isMesh && o.geometry.dispose();
          o.material.map !== screen && o.material.map?.dispose();
          o.material.dispose();
        }
      });
    },
    night(on) {
      L.f.color.set(on ? 0xffffff : 0x777777);
      if (on) L.f.color.multiplyScalar(3);
      h1.visible = h2.visible = on;
      this.on = on;
    },
    lamps(sl, sr, brake) {
      L.l.color.setRGB(sl ? 3 : 0.05, sl ? 1.5 : 0.025, 0);
      L.r.color.setRGB(sr ? 3 : 0.05, sr ? 1.5 : 0.025, 0);
      L.b.color.setRGB(brake ? 3 : this.on ? 1.4 : 0.25, brake ? 0.05 : 0.008, 0.005);
    },
    set(a, dist) {
      rw.rotation.x = fw.rotation.x = dist / (G.R * k);
      ring.rotation.x = a;
      for (const { c, off } of cr) {
        c.rotation.x = a + off;
      }
      for (const { pd, s, off } of pedals) {
        const q = a + off;
        pd.position.set(s * 0.12, G.bbY - G.crank * Math.cos(q), -G.crank * Math.sin(q));
        pd.rotation.x = 0.28 + 0.18 * Math.sin(q - 0.2);
      }
    },
  };
}

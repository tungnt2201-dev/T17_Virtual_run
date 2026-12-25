import * as T from 'three';
import { M } from '../maps/index.js';
import * as X from './tex.js';
import * as G from './geo.js';
import * as K from './things.js';
import { state } from '../state.js';
import { rnd, seed, PI, U, scene, std, add } from './core.js';
import { paths, roads, park, fountain, east, axN, axis, AXW, nearL, onRoad, hard, lakeOut, solids } from './solids.js';
import { mat, patch } from './materials.js';
import { makeFence, trees, small, culled } from './plants.js';
import { water } from './water.js';
import { obst } from '../game/physics.js';
import { taps } from '../game/rest.js';
import { makeLights, stl } from './effects.js';
import { makeKiosks } from '../shop/kiosks.js';
import { landmarks, busStop } from './landmarks.js';

export let jets;
let jetN = 0;
export function inst(g, m, list) {
  const I = new T.InstancedMesh(g, m, list.length),
    o = new T.Object3D();
  list.forEach(([x, z, r, y = 0, s = 1], i) => {
    o.position.set(x, y, z);
    o.rotation.y = r;
    o.scale.setScalar(s);
    o.updateMatrix();
    I.setMatrixAt(i, o.matrix);
  });
  I.castShadow = I.receiveShadow = true;
  I.frustumCulled = false;
  scene.add(I);
  return culled(I, [60, 85, 260][state.quality]);
}

export const benches = [];
export function furniture() {
  seed(9);
  const lm = [],
    bn = [],
    bi = [],
    side = (p, i, o) => {
      const N = G.norms(p.pts, p.closed)[i],
        q = p.pts[i];
      return [q[0] + N[0] * o, q[1] + N[1] * o, Math.atan2(N[0], N[1])];
    };
  const lp = paths[0],
    oS = G.inside(...side(lp, 0, 4).slice(0, 2), lakeOut) ? -1 : 1;
  for (let i = 6; i < lp.pts.length; i += 17) {
    const s = side(lp, i, oS * 3.3);
    if (!hard(s[0], s[1], 0.3)) lm.push([s[0], s[1], s[2]]);
  }
  for (let i = 12; i < lp.pts.length; i += 17) {
    // Thanh Xuân: ghế phía ngoài, nhìn ra hồ
    const s = side(lp, i, M.bank ? oS * 3.6 : -oS * 3.55);
    if (
      (M.bank
        ? !hard(s[0], s[1], 0.5) && !trees.some((t) => Math.hypot(t.x - s[0], t.z - s[1]) < 1.3)
        : G.inside(s[0], s[1], lakeOut)) &&
      !hard(s[0], s[1], -0.4) &&
      !paths.some((p) => p.link && nearL(s[0], s[1], p, p.w / 2 + 1))
    ) {
      const r = s[2] + (oS > 0 ? 0 : PI);
      bn.push([s[0], s[1], r]);
      if (i % 2) bi.push([...side(lp, (i + 3) % lp.pts.length, M.bank ? oS * 3.5 : -oS * 3.3).slice(0, 2), r]);
    }
  }
  for (const j of [3, 4, 5])
    for (let i = 10; i < paths[j].pts.length - 4; i += 22) {
      const p = paths[j],
        s = side(p, i, p.w / 2 + 0.7);
      if (!hard(s[0], s[1], 0.2) && G.inside(s[0], s[1], park)) lm.push(s);
      const k = Math.min(i + 9, p.pts.length - 1),
        t = side(p, k, -(p.w / 2 + 0.6));
      if (!hard(t[0], t[1], 0.3) && G.inside(t[0], t[1], park) && !G.inside(t[0], t[1], lakeOut)) {
        bn.push([t[0], t[1], t[2] + PI]);
      }
    }
  for (const s of [-1, 1])
    for (let i = 9; i < axis.length; i += 14) {
      const p = axis[i];
      lm.push([p[0] - axN[1] * s * (AXW / 2 + 0.5), p[1] + axN[0] * s * (AXW / 2 + 0.5), Math.atan2(axN[0], axN[1])]);
    }
  for (let i = 8; i < M.ring.pts.length; i += 25) {
    for (const o of [2.25, -2.25]) {
      const q = side(M.ring, i, o);
      if (G.inside(q[0], q[1], park) || Math.min(G.dist(q[0], q[1], M.fence, true)) < 1.3) {
        if (!hard(q[0], q[1], 0.2) && !onRoad(q[0], q[1], 0.3)) lm.push(q);
        break;
      }
    }
  }
  small.push(inst(K.bench(), mat.props, bn));
  inst(M.bank ? K.lampStar() : K.lamp(), mat.props, lm).castShadow = state.quality > 0;
  inst(K.bin(), mat.props, bi.length ? bi : [[0, 0, 0, -9]]);
  benches.push(...bn);
  for (const [x, z] of lm) obst(x, z, 0.1);
  for (const [x, z] of bi) obst(x, z, 0.24);
  for (const [x, z, r] of bn)
    for (const k of [-0.6, -0.2, 0.2, 0.6]) obst(x + Math.cos(r) * k, z - Math.sin(r) * k, 0.22);
  for (const t of trees) obst(t.x, t.z, (t.v === 4 ? 0.2 : 0.24) * t.s + 0.03);
  const tp = [];
  for (const j of [40, 205, 380, 520]) {
    for (let i = j; i < j + 30; i++) {
      const q = side(lp, i % lp.pts.length, oS * 3.35);
      if (
        !hard(q[0], q[1], 0.4) &&
        G.inside(q[0], q[1], park) &&
        !lm.some((l) => Math.hypot(l[0] - q[0], l[1] - q[1]) < 1.6) &&
        !trees.some((l) => Math.hypot(l.x - q[0], l.z - q[1]) < 1.2)
      ) {
        const w = lp.pts[i % lp.pts.length];
        tp.push([q[0], q[1], Math.atan2(-(w[0] - q[0]), -(w[1] - q[1]))]);
        break;
      }
    }
  }
  inst(K.tap(), mat.props, tp);
  taps.push(...tp);
  for (const [x, z] of tp) obst(x, z, 0.2);
  state.stream = new T.Mesh(
    G.curve(
      [
        [0, 1.0, 0.05],
        [0, 1.045, 0],
        [0, 1.03, -0.05],
        [0, 0.88, -0.1],
      ],
      0.007,
      14,
    ),
    new T.MeshPhysicalMaterial({ color: 0xdff3ff, roughness: 0.05, transparent: true, opacity: 0.7 }),
  );
  state.stream.visible = false;
  scene.add(state.stream);
  state.LMP = lm;
  const st = [];
  roads.slice(0, 3).forEach((r) => {
    const N = G.norms(r.pts, false);
    for (let i = 6; i < r.pts.length; i += 14)
      for (const s of [-1, 1]) {
        const x = r.pts[i][0] + N[i][0] * s * (r.w / 2 + 0.6),
          z = r.pts[i][1] + N[i][1] * s * (r.w / 2 + 0.6);
        if (!onRoad(x, z, 0.2) && !hard(x, z, 2) && ((i / 14) | 0) % 2 === (s > 0 ? 0 : 1))
          st.push([x, z, Math.atan2(N[i][1] * s, -N[i][0] * s)]);
      }
  });
  inst(K.streetlamp(), mat.props, st);
  for (const [x, z, r] of st) {
    stl.push([x + Math.cos(r) * 2.3, z - Math.sin(r) * 2.3, r]);
    obst(x, z, 0.16);
  }
  makeKiosks();
  makeLights(state.LMP);
  makeFence();
  busStop();
  const sign = (txt, w, h, bg, fg, x, y, z, ry, fs = 0.62) => {
    const [c, g] = X.cv(1024, Math.round((1024 * h) / w));
    g.fillStyle = bg;
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = fg;
    g.font = `bold ${c.height * fs}px Arial`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(txt, 512, c.height * 0.54, 980);
    const me = add(
      new T.BoxGeometry(w, h, 0.08),
      [0, 1, 2, 3, 4, 5].map((i) => (i > 3 ? std({ map: X.ctex(c), roughness: 0.4 }) : mat.white)),
    );
    me.position.set(x, y, z);
    me.rotation.y = ry;
    return me;
  };
  if (M.id === 'caugiay') {
    // cổng
    const gp = M.m(738, 319),
      ga = -0.21;
    add(G.at(K.gate(), gp[0], 0, gp[1], ga), mat.props);
    for (const s of [-1, 1])
      solids.push({ c: [gp[0] + Math.cos(0.21) * 17.5 * s, gp[1] + Math.sin(0.21) * 17.5 * s], r: 5.6 });
    sign('CÔNG VIÊN CẦU GIẤY', 8.4, 0.95, '#8f1d1d', '#f7dc8a', gp[0], 6.75, gp[1], ga);
    // đài phun nước chính
    const F = fountain,
      fc = (r, y0, y1, m) => {
        const g = G.loft(
          [
            [y0, r[0], r[0]],
            [y1 - 0.03, r[0], r[0]],
            [y1, r[0] - 0.03, r[0] - 0.03],
            [y1, r[1], r[1]],
            [y0, r[1], r[1]],
          ],
          72,
        );
        const x = add(G.paint(g), m);
        x.position.set(F.c[0], 0, F.c[1]);
        x.material.side = T.DoubleSide;
      };
    fc([F.r, F.r - 0.62], -0.05, 0.55, mat.curb);
    fc([2.75, 2.2], -0.05, 0.9, mat.curb);
    const wd = add(
      new T.CircleGeometry(F.r - 0.5, 64).rotateX(-PI / 2),
      new T.MeshPhysicalMaterial({
        color: 0x0a3d1f,
        roughness: 0.05,
        normalMap: water.material.uniforms.normalSampler.value,
        normalScale: new T.Vector2(0.12, 0.12),
      }),
      false,
    );
    wd.position.set(F.c[0], 0.36, F.c[1]);
    const sl = add(new T.CircleGeometry(2.25, 40).rotateX(-PI / 2), mat.sand, false);
    sl.position.set(F.c[0], 0.86, F.c[1]);
    const mo = K.monument();
    mo.position.set(F.c[0], 0.55, F.c[1]);
    mo.rotation.y = Math.atan2(axN[0], axN[1]);
    scene.add(mo);
    solids.push({ c: F.c, r: F.r + 0.35 });
    {
      const pad = [];
      for (let i = 0; i < 46; i++) {
        const a = ((i % 9) / 9) * 6.28 + rnd() * 0.5,
          r = 3.2 + rnd() * 1.3,
          s = 0.14 + rnd() * 0.16,
          g = new T.CircleGeometry(s, 14, 0.2, 5.9).rotateX(-PI / 2);
        pad.push(
          G.paint(
            G.at(g, F.c[0] + Math.cos(a) * r, 0.375 + rnd() * 0.03, F.c[1] + Math.sin(a) * r, rnd() * 6),
            [0x2f6d2a, 0x3f7f30, 0x5b7a2a][i % 3],
          ),
        );
      }
      add(G.merge(pad), mat.props, false);
    }
  } else landmarks(sign);
  // sân phía đông
  const F = fountain;
  const E = east.c;
  for (const [r, y, m] of [
    [5, 0.07, mat.light],
    [3.6, 0.16, mat.pink],
    [1.7, 0.42, mat.curb],
  ]) {
    const x = add(new T.CylinderGeometry(r, r, 0.3, 64), m);
    x.position.set(E[0], y - 0.08, E[1]);
  }
  solids.push({ c: E, r: 1.9 });
  const fy = fountain.y ?? 0.4;
  // tia nước
  const P = [],
    J = [];
  for (let j = 0; j < 14; j++) {
    const a = (j / 12) * 6.28;
    const S =
      j < 12
        ? [F.c[0] + Math.cos(a) * 4.1, fy, F.c[1] + Math.sin(a) * 4.1, -Math.cos(a) * 1.0, 4.4, -Math.sin(a) * 1.0]
        : [E[0], 0.4, E[1], 0, j === 12 ? 7.6 : 6.4, 0];
    for (let i = 0; i < (j < 12 ? 70 : 190); i++) {
      P.push(...S.slice(0, 3));
      const k = j < 12 ? 0.12 : 0.55;
      J.push(S[3] + (rnd() - 0.5) * k, S[4] * (0.93 + rnd() * 0.12), S[5] + (rnd() - 0.5) * k, rnd());
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('jv', new T.Float32BufferAttribute(J, 4));
  jets = new T.Points(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { t: U.t, h: { value: 800 }, nt: { value: 0 } },
      vertexShader:
        'attribute vec4 jv;uniform float t,h;varying float a;void main(){float L=2.*jv.y/9.8,s=fract(t/L+jv.w)*L;vec3 p=position+jv.xyz*s-vec3(0.,4.9*s*s,0.);a=1.-s/L*.55;vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(h*(.05+.05*s)/-m.z,28.);}',
      fragmentShader:
        'varying float a;uniform float t,nt;void main(){float d=length(gl_PointCoord-.5);vec3 c=mix(vec3(.92,.97,1.),.12+.75*(.5+.5*cos(t*.55+vec3(0.,2.1,4.2))),nt);gl_FragColor=vec4(c,smoothstep(.5,.05,d)*.5*a);}',
    }),
  );
  jets.frustumCulled = false;
  scene.add(jets);
  // dây cờ ngang trục chính
  const [c, x] = X.cv(96, 64);
  x.fillStyle = '#d0121b';
  x.fillRect(0, 0, 96, 64);
  x.fillStyle = '#ffdf1a';
  x.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -PI / 2 + (i * PI) / 5,
      r = i % 2 ? 7.5 : 19;
    x.lineTo(48 + Math.cos(a) * r, 32 + Math.sin(a) * r);
  }
  x.fill();
  const fl = [],
    wi = [];
  for (const i of [24, 33, 42, 51]) {
    if (i >= axis.length) continue;
    const p = axis[i],
      W = AXW / 2 + 2.6,
      e = (s) => [p[0] - axN[1] * s * W, p[1] + axN[0] * s * W],
      sag = (t) => 4.5 - 0.75 * (1 - (2 * t - 1) ** 2),
      a = e(-1),
      b = e(1);
    wi.push(
      G.paint(
        G.curve(
          Array.from({ length: 9 }, (_, k) => [
            a[0] + ((b[0] - a[0]) * k) / 8,
            sag(k / 8),
            a[1] + ((b[1] - a[1]) * k) / 8,
          ]),
          0.008,
          20,
          4,
        ),
        0x222222,
      ),
    );
    for (const s of [a, b]) wi.push(G.paint(G.tube([s[0], 0, s[1]], [s[0], 4.6, s[1]], 0.035), 0x9aa0a2));
    for (let k = 1; k < 18; k++) {
      const t = k / 18;
      fl.push([
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t,
        Math.atan2(axN[0], axN[1]) + (rnd() - 0.5) * 0.5,
        sag(t) - 0.2,
      ]);
    }
  }
  add(G.merge(wi), mat.props);
  inst(
    new T.PlaneGeometry(0.54, 0.36, 3, 2),
    patch(std({ map: X.ctex(c), side: T.DoubleSide, roughness: 0.8 }), (v) => {
      v.vertexShader = v.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nfloat hg=.18-position.y,fp=instanceMatrix[3].x*2.+instanceMatrix[3].z;transformed.z+=hg*gust()*(.7+.5*sin(uT*3.3+fp)+.25*sin(uT*7.+fp+position.x*8.));',
      );
    }),
    fl,
  );
  // biển tên phố
  for (const [t, p, r] of M.signs) {
    const s = sign(t, 1.5, 0.42, '#0b3f9c', '#fff', p[0], 2.5, p[1], r, 0.42);
    add(
      G.at(
        G.paint(
          G.loft(
            [
              [0, 0.03, 0.03],
              [2.75, 0.03, 0.03],
            ],
            8,
          ),
          0x9aa0a2,
        ),
        p[0],
        0,
        p[1] - 0.06,
      ),
      mat.props,
    );
  }
}

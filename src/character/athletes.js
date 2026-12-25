import * as T from 'three';
import * as X from '../world/tex.js';
import { Athlete } from './athlete.js';
import { makeBike } from './bike.js';
import { Edge } from '../ui/bike-computer.js';
import { build, fix, DEF } from './wear.js';
import { state } from '../state.js';
import { gaitK } from './grow.js';
import { save } from '../storage/index.js';
import { U, scene, cam, std } from '../world/core.js';
import { CHR, CT } from './assets.js';
import { paths, plaza } from '../world/solids.js';
import { patch } from '../world/materials.js';
import { vw } from '../world/plants.js';
import { ppl, actors, npcR, npcB } from '../npc/crowd.js';
import { o3, samp, ease } from '../game/util.js';
import { social } from '../npc/social.js';
import { makeFowl, birdsGround } from '../npc/birds.js';
import { makeRays, leavesFall } from '../world/effects.js';

let pickT = 0;
export function athletes() {
  const [c, g] = X.cv(380, 260);
  g.fillStyle = '#f4f4f0';
  g.fillRect(0, 0, 380, 260);
  g.fillStyle = '#c4151c';
  g.fillRect(0, 0, 380, 62);
  g.fillStyle = '#fff';
  g.font = 'bold 34px sans-serif';
  g.textAlign = 'center';
  g.fillText('CẦU GIẤY RUN', 190, 44);
  g.fillStyle = '#111';
  g.font = 'bold 140px sans-serif';
  g.fillText('1707', 190, 205);
  state.bib = X.ctex(c);
  state.edge = new Edge(X);
  const add1 = (A) => {
    scene.add(A);
    return A;
  };
  const kits = [
    [
      [0.02, 0.22, 0.6],
      [0.012, 0.012, 0.015],
    ],
    [
      [0.75, 0.75, 0.72],
      [0.3, 0.02, 0.03],
    ],
    [
      [0.015, 0.3, 0.1],
      [0.012, 0.015, 0.03],
    ],
    [
      [0.8, 0.16, 0.01],
      [0.015, 0.015, 0.018],
    ],
    [
      [0.5, 0.02, 0.22],
      [0.012, 0.012, 0.015],
    ],
  ];
  const SH = [
    [0.75, 0.75, 0.74],
    [0.05, 0.05, 0.06],
    [0.35, 0.08, 0.07],
    [0.6, 0.55, 0.5],
  ];
  let ui2 = 0;
  for (const [ty, n] of Object.entries({
    rm: [1, 2, 3],
    rf: [1, 2, 3],
    cm: [1, 2, 3],
    cf: [1, 2, 3],
    om: [1, 2, 2],
    of: [1, 2, 3],
    km: [1, 1, 2],
    kf: [1, 1, 2],
  }))
    for (let i = 0; i < n[state.quality]; i++) {
      const A = new Athlete(CHR[ty], { bib: state.bib, tex: CT[ty], kit: kits[i % 5], shoe: SH[ui2++ % 4] });
      A.ty = ty;
      A.group.visible = false;
      add1(A.group);
      npcR.push(A);
      if (ty === 'of') {
        const hat = new T.Mesh(
          new T.ConeGeometry(0.235, 0.15, 28, 1, true),
          std({ color: 0xd9c48a, roughness: 0.85, side: T.DoubleSide }),
        );
        hat.position.set(0, CHR.of.top - A.rest.head.y + 0.005, 0.02);
        hat.castShadow = true;
        hat.visible = false;
        A.B.head.add(hat);
        A.hat = hat;
      }
      const ph = new T.Mesh(
          new T.BoxGeometry(0.075, 0.15, 0.009),
          std({ color: 0x111317, roughness: 0.25, metalness: 0.4 }),
        ),
        H = A.hands.r;
      const ax = H.along.clone().cross(H.n);
      ph.matrix
        .makeBasis(H.along.clone().cross(ax).negate(), H.along, ax)
        .setPosition(H.along.clone().multiplyScalar(0.1).addScaledVector(H.n, 0.03));
      ph.matrixAutoUpdate = false;
      ph.visible = false;
      A.B.hand_r.add(ph);
      A.phone = ph;
    }
  makeFowl();
  leavesFall();
  makeRays();
  for (let i = 0; i < [1, 1, 2][state.quality]; i++) {
    const A = new Athlete(CHR.cyc, { cyclist: true, bib: state.bib, tex: CT.cyc, kit: kits[(i * 2) % 5] }),
      bk = makeBike(
        null,
        [
          { type: 'city', color: 0x0f6b6b },
          { type: 'mtb', color: 0xe8621c },
        ][i],
      ),
      gr = new T.Group();
    gr.add(bk.g, A.group);
    gr.scale.setScalar(170 / 175);
    add1(gr);
    npcB.push({ A, bk, gr, s: paths[0].pts.length * (0.3 + 0.45 * i), v: 5.4 + i * 0.7, a: i * 2, d: 0 });
  }
  // đàn chim
  const bg = new T.BufferGeometry();
  bg.setAttribute(
    'position',
    new T.Float32BufferAttribute([0, 0, -0.12, 0.55, 0, 0.06, 0, 0, 0.14, 0, 0, -0.12, 0, 0, 0.14, -0.55, 0, 0.06], 3),
  );
  const bm = new T.MeshBasicMaterial({ color: 0x22262a, side: T.DoubleSide });
  patch(bm, (v) => {
    v.vertexShader = v.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\ntransformed.y+=abs(position.x)*sin(uT*7.+instanceMatrix[3].x*.9)*.75;',
    );
  });
  state.birds = new T.InstancedMesh(bg, bm, 14);
  state.birds.frustumCulled = false;
  scene.add(state.birds);
}

// người chơi: dựng lại mỗi khi đổi đồ
state.look = DEF;
try {
  state.look = fix(save.get('look', {}));
} catch {
  state.look = fix({});
}
state.gs = null;
let busy = false;
let dirty = false;
export const sty = (o) => ({
  run: o.run,
  walk: o.walk,
  step: ((o.step * o.h) / 170) * gaitK(o, 'step'),
  arm: o.arm * gaitK(o, 'arm'),
  knee: o.knee * gaitK(o, 'knee'),
  lean: o.lean + gaitK(o, 'lean'),
});
let dp = null;
export const dressMe = () => {
  if (busy) {
    dirty = true;
    return dp;
  }
  busy = true;
  return (dp = dress1());
};
async function dress1() {
  try {
    do {
      dirty = false;
      const o = (state.look = fix(state.look)),
        d = await build(o),
        A = new Athlete(d, { bib: state.bib }),
        C = new Athlete(d, { cyclist: true, bib: state.bib }),
        b = makeBike(state.edge.tex, { type: o.bike, color: o.bikec, k: d.top / 1.75 }),
        rg = new T.Group();
      rg.add(b.g, C.group);
      C.root = rg;
      A.group.visible = rg.visible = false;
      const old = [state.me, state.myCyc, state.bikeM];
      scene.add(A.group, rg);
      state.me = A;
      state.myCyc = C;
      state.bikeM = b;
      b.night(state.tod >= 2);
      state.gs = sty(o);
      state.me.style(state.gs);
      if (old[0]) {
        old[0].dispose();
        const r = old[1].root;
        old[1].dispose();
        old[2].dispose();
        r.removeFromParent();
        old[0].data.tex.dispose();
      }
      save.set('look', o);
    } while (dirty);
  } finally {
    busy = false;
  }
}

const cT = 0;
const CAP = [4, 7, 12][state.quality];
let used = 0;
function pick() {
  const c = cam.position,
    l = actors.filter((a) => a.x !== undefined),
    lim = [18, 28, 40][state.quality];
  for (const a of l) {
    a.d2 = Math.hypot(a.x - c.x, a.z - c.z) * ((a.x - c.x) * vw.fx + (a.z - c.z) * vw.fz < -3 ? 2 : 1);
    if (a.full && a.want) a.want = a.d2 < lim + 7;
  }
  l.sort((a, b) => a.d2 - b.d2);
  used = npcR.filter((n) => n.used).length;
  for (const a of l) {
    if (a.d2 > lim) break;
    if (a.full) continue;
    const A = used < CAP && npcR.find((n) => !n.used && n.ty === a.ty);
    if (A) {
      used++;
      A.used = true;
      a.full = A;
      A.style(a.gs);
      a.fk = 0;
      a.want = true;
      const L = ppl.look[a.i];
      A.kitU.top.set(L.top);
      A.kitU.sh.set(L.pants);
      A.kitU.skin.setRGB(0.95, 0.86, 0.79).multiplyScalar(0.88 + (a.i % 5) * 0.035);
      if (A.hat) A.hat.visible = !!a.hat;
    } else {
      const far = l.filter((q) => q.full && q.want && (used >= CAP || q.ty === a.ty)).pop();
      if (far && far.d2 > a.d2 + 5) far.want = false;
    }
  }
}

function social2(n, dt) {
  n.dl = ease(n.dl || 0, n.tg || 0, 1.6, dt);
  n.go = ease(n.go ?? 1, n.hold > U.t.value ? 0 : 1, 3, dt);
  n.s += n.v * n.go * dt;
}

export function others(dt) {
  social(dt);
  birdsGround(dt);
  if ((pickT += dt) > 0.4) {
    pickT = 0;
    pick();
  }
  for (const n of npcB) {
    const L = paths[0].pts;
    social2(n, dt);
    const p = samp(L, n.s, true),
      q = samp(L, n.s + 3, true),
      l = Math.hypot(p.dx, p.dz) || 1,
      off = 0.5 + n.dl,
      x = p.x + (p.dz / l) * off,
      z = p.z - (p.dx / l) * off,
      h = Math.atan2(p.dx, p.dz);
    n.h = h;
    const far = Math.hypot(x - cam.position.x, z - cam.position.z) > [30, 45, 60][state.quality];
    n.gr.visible = !far;
    n.gr.position.set(x, 0.055, z);
    if (!n.gr.visible) continue;
    let e = Math.atan2(q.dx, q.dz) - h;
    e = Math.atan2(Math.sin(e), Math.cos(e));
    n.gr.position.set(x, 0.055, z);
    n.gr.rotation.set(0, h, -Math.max(-0.22, Math.min(0.22, e * 1.2)), 'YXZ');
    n.a += dt * 8.4 * n.go;
    n.d += n.v * n.go * dt;
    n.A.ride(n.bk, n.a);
    n.bk.set(n.a, n.d);
  }
  const o = o3,
    t = U.t.value;
  for (let i = 0; i < 14; i++) {
    const a = t * 0.11 + i * 0.13 + (i % 3) * 0.05,
      r = 42 + ((i * 7) % 23);
    o.position.set(
      plaza.c[0] + Math.cos(a) * r,
      21 + (i % 5) * 1.4 + Math.sin(t * 0.7 + i) * 0.8,
      plaza.c[1] + Math.sin(a) * r,
    );
    o.rotation.set(0, -a, 0);
    o.scale.setScalar(0.8);
    o.updateMatrix();
    state.birds.setMatrixAt(i, o.matrix);
  }
  state.birds.instanceMatrix.needsUpdate = true;
}

import * as T from 'three';
import { M } from '../maps/index.js';
import * as X from '../world/tex.js';
import * as G from '../world/geo.js';
import { People } from './people.js';
import * as K from '../world/things.js';
import { state } from '../state.js';
import { KIOSKS } from '../shop/kiosks.js';
import { rnd, seed, PI, scene } from '../world/core.js';
import { paths, roads, lake, plaza, fountain, axN, nearL, hard, solids } from '../world/solids.js';
import { mat } from '../world/materials.js';
import { culled } from '../world/plants.js';
import { benches } from '../world/furniture.js';
import { gymC, kidC } from '../world/ambience.js';
import { athletes } from '../character/athletes.js';

const DGS = { run: 'end', walk: 'norm', step: 1, arm: 1, knee: 1, lean: 0 };
export let ppl;
export const actors = [];
const taiN = [];
state.edge = undefined;
state.me = undefined;
state.myCyc = undefined;
state.bikeM = undefined;
state.bib = undefined;
export let npcR = [];
export let npcB = [];
state.birds = undefined;
const NP = state.quality ? 30 : 16;
const EX = [16, 18, 20][state.quality];
export let traffic = [];
export const carL = [];
export function crowd() {
  const fab = X.pbr(
    128,
    (u, v) => [0, 0, 0, X.fbm(u, v, 5, 3) * 1.4 + 0.12 * Math.sin(u * 400) * Math.sin(v * 400), 1],
    3,
  ).normalMap;
  ppl = new People(scene, NP + 1 + 14 + EX + KIOSKS.length, fab);
  seed(61);
  const skin = ['#d9a57e', '#cc946b', '#e3b693', '#c08860'],
    tops = [
      '#d8dde0',
      '#1f4e8c',
      '#b8322a',
      '#e8b62c',
      '#1c1f23',
      '#2e7d5b',
      '#d977a0',
      '#5c6b7a',
      '#f1efe8',
      '#e2632b',
    ],
    pan = ['#22252b', '#2c3a55', '#4d4a44', '#15171a', '#6d6357'];
  const pk = (a) => a[Math.floor(rnd() * a.length)];
  ppl.dress(0, {
    skin: '#d2a07a',
    top: '#0f62ad',
    pants: '#16181c',
    short: true,
    helmet: '#f3f4f5',
    glove: '#1b1c1f',
    shoe: '#e94f2e',
    long: false,
  });
  for (let i = 1; i <= NP; i++) {
    const f = rnd() > 0.5,
      r = i % 5;
    ppl.dress(i, {
      skin: pk(skin),
      top: pk(tops),
      pants: pk(pan),
      short: i % 5 < 3,
      long: false,
      bun: f && i % 6 > 3,
      w: f ? 0.9 : 1 + rnd() * 0.06,
      hair: pk(['#15110f', '#241a14', '#4a4a4a', '#15110f']),
    });
    if (i % 6 === 5 && benches.length) {
      const b = benches[(i * 7) % benches.length];
      actors.push({ i, k: 'sit', b });
    } else if (i % 6 === 4) taiN.push(i);
    else {
      const run = r < 3,
        p = M.bank && i % 9 === 1 ? M.bank.low : i % 4 === 3 ? paths[3] : i % 7 === 2 ? M.ring : paths[0];
      actors.push({
        i,
        k: run ? 'run' : 'walk',
        p,
        s: rnd() * p.pts.length,
        d: rnd() > 0.35 ? 1 : -1,
        v: run ? 2.5 + rnd() * 0.9 : 1.15 + rnd() * 0.3,
        o: p === paths[0] ? (run ? 0.6 + rnd() * 1.5 : 1 + rnd() * 1.2) * (rnd() > 0.5 ? 1 : -1) : (rnd() - 0.5) * 1.4,
        ph: rnd(),
        sc: f ? 0.94 : 1.02,
      });
    }
  }
  let seller;
  {
    let e = NP + 15;
    const add2 = (k, x, z, h, o = {}, d = {}) => {
      const i = e++;
      ppl.dress(i, {
        skin: pk(skin),
        top: pk(tops),
        pants: pk(pan),
        short: false,
        long: false,
        hair: pk(['#15110f', '#241a14', '#4a4a4a']),
        ...d,
      });
      const a = { i, k, bx: x, bz: z, bh: h, x, z, h, sc: 0.94 + rnd() * 0.08, ...o };
      actors.push(a);
      return a;
    };
    seller = (x, z, h, want) => add2('talk', x, z, h, { want, gz: (t) => 0.4 * Math.sin(t * 0.35) });
    // nhóm tập: xếp hàng nhìn về người hướng dẫn
    const sx = -axN[1],
      sz = axN[0],
      c = [plaza.c[0] + axN[0] * 4 + sx * 7, plaza.c[1] + axN[1] * 4 + sz * 7],
      hh = Math.atan2(-sx, -sz);
    gymC[0] = c[0] + sx * 3;
    gymC[1] = c[1] + sz * 3;
    const xt = EX - 12;
    let q = 0;
    const spot2 = () => {
      const r = Math.floor(q / 4),
        k = (q % 4) - 1.5;
      q++;
      return [c[0] - sx * r * 1.8 + axN[0] * k * 1.7, c[1] - sz * r * 1.8 + axN[1] * k * 1.7];
    };
    add2('tai', c[0] + sx * 3, c[1] + sz * 3, hh + PI, { lead: 1 }, { top: '#e2632b', pants: '#15171a' });
    for (const i of taiN) {
      const p = spot2();
      actors.push({ i, k: 'tai', bx: p[0], bz: p[1], bh: hh, x: p[0], z: p[1], h: hh, sc: 1 });
    }
    for (let i = 1; i < xt; i++) {
      const p = spot2();
      add2('tai', p[0], p[1], hh);
    }
    // hai nhóm nói chuyện
    const talk = (x, z, n, r, o) => {
      for (let k = 0; k < n; k++) {
        const a = o + (k / n) * 2 * PI,
          X1 = x + Math.cos(a) * r,
          Z1 = z + Math.sin(a) * r;
        add2('talk', X1, Z1, Math.atan2(-(x - X1), -(z - Z1)), { gz: (t) => 0.32 * Math.sin(t * 0.5 + k * 2) });
      }
    };
    talk(plaza.c[0] - sx * 15 - axN[0] * 3, plaza.c[1] - sz * 15 - axN[1] * 3, 3, 0.62, 0.4);
    if (M.chat) talk(...M.chat, 2, 0.5, 1);
    else {
      const N = G.norms(lake, true),
        i = Math.floor(lake.length * 0.42),
        g = G.inside(lake[i][0] + N[i][0], lake[i][1] + N[i][1], lake) ? -1 : 1;
      talk(lake[i][0] + N[i][0] * g * 1.5, lake[i][1] + N[i][1] * g * 1.5, 2, 0.5, 1);
    }
    // chụp ảnh trước đài phun nước
    {
      const F = M.photo ?? fountain,
        p = [F.c[0] + sx * (F.r + 1.7), F.c[1] + sz * (F.r + 1.7)],
        q2 = [p[0] + sx * 3.1, p[1] + sz * 3.1];
      add2('photo', p[0], p[1], Math.atan2(-sx, -sz));
      add2('photo', q2[0], q2[1], Math.atan2(sx, sz), { shoot: 1 });
    }
    for (let i = 0; i < 5; i++) {
      const q3 = M.playground[i * 2],
        x = kidC[0] + (q3[0] - kidC[0]) * 0.5,
        z = kidC[1] + (q3[1] - kidC[1]) * 0.5;
      add2(
        'kid',
        x,
        z,
        rnd() * 6,
        { tx: x, tz: z, tt: 0, v: 2, ph: rnd() * 6, sc: 0.66 + rnd() * 0.16 }, // 116–143 cm
        { top: pk(['#e8b62c', '#d977a0', '#2e7d5b', '#e2632b', '#3b7dd8']), short: true },
      );
    }
  }
  // người bán hàng ở ki-ốt
  for (const q of KIOSKS)
    seller(q.x + q.fx * 0.25, q.z + q.fz * 0.25, Math.atan2(-q.fx, -q.fz), q.id === 'food' ? 'cf' : 'cm');
  {
    let n = 0;
    const W = ['of', 'cm', 'cf', 'om', 'cf', 'cm'],
      TA = ['of', 'cf', 'om', 'of', 'cf', 'cm'],
      TK = ['cf', 'cm', 'of', 'om', 'cf'],
      SI = ['om', 'cf', 'of', 'cm'];
    const JE = '#41597a';
    let r2 = 0,
      w2 = 0,
      t2 = 0,
      k2 = 0,
      s2 = 0,
      d2 = 0;
    for (const a of actors) {
      a.ty =
        a.want ??
        (a.k === 'run'
          ? r2++ % 2
            ? 'rf'
            : 'rm'
          : a.k === 'walk'
            ? W[w2++ % 6]
            : a.k === 'tai'
              ? TA[t2++ % 6]
              : a.k === 'talk'
                ? TK[k2++ % 5]
                : a.k === 'sit'
                  ? SI[s2++ % 4]
                  : a.k === 'photo'
                    ? a.shoot
                      ? 'cm'
                      : 'cf'
                    : d2++ % 2
                      ? 'kf'
                      : 'km');
      const F = a.ty[1] === 'f' || a.ty === 'of',
        old = a.ty[0] === 'o',
        L = ppl.look[a.i],
        kid = a.ty[0] === 'k';
      a.gs = {
        ...DGS,
        run: ['jog', 'end', 'light', 'short', 'long'][a.i % 5],
        walk: old ? (a.i % 2 ? 'short' : 'easy') : ['norm', 'easy', 'norm', 'brisk', 'long'][a.i % 5],
        arm: 0.85 + ((a.i * 7) % 10) * 0.035,
        step: 0.94 + ((a.i * 3) % 7) * 0.02,
      };
      // người mẫu cao 175 cm; chiều cao thật: nam 170, nữ 158, người già thấp hơn 5 cm, lệch tối đa 7 cm
      a.sc = kid ? a.sc : ((F ? 158 : 170) - (old ? 5 : 0) + (rnd() - 0.5) * 14) / 175;
      if (old && a.k === 'walk') a.v *= 0.82;
      a.hat = a.ty === 'of' && a.k === 'walk' && n++ % 2 === 0;
      const tp = F
        ? pk(['#c23a6b', '#e9e4dc', '#7a4fa0', '#d98a2b', '#2f8f83', '#c94f4f', '#8fb3d9'])
        : old
          ? pk(['#8d97a3', '#d9d4c8', '#5a6f86', '#7c6a58'])
          : pk(tops);
      ppl.dress(a.i, {
        ...L,
        top: tp,
        pants: a.k === 'run' ? pk(['#1a1c22', '#232a44', '#2a2a2a']) : JE,
        short: a.ty === 'rm',
        long: a.ty === 'om',
        hair: old ? '#9b9995' : '#1b1410',
        bun: a.ty === 'rf' || a.ty === 'of',
        w: F ? 0.86 : 1,
      });
    }
  }
  // ô tô + xe máy
  const C = K.carParts(),
    cols = ['#e9eaea', '#15171a', '#8d1717', '#a9afb3', '#23456e', '#e9eaea', '#5a5d60'],
    pm = new T.MeshPhysicalMaterial({ roughness: 0.32, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.04 }),
    gm = new T.MeshPhysicalMaterial({ color: 0x0b0f12, roughness: 0.04, metalness: 0.1, clearcoat: 1 });
  const list = [];
  seed(88);
  const sl = (r, k, s, off, mv) => {
    const N = G.norms(r.pts, false),
      p = r.pts[k];
    return { x: p[0] + N[k][0] * s * off, z: p[1] + N[k][1] * s * off };
  };
  M.traffic.park.forEach(([ri, s]) => {
    const r = roads[ri];
    for (let k = 4; k < r.pts.length - 3; k += 3) {
      if (rnd() > 0.52) continue;
      const o = sl(r, k, s, r.w / 2 - 1.15);
      if (
        roads.some((q, j) => j !== ri && nearL(o.x, o.z, q, q.w / 2 + 5)) ||
        hard(o.x, o.z, 6) ||
        Math.hypot(o.x, o.z) > M.R - 90
      )
        continue;
      const a = r.pts[k - 1],
        b = r.pts[k + 1];
      list.push({ x: o.x, z: o.z, h: Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])) + (s < 0 ? PI : 0) });
      solids.push({ c: [o.x, o.z], r: 1.5 });
    }
  });
  const mvC = state.quality ? 9 : 6;
  for (let i = 0; i < mvC; i++)
    list.push({ mv: 1, r: roads[i % 3 ? 0 : 1 + (i % 2)], s: rnd() * 180, d: i % 2 ? 1 : -1, v: 6 + rnd() * 3 });
  if (M.viaduct)
    for (let i = 0; i < 8; i++)
      list.push({ mv: 1, r: M.viaduct, s: rnd() * 180, d: i % 2 ? 1 : -1, v: 13 + rnd() * 5, y: M.viaduct.y });
  const I = (g, m) => {
      const x = new T.InstancedMesh(g, m, list.length);
      x.castShadow = x.receiveShadow = true;
      x.frustumCulled = false;
      scene.add(x);
      return x;
    },
    cb = I(C.body, pm),
    cr = I(C.roof, pm),
    cg = I(C.glass, gm),
    ct = I(C.trim, mat.props),
    cc = new T.Color();
  list.forEach((l, i) => {
    cc.set(cols[Math.floor(rnd() * cols.length)]);
    cb.setColorAt(i, cc);
    cr.setColorAt(i, cc);
  });
  const S = K.scooter(),
    sc = [];
  for (let i = 0; i < 14; i++) {
    sc.push({
      mv: 1,
      r: roads[[0, 0, 1, 2, 0, 1, 2, 0, 1, 2, 0, 2, 1, 0][i]],
      s: rnd() * 190,
      d: i % 2 ? 1 : -1,
      v: 6 + rnd() * 4,
      p: NP + 1 + i,
    });
    ppl.dress(NP + 1 + i, {
      skin: pk(skin),
      top: pk(tops),
      pants: pk(pan),
      long: true,
      helmet: pk(['#d43a2c', '#f0f0f0', '#2b5fa8', '#222', '#e7a9bd']),
    });
  }
  for (let i = 0; i < 26; i++) {
    const t = i * 0.72,
      { p, a } = M.scooters,
      c = M.id === 'caugiay' ? [-14, 6.2] : [-9.4 * Math.cos(a), -9.4 * Math.sin(a)];
    sc.push({
      x: p[0] + c[0] + t * Math.cos(a) * 0.98,
      z: p[1] + c[1] + t * Math.sin(a) * 0.98,
      h: -a + PI + 0.12 * (rnd() - 0.5),
    });
  }
  const SI = (g, m) => {
      const x = new T.InstancedMesh(g, m, sc.length);
      x.castShadow = x.receiveShadow = true;
      x.frustumCulled = false;
      scene.add(x);
      return x;
    },
    sb = SI(S.body, pm),
    st = SI(S.trim, mat.props);
  sc.forEach((l, i) => {
    cc.set(['#b51d22', '#f1f1ee', '#1c1d20', '#33537a', '#8d9296', '#e9d9b0'][Math.floor(rnd() * 6)]);
    sb.setColorAt(i, cc);
  });
  const LM = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: true }),
    bx = (w, h, x, y, z, c) => G.paint(new T.BoxGeometry(w, h, 0.05).translate(x, y, z), c),
    [bc, bg2] = X.cv(128, 256);
  {
    const q = bg2.createRadialGradient(64, 250, 4, 64, 215, 215);
    q.addColorStop(0, 'rgba(255,255,255,.95)');
    q.addColorStop(0.35, 'rgba(255,255,255,.35)');
    q.addColorStop(1, 'rgba(255,255,255,0)');
    bg2.fillStyle = q;
    bg2.fillRect(0, 0, 128, 256);
    bg2.globalCompositeOperation = 'destination-in';
    const e = bg2.createLinearGradient(0, 0, 128, 0);
    e.addColorStop(0, 'rgba(0,0,0,0)');
    e.addColorStop(0.5, '#000');
    e.addColorStop(1, 'rgba(0,0,0,0)');
    bg2.fillStyle = e;
    bg2.fillRect(0, 0, 128, 256);
  }
  const BM = new T.MeshBasicMaterial({
      map: X.ctex(bc),
      color: 0xfff0cf,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
      blending: T.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    }),
    beam = (w, l, z) => new T.PlaneGeometry(w, l).rotateX(-PI / 2).translate(0, 0.09, z - l / 2);
  const IL = (g, m, n) => {
      const x = new T.InstancedMesh(g, m, n);
      x.frustumCulled = false;
      x.mvo = 1;
      scene.add(x);
      carL.push(x);
      return x;
    },
    WHT = 0xfff6e0,
    RED = 0xff2a1c;
  const cl = IL(
      G.merge([
        bx(0.38, 0.13, -0.62, 0.68, -2.2, WHT),
        bx(0.38, 0.13, 0.62, 0.68, -2.2, WHT),
        bx(0.34, 0.14, -0.66, 0.78, 2.2, RED),
        bx(0.34, 0.14, 0.66, 0.78, 2.2, RED),
      ]),
      LM,
      list.length,
    ),
    cb2 = IL(beam(4.6, 13, -2.2), BM, list.length),
    sl2 = IL(G.merge([bx(0.14, 0.1, 0, 0.98, -0.55, WHT), bx(0.19, 0.08, 0, 0.68, 0.71, RED)]), LM, sc.length),
    sb2 = IL(beam(2.4, 8, -0.7), BM, sc.length);
  const [hc2, hg2] = X.cv(64, 64);
  {
    const q = hg2.createRadialGradient(32, 32, 0, 32, 32, 32);
    q.addColorStop(0, '#fff');
    q.addColorStop(0.1, 'rgba(255,255,255,.5)');
    q.addColorStop(0.3, 'rgba(255,255,255,.12)');
    q.addColorStop(0.6, 'rgba(255,255,255,.03)');
    q.addColorStop(1, 'rgba(255,255,255,0)');
    hg2.fillStyle = q;
    hg2.fillRect(0, 0, 64, 64);
  }
  const HM = new T.MeshBasicMaterial({
      map: X.ctex(hc2),
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
    }),
    hq = (r, x, y, z, c) => G.paint(new T.PlaneGeometry(r, r).translate(x, y, z), c),
    ch2 = IL(
      G.merge([
        hq(1.5, -0.62, 0.7, -2.26, 0xfff0d0),
        hq(1.5, 0.62, 0.7, -2.26, 0xfff0d0),
        hq(0.95, -0.66, 0.78, 2.26, 0xff2010),
        hq(0.95, 0.66, 0.78, 2.26, 0xff2010),
      ]),
      HM,
      list.length,
    ),
    sh2 = IL(G.merge([hq(1.1, 0, 0.98, -0.62, 0xfff0d0), hq(0.6, 0, 0.68, 0.76, 0xff2010)]), HM, sc.length);
  traffic = [
    { list, m: [cb, cr, cg, ct, cl, cb2, ch2], lane: (q) => q.r.w / 4 + 0.4 },
    { list: sc, m: [sb, st, sl2, sb2, sh2], lane: (q) => q.r.w / 2 - 2.6 },
  ];
  for (const T0 of traffic) for (const m of T0.m) culled(m, [80, 120, 400][state.quality]);
  athletes();
}

export const PV = [50, 75, 220][state.quality];

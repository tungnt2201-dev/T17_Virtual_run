import { M } from '../maps/index.js';
import { stand, wave, gait, sit, scoot } from './people.js';
import { Athlete } from '../character/athlete.js';
import { state } from '../state.js';
import { emit } from '../game/events.js';
import { PI, U } from '../world/core.js';
import { groundY } from '../world/solids.js';
import { setVw, seen, pack } from '../world/plants.js';
import { ppl, actors, npcB, traffic, PV } from './crowd.js';
import { kidC, snd } from '../world/ambience.js';
import { o3, samp, wrap, ease } from '../game/util.js';
import { flock } from './birds.js';
import { pos, blocked } from '../game/player.js';

state.shake = 0;
state.surf = 0;
state.surfT = 0;
state.jog = 0;
function exArms(u) {
  const a = 0.12 + 2.55 * u,
    o = [Math.sin(a) * 0.5, -Math.cos(a) * 0.5, 0.05];
  return {
    w: 1,
    o,
    a: [Math.sin(a + 0.1), -Math.cos(a + 0.1), 0.08],
    p: [Math.cos(a) * -1, -Math.sin(a), 0.2],
    e: [0.2, -0.3, -1],
    c: 0.12,
  };
}

export function animate(dt, first) {
  const t = U.t.value;
  setVw();
  for (const T0 of traffic) {
    T0.list.forEach((l, i) => {
      if (!l.mv && !first) return;
      if (l.mv) {
        const n = l.r.pts.length;
        l.s += (l.d * l.v * dt) / 2;
        if (l.s > n - 2) l.s = 1;
        if (l.s < 1) l.s = n - 2;
        const p = samp(l.r.pts, l.s),
          L = Math.hypot(p.dx, p.dz) || 1,
          o = T0.lane(l);
        l.x = p.x - (p.dz / L) * o * l.d;
        l.z = p.z + (p.dx / L) * o * l.d;
        l.h = Math.atan2(-p.dx * l.d, -p.dz * l.d);
      }
      o3.position.set(l.x, l.y ?? 0.02, l.z);
      o3.rotation.set(0, l.h, 0);
      o3.scale.setScalar(1);
      o3.updateMatrix();
      for (const m of T0.m)
        if (m.mvo && !l.mv) {
          m.src.fill(0, i * 16, i * 16 + 16);
          m.src[i * 16 + 12] = 9e5;
        } else o3.matrix.toArray(m.src, i * 16);
      if (l.p) {
        if (first || seen(l.x, l.z, PV)) ppl.put(l.p, o3.matrix, scoot());
        else ppl.hide(l.p);
      }
    });
    for (const m of T0.m) pack(m);
  }
  const bt = snd.beat() ?? (t * 112) / 60;
  for (const a of actors) {
    const px = a.x,
      pz = a.z;
    let P = null,
      vs = 0,
      ex = {};
    a.look = ease(
      a.look || 0,
      a.lookT > t
        ? Math.max(-1.2, Math.min(1.2, wrap(Math.atan2(-(pos.x - a.x), -(pos.z - a.z)) - a.h)))
        : (a.gz?.(t) ?? 0),
      6,
      dt,
    );
    a.wv = ease(a.wv || 0, a.waveT > t ? 1 : 0, 7, dt);
    const nod = a.nodT > t ? Math.sin((a.nodT - t) * 7) ** 2 : 0;
    ex.look = a.look;
    ex.nod = nod;
    if (a.ty && a.ty[0] === 'o') ex.lean = 0.16;
    if (a.k === 'run' || a.k === 'walk') {
      a.go = ease(a.go ?? 1, a.stun > t ? 0 : 1, a.stun > t ? 9 : 2.2, dt);
      const v = a.v * a.go;
      a.s += a.d * v * dt;
      if (!a.p.closed && (a.s > a.p.pts.length - 3 || a.s < 2)) {
        a.d *= -1;
        a.s = Math.max(2, Math.min(a.p.pts.length - 3, a.s));
      }
      const o0 = a.dl || 0,
        want = (a.tgT > t ? a.tg : 0) - o0,
        mv = Math.sign(want) * Math.min(Math.abs(want) * 2.6, 1.7) * dt;
      a.dl = o0 + mv;
      const p = samp(a.p.pts, a.s, a.p.closed),
        L = Math.hypot(p.dx, p.dz) || 1,
        nx = -p.dz / L,
        nz = p.dx / L,
        o = a.o + a.dl;
      a.nx = nx;
      a.nz = nz;
      a.x = p.x + nx * o;
      a.z = p.z + nz * o;
      const lv = dt ? mv / dt : 0,
        fv = Math.max(v, 0.9) * a.d;
      const h =
        a.stun > t
          ? Math.atan2(-(pos.x - a.x), -(pos.z - a.z))
          : Math.atan2(-((p.dx / L) * fv + nx * lv), -((p.dz / L) * fv + nz * lv));
      a.h = (a.h ?? h) + wrap(h - (a.h ?? h)) * (1 - Math.exp(-dt * 5));
      vs = Math.hypot(v, Math.min(Math.abs(lv), 1.5)) / a.sc;
      a.f = (a.f ?? a.ph) + (dt * vs) / Math.max(0.2, Athlete.stride(vs, a.gs));
      a.gyy = a.p.yAt ? a.p.yAt(a.x, a.z) : 0.05;
      if (a.fk !== 1) P = vs > 0.5 ? gait(a.f * 2 * PI + 1.7, a.k === 'run') : stand(ex);
    } else if (a.k === 'kid') {
      let dx = a.tx - a.x,
        dz = a.tz - a.z,
        d = Math.hypot(dx, dz);
      if (d < 0.5 || (a.tt -= dt) < 0) {
        const q = M.playground[Math.floor(Math.random() * M.playground.length)],
          k = Math.random() * 0.8;
        a.tx = kidC[0] + (q[0] - kidC[0]) * k;
        a.tz = kidC[1] + (q[1] - kidC[1]) * k;
        a.tt = 6;
        a.v = Math.random() < 0.2 ? 1 : 1.8 + Math.random() * 1.1;
      } else {
        const sl = [kidC[0] + 4, kidC[1] - 6],
          sx = a.x - sl[0],
          sz = a.z - sl[1],
          sd = Math.hypot(sx, sz);
        dx /= d;
        dz /= d;
        if (sd < 3.2) {
          dx += (sx / sd) * 1.4;
          dz += (sz / sd) * 1.4;
        }
        const w = Math.atan2(-dx, -dz);
        a.h += wrap(w - a.h) * (1 - Math.exp(-dt * 4));
        if (!(a.stun > t)) {
          a.x -= Math.sin(a.h) * a.v * dt;
          a.z -= Math.cos(a.h) * a.v * dt;
        }
      }
      a.ph += dt * a.v * 5.2;
      a.gyy = 0.06;
      vs = a.stun > t ? 0 : a.v / a.sc;
      a.f = (a.f || 0) + (dt * vs) / Math.max(0.2, Athlete.stride(vs, a.gs));
      if (a.fk !== 1) P = a.stun > t ? stand(ex) : gait(a.ph, true);
    } else if (a.k === 'sit') {
      a.x = a.b[0];
      a.z = a.b[1];
      a.h = a.b[2];
      a.gyy = 0;
      if (a.fk !== 1) {
        P = sit(t + a.i);
        if (a.lookT > t || Math.abs(a.look) > 0.1) P.turn = a.look;
      }
    } else {
      // đứng tại chỗ: nói chuyện, chụp ảnh, tập thể dục; né sang bên rồi trở lại
      const ax = a.tgT > t ? a.ax : 0,
        az = a.tgT > t ? a.az : 0;
      a.ox ??= 0;
      a.oz ??= 0;
      const dx = ax - a.ox,
        dz = az - a.oz,
        d = Math.hypot(dx, dz),
        st = Math.min(d, 1.35 * dt);
      if (d > 0.01) {
        a.ox += (dx / d) * st;
        a.oz += (dz / d) * st;
      }
      vs = d > 0.03 && dt ? 1.2 : 0;
      a.f = (a.f || 0) + (dt * vs) / 1.3;
      a.x = a.bx + a.ox;
      a.z = a.bz + a.oz;
      a.h = a.bh;
      a.gyy = groundY(a.x, a.z);
      if (a.k === 'tai') {
        const u = (1 - Math.cos((bt * PI) / 2)) / 2,
          sw = Math.sin((bt * PI) / 8),
          q = (a.go = ease(a.go ?? 1, a.tgT > t ? 0 : 1, 4, dt));
        ex.drop = 0.075 * Math.sin((bt * PI) / 2) ** 2 * q;
        ex.side = 0.05 * sw * q;
        ex.tilt = 0.16 * sw * q;
        if (a.fk !== 1) {
          P = stand({ ...ex, raise: (0.12 + 2.55 * u) * q + 0.1 });
        }
        const X = exArms(u);
        X.w = q;
        ex.l = ex.r = X;
      } else if (a.k === 'photo') {
        if (a.shoot) {
          const X = {
            w: 1,
            o: [-0.09, 0.05, 0.36],
            a: [-0.12, 0.9, 0.35],
            p: [-0.35, 0, -1],
            e: [0.5, -0.9, 0.1],
            c: 0.55,
          };
          ex.r = X;
          ex.l = { ...X, o: [-0.13, 0.03, 0.34] };
          if (a.fk !== 1) P = stand({ ...ex, fwd: 1 });
        } else {
          ex.r = { w: 1, o: [0.08, 0.14, 0.24], a: [0.05, 1, 0.05], p: [0, 0, 1], e: [0.7, -0.8, 0], c: 0.35 };
          ex.tilt = 0.08 * Math.sin(t * 0.7);
          if (a.fk !== 1) P = wave(stand(ex), 1, 0);
        }
      } else {
        const w = Math.max(0, Math.sin(t * 0.55 + a.i * 2.1));
        ex[a.i % 2 ? 'r' : 'l'] = {
          w: Math.min(1, w * 1.6),
          o: [0.02, -0.27 + 0.05 * Math.sin(t * 3.1 + a.i), 0.3 + 0.03 * Math.sin(t * 2.3)],
          a: [-0.2, 0.25 + 0.2 * Math.sin(t * 3.1 + a.i), 1],
          p: [-0.4, 0.9, 0],
          e: [0.3, -1, -0.4],
          c: 0.3,
        };
        ex.nod = Math.max(nod, Math.sin(t * 0.9 + a.i) > 0.82 ? Math.sin(t * 6) ** 2 * 0.5 : 0);
        ex.side = 0.02 * Math.sin(t * 0.4 + a.i);
        if (a.fk !== 1) P = stand(ex);
      }
    }
    if (a.wv > 0.01) {
      ex.r = {
        w: a.wv,
        o: [0.17, 0.27, 0.13],
        a: [0.3 * Math.sin(t * 11), 1, 0.05],
        p: [0, 0, 1],
        e: [0.8, -0.6, 0],
        c: 0.05,
      };
      if (P && a.k !== 'sit' && a.k !== 'kid') wave(P, a.wv, t);
    }
    if (P && (a.k === 'run' || a.k === 'walk')) P.turn = a.look;
    a.vx = dt && px !== undefined ? (a.x - px) / dt : 0;
    a.vz = dt && px !== undefined ? (a.z - pz) / dt : 0;
    if (Math.hypot(a.vx, a.vz) > 6) a.vx = a.vz = 0;
    o3.position.set(a.x, a.gyy, a.z);
    o3.rotation.set(0, a.h, 0);
    o3.scale.setScalar(a.sc ?? 1);
    o3.updateMatrix();
    if (a.full) {
      const A = a.full;
      a.fk = Math.max(0, Math.min(1, a.fk + (a.want ? dt : -dt) / 0.45));
      if (a.fk === 0 && !a.want) {
        A.group.visible = false;
        A.used = false;
        a.full = null;
      } else {
        A.group.visible = true;
        A.setFade(a.fk);
        A.phone.visible = !!a.shoot && a.fk > 0.5;
        A.group.position.copy(o3.position);
        A.group.rotation.y = a.h + PI;
        A.group.scale.setScalar(a.sc ?? 1);
        if (a.k === 'sit') A.sit(1, t + a.i, 0, ex);
        else {
          A.move(a.f || 0, vs, t + a.i, ex);
          const st = Math.floor((a.f || 0) * 2);
          if (st !== a.st) {
            a.st = st;
            const d = Math.hypot(a.x - pos.x, a.z - pos.z);
            if (d < 14 && vs > 0.5)
              snd.shot('step0', a.k === 'run' ? 0.5 : 0.25, 0.9 + Math.random() * 0.2, [a.x, 0, a.z], 2);
          }
        }
      }
    }
    if (P && seen(a.x, a.z, PV)) ppl.put(a.i, o3.matrix, P);
    else ppl.hide(a.i);
  }
}

// phản ứng, tính 10 lần mỗi giây
let socT = 0;
let cheer = 6;
state.sayT = 0;
const dodge = (a, x, z, amt, sec) => {
  const t = U.t.value;
  if (a.nx !== undefined) {
    let g = Math.sign(x * a.nx + z * a.nz) || 1;
    const o = a.o + g * amt;
    if (blocked(a.x + a.nx * g * amt, a.z + a.nz * g * amt)) g = -g;
    a.tg = g * amt;
  } else {
    const L = Math.hypot(x, z) || 1;
    a.ax = (x / L) * amt;
    a.az = (z / L) * amt;
  }
  a.tgT = t + sec;
};
export function say(a, list, gain) {
  if (state.sayT > 0 || (!snd.ready && !window.APP)) return;
  const n = list[Math.floor(Math.random() * list.length)];
  snd.shot(n, gain ?? 1.15, 0.93 + ((((a.i ?? 3) * 37) % 10) / 10) * 0.17, [a.x, 1.6, a.z], 4);
  state.sayT = 2;
  if (window.APP) APP.said = [...(APP.said || []), n];
}

export function social(dt) {
  state.sayT -= dt;
  if ((socT += dt) < 0.1) return;
  socT = 0;
  const t = U.t.value,
    v = Math.abs(state.speed),
    sg = state.speed < 0 ? -1 : 1,
    fx = -Math.sin(state.heading) * sg,
    fz = -Math.cos(state.heading) * sg,
    vx = fx * v,
    vz = fz * v,
    B = state.mode === 'bike';
  const near = [];
  for (const a of actors) {
    if (a.x === undefined) continue;
    const rx = a.x - pos.x,
      rz = a.z - pos.z,
      d = Math.hypot(rx, rz);
    if (d < 45) near.push(a);
    if (d > 22 || state.rest) continue;
    const wx = a.vx - vx,
      wz = a.vz - vz,
      w2 = wx * wx + wz * wz,
      ts = w2 > 0.2 ? -(rx * wx + rz * wz) / w2 : 99,
      mx = rx + wx * ts,
      mz = rz + wz * ts,
      miss = Math.hypot(mx, mz),
      f = rx * fx + rz * fz,
      l = rx * -fz + rz * fx,
      opp = a.vx * fx + a.vz * fz < -0.5;
    if (v > 1 && ts > 0 && ts < 2.6 && miss < (B ? 1.15 : 1) && f > 0) {
      if (a.k !== 'sit') {
        if (!(a.tgT > t + 0.3)) {
          const s = Math.abs(l) > 0.08 ? Math.sign(l) : a.i % 2 ? 1 : -1;
          dodge(a, -fz * s, fx * s, 1.25, 2);
        }
      }
      a.lookT = t + 1.8;
      if (ts < 1.9 && !(a.mu > t)) {
        a.mu = t + 9;
        say(a, ['m_can', 'f_can', 'f_tu', 'm_dung']);
      }
    } else if (opp && f > 1 && f < 9 && Math.abs(l) < 4.5 && v > 1.2 && a.k !== 'kid' && !(a.gr > t)) {
      a.gr = t + 40;
      a.lookT = t + 2.4;
      if (a.k === 'run' || Math.random() < 0.35) a.waveT = t + 1.5;
      else a.nodT = t + 1.35;
      if (a.k === 'run' && cheer < t) {
        cheer = t + 20;
        say(a, B ? ['m_co', 'f_co'] : ['m_co', 'm_nhanh', 'f_co']);
      }
    } else if (d < 3.2 && !(a.gr > t) && (a.k === 'sit' || a.k === 'talk')) {
      a.gr = t + 25;
      a.lookT = t + 2;
      a.nodT = t + 1.2;
    }
  }
  // người tránh người
  const mov = near.filter((a) => a.nx !== undefined);
  for (const a of mov) {
    if (a.tgT > t) continue;
    for (const b of near) {
      if (a === b || b.k === 'kid') continue;
      const rx = b.x - a.x,
        rz = b.z - a.z;
      if (rx * rx + rz * rz > 60) continue;
      const wx = b.vx - a.vx,
        wz = b.vz - a.vz,
        w2 = wx * wx + wz * wz,
        ts = w2 > 0.05 ? -(rx * wx + rz * wz) / w2 : 99;
      if (ts < 0 || ts > 3) continue;
      const mx = rx + wx * ts,
        mz = rz + wz * ts;
      if (mx * mx + mz * mz > 0.7) continue;
      const av = Math.hypot(a.vx, a.vz) || 1,
        ux = a.vx / av,
        uz = a.vz / av;
      if (rx * ux + rz * uz < 0) continue;
      const same = ux * b.vx + uz * b.vz > 0.3,
        l = rx * -uz + rz * ux,
        s = Math.abs(l) > 0.15 ? -Math.sign(l) : same ? -1 : 1;
      dodge(a, -uz * s, ux * s, same ? 1.1 : 0.65, 2.2);
      break;
    }
  }
  // xe đạp khác tránh người
  for (const n of npcB) {
    const p = n.gr.position,
      h = n.h ?? 0,
      ux = Math.sin(h),
      uz = Math.cos(h);
    let tg = 0;
    for (const b of [...near, { x: pos.x, z: pos.z, me: 1 }]) {
      const rx = b.x - p.x,
        rz = b.z - p.z,
        f = rx * ux + rz * uz,
        l = rx * uz - rz * ux;
      if (f < -1 || f > 11 || Math.abs(l - 0) > 1.15) continue;
      tg = l > 0 ? -1.5 : 1.5;
      if (b.me && f > 0 && !(n.mu > t)) {
        n.mu = t + 15;
        say({ x: p.x, z: p.z, i: 3 }, ['m_nho']);
      }
      break;
    }
    n.tg = tg;
  }
}

// bấm chuông: người phía trước dạt sang bên
export function ring() {
  const t = U.t.value,
    fx = -Math.sin(state.heading),
    fz = -Math.cos(state.heading);
  let first = true;
  for (const a of actors) {
    if (a.x === undefined) continue;
    const rx = a.x - pos.x,
      rz = a.z - pos.z,
      f = rx * fx + rz * fz,
      l = rx * -fz + rz * fx;
    if (f < 0 || f > 17 || Math.abs(l) > 2.6) continue;
    a.lookT = t + 1.6;
    if (a.k !== 'sit' && a.k !== 'kid') {
      const s = Math.abs(l) > 0.08 ? Math.sign(l) : 1;
      dodge(a, -fz * s, fx * s, 1.4, 3.2);
    }
    if (first || Math.random() < 0.35) a.waveT = t + 1.7;
    // mỗi người chỉ tính một lời chào trong 20 giây
    if (first && !(a.metT > t)) {
      a.metT = t + 20;
      emit('greet');
    }
    first = false;
  }
  for (const b of flock) if (Math.hypot(b.x - pos.x, b.z - pos.z) < 9) b.scare = 1;
}

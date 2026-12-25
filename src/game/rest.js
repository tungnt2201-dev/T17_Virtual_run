import { Athlete } from '../character/athlete.js';
import { state } from '../state.js';
import { emit } from './events.js';
import { PI, U } from '../world/core.js';
import { groundY } from '../world/solids.js';
import { FN } from '../world/plants.js';
import { benches } from '../world/furniture.js';
import { actors } from '../npc/crowd.js';
import { snd } from '../world/ambience.js';
import { o3, wrap, ease } from './util.js';
import { pos, keys } from './player.js';
import { FLY } from './camera.js';
import { ui } from '../ui/menu.js';
import { BUS } from '../world/landmarks.js';
import { nearKiosk } from '../shop/kiosks.js';

state.rest = null;
export let spot = null;
state.useT = 0;
export const taps = [];
export function findSpot() {
  spot = null;
  if (state.rest) return;
  if (state.mode === 'run' && FN.length) {
    let b = 1.15;
    for (const q of FN) {
      const d = Math.hypot(q.x - pos.x, q.z - pos.z);
      if (d < b) {
        b = d;
        spot = { k: 'climb', q };
      }
    }
    if (spot) return;
  }
  if (Math.abs(state.speed) > 2.2) return;
  const k = nearKiosk(pos.x, pos.z);
  if (k) return void (spot = { k: 'shop', q: k });
  if (Math.hypot(BUS.x + BUS.fx - pos.x, BUS.z + BUS.fz - pos.z) < 2.4) return void (spot = { k: 'bus', q: BUS });
  let b = 2.7;
  for (const q of taps) {
    const d = Math.hypot(q[0] - pos.x, q[1] - pos.z);
    if (d < b) {
      b = d;
      spot = { k: 'drink', q };
    }
  }
  for (const q of benches) {
    if (actors.some((a) => a.b === q)) continue;
    const d = Math.hypot(q[0] - pos.x, q[1] - pos.z);
    if (d < b) {
      b = d;
      spot = { k: 'sit', q };
    }
  }
}

export function useSpot() {
  if (state.rest) {
    if (state.rest.k === 'sit' && state.rest.p === 'stay') {
      state.rest.p = 'up';
      state.rest.t = 0;
    }
    return;
  }
  if (!spot) return;
  if (spot.k === 'bus') return emit('bus');
  if (spot.k === 'shop') return emit('shop', spot.q.id);
  if (spot.k === 'climb') {
    const q = spot.q,
      sd = (pos.x - q.x) * q.nx + (pos.z - q.z) * q.nz > 0 ? 1 : -1,
      h = Math.atan2(q.nx * sd, q.nz * sd),
      tx = -q.nz,
      tz = q.nx,
      al = Math.max(-0.5, Math.min(0.5, (pos.x - q.x) * tx + (pos.z - q.z) * tz)),
      fxx = q.x + tx * al,
      fzz = q.z + tz * al;
    state.speed = 0;
    state.vS = 0;
    state.auto = 0;
    ui();
    state.rest = {
      k: 'climb',
      p: 'climb',
      t: 0,
      mix: 0,
      e: 0,
      b: { x: fxx, z: fzz, h },
      to: { x: fxx - q.nx * sd * 0.55, z: fzz - q.nz * sd * 0.55, h },
      s: 0,
      q: [fxx, fzz, h],
    };
    emit('climb');
    if (window.APP) APP.climbs = (APP.climbs || 0) + 1;
    return;
  }
  const [x, z, r] = spot.q,
    o = spot.k === 'sit' ? 0.42 : 0.52,
    fx = -Math.sin(r),
    fz = -Math.cos(r);
  state.speed = 0;
  state.vS = 0;
  state.auto = 0;
  ui();
  const to = { x: x + fx * o, z: z + fz * o, h: spot.k === 'sit' ? r : wrap(r + PI) },
    from = { x: pos.x, z: pos.z, h: state.heading };
  state.rest = {
    k: spot.k,
    p: 'go',
    t: 0,
    q: spot.q,
    from,
    to,
    T: Math.max(0.5, Math.hypot(to.x - from.x, to.z - from.z) / 1.15),
    b: { ...from },
    f: 0,
    e: 0,
    mix: 0,
    g: 0,
  };
  state.intro = Math.max(state.intro, FLY);
}

export function resting(dt) {
  const R = state.rest;
  R.t += dt;
  R.mix = ease(R.mix, R.p === 'back' ? 0 : 1, 3, dt);
  if (R.k === 'climb') {
    const n = [0.25, 0.45, 0.75, 1.05, 1.7];
    while (R.s < n.length && R.t > n[R.s]) {
      snd.shot(R.s === 4 ? 'thud' : 'step1', R.s === 4 ? 0.6 : 0.4, 0.8 + Math.random() * 0.3);
      if (R.s === 1) snd.shot('in', 0.6);
      if (R.s === 3) snd.shot('out', 0.7);
      R.s++;
    }
    state.edge.hr = Math.min(175, state.edge.hr + dt * 6);
    state.edge.tick(dt, {
      v: 0,
      mode: state.mode,
      max: 1,
      up: false,
      d: 0,
      x: pos.x,
      z: pos.z,
      h: state.heading,
      sig: 0,
    });
    if (R.t >= 2.05) {
      pos.x = R.to.x;
      pos.z = R.to.z;
      state.heading = R.to.h;
      state.ch = state.heading;
      state.land = 0.8;
      state.rest = null;
    }
    return;
  }
  const walk = (A, B, k) => {
    const dx = B.x - A.x,
      dz = B.z - A.z,
      d = Math.hypot(dx, dz),
      e = k * k * (3 - 2 * k),
      h0 = d > 0.3 ? Math.atan2(-dx, -dz) : A.h;
    R.b.x = A.x + dx * e;
    R.b.z = A.z + dz * e;
    const w = k < 0.72 ? h0 : B.h;
    R.b.h += wrap(w - R.b.h) * (1 - Math.exp(-dt * 8));
    R.v = (d / R.T) * 6 * k * (1 - k);
    R.f += (dt * R.v) / Math.max(0.25, Athlete.stride(R.v));
  };
  if (R.p === 'go') {
    walk(R.from, R.to, Math.min(1, R.t / R.T));
    if (R.t >= R.T + 0.25) {
      R.p = 'down';
      R.t = 0;
      R.v = 0;
      Object.assign(R.b, R.to);
    }
  } else if (R.p === 'down') {
    R.e = Math.min(1, R.t / (R.k === 'sit' ? 1 : 0.7));
    if (R.e >= 1) {
      R.p = 'stay';
      R.t = 0;
      if (R.k === 'drink') R.wt = snd.on && snd.loop('pour', [R.q[0], 0.9, R.q[1]], 2);
      if (R.wt) snd.set(R.wt, 0.8);
    }
  } else if (R.p === 'stay') {
    if (R.k === 'drink') {
      if (R.t > R.g * 0.62 + 0.5 && R.t < 3.6) {
        R.g++;
        snd.shot('gulp', 0.8, 0.92 + Math.random() * 0.16);
      }
      state.edge.hr = ease(state.edge.hr, 70, 0.35, dt);
      if (R.t > 4) {
        R.p = 'up';
        R.t = 0;
        R.wt && R.wt.stop();
        R.wt = null;
        emit('tap');
      }
    } else if (R.t > 6 && !R.paid) {
      R.paid = true;
      emit('sit');
    } else if (keys.up || keys.down || keys.left || keys.right) {
      R.p = 'up';
      R.t = 0;
    }
  } else if (R.p === 'up') {
    R.e = 1 - Math.min(1, R.t / 0.9);
    if (R.e <= 0) {
      if (state.mode === 'run') {
        pos.x = R.to.x;
        pos.z = R.to.z;
        state.heading = R.to.h;
        state.rest = null;
        state.stream.visible = false;
        return;
      }
      R.p = 'back';
      R.t = 0;
      R.from2 = { ...R.b };
    }
  } else {
    walk(R.from2, R.from, Math.min(1, R.t / R.T));
    if (R.t >= R.T + 0.15) {
      state.rest = null;
      state.stream.visible = false;
      return;
    }
  }
  state.stream.visible = R.k === 'drink' && R.p === 'stay';
  if (state.stream.visible) {
    state.stream.position.set(R.q[0], 0, R.q[1]);
    state.stream.rotation.y = R.q[2];
  }
  state.edge.tick(dt, {
    v: 0,
    mode: state.mode,
    max: 1,
    up: false,
    d: 0,
    x: pos.x,
    z: pos.z,
    h: state.heading,
    sig: 0,
    rest: R.k === 'sit' && R.p === 'stay',
  });
}

export function restPose() {
  const R = state.rest;
  if (R.k === 'climb') {
    const g = state.me.group;
    state.myCyc.root.visible = false;
    state.me.group.visible = true;
    g.position.set(R.b.x, groundY(R.b.x, R.b.z) - 0.02, R.b.z);
    g.rotation.set(0, R.b.h + PI, 0);
    state.me.head(true);
    state.me.climb(Math.min(1, R.t / 2.05), 1.36);
    return;
  }
  const A = state.mode === 'bike' ? state.myCyc : state.me,
    g = A.group,
    gy = groundY(R.b.x, R.b.z),
    t = U.t.value;
  if (state.mode === 'bike') {
    const r = state.myCyc.root;
    r.position.copy(pos);
    r.rotation.set(0, state.heading + PI, -0.05, 'YXZ');
    r.updateMatrixWorld();
    state.bikeM.set(state.ph, state.wheel);
    state.bikeM.lamps(0, 0, 0);
    o3.position.set(R.b.x, gy, R.b.z);
    o3.rotation.set(0, R.b.h + PI, 0);
    o3.scale.setScalar(1);
    o3.updateMatrix();
    o3.matrix.premultiply(r.matrixWorld.clone().invert());
    o3.matrix.decompose(g.position, g.quaternion, g.scale);
  } else {
    g.position.set(R.b.x, gy, R.b.z);
    g.rotation.set(0, R.b.h + PI, 0);
  }
  A.head(true);
  const e = R.e * R.e * (3 - 2 * R.e);
  if (R.k === 'sit' && R.p !== 'go' && R.p !== 'back') A.sit(R.e, t, gy, { look: 0.45 * Math.sin(t * 0.35) * e });
  else {
    const X = { w: e, o: [-0.05, -0.24, 0.43], a: [-0.2, -0.1, 1], p: [-0.2, -1, 0], e: [0.5, -0.7, -0.4], c: 0.4 };
    A.move(R.f, R.v || 0, t, R.k === 'drink' ? { lean: 1.05 * e, nod: 0.55 * e, drop: 0.05 * e, r: X } : {});
  }
}

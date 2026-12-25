import * as T from 'three';
import { M } from '../maps/index.js';
import * as G from '../world/geo.js';
import { Athlete } from '../character/athlete.js';
import { state } from '../state.js';
import { save } from '../storage/index.js';
import { motion } from '../input/motion.js';
import { kioskStep } from '../shop/kiosks.js';
import { career, live, topSpeed, frame, EASY, TIME } from './career.js';
import { SENS, holdSteer, smoothSteer, yawRate } from '../input/steer.js';
import { $, PI, NU, U, TOD } from '../world/core.js';
import { paths, lake, axN, axis, solids, bank, onDeck, groundY } from '../world/solids.js';
import { actors } from '../npc/crowd.js';
import { tone } from '../world/ambience.js';
import { ease } from './util.js';
import { bump, collide, jy, vy, air, airK, jSide, airborne, SLOW, terrain, rough } from './physics.js';
import { findSpot, resting, restPose } from './rest.js';
import { FLY } from './camera.js';
import { wd } from '../ui/wardrobe.js';
import { showUse } from '../ui/menu.js';

state.mode = 'bike';
state.view = 0;
state.auto = 0;
state.heading = 0;
state.speed = 0;
export let dist = 0;
export let time = 0;
state.ph = 0;
state.runT = 0;
state.wheel = 0;
state.stopK = 1;
state.vS = 0;
export let pedal = false;
export let lean = 0;
let steer = 0;
state.intro = 1e9;
export let sig = 0;
let sigTurn = 0;
let braking = false;
export let blinkOn = false;
export const pos = new T.Vector3();
export const keys = {};
export function reset() {
  if (state.rest) {
    state.rest.wt && state.rest.wt.stop();
    state.rest = null;
    state.stream.visible = false;
  }
  const p = axis[9];
  pos.set(p[0] - axN[1] * 1.5, 0.055, p[1] + axN[0] * 1.5);
  state.heading = Math.atan2(-axN[0], -axN[1]);
  state.speed = 0;
}

export const blocked = (x, z) =>
  (G.inside(x, z, lakeIn) && !onDeck(x, z, -0.15)) ||
  solids.some((s) =>
    s.c
      ? Math.hypot(x - s.c[0], z - s.c[1]) < s.r + 0.3
      : x > s.bb[0] && z > s.bb[1] && x < s.bb[2] && z < s.bb[3] && G.inside(x, z, s.p),
  ) ||
  Math.hypot(x, z) > M.R;
const lakeIn = M.offset(bank ? bank.water : lake, bank ? 0.5 : 0.75);
let avo = 0;
state.pace = 0;
const MAXV = () => (state.mode === 'bike' ? 32 / 3.6 : state.pace ? 6.4 / 3.6 : 14 / 3.6);

// chế độ nút gọn: xi nhan tự bật khi rẽ bằng xe, tự tắt khi đi thẳng
let revT = 0;
state.joyX = 0;
state.pads = 0;
let sgT = 0;
let sgA = false;
function autoSig(dt, B, tn) {
  if (state.pads === 1 || state.auto) return;
  const t = Math.abs(tn) > 0.42 && B && state.speed > 1 ? Math.sign(tn) : 0;
  if (t) {
    sgT = Math.max(0, sgT) + dt;
    if (sgT > 0.35 && sig !== -t) {
      setSig(-t);
      sgA = true;
    }
  } else {
    sgT = Math.max(-0.7, Math.min(0, sgT) - dt);
    if (sgA && sgT <= -0.7) {
      sgA = false;
      if (sig) setSig(0);
    }
  }
}

export function step(dt) {
  U.pl.value.set(pos.x, pos.z);
  if (state.rest) {
    resting(dt);
    braking = false;
    steer = 0;
    lean = 0;
    if ((state.useT += dt) > 0.15) {
      state.useT = 0;
      showUse();
    }
    return;
  }
  terrain(dt);
  airborne(dt);
  if ((state.useT += dt) > 0.15) {
    state.useT = 0;
    findSpot();
    showUse();
  }
  const B = state.mode === 'bike';
  const dir = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
  held = dir && dir === heldDir ? held + dt : 0;
  heldDir = dir;
  let up = keys.up,
    tn = Math.max(-1, Math.min(1, holdSteer(dir, held) - state.joyX)),
    self = false; // đang tự lái theo đường
  const ext = motion.source.external; // tốc độ đến từ cảm biến hoặc file: bỏ qua ga và phanh, tự lái
  const brk = !ext && (keys.brake || (keys.db && state.speed > 0.05)),
    dn = !ext && (keys.down || (keys.db && (state.speed < -0.05 || revT > 0.5)));
  revT = keys.db && !brk ? revT + dt : 0;
  autoSig(dt, B, tn);
  if ((state.auto || ext) && !brk) {
    if (!dn) up = true;
    if (!tn) {
      const P = (state.auto === 2 ? M.ring : paths[0]).pts;
      let b = 1e9,
        k = 0;
      for (let i = 0; i < P.length; i += 2) {
        const d = (P[i][0] - pos.x) ** 2 + (P[i][1] - pos.z) ** 2;
        if (d < b) {
          b = d;
          k = i;
        }
      }
      let av = 0;
      for (const a of actors) {
        if (a.x === undefined) continue;
        const rx = a.x - pos.x,
          rz = a.z - pos.z,
          f = -rx * Math.sin(state.heading) - rz * Math.cos(state.heading),
          l = rx * Math.cos(state.heading) - rz * Math.sin(state.heading);
        if (f > 0.2 && f < 7 && Math.abs(l) < 1.1) {
          av = (l > 0 ? -1 : 1) * 1.25;
          break;
        }
      }
      avo = ease(avo, av, 3, dt);
      const w0 = P[(k + (b > 60 ? 2 : 7)) % P.length],
        w = [w0[0] + Math.cos(state.heading) * avo, w0[1] - Math.sin(state.heading) * avo],
        h = Math.atan2(-(w[0] - pos.x), -(w[1] - pos.z));
      let e = h - state.heading;
      e = Math.atan2(Math.sin(e), Math.cos(e));
      tn = Math.max(-1, Math.min(1, e * 2.2));
      self = true;
    }
  }
  const L = live(),
    full = MAXV() * SLOW[state.mode][state.surf],
    max = L && !ext ? topSpeed(full, B) : full,
    // nhập vai: giữ nút là chạy đều, bấm đúp rồi giữ (hoặc kéo tay lên cao) mới chạy nhanh
    cruise =
      state.auto && !keys.up
        ? max * (B ? 0.62 : state.pace ? 0.82 : 0.72)
        : L && !career.fast && !state.pace
          ? max * EASY
          : max;
  const m0 = motion.update(dt, { speed: state.speed, bike: B, max, cruise, up, down: dn, brake: brk });
  if (ext) {
    // mất tín hiệu thì chậm dần rồi dừng
    state.speed = m0.speed === null ? ease(state.speed, 0, 2, dt) : Math.max(0, m0.speed);
    up = state.speed > 0.05;
  } else state.speed = m0.speed;
  braking = !!(brk || dn) && Math.abs(state.speed) > 0.05;
  steer = self ? steer + (tn - steer) * Math.min(1, dt * 6) : smoothSteer(steer, tn, dt);
  const v = Math.abs(state.speed),
    dh =
      steer *
      dt *
      (!self
        ? yawRate(B, v, SENS[state.sens])
        : B
          ? Math.min(1.35, 0.55 + v * 0.3) / (1 + Math.max(0, v - 5) * 0.12)
          : 2.1) *
      (v > 0.2 || !B ? 1 : 0.6) *
      (state.speed < 0 ? -1 : 1);
  state.heading += dh;
  if (sig) {
    sigTurn += dh * sig * -1;
    if (sigTurn > 0.75 && Math.abs(steer) < 0.15) setSig(0);
  }
  const nx = pos.x - Math.sin(state.heading) * state.speed * dt,
    nz = pos.z - Math.cos(state.heading) * state.speed * dt;
  let m = v * dt;
  if (!blocked(nx, nz)) {
    pos.x = nx;
    pos.z = nz;
  } else if (!blocked(nx, pos.z)) {
    pos.x = nx;
    m *= 0.5;
  } else if (!blocked(pos.x, nz)) {
    pos.z = nz;
    m *= 0.5;
  } else {
    if (Math.abs(state.speed) > 1.5 && !(state.hitT > U.t.value)) {
      state.hitT = U.t.value + 0.7;
      bump(v);
    }
    state.speed *= 0.3;
    m = 0;
  }
  collide(dt);
  pos.y += (groundY(pos.x, pos.z) + 0.005 - pos.y) * Math.min(1, dt * 12);
  dist += m;
  const k = L && !ext ? TIME : 1;
  kioskStep(dt, pos);
  if (L) frame(dt, m, v, ext ? topSpeed(full, B) : max, B, !B && !!state.pace, k);
  state.wheel += state.speed * dt;
  time += v > 0.3 ? dt : 0;
  lean += ((B ? steer * v * 0.04 : 0) - lean) * Math.min(1, dt * 5);
  state.stopK += ((v < 0.35 && !up ? 1 : 0) - state.stopK) * Math.min(1, dt * 5);
  pedal = B && up && state.speed > 0.05;
  if (B) {
    if (up && state.speed > 0.05) state.ph += dt * Math.min(9.6, 3.4 + state.speed * 0.85);
    else if (state.speed > 0.1) {
      const t = Math.round((state.ph - Math.PI / 2) / Math.PI) * Math.PI + Math.PI / 2;
      state.ph += (t - state.ph) * Math.min(1, dt * 4);
    }
  } else {
    state.vS += (v - state.vS) * Math.min(1, dt * 7);
    if (v > 0.02) state.runT += (dt * state.speed) / Athlete.stride(state.vS, state.gs);
  }
  state.edge.tick(dt, { k, v, mode: state.mode, max, up, d: m, x: pos.x, z: pos.z, h: state.heading, sig });
}

export function setSig(v) {
  sig = v;
  sigTurn = 0;
  blinkT = 0;
  blinkOn = false;
  for (const [id, k] of [
    ['sigL', -1],
    ['sigR', 1],
  ])
    $(id).setAttribute('aria-pressed', sig === k);
}

let blinkT = 0;
export function blink(dt) {
  const was = blinkOn;
  blinkOn = !!sig && blinkT % 0.7 < 0.38;
  blinkT += dt;
  if (blinkOn !== was && sig) tone(blinkOn ? 1500 : 1100, 0.05, 0.05);
  $('aL').classList.toggle('on', blinkOn && sig < 0);
  $('aR').classList.toggle('on', blinkOn && sig > 0);
}

export function rider(dt) {
  state.me.life(U.t.value);
  state.myCyc.life(U.t.value);
  {
    const n = TOD[state.tod].nt || 0,
      sh = Math.sin(state.heading),
      chh = Math.cos(state.heading),
      q = state.rest ? { x: pos.x, z: pos.z } : pos;
    NU.uHP.value.set(
      q.x - sh * (state.mode === 'bike' ? 0.62 : 0.15),
      state.mode === 'bike' ? 0.95 : 1.25,
      q.z - chh * (state.mode === 'bike' ? 0.62 : 0.15),
    );
    NU.uHD.value.set(-sh, -0.13, -chh).normalize();
    NU.uHB.value = n * (state.mode === 'bike' ? 22 : 9);
  }
  const B = state.mode === 'bike',
    fp = state.view === 1 && state.intro >= FLY && !wd;
  blink(dt);
  state.myCyc.root.visible = B;
  state.me.group.visible = !B;
  if (state.rest) {
    restPose();
    return;
  }
  if (B && state.myCyc.group.position.lengthSq() + Math.abs(state.myCyc.group.quaternion.w - 1) > 0) {
    state.myCyc.group.position.set(0, 0, 0);
    state.myCyc.group.quaternion.identity();
  }
  const wb = state.shake * state.shake * Math.sin(U.t.value * 31);
  if (B) {
    const g = state.myCyc.root;
    g.position.copy(pos);
    g.position.y += rough + jy;
    g.rotation.set(
      air ? -Math.max(-0.22, Math.min(0.3, vy * 0.085)) : 0,
      state.heading + PI,
      -lean - state.stopK * 0.045 * (1 - airK) + wb * 0.09,
      'YXZ',
    );
    state.myCyc.ride(state.bikeM, state.ph, state.stopK * (1 - airK));
    state.myCyc.head(!fp);
    state.bikeM.set(state.ph, state.wheel);
    state.bikeM.lamps(blinkOn && sig < 0, blinkOn && sig > 0, braking);
  } else {
    const g = state.me.group;
    g.position.copy(pos);
    g.position.y += rough + jy;
    g.rotation.set(0, state.heading + PI, -lean, 'YXZ');
    state.me.move(state.runT, state.vS, U.t.value, {
      lean: -state.shake * 0.55 + state.land * 0.35,
      tilt: wb * 0.2,
      air: airK,
      side2: jSide,
      drop: state.land * state.land * 0.17,
    });
    state.me.head(!fp);
  }
}

state.watch = +save.get('watch', 1) % 3;
state.pads = +save.get('pads', 0) % 3;
state.sens = +save.get('sens', 1) % 3;
let held = 0, // đã giữ nút rẽ bao lâu
  heldDir = 0;

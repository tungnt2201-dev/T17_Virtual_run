import { state } from '../state.js';
import { emit } from './events.js';
import { PI, U } from '../world/core.js';
import { actors, npcB } from '../npc/crowd.js';
import { snd, surface } from '../world/ambience.js';
import { ease } from './util.js';
import { say } from '../npc/social.js';
import { spot, useSpot } from './rest.js';
import { pos, blocked } from './player.js';

// va chạm với người, cây, đèn, ghế
export const cells = new Map();
const ck = (x, z) => Math.floor(x / 4) * 4096 + Math.floor(z / 4);
export function obst(x, z, r, h = 9, sh = 0) {
  const c = { x, z, r, h, sh },
    k = ck(x, z);
  (cells.get(k) || cells.set(k, []).get(k)).push(c);
}

export function bump(power, a) {
  const t = U.t.value;
  state.shake = Math.min(1, 0.35 + power * 0.2);
  snd.shot('thud', Math.min(1, 0.4 + power * 0.15), 0.9 + Math.random() * 0.2);
  try {
    navigator.vibrate?.(60);
  } catch {}
  if (a) {
    a.stun = t + 1.3;
    a.lookT = t + 2.4;
    a.mu = t + 6;
    state.sayT = 0;
    say(a, ['m_dung', 'f_tu', 'm_can']);
  }
  if (window.APP) APP.bumps = (APP.bumps || 0) + 1;
}

export function collide(dt) {
  const t = U.t.value,
    B = state.mode === 'bike',
    fx = -Math.sin(state.heading),
    fz = -Math.cos(state.heading),
    sg = Math.sign(state.speed) || 1;
  const pts = B
    ? [
        [0.55, 0.24],
        [0, 0.3],
        [-0.4, 0.22],
      ]
    : [[0, 0.27]];
  const hit = (x, z, r, a) => {
    for (const [o, pr] of pts) {
      const cx = pos.x + fx * o,
        cz = pos.z + fz * o,
        dx = cx - x,
        dz = cz - z,
        d = Math.hypot(dx, dz) || 0.001,
        R = r + pr;
      if (d >= R) continue;
      const nx = dx / d,
        nz = dz / d,
        ox = pos.x + nx * (R - d),
        oz = pos.z + nz * (R - d);
      if (!blocked(ox, oz)) {
        pos.x = ox;
        pos.z = oz;
      }
      const c = -(fx * nx + fz * nz) * sg,
        ap = Math.abs(state.speed) * c - (a ? (a.vx || 0) * -nx + (a.vz || 0) * -nz : 0) * -1 * 0;
      if (c > 0.05) {
        if (Math.abs(state.speed) * c > 1 && !((a ? a.bT : state.hitT) > t)) {
          a ? (a.bT = t + 2) : (state.hitT = t + 0.7);
          bump(Math.abs(state.speed) * c, a);
          state.speed *= 0.15;
        } else state.speed *= Math.max(0, 1 - c * c * Math.min(1, dt * 18));
      }
      return true;
    }
  };
  if (jy < 1.2)
    for (const a of actors) {
      if (a.x === undefined || Math.abs(a.x - pos.x) > 2.2 || Math.abs(a.z - pos.z) > 2.2) continue;
      hit(a.x, a.z, a.k === 'kid' ? 0.18 : a.k === 'sit' ? 0.1 : 0.22, a);
    }
  for (const n of npcB) {
    const p = n.gr.position;
    if (Math.hypot(p.x - pos.x, p.z - pos.z) < 2.5) {
      n.x = p.x;
      n.z = p.z;
      if (hit(p.x, p.z, 0.32, n)) n.hold = t + 1.2;
    }
  }
  const X = Math.floor(pos.x / 4),
    Z = Math.floor(pos.z / 4);
  for (let i = -1; i < 2; i++)
    for (let j = -1; j < 2; j++) {
      const L = cells.get((X + i) * 4096 + Z + j);
      if (L)
        for (const c of L) {
          if (c.h < jy + 0.38 || (air && c.sh && c.h < 1.15)) continue;
          hit(c.x, c.z, c.r);
        }
    }
}

state.hitT = 0;
export let jy = 0;
export let vy = 0;
export let air = false;
state.land = 0;
export let airK = 0;
export let jSide = 1;
const lowAt = (x, z, pad) => {
  const X = Math.floor(x / 4),
    Z = Math.floor(z / 4);
  for (let i = -1; i < 2; i++)
    for (let j = -1; j < 2; j++) {
      const L = cells.get((X + i) * 4096 + Z + j);
      if (L) for (const c of L) if (c.sh && c.h < 1.15 && Math.hypot(c.x - x, c.z - z) < c.r + pad) return c;
    }
  return null;
};
export function jump(p) {
  if (air || state.rest) return;
  if (!p && state.mode === 'run' && spot && spot.k === 'climb') {
    useSpot();
    return;
  }
  air = true;
  vy = p || (state.mode === 'bike' ? 2.7 : 3.25);
  jSide = -jSide;
  snd.shot('out', 0.5, 1.25);
  snd.shot('step' + state.surf, 0.6, 1.15);
  emit('jump');
  if (window.APP) APP.jumps = (APP.jumps || 0) + 1;
}

export function airborne(dt) {
  airK = ease(airK, air ? 1 : 0, air ? 14 : 11, dt);
  state.land = Math.max(0, state.land - dt * 3.4);
  const v = Math.abs(state.speed);
  if (!air) {
    // thấy bụi thấp ngay trước mặt thì tự nhảy qua
    if (state.speed > 1) {
      const fx = -Math.sin(state.heading),
        fz = -Math.cos(state.heading),
        r = state.mode === 'bike' ? 0.75 : 0.3,
        d = r + v * 0.17;
      const c =
        lowAt(pos.x + fx * d, pos.z + fz * d, 0.28) || lowAt(pos.x + fx * (d - 0.25), pos.z + fz * (d - 0.25), 0.2);
      if (c && (c.x - pos.x) * fx + (c.z - pos.z) * fz > 0) {
        state.speed = Math.max(state.speed, 2.4);
        jump(Math.sqrt(19.6 * Math.max(0.32, c.h - (state.mode === 'bike' ? 0.12 : 0.2))));
      }
    }
    return;
  }
  jy += vy * dt;
  vy -= 9.81 * dt;
  if (jy <= 0 && vy < 0) {
    jy = 0;
    const c = lowAt(pos.x, pos.z, 0.12);
    if (c) {
      state.speed = Math.max(state.speed, 2);
      vy = Math.sqrt(19.6 * Math.max(0.3, c.h - 0.25));
      snd.shot('step2', 0.7);
      return;
    }
    air = false;
    state.land = Math.min(1, 0.35 + Math.abs(vy) * 0.17);
    snd.shot('step' + state.surf, 0.95, 0.82);
    snd.shot('thud', state.mode === 'bike' ? 0.45 : 0.2, 1.3);
    if (state.mode === 'bike') state.jog = 1;
  }
}

// mặt đường đổi: cỏ và gạch làm chậm, rung nhẹ
export const SLOW = { bike: [1, 0.9, 0.5], run: [1, 0.97, 0.74] };
export function terrain(dt) {
  if ((state.surfT += dt) > 0.12) {
    state.surfT = 0;
    const s = surface(pos.x, pos.z);
    if (s !== state.surf) {
      if (Math.abs(state.speed) > 1.2) {
        state.jog = 1;
        if (state.mode === 'bike') snd.shot('thud', 0.22, 1.5);
      }
      state.surf = s;
    }
  }
  state.jog = Math.max(0, state.jog - dt * 5);
  state.shake = Math.max(0, state.shake - dt * 2.6);
  const v = Math.abs(state.speed),
    a = (state.mode === 'bike' ? [0.0008, 0.004, 0.011] : [0, 0.001, 0.005])[state.surf] * Math.min(1, v / 3);
  rough =
    (Math.sin(state.wheel * 9.1) + Math.sin(state.wheel * 14.7 + 1) * 0.7 + Math.sin(state.wheel * 23.3 + 2) * 0.4) *
      a +
    Math.sin(state.jog * PI) * 0.022 * (state.mode === 'bike' ? 1 : 0.4);
}

export let rough = 0;

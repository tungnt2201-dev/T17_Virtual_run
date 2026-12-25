import * as T from 'three';
import { state } from '../state.js';
import { PI, U, cam } from '../world/core.js';
import { plaza } from '../world/solids.js';
import { jy, rough } from './physics.js';
import { lean, pos } from './player.js';

export const FLY = 6;
export const cp = new T.Vector3();
const ct = new T.Vector3();
const a1 = new T.Vector3();
const a2 = new T.Vector3();
state.ch = 0;
export function camera(dt) {
  {
    let e = state.heading - state.ch;
    e = Math.atan2(Math.sin(e), Math.cos(e));
    state.ch = state.view === 1 || dt === 0 ? state.heading : state.ch + e * (1 - Math.exp(-dt * 5));
  }
  const s = Math.sin(state.ch),
    c = Math.cos(state.ch),
    B = state.mode === 'bike',
    P = innerWidth < innerHeight;
  if (state.view === 1) {
    const bob = B ? 0 : 0.018 * Math.sin(state.runT * 4 * PI) * Math.min(1, state.vS / 2);
    const back = B ? (P ? 0.0 : -0.04) : -0.12;
    a1.set(
      pos.x + s * back,
      pos.y +
        (B
          ? (1.43 - (state.bikeM.G.lean < 0.9 ? -0.1 - 0.16 * (1 - state.bikeM.G.lean) : 0)) * state.bikeM.G.k
          : state.me.data.top - 0.07) +
        bob,
      pos.z + c * back,
    );
    const pt = B ? (P ? -0.52 : -0.47) : -0.1;
    a2.set(a1.x - s * 10, a1.y + 10 * Math.tan(pt), a1.z - c * 10);
  } else if (state.view === 0) {
    const D = P ? 3.7 : 3.2,
      off = P ? 0.35 : 0.8;
    a1.set(pos.x + s * D + c * off, pos.y + 1.75, pos.z + c * D - s * off);
    a2.set(pos.x - s * 2.2, pos.y + 0.8, pos.z - c * 2.2);
  } else {
    const D = P ? 5 : 3.3;
    a1.set(pos.x + c * D - s * 0.9, pos.y + 1.1, pos.z - s * D - c * 0.9);
    a2.set(pos.x, pos.y + 0.85, pos.z);
  }
  {
    const r2 = rough * (state.view === 1 ? 0.8 : 0.25),
      q = state.shake * state.shake * 0.05;
    a1.y += r2 + Math.sin(U.t.value * 37) * q + jy * (state.view === 1 ? 1 : 0.45);
    if (state.view === 1) a2.y += jy;
    a1.x += Math.sin(U.t.value * 29) * q;
    if (state.view === 1) a2.y += r2;
  }
  if (state.rest) {
    const b = state.rest.b,
      s2 = Math.sin(state.rest.to.h),
      c2 = Math.cos(state.rest.to.h),
      e = state.rest.mix,
      k = P ? 1.35 : 1;
    const sit = state.rest.k === 'sit';
    if (state.rest.k === 'climb') a2.y += 0.15;
    const r1 = new T.Vector3(
        b.x -
          s2 * (sit ? 2.5 : state.rest.k === 'climb' ? -1.9 : -0.5) * k +
          c2 * (sit ? 1.5 : state.rest.k === 'climb' ? 1.7 : 2.3) * k,
        1.45,
        b.z -
          c2 * (sit ? 2.5 : state.rest.k === 'climb' ? -1.9 : -0.5) * k -
          s2 * (sit ? 1.5 : state.rest.k === 'climb' ? 1.7 : 2.3) * k,
      ),
      r2 = new T.Vector3(b.x, sit ? 0.85 : 1, b.z);
    a1.lerp(r1, e);
    a2.lerp(r2, e);
  }
  const f = state.view === 1 ? (P ? 76 : 68) : state.view === 2 ? (P ? 48 : 40) : P ? 62 : 52;
  if (state.intro < FLY) {
    state.intro += dt;
    const k = Math.min(1, state.intro / FLY),
      e = k * k * (3 - 2 * k),
      r = 1 - e,
      an = -0.9 * r + state.heading,
      h = 95 * Math.pow(r, 1.3);
    const q1 = new T.Vector3(pos.x + Math.sin(an) * (170 * r), a1.y + h, pos.z + Math.cos(an) * (170 * r));
    q1.lerp(a1, Math.pow(e, 6));
    const q2 = new T.Vector3(plaza.c[0], 0, plaza.c[1]).lerp(a2, Math.pow(e, 2.2));
    cam.position.copy(q1);
    cam.up.set(0, 1, 0);
    cam.lookAt(q2);
    ct.copy(a2);
    cp.copy(a1);
  } else {
    cp.copy(a1);
    ct.copy(a2);
    cam.position.copy(cp);
    cam.up.set(0, 1, 0);
    cam.lookAt(ct);
    if (state.view === 1) cam.rotateZ(lean * 0.45);
  }
  if (cam.fov !== f) {
    cam.fov = f;
    cam.updateProjectionMatrix();
  }
}

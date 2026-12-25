import * as T from 'three';
import { M } from '../maps/index.js';
import * as K from '../world/things.js';
import { state } from '../state.js';
import { rnd, U, scene, std } from '../world/core.js';
import { paths, plaza, fountain, forecourt, axis, groundY } from '../world/solids.js';
import { patch } from '../world/materials.js';
import { seen } from '../world/plants.js';
import { snd } from '../world/ambience.js';
import { o3, wrap, ease } from '../game/util.js';
import { pos } from '../game/player.js';

export const flock = [];
export let fowl;
let fowlF;
export function makeFowl() {
  const g = K.sparrow(),
    p = g.attributes.position,
    w = new Float32Array(p.count);
  for (let i = 0; i < w.length; i++) w[i] = i >= p.count - 12 ? 1 : 0;
  g.setAttribute('wg', new T.BufferAttribute(w, 1));
  const spots = [
    [plaza.c[0] + 9, plaza.c[1] - 6],
    [axis[22][0] + 1.4, axis[22][1]],
    [paths[0].pts[70][0], paths[0].pts[70][1]],
    [paths[0].pts[330][0] + 1, paths[0].pts[330][1]],
    M.bank
      ? [M.east.c[0] - 9, M.east.c[1] + 6]
      : [forecourt[10][0] * 0.5 + fountain.c[0] * 0.5, forecourt[10][1] * 0.5 + fountain.c[1] * 0.5],
    [...paths[3].pts[210 % paths[3].pts.length]],
  ];
  spots.forEach((s, k) => {
    for (let i = 0; i < [5, 7, 9][state.quality]; i++) {
      const x = s[0] + (rnd() - 0.5) * 4.5,
        z = s[1] + (rnd() - 0.5) * 4.5;
      flock.push({
        k,
        x,
        z,
        hx: x,
        hz: z,
        y: 0,
        h: rnd() * 6.28,
        ph: rnd() * 9,
        st: 0,
        t: rnd() * 3,
        sc: 1.25 + rnd() * 0.5,
      });
    }
  });
  fowlF = new T.InstancedBufferAttribute(new Float32Array(flock.length * 2), 2);
  g.setAttribute('fl', fowlF);
  const m = std({ vertexColors: true, roughness: 0.8, side: T.DoubleSide });
  patch(
    m,
    (v) => {
      v.vertexShader = v.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nif(wg>.5){float s=fl.x;transformed.x*=mix(.12,1.,s);transformed.y+=abs(position.x)*sin(uT*44.+fl.y)*1.5*s;}',
      );
    },
    null,
    '',
    'attribute float wg;attribute vec2 fl;',
  );
  fowl = new T.InstancedMesh(g, m, flock.length);
  fowl.frustumCulled = false;
  fowl.castShadow = false;
  fowl.receiveShadow = true;
  scene.add(fowl);
}

export function birdsGround(dt) {
  const v = Math.abs(state.speed);
  let n = 0,
    heard = null;
  for (const b of flock) {
    const dx = b.x - pos.x,
      dz = b.z - pos.z,
      d = Math.hypot(dx, dz);
    if (b.st === 0) {
      if (b.scare || (d < 2.2 + v * 0.55 && v > 0.4) || (state.shake > 0.3 && d < 7)) {
        b.scare = 0;
        b.st = 1;
        b.t = 0;
        const a = Math.atan2(dx, dz) + (Math.random() - 0.5) * 1.1;
        b.vx = Math.sin(a) * (3.5 + Math.random() * 2);
        b.vz = Math.cos(a) * (3.5 + Math.random() * 2);
        b.vy = 3.2 + Math.random() * 1.4;
        b.wait = 9 + Math.random() * 7;
        heard = b;
        for (const c of flock) if (c.k === b.k && !c.st && Math.random() < 0.5) c.scare = 1;
      } else {
        b.t -= dt;
        if (b.t < 0) {
          b.t = 0.6 + Math.random() * 2.4;
          b.hop = Math.random() < 0.45 ? 0.22 : 0;
          if (b.hop) b.h += (Math.random() - 0.5) * 2.4;
        }
        if (b.hop > 0) {
          b.hop -= dt;
          if (Math.hypot(b.x - b.hx, b.z - b.hz) > 2.6) b.h = Math.atan2(-(b.hx - b.x), -(b.hz - b.z));
          b.x -= Math.sin(b.h) * dt * 1.1;
          b.z -= Math.cos(b.h) * dt * 1.1;
        }
      }
    } else if (b.st === 1) {
      b.t += dt;
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      b.y += b.vy * dt;
      b.vy = ease(b.vy, b.y > 9 ? 0 : 1.6, 0.8, dt);
      b.h += wrap(Math.atan2(-b.vx, -b.vz) - b.h) * Math.min(1, dt * 8);
      if (b.t > b.wait && Math.hypot(b.hx - pos.x, b.hz - pos.z) > 16) {
        b.st = 2;
        b.t = 0;
        b.fx = b.x;
        b.fy = b.y;
        b.fz = b.z;
        if (Math.hypot(b.x - b.hx, b.z - b.hz) > 60) {
          b.fx = b.hx + (Math.random() - 0.5) * 30;
          b.fz = b.hz + (Math.random() - 0.5) * 30;
          b.fy = 11;
        }
      }
    } else {
      b.t += dt / 3.6;
      const k = Math.min(1, b.t),
        e = k * k * (3 - 2 * k),
        ox = b.x,
        oz = b.z;
      b.x = b.fx + (b.hx - b.fx) * e;
      b.z = b.fz + (b.hz - b.fz) * e;
      b.y = b.fy * (1 - e);
      b.h += wrap(Math.atan2(-(b.x - ox), -(b.z - oz)) - b.h) * Math.min(1, dt * 6);
      if (k >= 1) {
        b.st = 0;
        b.y = 0;
        b.t = 1;
      }
    }
    if (d < 60 && seen(b.x, b.z, 60)) {
      const pk =
        b.st === 0 && b.hop <= 0 && Math.sin(U.t.value * 7 + b.ph) > 0.35 && Math.sin(U.t.value * 0.9 + b.ph * 3) > 0.1
          ? 0.75
          : 0;
      o3.position.set(b.x, groundY(b.hx, b.hz) + b.y + (b.hop > 0 ? 0.05 * Math.sin(b.hop * 28) ** 2 : 0), b.z);
      o3.rotation.set(-pk + (b.st === 1 ? 0.35 : 0), b.h, 0, 'YXZ');
      o3.scale.setScalar(b.sc);
      o3.updateMatrix();
      o3.matrix.toArray(fowl.instanceMatrix.array, n * 16);
      fowlF.array[n * 2] = b.st ? 1 : 0;
      fowlF.array[n * 2 + 1] = b.ph;
      n++;
    }
  }
  o3.rotation.order = 'XYZ';
  fowl.count = n;
  fowl.instanceMatrix.needsUpdate = true;
  fowlF.needsUpdate = true;
  if (heard && U.t.value > (state.flapT ?? 0)) {
    state.flapT = U.t.value + 0.5;
    snd.shot('flap', 1, 0.95 + Math.random() * 0.15, [heard.x, 0.6, heard.z], 3);
    if (window.APP) APP.flew = (APP.flew || 0) + 1;
  }
}

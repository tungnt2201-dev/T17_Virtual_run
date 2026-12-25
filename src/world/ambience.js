import { M } from '../maps/index.js';
import * as G from './geo.js';
import { Sound } from './sound.js';
import { state } from '../state.js';
import { U, TOD, cam } from './core.js';
import {
  paths,
  roads,
  lake,
  park,
  plaza,
  fountain,
  east,
  forecourt,
  discs,
  axis,
  AXW,
  inC,
  nearL,
  onRoad,
  lakeOut,
  bank,
  onDeck,
} from './solids.js';
import { trees, vf } from './plants.js';
import { actors, traffic } from '../npc/crowd.js';
import { pedal, pos, keys } from '../game/player.js';

export const gymC = [0, 0];
export const kidC = M.playground.reduce(
  (a, p) => [a[0] + p[0] / M.playground.length, a[1] + p[1] / M.playground.length],
  [0, 0],
);
export const snd = new Sound(state.quality > 1);
export const env = {
  fountains: [fountain.c, east.c],
  gym: gymC,
  kidsP: [],
  chat: [],
  kids: kidC,
  cars: [],
  road: { x: 0, z: 0, d: 99 },
  lake: { x: 0, z: 0, d: 99 },
  trees: 0,
  tree: null,
  surf: 0,
};
state.eT = 1;
export function surface(x, z) {
  if (G.dist(x, z, axis) < AXW / 2 || inC(x, z, east) || G.inside(x, z, forecourt) || onRoad(x, z)) return 0;
  for (const p of paths) if (nearL(x, z, p, p.w / 2)) return p.kind === 'asphalt' || p.flat ? 0 : 1;
  if (inC(x, z, plaza) || discs.some((d) => inC(x, z, d)) || G.dist(x, z, axis) < AXW / 2 + 3.05) return 1;
  if (!G.inside(x, z, park) || onRoad(x, z, 3.75)) return 1;
  if (bank && G.inside(x, z, lakeOut)) return onDeck(x, z) || G.dist(x, z, bank.water, true) < 3.5 ? 1 : 2;
  return G.inside(x, z, lakeOut) ? 1 : 2;
}

export function hear(dt) {
  if (!snd.on) return;
  const e = env;
  if ((state.eT += dt) > 0.15) {
    state.eT = 0;
    let b = 1e9;
    for (const p of lake) {
      const d = (p[0] - pos.x) ** 2 + (p[1] - pos.z) ** 2;
      if (d < b) {
        b = d;
        e.lake.x = p[0];
        e.lake.z = p[1];
      }
    }
    e.lake.d = Math.sqrt(b);
    b = 1e9;
    for (const r of roads.slice(0, 5))
      for (let i = 0; i < r.pts.length; i += 3) {
        const p = r.pts[i],
          d = (p[0] - pos.x) ** 2 + (p[1] - pos.z) ** 2;
        if (d < b) {
          b = d;
          e.road.x = p[0];
          e.road.z = p[1];
        }
      }
    e.road.d = Math.sqrt(b);
    const nr = trees.filter((t) => Math.abs(t.x - pos.x) < 14 && Math.abs(t.z - pos.z) < 14);
    e.trees = nr.length;
    e.tree = nr[Math.floor(Math.random() * nr.length)] || null;
    e.surf = state.surf;
    if (!e.kidsP.length) {
      e.kidsP = actors.filter((a) => a.k === 'kid');
      e.chat = actors.filter((a) => a.k === 'talk' || a.k === 'photo');
    }
    if (!e.cars.length)
      e.cars = traffic.flatMap((q, i) => q.list.filter((l) => l.mv).map((l) => ((l.moto = i === 1), l)));
  }
  cam.getWorldDirection(vf);
  const L = Math.hypot(vf.x, vf.z) || 1;
  Object.assign(e, {
    nt: TOD[state.tod].nt === 1 ? 1 : 0,
    t: U.t.value,
    x: pos.x,
    z: pos.z,
    fx: vf.x / L,
    fz: vf.z / L,
    v: Math.abs(state.speed),
    bike: state.mode === 'bike',
    pedal,
    cad: Math.min(9.6, 3.4 + Math.abs(state.speed) * 0.85),
    brake: !!(keys.brake || (keys.db && state.speed > 0.05)),
    steps: Math.floor(state.runT * 2),
    effort: Math.max(0, Math.min(1, (state.edge.hr - 76) / 104)),
  });
  snd.update(dt, e);
}

export const tone = (f, v, len, d = 0) => {
  try {
    if (!snd.on) return;
    const ac = snd.c,
      o = ac.createOscillator(),
      g = ac.createGain(),
      t = ac.currentTime + d;
    o.frequency.value = f;
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(snd.master);
    o.start(t);
    o.stop(t + len + 0.05);
  } catch {}
};
export const bell = () => {
  for (const d of [0, 0.16])
    for (const [f, v] of [
      [2100, 0.12],
      [3370, 0.07],
      [5200, 0.03],
    ])
      tone(f, v, 1.1, d);
};

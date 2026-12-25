// Chỉ bật khi mở trang với #test=1: cho bài kiểm tra tự động điều khiển game.
import * as T from 'three';
import { M } from '../maps/index.js';
import { state } from '../state.js';
import { NU, U, rd, scene, cam } from '../world/core.js';
import { setTod } from '../world/sky.js';
import { trees, lod } from '../world/plants.js';
import { benches } from '../world/furniture.js';
import { ppl, actors, npcR, npcB, traffic } from '../npc/crowd.js';
import { snd, env, surface, hear } from '../world/ambience.js';
import { samp } from '../game/util.js';
import { animate, ring } from '../npc/social.js';
import { cells, jy, air, airK, jump, rough } from '../game/physics.js';
import { spot, taps, useSpot } from '../game/rest.js';
import { flock } from '../npc/birds.js';
import { dressMe, others } from '../character/athletes.js';
import { dist, time, sig, pos, keys, step, setSig, blink, rider } from '../game/player.js';
import { cp, camera } from '../game/camera.js';
import { wd, openWd, closeWd, wdStep, wdSet, wdUI } from '../ui/wardrobe.js';
import { draw } from '../world/render.js';
import { hud } from '../ui/hud.js';
import { setWatch } from '../ui/menu.js';
import { motion, SimulatedMotion } from '../input/motion.js';
import { career } from '../game/career.js';
import { BUS } from '../world/landmarks.js';
import { groundY, onDeck } from '../world/solids.js';
import { openHome, openMain, arrive } from '../ui/home.js';
import { openPhone, send, dial } from '../ui/phone.js';
import { KIOSKS } from '../shop/kiosks.js';
import * as R from '../game/rules.js';
import { save } from '../storage/index.js';
import { back } from '../input/native.js';

export function hook() {
  window.JP = () => ({ jy, air, airK });
  window.JUMP = jump;
  window.TR = () => traffic.flatMap((t) => t.list);
  window.APP = {
    get me() {
      return state.me;
    },
    get myCyc() {
      return state.myCyc;
    },
    get bikeM() {
      return state.bikeM;
    },
    openWd,
    closeWd,
    wdSet,
    wdUI,
    dressMe,
    get wd() {
      return wd;
    },
    get look() {
      return state.look;
    },
    set look(v) {
      state.look = v;
    },
    pace(v) {
      state.pace = v;
    },
    wdGo(dt, n = 1) {
      for (let i = 0; i < n; i++) {
        U.t.value += dt;
        wdStep(dt);
        rider(dt);
      }
      draw();
    },
    motion,
    SimulatedMotion,
    career,
    openHome,
    openMain,
    openPhone,
    send,
    dial,
    KIOSKS,
    rd,
    BUS,
    groundY,
    onDeck,
    arrive,
    pos,
    rules: R,
    save,
    back,
    get auto2() {
      return state.auto;
    },
    get jumping() {
      return air;
    },
    get sig() {
      return sig;
    },
    setWatch(v) {
      state.watch = v;
      setWatch();
    },
    NU,
    see(p, l, f = 50, n = 40, dt = 0.033) {
      for (let i = 0; i < n; i++) {
        U.t.value += dt;
        cam.position.set(...p);
        cam.fov = f;
        cam.updateProjectionMatrix();
        cam.lookAt(...l);
        cam.updateMatrixWorld();
        animate(dt);
        others(dt);
      }
      rider(0);
      ppl.flush();
      lod();
      draw();
    },
    sim(dt) {
      U.t.value += dt;
      step(dt);
      animate(dt);
      others(dt);
      rider(dt);
      camera(0);
      hear(dt);
    },
    ring,
    useSpot,
    flock,
    taps,
    benches,
    cells,
    npcB,
    surface,
    get rest() {
      return state.rest;
    },
    get spot() {
      return spot;
    },
    get surf() {
      return state.surf;
    },
    get rough() {
      return rough;
    },
    gait(f, v) {
      state.me.move(f, v);
      camera(0);
      draw();
    },
    snd,
    hear,
    env,
    npcR,
    T,
    scene,
    cam,
    trees,
    actors,
    samp,
    keys,
    setSig,
    setTod,
    edge: state.edge,
    get speed() {
      return state.speed;
    },
    set(o) {
      if (o.at) {
        pos.x = o.at[0];
        pos.z = o.at[1];
      }
      if ('h' in o) state.heading = o.h;
      if (o.mode) state.mode = o.mode;
      if ('view' in o) state.view = o.view;
      state.speed = o.v ?? 0;
      state.stopK = state.speed < 0.35 ? 1 : 0;
      state.ph = o.ph ?? 1;
      state.runT = o.ph ?? 1;
      state.intro = o.intro ?? 1e9;
    },
    go(dt, n = 1) {
      for (let i = 0; i < n; i++) {
        U.t.value += dt;
        step(dt);
        animate(dt);
        others(dt);
        rider(dt);
        blink(0);
      }
      ppl.flush();
      camera(0);
      lod();
      draw();
      hud();
    },
    free(p, l, f = 60) {
      cam.position.set(...p);
      cam.fov = f;
      cam.updateProjectionMatrix();
      cam.lookAt(...l);
      cp.copy(cam.position);
      lod(0, 0);
      draw();
    },
    info: () => {
      rd.info.autoReset = false;
      rd.info.reset();
      draw();
      return rd.info.render;
    },
    M,
    auto(v) {
      state.auto = v;
    },
    get h() {
      return state.heading;
    },
    dist: () => dist,
    time: () => time,
    tri() {
      rd.info.autoReset = false;
      const r = [];
      const vis = [];
      scene.traverse((o) => {
        if (o.isMesh || o.isPoints) {
          const g = o.geometry,
            n =
              ((g.index ? g.index.count : g.attributes.position.count) / 3) *
              (o.isInstancedMesh ? o.count : g.instanceCount < 1e9 ? g.instanceCount : 1);
          vis.push([Math.round(n), o.castShadow ? 1 : 0, g.type]);
        }
      });
      return vis
        .sort((a, b) => b[0] - a[0])
        .slice(0, 12)
        .join(' | ');
    },
  };
}

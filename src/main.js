// Thứ tự dưới đây là thứ tự khởi tạo cảnh, không đổi.
import './world/core.js';
import './character/assets.js';
import './world/sky.js';
import './world/solids.js';
import './world/materials.js';
import './world/ground.js';
import './world/plants.js';
import './world/water.js';
import './world/city.js';
import './world/furniture.js';
import './npc/crowd.js';
import './world/ambience.js';
import './game/util.js';
import './npc/social.js';
import './game/physics.js';
import './game/rest.js';
import './npc/birds.js';
import './world/effects.js';
import './character/athletes.js';
import './game/player.js';
import './game/camera.js';
import './ui/wardrobe.js';
import './world/render.js';
import './ui/hud.js';
import './input/controls.js';
import './ui/menu.js';
import * as T from 'three';
import * as M from './maps/cau-giay.js';
import { state } from './state.js';
import { $, q, NU, tick, U, rd, scene, cam } from './world/core.js';
import { CHR, CT, loadImg } from './character/assets.js';
import { sky, setTod } from './world/sky.js';
import { materials } from './world/materials.js';
import { ground } from './world/ground.js';
import { trees, vegetation, lod, makeGrass } from './world/plants.js';
import { lakeWater } from './world/water.js';
import { city } from './world/city.js';
import { benches, furniture } from './world/furniture.js';
import { ppl, actors, npcR, npcB, traffic, crowd } from './npc/crowd.js';
import { snd, env, surface, hear } from './world/ambience.js';
import { samp } from './game/util.js';
import { animate, ring } from './npc/social.js';
import { cells, jy, air, airK, jump, rough } from './game/physics.js';
import { spot, taps, useSpot } from './game/rest.js';
import { flock } from './npc/birds.js';
import { dressMe, others } from './character/athletes.js';
import { dist, time, sig, pos, keys, reset, step, setSig, blink, rider } from './game/player.js';
import { cp, camera } from './game/camera.js';
import { wd, openWd, closeWd, wdStep, wdSet, wdUI } from './ui/wardrobe.js';
import { post, size, perf, setPerf, draw } from './world/render.js';
import { mini, hud } from './ui/hud.js';
import { ui, setWatch, tip } from './ui/menu.js';

(async () => {
  try {
    await tick('Bầu trời');
    sky();
    await materials();
    await tick('Mặt bằng công viên');
    const mk = ground();
    await tick('Trồng cây');
    vegetation(mk);
    await tick('Cỏ và mặt hồ');
    makeGrass();
    lakeWater();
    await tick('Dựng phố xung quanh');
    city();
    await tick('Đèn, ghế, đài phun nước');
    furniture();
    await tick('Âm thanh');
    snd.build();
    await tick('Người và xe');
    for (const k in CHR) {
      CT[k] = await loadImg(CHR[k].tex);
      delete CHR[k].tex;
    }
    crowd();
    await dressMe();
    setTod(state.tod);
    reset();
    post();
    mini();
    size();
    addEventListener('resize', () => {
      size();
      draw();
    });
    animate(0, true);
    rider(0);
    ppl.flush();
    ui();
    setWatch();
    $('edge').appendChild(state.edge.canvas);
    hud();
    if (q.has('test')) {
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
        pos,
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
      $('load').remove();
      document.title = 'ready';
      return;
    }
    const hid = [...npcR.map((n) => n.group), ...npcB.map((n) => n.gr), state.me.group];
    hid.forEach((o) => (o.visible = true));
    camera(0);
    lod();
    draw();
    npcR.forEach((n) => (n.group.visible = false));
    state.intro = 0;
    camera(0);
    rider(0);
    draw();
    tip();
    $('load').classList.add('off');
    setTimeout(() => $('load').remove(), 900);
    let last = performance.now(),
      lt = 0,
      acc = 0,
      fr = 0,
      slow = 0,
      quick = 0,
      ups = 0,
      sdt = 0.016,
      debt = 0;
    const loop = (now) => {
      requestAnimationFrame(loop);
      const raw = (now - last) / 1000,
        rc = Math.min(0.1, raw);
      last = now;
      debt += rc - sdt;
      sdt += (rc - sdt) * 0.12;
      const dt = Math.max(0.002, Math.min(0.1, sdt + debt * 0.08));
      debt = Math.max(-0.05, Math.min(0.05, debt - (dt - sdt)));
      U.t.value += dt;
      if (wd) {
        wdStep(dt);
        rider(dt);
      } else {
        step(dt);
        animate(dt);
        others(dt);
        rider(dt);
        ppl.flush();
        camera(dt);
        if ((lt += dt) > 0.18) {
          lt = 0;
          lod();
        }
      }
      hear(dt);
      draw();
      if ((state.hT += dt) > 0.08) {
        state.hT = 0;
        hud();
      }
      if (wd) {
        fr = acc = 0;
      } else (fr++, (acc += raw));
      if (acc > 0.6) {
        const a = acc / fr;
        $('fps').textContent = Math.round(1 / a) + ' FPS';
        acc = fr = 0;
        const o = state.scale;
        if (a > 0.034) {
          if (++slow > 0) {
            slow = 0;
            if (state.scale > 0.7) state.scale = Math.max(0.7, state.scale * 0.85);
            else if (perf < 3) setPerf(perf + 1);
            else state.scale = Math.max(0.5, state.scale * 0.9);
          }
        } else if (a < 0.0185) {
          slow = 0;
          if (++quick > 12 && ups < 3) {
            quick = 0;
            ups++;
            if (perf > 0) setPerf(perf - 1);
            else state.scale = Math.min(1, state.scale * 1.08);
          }
        } else slow = quick = 0;
        if (o !== state.scale) {
          size();
          draw();
        }
      }
    };
    requestAnimationFrame(loop);
  } catch (e) {
    console.error(e);
    $('lt').textContent = 'Không dựng được cảnh 3D trên máy này: ' + e.message;
  }
})();

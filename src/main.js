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

import { state } from './state.js';
import './input/native.js';
import { save } from './storage/index.js';
import './ui/home.js';
import { hook } from './dev/test-hook.js';
import { $, q, tick, U } from './world/core.js';
import { CHR, CT, loadImg } from './character/assets.js';
import { sky, setTod } from './world/sky.js';
import { materials } from './world/materials.js';
import { ground } from './world/ground.js';
import { vegetation, lod, makeGrass } from './world/plants.js';
import { lakeWater } from './world/water.js';
import { city } from './world/city.js';
import { furniture } from './world/furniture.js';
import { ppl, npcR, npcB, crowd } from './npc/crowd.js';
import { snd, hear } from './world/ambience.js';

import { animate } from './npc/social.js';

import { dressMe, others } from './character/athletes.js';
import { reset, step, rider } from './game/player.js';
import { camera } from './game/camera.js';
import { wd, wdStep } from './ui/wardrobe.js';
import { post, size, perf, setPerf, draw } from './world/render.js';
import { mini, hud } from './ui/hud.js';
import { ui, setWatch } from './ui/menu.js';
import { career, init } from './game/career.js';
import { openMain, arrive } from './ui/home.js';
import './ui/phone.js';

(async () => {
  try {
    if (!q.has('test')) save.set('loading', true);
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
    init(q.has('test') ? q.has('career') : save.get('career', true));
    ui();
    setWatch();
    $('edge').appendChild(state.edge.canvas);
    hud();
    if (q.has('test')) {
      hook();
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
    openMain();
    arrive();
    save.set('loading', false);
    console.info('T17 sẵn sàng sau ' + Math.round(performance.now()) + ' ms');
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
        if (!state.paused) step(dt);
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
      if (wd || state.paused) {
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
    console.error('T17 lỗi dựng cảnh: ' + (e.stack || e));
    $('lt').textContent = 'Không dựng được cảnh 3D trên máy này: ' + e.message;
  }
})();

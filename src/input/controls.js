import { state } from '../state.js';
import { $, rd } from '../world/core.js';
import { snd } from '../world/ambience.js';
import { jump } from '../game/physics.js';
import { keys } from '../game/player.js';
import { joySteer } from './steer.js';
import { career } from '../game/career.js';
import { FLY } from '../game/camera.js';
import { wd, closeWd } from '../ui/wardrobe.js';
import { ui, act } from '../ui/menu.js';
import { homeBack } from '../ui/home.js';

const km = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  Space: 'brake',
};
for (const n of ['pointerdown', 'pointerup', 'keydown', 'touchend'])
  addEventListener(n, () => snd.start(), { passive: true, capture: true });
$('vcar').addEventListener('input', (e) => {
  snd.car = e.target.value / 100;
  snd.save();
});
$('vcar').value = Math.round(snd.car * 100);
$('vol').addEventListener('input', (e) => {
  snd.vol = e.target.value / 100;
  snd.mute = false;
  snd.save();
  ui();
});
addEventListener('keydown', (e) => {
  if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
  if (state.paused) return e.code === 'Escape' && homeBack();
  if (wd) {
    if (wd.home) return e.code === 'Escape' && homeBack();
    if (e.code === 'Escape' || e.code === 'KeyC') closeWd();
    return;
  }
  const k = km[e.code];
  if (e.key === 'Shift') career.fast = true;
  if (k) {
    keys[k] = true;
    state.intro = Math.max(state.intro, FLY);
    e.preventDefault();
    document.querySelector(`[data-k=${k}]`)?.classList.add('down');
  }
  if (e.repeat) return;
  const a = {
    KeyV: 'view',
    KeyR: 'mode',
    KeyT: 'auto',
    KeyB: 'bell',
    KeyQ: 'sigL',
    KeyE: 'sigR',
    KeyL: 'lap',
    KeyP: 'page',
    KeyM: 'mute',
    KeyF: 'use',
    KeyJ: 'jump',
    KeyG: 'watch',
    KeyN: 'tod',
    KeyC: 'wear',
  }[e.code];
  if (a) {
    act[a]();
    ui();
  }
});
addEventListener('keyup', (e) => {
  const k = km[e.code];
  if (e.key === 'Shift') career.fast = false;
  if (k) {
    keys[k] = false;
    document.querySelector(`[data-k=${k}]`)?.classList.remove('down');
  }
});
addEventListener('blur', () => {
  for (const k in keys) keys[k] = false;
  career.fast = false;
});
let upAt = -1e9; // lần bấm nút tiến trước, để nhận bấm đúp
document.querySelectorAll('[data-k]').forEach((b) => {
  const k = b.dataset.k;
  b.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    try {
      b.setPointerCapture(e.pointerId);
    } catch {}
    keys[k === 'down' && state.pads !== 1 ? 'db' : k] = true;
    if (k === 'up') {
      career.fast = e.timeStamp - upAt < 380;
      upAt = e.timeStamp;
      b.classList.toggle('fast', career.fast && career.out);
    }
    b.classList.add('down');
    state.intro = Math.max(state.intro, FLY);
  });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'])
    b.addEventListener(n, () => {
      keys[k] = false;
      if (k === 'down') keys.db = false;
      if (k === 'up') career.fast = false;
      b.classList.remove('fast');
      b.classList.remove('down');
    });
  b.oncontextmenu = (e) => e.preventDefault();
});
document.querySelectorAll('[data-a]').forEach((b) =>
  b.addEventListener('click', () => {
    act[b.dataset.a]();
    ui();
    b.blur?.();
  }),
);

// cử chỉ trên cảnh: giữ và kéo để đi, vuốt nhanh lên để nhảy, chạm để bấm chuông
{
  const el = rd.domElement,
    P = new Map(),
    joy = $('joy'),
    knob = joy.firstElementChild;
  let own = null;
  const rel = () => {
    own = null;
    state.joyX = 0;
    keys.up = keys.db = career.fast = false;
    joy.style.display = 'none';
  };
  el.addEventListener('pointerdown', (e) => {
    if (wd || state.paused) return;
    $('sheet').classList.remove('open');
    $('day').classList.remove('open');
    P.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp, m: 0 });
    try {
      el.setPointerCapture(e.pointerId);
    } catch {}
  });
  el.addEventListener('pointermove', (e) => {
    const p = P.get(e.pointerId);
    if (!p || wd) return;
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y,
      d = Math.hypot(dx, dy);
    p.m = Math.max(p.m, d);
    if (own === null && d > 14 && e.timeStamp - p.t > 200) {
      own = e.pointerId;
      state.intro = Math.max(state.intro, FLY);
      joy.style.cssText = `display:block;left:${p.x}px;top:${p.y}px`;
    }
    if (own === e.pointerId) {
      const k = Math.min(1, 42 / Math.max(d, 1));
      knob.style.transform = `translate(${dx * k}px,${dy * k}px)`;
      state.joyX = joySteer(dx);
      keys.up = dy < 26;
      keys.db = dy > 48;
      career.fast = dy < -80;
      joy.classList.toggle('fast', career.fast && career.out);
    }
  });
  const end = (e) => {
    const p = P.get(e.pointerId);
    if (!p) return;
    P.delete(e.pointerId);
    if (own === e.pointerId) {
      rel();
      return;
    }
    if (wd || e.type === 'pointercancel') return;
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y,
      t = e.timeStamp - p.t;
    state.intro = Math.max(state.intro, FLY);
    if (dy < -48 && -dy > Math.abs(dx) * 1.2 && t < 450) {
      jump();
      $('tip').classList.remove('on');
    } else if (p.m < 12 && t < 320) {
      act.bell();
    }
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  let idT = 0;
  const wake = () => {
    document.body.classList.remove('idle');
    clearTimeout(idT);
    idT = setTimeout(() => document.body.classList.add('idle'), 4000);
  };
  for (const n of ['pointerdown', 'pointerup', 'keydown']) addEventListener(n, wake, { passive: true, capture: true });
  wake();
}

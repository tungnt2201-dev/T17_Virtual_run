import { M } from '../maps/index.js';
import * as G from '../world/geo.js';
import { state } from '../state.js';
import { save } from '../storage/index.js';
import { $, QN, TOD } from '../world/core.js';
import { setTod } from '../world/sky.js';
import { paths } from '../world/solids.js';
import { snd, tone, bell } from '../world/ambience.js';
import { ring } from '../npc/social.js';
import { jump } from '../game/physics.js';
import { spot, useSpot } from '../game/rest.js';
import { sig, pos, reset, setSig } from '../game/player.js';
import { FLY } from '../game/camera.js';
import { openWd } from './wardrobe.js';
import { career } from '../game/career.js';

const VN = ['Sau lưng', 'Người lái', 'Bên cạnh'];
const PN = ['Gọn', 'Đầy đủ', 'Ẩn hết'];
const HOW = [
  '<b>Vuốt nhanh lên</b>: nhảy, trèo rào<br><b>Chạm vào cảnh</b>: chuông, chào người<br><b>Giữ và kéo</b>: đi, rẽ, kéo xuống để phanh<br><b>Kéo cao</b> hoặc <b>bấm đúp ▲ rồi giữ</b>: chạy nhanh',
  '<b>Vuốt nhanh lên</b>: nhảy, trèo rào · <b>Chạm vào cảnh</b>: chuông, gọi người',
];
export const ui = () => {
  $('mode').textContent = state.mode === 'bike' ? 'Đạp xe' : state.pace ? 'Đi bộ' : 'Chạy bộ';
  $('view').textContent = VN[state.view];
  $('auto').setAttribute('aria-pressed', !!state.auto);
  $('au').textContent = ['Tắt', 'Quanh hồ', 'Vòng ngoài'][+state.auto];
  $('ql').textContent = QN[state.quality];
  $('tod').textContent = TOD[state.tod].n;
  $('mute').setAttribute('aria-pressed', snd.mute);
  $('mu').textContent = snd.mute ? 'Tắt' : 'Bật';
  $('pd').textContent = PN[state.pads];
  $('cr').textContent = career.on ? 'Nhập vai' : 'Tự do';
  $('sn').textContent = ['Êm', 'Vừa', 'Nhanh'][state.sens];
  $('fp').textContent = save.get('fps', true) ? 'Hiện' : 'Ẩn';
  $('fps').hidden = !save.get('fps', true);
  $('how').innerHTML = HOW[state.pads === 1 ? 1 : 0];
  document.body.classList.remove('p0', 'p1', 'p2');
  document.body.classList.add('p' + state.pads);
  $('vol').value = Math.round(snd.vol * 100);
};
export function showUse() {
  const el = $('use'),
    k = state.rest
      ? state.rest.k === 'sit' && state.rest.p === 'stay'
        ? 'Đứng dậy'
        : ''
      : spot
        ? spot.k === 'bus'
          ? 'Đi xe buýt'
          : spot.k === 'shop'
            ? spot.q.label
            : spot.k === 'sit'
              ? 'Ngồi nghỉ'
              : spot.k === 'climb'
                ? 'Trèo qua'
                : 'Uống nước'
        : '';
  if (el.dataset.t !== k) {
    el.dataset.t = k;
    el.textContent = k;
    el.classList.toggle('on', !!k);
  }
}

const WN = ['Lớn', 'Gọn', 'Ẩn'];
state.watch = 1;
const saveW = () => {
  save.set('watch', state.watch);
  setWatch();
};
export const setWatch = () => {
  $('dev').className = 'sl w' + state.watch;
  document.body.classList.toggle('w2', state.watch === 2);
  $('wt').textContent = WN[state.watch];
};
export const act = {
  wear() {
    $('sheet').classList.remove('open');
    openWd();
  },
  watch() {
    state.watch = (state.watch + 1) % 3;
    saveW();
  },
  wbig() {
    state.watch = 0;
    saveW();
  },
  wsm() {
    state.watch = 1;
    saveW();
  },
  pads() {
    state.pads = (state.pads + 1) % 3;
    setSig(0);
    save.set('pads', state.pads);
  },
  mode() {
    if (state.rest) return;
    if (state.mode === 'bike') {
      state.mode = 'run';
      state.pace = 0;
      state.speed = 0;
      state.vS = 0;
    } else if (!state.pace) state.pace = 1;
    else {
      state.pace = 0;
      state.mode = 'bike';
      state.speed = 0;
      state.vS = 0;
    }
  },
  view() {
    state.view = (state.view + 1) % 3;
    state.intro = Math.max(state.intro, FLY);
  },
  auto() {
    if (state.rest) return;
    state.auto = (+state.auto + 1) % 3;
    if (state.auto) {
      const L = (state.auto === 2 ? M.ring : paths[0]).pts;
      let b = 1e9,
        k = 0;
      L.forEach((p, i) => {
        const d = Math.hypot(p[0] - pos.x, p[1] - pos.z);
        if (d < b) {
          b = d;
          k = i;
        }
      });
      const ins = G.inside(pos.x, pos.z, M.fence);
      if (b > 30 || (state.auto === 2) === ins) {
        const p = L[k],
          q = L[(k + 3) % L.length];
        pos.x = p[0];
        pos.z = p[1];
        state.heading = Math.atan2(-(q[0] - p[0]), -(q[1] - p[1]));
        state.ch = state.heading;
        state.speed = 0;
        state.eT = 1;
      }
    }
    state.intro = Math.max(state.intro, FLY);
  },
  reset,
  bell() {
    bell();
    ring();
  },
  use() {
    useSpot();
  },
  jump() {
    jump();
  },
  tod() {
    setTod((state.tod + 1) % 4);
  },
  ql() {
    state.quality = (state.quality + 1) % 3;
    save.set('quality', state.quality);
    location.hash = 'q=' + state.quality;
    location.reload();
  },
  mute() {
    snd.start();
    snd.mute = !snd.mute;
    snd.save();
  },
  sens() {
    save.set('sens', (state.sens = (state.sens + 1) % 3));
  },
  fps() {
    save.set('fps', !save.get('fps', true));
  },
  sigL() {
    setSig(sig < 0 ? 0 : -1);
  },
  sigR() {
    setSig(sig > 0 ? 0 : 1);
  },
  menu() {
    $('day').classList.remove('open');
    $('sheet').classList.toggle('open');
  },
  rec() {
    state.edge.toggle();
    $('rec').textContent = state.edge.rec ? 'Dừng' : 'Bắt đầu';
    if (!state.edge.rec && state.edge.t > 1) {
      $('sumb').innerHTML = state.edge.summary();
      $('sum').classList.add('open');
    }
  },
  lap() {
    if (state.edge.rec) {
      state.edge.lap();
      tone(1900, 0.08, 0.12);
    }
  },
  page() {
    state.edge.page = (state.edge.page + 1) % 3;
  },
  close() {
    $('sum').classList.remove('open');
  },
  clear() {
    state.edge.clear();
    $('sum').classList.remove('open');
    $('rec').textContent = 'Bắt đầu';
  },
};
export const tip = () => {
  const n = +save.get('tips', 0);
  save.set('tips', n + 1);
  if (n > 2 || !matchMedia('(pointer:coarse)').matches) return;
  $('tip').innerHTML = HOW[state.pads === 1 ? 1 : 0];
  setTimeout(() => $('tip').classList.add('on'), 1500);
  setTimeout(() => $('tip').classList.remove('on'), 11000);
};
// Dòng nhắc ngắn, dùng chung khung với phần hướng dẫn
let noteT = 0;
export const note = (text, ms) => {
  $('tip').textContent = text;
  $('tip').classList.add('on');
  clearTimeout(noteT);
  noteT = setTimeout(() => $('tip').classList.remove('on'), ms);
};

// Màn hình chủ, Nhà, chọn nơi chạy, cửa hàng (dùng chung bàn xoay với phòng thay đồ) và thanh trạng thái khi ở ngoài.
import { Clipboard } from '@capacitor/clipboard';
import * as R from '../game/rules.js';
import * as coach from '../coach/coach.js';
import { state } from '../state.js';
import { save } from '../storage/index.js';
import { $ } from '../world/core.js';
import { on } from '../game/events.js';
import { career, live, store, create, goOut, goIn, act as doAct, eat, sleep } from '../game/career.js';
import { reset, pos, keys } from '../game/player.js';
import { air } from '../game/physics.js';
import { wd, openWd, closeWd, showHome, showWear, wdSet, wdUI } from './wardrobe.js';
import { act, note, ui, tip } from './menu.js';
import { TABS, fix } from '../character/wear.js';
import { dressMe } from '../character/athletes.js';
import { S as SHOP } from '../shop/shop.js';
import { KIOSKS, jobWay } from '../shop/kiosks.js';
import { SHOPS, SHOPDO, shopView, xu } from './shop.js';
import { openPhone, phoneOpen } from './phone.js';
import { thumb } from './hud.js';
import { grown } from '../character/grow.js';
import { M, built } from '../maps/index.js';
import MAPS from '../../data/maps.json' with { type: 'json' };

const { km } = R;
export const homeOpen = () => !!(wd?.home || kiosk);
const opt = { goal: 5, per: 4, voice: 0 };
let tab = 0,
  view = 'main', // main | map | shop | day | setup | report
  shopTab = 'food',
  kiosk = '', // đang đứng ở ki-ốt nào; khi đó bảng nằm trên cảnh công viên
  by = null, // cách ra ngoài: run | bike
  ask = ''; // việc đang chờ xác nhận

const bar = (label, v, max, cls = '') =>
  `<div class="br ${cls}"><span>${label}</span><i><b style="width:${Math.round((100 * v) / max)}%"></b></i><em>${Math.round(v)}</em></div>`;
const chips = (k, list, cur) =>
  `<div class="ch gr">${list.map(([v, t]) => `<button data-h="${k}:${v}" aria-pressed="${String(v) === String(cur)}">${t}</button>`).join('')}</div>`;
const GOALS = Object.entries(coach.C.goals).map(([k, v]) => [k, v.name]);
const PER = Object.keys(coach.C.weeks).map((k) => [k, k + ' buổi']);
const VOICE = coach.C.voices.map((t, i) => [i, t]);
const low = (v) => (v < 20 ? 'bad' : v < 40 ? 'mid' : '');
const questRow = (g, q) => {
  const p = R.progress(g, q),
    whole = Number.isInteger(q.n) && !/Km$|longest/.test(q.key);
  return `<div class="qs${q.done ? ' ok' : ''}"><span>${q.text}</span><em>${q.done ? 'Xong' : `${km(p, whole ? 0 : 1)}/${km(q.n, whole ? 0 : 1)}`}</em><i><b style="width:${(100 * p) / q.n}%"></b></i></div>`;
};

function dayView(g) {
  const s = coach.session(g),
    acts = Object.entries(R.B.acts).filter(([k]) => k !== 'work' && R.canDo(g, k)),
    bag = Object.entries(SHOP.food).filter(([k]) => g.bag[k] > 0);
  by ??= s.type === 'bike' ? 'bike' : 'run';
  return (
    bar('Năng lượng', g.energy, R.energyMax(g), low(g.energy)) +
    `<div class="b3">${bar('No', g.food, 100, low(g.food))}${bar('Nước', g.water, 100, low(g.water))}${bar('Mỏi cơ', g.sore, 100, g.sore > 80 ? 'bad' : 'sr')}</div>` +
    `<div class="cd"><small>Bài hôm nay của huấn luyện viên</small><b>${s.name}${s.km ? ' ' + km(s.km) + ' km' : ''}</b><p>${s.how}</p>${questRow(g, g.quests[0])}</div>` +
    g.quests
      .slice(1)
      .map((q) => questRow(g, q))
      .join('') +
    (acts.length || bag.length
      ? `<div class="ch gr">${acts.map(([k, a]) => `<button data-h="act:${k}">${a.name}</button>`).join('')}${bag.map(([k, a]) => `<button data-h="eat:${k}">${a.name} (${g.bag[k]})</button>`).join('')}</div>`
      : '') +
    `<div class="rw"><b>Ra ngoài bằng</b>${chips(
      'by',
      [
        ['run', 'Chạy bộ'],
        ['bike', 'Đạp xe'],
      ],
      by,
    )}</div>`
  );
}
function profileView(g) {
  const next = R.LV.ranks[g.rank + 1];
  return (
    `<div class="cd"><small>Hạng</small><b>${R.LV.ranks[g.rank].name}</b><p>${next ? `Lên ${next.name}: cấp ${next.level} và chạy liền ${next.run} km (dài nhất của bạn: ${km(g.best.longest)} km)` : 'Hạng cao nhất'}</p></div>` +
    Object.entries(R.LV.stats)
      .map(([k, s]) => `<div class="st">${bar(s.name, g.stats[k], 100)}<small>${s.how}</small></div>`)
      .join('') +
    `<div class="st">${bar('Dáng vóc', grown(g) * 100, 100)}<small>Cơ thể và dáng chạy đổi dần theo cấp và quãng chạy liền dài nhất</small></div>` +
    bar('Phong độ', g.form, 100) +
    `<div class="qs"><span>Tổng chạy</span><em>${km(g.total.runKm + g.today.runKm)} km</em></div><div class="qs"><span>Tổng đạp xe</span><em>${km(g.total.bikeKm + g.today.bikeKm)} km</em></div><div class="qs"><span>Chuỗi ngày giữ nếp</span><em>${g.streak}</em></div>` +
    `<div class="rw"><b>Sao lưu</b><div class="ch gr"><button data-h="copy">Sao chép dữ liệu</button><button data-h="paste">Nhập dữ liệu</button></div>${ask === 'paste' ? '<textarea id="hin" rows="3" placeholder="Dán dữ liệu đã sao chép vào đây"></textarea><div class="ch gr"><button data-h="paste2">Thay dữ liệu hiện tại</button><button data-h="no">Thôi</button></div>' : ''}</div>` +
    `<div class="rw"><b>Khác</b><div class="ch gr"><button data-h="free">Chơi tự do</button><button data-h="new">Chơi lại từ đầu</button></div>${ask === 'new' ? `<p>Xóa nhân vật cấp ${g.level} và bắt đầu lại? Không lấy lại được.</p><div class="ch gr"><button data-h="new2">Xóa, chơi lại</button><button data-h="no">Thôi</button></div>` : ''}</div>`
  );
}
const DOW = ['Ngày 1', 'Ngày 2', 'Ngày 3', 'Ngày 4', 'Ngày 5', 'Ngày 6', 'Ngày 7'];
const weekCard = (w) =>
  `<div class="cd"><small>Tổng kết tuần ${w.n}</small><b>Chạy ${km(w.run)} km${w.bike ? `, đạp ${km(w.bike)} km` : ''}</b><p>Đúng bài ${w.done}/${w.plan} buổi · +${w.xp} XP</p>${w.tips.map((t) => `<p>${t}</p>`).join('')}<p>Tuần tới: ${km(w.next)} km chạy.</p></div>`;
function coachView(g) {
  const w = coach.weekOf(g.day),
    d0 = w * 7 + 1;
  const rows = DOW.map((n, i) => {
    const d = d0 + i,
      s = coach.session(g, d),
      r = g.log.find((x) => x.d === d),
      now = d === g.day;
    return `<div class="qs${r?.ok ? ' ok' : ''}${now ? ' now' : ''}"><span>${n}: ${s.name}${s.km ? ' ' + km(s.km) + ' km' : ''}</span><em>${now ? 'Hôm nay' : r ? (r.ok ? 'Xong' : 'Chưa đủ') : ''}</em></div>`;
  }).join('');
  return (
    `<div class="cd"><small>Tuần ${w + 1}, mùa ${Math.floor(w / coach.C.seasonWeeks) + 1}${coach.isTaper(w) ? ' · tuần giảm tải' : ''}</small><b>Mục tiêu chạy ${km(g.plan.weekKm)} km</b></div>` +
    rows +
    (g.lastWeek ? weekCard(g.lastWeek) : '') +
    `<div class="rw"><b>Mục tiêu</b>${chips('goal', GOALS, g.plan.goal)}</div><div class="rw"><b>Số buổi mỗi tuần</b>${chips('per', PER, g.plan.per)}</div><div class="rw"><b>Giọng huấn luyện viên</b>${chips('voice', VOICE, g.plan.voice)}</div><p class="c">${coach.C.note}</p>`
  );
}
function setupView() {
  return (
    `<div class="cd"><b>Bạn bắt đầu từ con số 0</b><p>Mỗi ngày ra công viên tập, về ăn, ngủ rồi sang ngày mới. Tập đều thì khỏe lên, chạy nhanh hơn và lên hạng.</p><p>Khi ở ngoài, thời gian và quãng đường trôi nhanh gấp ${R.B.timeScale} để một buổi tập gọn trong vài phút.</p></div>` +
    `<div class="rw"><b>Mục tiêu</b>${chips('goal', GOALS, opt.goal)}</div><div class="rw"><b>Số buổi mỗi tuần</b>${chips('per', PER, opt.per)}</div><div class="rw"><b>Giọng huấn luyện viên</b>${chips('voice', VOICE, opt.voice)}</div><p class="c">${coach.C.note}</p>`
  );
}
function reportView(g) {
  const r = g.report,
    a = r.rec,
    s = r.season;
  const up = Object.entries(r.gain).filter(([, v]) => v >= 0.05);
  return (
    `<div class="cd"><small>Ngày ${r.day}</small><b>${'★'.repeat(r.review.stars)}${'☆'.repeat(3 - r.review.stars)} ${[a.run && `Chạy ${km(a.run)} km`, a.bike && `Đạp ${km(a.bike)} km`, a.walk && `Đi bộ ${km(a.walk)} km`].filter(Boolean).join(', ') || 'Ngày nghỉ'}</b><p>+${a.xp} XP · +${a.xu ?? 0} xu · xong ${a.q}/3 nhiệm vụ${r.late ? ' · ngủ muộn' : ''}</p></div>` +
    (r.rankUp ? `<div class="cd up"><small>Lên hạng</small><b>${r.rankUp}</b></div>` : '') +
    `<div class="cd"><small>Huấn luyện viên</small><p><b>Tốt:</b> ${r.review.good}</p><p><b>Cần sửa:</b> ${r.review.fix}</p></div>` +
    (up.length
      ? up.map(([k, v]) => `<div class="qs ok"><span>${R.LV.stats[k].name}</span><em>+${km(v)}</em></div>`).join('')
      : '') +
    (r.week ? weekCard(r.week) : '') +
    (s
      ? `<div class="cd up"><small>Tổng kết mùa ${s.n}</small><b>Chạy ${km(s.run)} km, đạp ${km(s.bike)} km</b><p>${s.sessions} buổi đúng bài. Quãng đường tuần từ ${km(s.from)} lên ${km(s.to)} km. Chạy liền dài nhất ${km(s.longest)} km.</p></div>`
      : '')
  );
}

export function draw() {
  if (!homeOpen()) return;
  const g = career.on ? career.g : null,
    el = $('hb'),
    y = el.scrollTop;
  if (!g && !/main|map|setup/.test(view)) view = 'main';
  $('ht').hidden = !(view === 'day' || (view === 'shop' && !kiosk));
  $('ht').innerHTML =
    view === 'shop'
      ? SHOPS.map(([k, t]) => `<button data-h="shop:${k}" aria-pressed="${k === shopTab}">${t}</button>`).join('')
      : ['Hôm nay', 'Hồ sơ', 'Huấn luyện']
          .map((t, i) => `<button data-h="tab:${i}" aria-pressed="${i === tab}">${t}</button>`)
          .join('');
  document.body.classList.toggle('main', view === 'main');
  if (wd) wd.main = view === 'main';
  $('hh').innerHTML =
    view === 'main'
      ? g
        ? `<b>Ngày ${g.day} · ${R.clock(g.min)}</b><span>${xu(g.xu)}</span><i title="Năng lượng"><b class="${low(g.energy)}" style="width:${(100 * g.energy) / R.energyMax(g)}%"></b></i><p>Cấp ${g.level} ${R.LV.ranks[g.rank].name} · năng lượng ${Math.round(g.energy)}/${R.energyMax(g)}</p>`
        : `<b>${career.on ? 'Chào bạn' : 'Chơi tự do'}</b><p>${career.on ? 'Tạo nhân vật để bắt đầu từ con số 0.' : 'Không tính năng lượng, xu và nhiệm vụ. Mọi đồ đều dùng được.'}</p>`
      : view === 'map'
        ? `${BACK}<b>Chọn nơi chạy</b>`
        : view === 'shop'
          ? `${kiosk ? '' : BACK}<b>${kiosk ? KIOSKS.find((k) => k.id === kiosk).place : 'Cửa hàng'}</b><span>${xu(g.xu)}</span>`
          : view === 'setup'
            ? `${BACK}<b>Nhân vật mới</b>`
            : view === 'report'
              ? '<b>Tổng kết ngày</b>'
              : `${BACK}<b>Ngày ${g.day} · ${R.clock(g.min)}</b><span>Cấp ${g.level} · ${xu(g.xu)}</span><i title="${Math.floor(g.xp)}/${R.xpNeed(g.level)} XP"><b style="width:${(100 * g.xp) / R.xpNeed(g.level)}%"></b></i>`;
  el.innerHTML =
    view === 'main'
      ? mainView(g)
      : view === 'map'
        ? mapView(g)
        : view === 'shop'
          ? shopView(g, shopTab, kiosk)
          : view === 'setup'
            ? setupView()
            : view === 'report'
              ? reportView(g)
              : [dayView, profileView, coachView][tab](g);
  el.scrollTop = y;
  $('hf').innerHTML =
    view === 'main'
      ? `<button class="go2 big" data-h="${g || !career.on ? 'go' : 'make'}">${g || !career.on ? 'Ra đường chạy' : 'Tạo nhân vật'}</button>`
      : view === 'map'
        ? '<button class="go2" data-h="go">Ra đường chạy</button>'
        : view === 'shop'
          ? kiosk
            ? '<button class="go2" data-h="leave">Ra tiếp</button>'
            : '<button data-h="try">Thử đồ</button><button data-h="view:day">Về Nhà</button>'
          : view === 'setup'
            ? '<button class="go2" data-h="start">Bắt đầu</button>'
            : view === 'report'
              ? `<button class="go2" data-h="wake">Sang ngày ${g.day}</button>`
              : `<button data-h="wear">Thay đồ</button>${R.canSleep(g) ? `<button data-h="sleep">Ngủ${g.min >= R.B.lateFrom ? ' (muộn)' : ''}</button>` : '<button data-h="act:work">Đi làm, ăn trưa</button>'}<button class="go2" data-h="out">Ra ngoài</button>`;
}
const top = () => {
  $('hb').scrollTop = 0;
  if (wd) wd.go = Math.round(wd.an / (2 * Math.PI)) * 2 * Math.PI + 0.35; // quay mặt ra trước
};

const BACK = '<button class="bk" data-h="view:main" aria-label="Về màn hình chủ">‹</button>';
const TILE = {
  home: '<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>',
  shop: '<path d="M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2"/>',
  phone: '<path d="M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2"/>',
  wear: '<path d="m8 4-5 3 2 4 2-1v10h10V10l2 1 2-4-5-3a4 4 0 0 1-8 0z"/>',
  me: '<path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0"/>',
  set: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5"/>',
  play: '<path d="M5 19V5l14 7z"/>',
};
const tile = (k, name, h, badge) =>
  `<button data-h="${h}"><svg viewBox="0 0 24 24" aria-hidden="true">${TILE[k]}</svg>${name}${badge ? `<em>${badge}</em>` : ''}</button>`;
function mainView(g) {
  const m = MAPS.find((x) => x.id === M.id);
  const T = g
    ? [
        tile('home', 'Nhà', 'view:day', g.report ? '!' : ''),
        tile('shop', 'Cửa hàng', 'shop:' + shopTab),
        tile('phone', 'Điện thoại', 'phone', g.unread || ''),
        tile('wear', 'Thay đồ', 'wear'),
        tile('me', 'Hồ sơ', 'prof'),
        tile('set', 'Cài đặt', 'set'),
      ]
    : [
        tile('wear', 'Thay đồ', 'wear'),
        tile('set', 'Cài đặt', 'set'),
        career.on ? tile('play', 'Chơi tự do', 'free') : tile('me', 'Nhập vai', 'career'),
      ];
  return (
    `<button class="mp" data-h="view:map"><img alt="" src="${thumb()}"><small>Nơi chạy, chạm để đổi</small><b>${m.name}</b><small>${m.text}</small></button>` +
    `<div class="tl">${T.join('')}</div>`
  );
}
// Ảnh nhỏ của bản đồ chưa mở: dùng lại ảnh đã lưu lần trước, chưa có thì vẽ hình tượng trưng
const DRAW =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 112 72"><rect width="112" height="72" fill="#e6e2d8"/><path d="M56 2 108 34 62 70 6 36z" fill="#9cc487"/><path d="M30 34c2-8 14-6 20-10s12-6 18-1 6 12 13 15-2 13-12 12-9-8-16-7-9 7-16 5-8-8-7-14z" fill="#5d97a8" stroke="#fbf6ea" stroke-width="2"/></svg>',
  );
const picture = (id) => (id === M.id ? thumb() : DRAW);
// Đổi nơi chạy: lưu lại rồi dựng cảnh mới từ đầu
function goTo(id) {
  if (id === M.id) return go('main');
  if (!built.includes(id)) return;
  if (career.on && career.g) career.g.job = null;
  store();
  save.set('map', id);
  save.set('arrive', true);
  const el = document.createElement('div');
  el.id = 'load';
  el.innerHTML = `<h1>Xe buýt đang chạy</h1><p>Tới ${MAPS.find((m) => m.id === id).name}</p>`;
  document.body.append(el);
  setTimeout(() => location.reload(), 350);
}
export function arrive() {
  if (!save.get('arrive', false)) return false;
  save.set('arrive', false);
  if (career.on && (!career.g || career.g.report)) return false;
  by = state.mode === 'bike' ? 'bike' : 'run';
  out();
  return true;
}
function mapView(g) {
  return [...MAPS]
    .sort((a, b) => a.level - b.level)
    .map((m) =>
      m.ready
        ? `<button class="mp${m.id === M.id ? ' on' : ''}" data-h="goto:${m.id}"><img alt="" src="${picture(m.id)}"><small>${m.kind}${m.id === M.id ? ' · đang ở đây' : ''}</small><b>${m.name}</b><small>${m.text}</small></button>`
        : `<div class="mp off"><small>${m.kind} · dự kiến mở ở cấp ${m.level}</small><b>${m.name}</b><small>${m.text}</small><em>Đang làm</em></div>`,
    )
    .join('');
}

// Ở ki-ốt trong công viên: bảng mua hàng hiện trên cảnh, trò chơi tạm dừng
export function openKiosk(id) {
  if (wd || kiosk || air || !career.on || !career.g) return note('Tiệm chỉ bán khi chơi kiểu Nhập vai', 2600);
  kiosk = id;
  shopTab = id;
  view = 'shop';
  for (const k in keys) keys[k] = false;
  state.speed = state.vS = 0;
  state.auto = 0;
  state.paused = true;
  $('sheet').classList.remove('open');
  $('day').classList.remove('open');
  document.body.classList.add('wd', 'home', 'kio');
  draw();
  $('hb').scrollTop = 0;
}
export function leaveKiosk() {
  if (!kiosk) return;
  kiosk = '';
  state.paused = false;
  document.body.classList.remove('wd', 'home', 'kio');
  ui();
  status();
}
// Mở phòng thay đồ và mặc thử luôn một món
function tryOn(v) {
  const [slot, val] = (v ?? '').split('=');
  if (kiosk) {
    leaveKiosk();
    openWd();
  } else showWear();
  if (!wd) return;
  if (slot) {
    wd.tab = Math.max(
      0,
      TABS.findIndex(([, rows]) => rows.some((r) => r[0] === slot)),
    );
    wdSet(slot, val === '1' ? 1 : val);
  } else wd.tab = TABS.findIndex(([n]) => /^Áo/.test(n));
  wdUI();
}
const wearEq = () => {
  state.look = fix({ ...state.look, ...career.g.eq, gr: grown(career.g) });
  return dressMe();
};
// Cơ thể, dáng chạy theo tiến bộ; chơi tự do thì ở mức tốt nhất
function growUp() {
  const v = career.on ? grown(career.g) : 1;
  if ((state.look.gr ?? 1) === v) return;
  state.look = { ...state.look, gr: v };
  dressMe();
}

export const openMain = () => openHome('main');
export function openHome(to = 'day') {
  if (air) return;
  if (kiosk) leaveKiosk();
  if (wd) {
    if (wd.home && !career.out) go(to);
    return;
  }
  $('sheet').classList.remove('open');
  $('day').classList.remove('open');
  if (career.out) goIn();
  reset();
  by = null;
  growUp();
  openWd(true);
  go(to);
}
const go = (to) => {
  view = to === 'day' ? (!career.g ? 'setup' : career.g.report ? 'report' : 'day') : to;
  tab = 0;
  ask = '';
  $('sheet').classList.remove('open');
  draw();
  top();
};
function out() {
  if (!career.on) {
    if (state.edge.d === 0) reset();
    closeWd();
    ui();
    return tip();
  }
  const g = career.g;
  if (!g) return go('setup');
  if (g.report) return go('report');
  if (g.min >= 1410) return note('Khuya quá rồi, ngủ thôi', 2600);
  wd.b.m = by ?? 'run';
  wd.b.p = 0;
  wd.b.tod = R.todOf(g.min);
  closeWd();
  reset();
  state.ch = state.heading;
  state.edge.clear();
  state.edge.auto = true;
  goOut();
  status();
  ui();
  const s = coach.session(g);
  note(`${s.name}${s.km ? ' ' + km(s.km) + ' km' : ''}. ${s.how}`, 6500);
}
function setFree() {
  career.on = false;
  save.set('career', false);
  store();
  growUp();
  view = 'main';
  status();
  ui();
}

const DO = {
  tab: (v) => ((tab = +v), (ask = ''), top()),
  by: (v) => (by = v),
  act: (v) => doAct(v) && note(R.B.acts[v].name + ' xong', 1800),
  eat: (v) => eat(v) && note('Đã dùng ' + SHOP.food[v].name.toLowerCase(), 1800),
  goal: (v) => set('goal', +v),
  per: (v) => set('per', +v),
  voice: (v) => set('voice', +v),
  start: () => {
    create(opt);
    wearEq();
    view = 'day';
    top();
  },
  view: go,
  goto: goTo,
  go: out,
  make: () => go('setup'),
  prof: () => (go('day'), view === 'day' && (tab = 1)),
  shop: (v) => ((shopTab = v), (view = 'shop'), top()),
  phone: openPhone,
  set: () => $('sheet').classList.toggle('open'),
  career: () => act.career(),
  leave: leaveKiosk,
  try: tryOn,
  ...SHOPDO,
  job: () => SHOPDO.job(kiosk) && leaveKiosk(),
  wake: () => ((career.g.report = null), store(), growUp(), (view = 'day'), (by = null), top()),
  sleep: () => {
    const r = sleep();
    if (r.week) ((career.g.lastWeek = r.week), store());
    view = 'report';
    top();
  },
  wear: () => showWear(),
  out,
  free: setFree,
  new: () => (ask = 'new'),
  no: () => (ask = ''),
  new2: () => ((career.g = null), save.setGame(null), (ask = ''), (tab = 0), (view = 'main'), top()),
  paste: () => (ask = 'paste'),
  paste2: () => {
    try {
      const old = save.exportText();
      save.importText($('hin').value.trim());
      if (!R.repair(save.game())) {
        save.importText(old);
        throw new Error();
      }
      location.reload();
    } catch {
      note('Dữ liệu không đúng, giữ nguyên nhân vật hiện tại', 3200);
    }
  },
  copy: () => {
    store();
    const t = save.exportText();
    Clipboard.write({ string: t }).then(
      () => note('Đã sao chép. Dán vào ghi chú để giữ lại', 3200),
      () => note('Máy không cho sao chép', 2600),
    );
  },
};
function set(k, v) {
  if (view === 'setup') opt[k] = v;
  else {
    const g = career.g;
    g.plan[k] = v;
    // đổi giáo án thì đổi bài hôm nay nếu chưa tập
    if (k === 'per' && !g.quests.some((q) => q.done) && g.today.xp === 0) g.quests = R.pickQuests(g);
    store();
  }
}
$('hm').addEventListener('click', (e) => {
  const b = e.target.closest('[data-h]');
  if (!b || !homeOpen()) return;
  const [k, v] = b.dataset.h.split(':');
  DO[k](v);
  draw();
});

// ---- khi ở ngoài: một vạch năng lượng và một dòng nhiệm vụ, chạm để mở bảng nhỏ
function status() {
  const el = $('stt'),
    L = live();
  el.hidden = !L;
  if (!L) return $('day').classList.remove('open');
  const g = career.g,
    E = R.energyMax(g),
    q = g.quests.find((x) => !x.done);
  $('eb').style.width = (100 * g.energy) / E + '%';
  $('eb').className = low(g.energy) || (g.water < 25 ? 'mid' : '');
  $('en').textContent = Math.round(g.energy);
  const whole = q && !/Km$|longest/.test(q.key);
  const need =
    q && q.fast && R.progress(g, q) >= q.n
      ? `Nhanh ${km(g.today.fastKm)}/${km(q.fast)} km`
      : q &&
        `${q.id === 'coach' ? coach.session(g).name : q.text.replace(/ [\d,]+.*/, '')} ${km(R.progress(g, q), whole ? 0 : 1)}/${km(q.n, whole ? 0 : 1)}`;
  const J = jobWay(pos, state.heading);
  if (J)
    $('qt').innerHTML =
      `Giao hàng ${Math.round(J.m)} m · ${J.left > 0 ? Math.ceil(J.left) + ' giây' : 'trễ'} <u style="transform:rotate(${J.a.toFixed(2)}rad)">↑</u>`;
  else $('qt').textContent = need || 'Xong hết nhiệm vụ';
  if ($('day').classList.contains('open')) dayBox();
}
function dayBox() {
  const g = career.g;
  $('day').innerHTML =
    `<p>${R.clock(g.min)} · Cấp ${g.level} · ${xu(g.xu)}</p>` +
    bar('No', g.food, 100, low(g.food)) +
    bar('Nước', g.water, 100, low(g.water)) +
    bar('Mỏi cơ', g.sore, 100, g.sore > 80 ? 'bad' : 'sr') +
    g.quests.map((q) => questRow(g, q)).join('') +
    `<div class="ch gr">${Object.entries(SHOP.food)
      .filter(([k]) => g.bag[k] > 0)
      .map(([k, a]) => `<button data-o="eat:${k}">${a.name} (${g.bag[k]})</button>`)
      .join(
        '',
      )}<button data-o="phone">Điện thoại${g.unread ? ` (${g.unread})` : ''}</button><button data-o="main">Màn hình chủ</button><button class="go2" data-o="home">Về nhà</button></div>`;
}
$('stt').addEventListener('click', () => {
  $('sheet').classList.remove('open');
  $('day').classList.toggle('open');
  status();
});
$('day').addEventListener('click', (e) => {
  const o = e.target.closest('[data-o]')?.dataset.o;
  if (!o) return;
  if (o === 'home') openHome();
  else if (o === 'main') openMain();
  else if (o === 'phone') openPhone();
  else if (eat(o.slice(4))) note('Đã dùng ' + SHOP.food[o.slice(4)].name.toLowerCase(), 2000);
});
on('status', status);
on('note', ({ text, ms }) => note(text, ms));
on('wearDone', () => {
  showHome();
  draw();
});
on('shop', openKiosk);
on('bus', () => openHome('map'));
on('phone', () => draw());
act.main = () => openMain();
act.phone = () => openPhone();
act.shut = () => {};
act.career = () => {
  if (career.out) goIn();
  career.on = !career.on;
  save.set('career', career.on);
  if (career.on && career.g) wearEq();
  else growUp();
  status();
  $('sheet').classList.remove('open');
  if (wd?.home) go('main');
  else openMain();
};
export const homeBack = () => {
  if (kiosk) return (leaveKiosk(), true);
  if (!wd?.home || view === 'main' || view === 'report') return false;
  return (go('main'), draw(), true);
};

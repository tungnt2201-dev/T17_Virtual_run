// Màn hình Nhà (dùng chung bàn xoay với phòng thay đồ) và thanh trạng thái khi ở ngoài.
import * as R from '../game/rules.js';
import * as coach from '../coach/coach.js';
import { state } from '../state.js';
import { save } from '../storage/index.js';
import { $ } from '../world/core.js';
import { on } from '../game/events.js';
import { career, live, store, create, goOut, goIn, act as doAct, eat, sleep } from '../game/career.js';
import { reset } from '../game/player.js';
import { air } from '../game/physics.js';
import { wd, openWd, closeWd, showHome, showWear } from './wardrobe.js';
import { act, note, ui } from './menu.js';

const { km } = R;
const opt = { goal: 5, per: 4, voice: 0 };
let tab = 0,
  view = 'day', // day | setup | report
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
    bag = Object.entries(R.B.bag).filter(([k]) => g.bag[k] > 0);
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
    `<div class="cd"><small>Ngày ${r.day}</small><b>${'★'.repeat(r.review.stars)}${'☆'.repeat(3 - r.review.stars)} ${[a.run && `Chạy ${km(a.run)} km`, a.bike && `Đạp ${km(a.bike)} km`, a.walk && `Đi bộ ${km(a.walk)} km`].filter(Boolean).join(', ') || 'Ngày nghỉ'}</b><p>+${a.xp} XP · xong ${a.q}/3 nhiệm vụ${r.late ? ' · ngủ muộn' : ''}</p></div>` +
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
  if (!wd?.home) return;
  const g = career.g,
    el = $('hb'),
    y = el.scrollTop;
  if (!g) view = 'setup';
  $('ht').hidden = view !== 'day';
  $('ht').innerHTML = ['Hôm nay', 'Hồ sơ', 'Huấn luyện']
    .map((t, i) => `<button data-h="tab:${i}" aria-pressed="${i === tab}">${t}</button>`)
    .join('');
  $('hh').innerHTML =
    view === 'setup'
      ? '<b>Nhân vật mới</b>'
      : view === 'report'
        ? '<b>Tổng kết ngày</b>'
        : `<b>Ngày ${g.day} · ${R.clock(g.min)}</b><span>Cấp ${g.level} ${R.LV.ranks[g.rank].name}</span><i title="${Math.floor(g.xp)}/${R.xpNeed(g.level)} XP"><b style="width:${(100 * g.xp) / R.xpNeed(g.level)}%"></b></i>`;
  el.innerHTML =
    view === 'setup' ? setupView() : view === 'report' ? reportView(g) : [dayView, profileView, coachView][tab](g);
  el.scrollTop = y;
  $('hf').innerHTML =
    view === 'setup'
      ? '<button class="go2" data-h="start">Bắt đầu</button>'
      : view === 'report'
        ? `<button class="go2" data-h="wake">Sang ngày ${g.day}</button>`
        : `<button data-h="wear">Thay đồ</button>${R.canSleep(g) ? `<button data-h="sleep">Ngủ${g.min >= R.B.lateFrom ? ' (muộn)' : ''}</button>` : '<button data-h="act:work">Đi làm, ăn trưa</button>'}<button class="go2" data-h="out">Ra ngoài</button>`;
}
const top = () => {
  $('hb').scrollTop = 0;
  if (wd) wd.go = Math.round(wd.an / (2 * Math.PI)) * 2 * Math.PI + 0.35; // quay mặt ra trước
};

export function openHome() {
  if (wd) return;
  if (air) return;
  $('sheet').classList.remove('open');
  $('day').classList.remove('open');
  if (career.out) goIn();
  reset();
  view = !career.g ? 'setup' : career.g.report ? 'report' : 'day';
  tab = 0;
  by = null;
  ask = '';
  openWd(true);
  draw();
  top();
}
function out() {
  const g = career.g;
  if (g.min >= 1410) return note('Khuya quá rồi, ngủ thôi', 2600);
  wd.b.m = by;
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
  closeWd();
  status();
  ui();
}

const DO = {
  tab: (v) => ((tab = +v), (ask = ''), top()),
  by: (v) => (by = v),
  act: (v) => doAct(v) && note(R.B.acts[v].name + ' xong', 1800),
  eat: (v) => eat(v) && note('Đã dùng ' + R.B.bag[v].name.toLowerCase(), 1800),
  goal: (v) => set('goal', +v),
  per: (v) => set('per', +v),
  voice: (v) => set('voice', +v),
  start: () => (create(opt), (view = 'day'), top()),
  wake: () => ((career.g.report = null), store(), (view = 'day'), (by = null), top()),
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
  new2: () => ((career.g = null), save.setGame(null), (ask = ''), (tab = 0), (view = 'setup'), top()),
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
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(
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
  if (!b || !wd?.home) return;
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
  $('qt').textContent = need || 'Xong hết nhiệm vụ';
  if ($('day').classList.contains('open')) dayBox();
}
function dayBox() {
  const g = career.g;
  $('day').innerHTML =
    `<p>${R.clock(g.min)} · Cấp ${g.level} · ${Math.floor(g.xp)}/${R.xpNeed(g.level)} XP</p>` +
    bar('No', g.food, 100, low(g.food)) +
    bar('Nước', g.water, 100, low(g.water)) +
    bar('Mỏi cơ', g.sore, 100, g.sore > 80 ? 'bad' : 'sr') +
    g.quests.map((q) => questRow(g, q)).join('') +
    `<div class="ch gr">${Object.entries(R.B.bag)
      .filter(([k]) => g.bag[k] > 0)
      .map(([k, a]) => `<button data-o="eat:${k}">${a.name} (${g.bag[k]})</button>`)
      .join('')}<button class="go2" data-o="home">Về nhà</button></div>`;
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
  else if (eat(o.slice(4))) note('Đã dùng ' + R.B.bag[o.slice(4)].name.toLowerCase(), 2000);
});
on('status', status);
on('note', ({ text, ms }) => note(text, ms));
on('wearDone', () => {
  showHome();
  draw();
});
act.career = () => {
  if (career.on) {
    if (career.out) goIn();
    career.on = false;
    save.set('career', false);
    status();
  } else {
    career.on = true;
    save.set('career', true);
    openHome();
  }
};

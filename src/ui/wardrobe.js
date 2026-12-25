import * as T from 'three';
import { Athlete } from '../character/athlete.js';
import { fix, rand, TABS, PRE } from '../character/wear.js';
import { BD, KEYS, sizes, normal } from '../character/body.js';
import { RUNS, WALKS } from '../character/gait.js';
import { state } from '../state.js';
import { emit } from '../game/events.js';
import { save } from '../storage/index.js';
import { $, PI, TOD, SUN, rd, scene, cam, sun } from '../world/core.js';
import { setTod } from '../world/sky.js';
import { axis } from '../world/solids.js';
import { ease } from '../game/util.js';
import { air } from '../game/physics.js';
import { sty, dressMe } from '../character/athletes.js';
import { pos, keys, setSig } from '../game/player.js';
import { cp } from '../game/camera.js';
import { size } from '../world/render.js';
import { tone } from '../world/ambience.js';
import { ui, note } from './menu.js';
import { career, store } from '../game/career.js';
import * as shop from '../shop/shop.js';
import { S as SHOP } from '../shop/shop.js';

export let wd = null;
const wq = { x: 0, z: 0, h: 0 };

// Studio: nền trơn, bàn xoay; cả công viên được ẩn đi nên máy rất nhẹ
let studio = null;
function makeStudio() {
  const g = new T.Group(),
    cv = (w, h, f) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      f(c.getContext('2d'));
      const t = new T.CanvasTexture(c);
      t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = 8;
      return t;
    };
  const bg = new T.Mesh(
    new T.CylinderGeometry(16, 16, 24, 48, 1, true),
    new T.MeshBasicMaterial({
      side: T.BackSide,
      fog: false,
      toneMapped: false,
      map: cv(8, 512, (c) => {
        const q = c.createLinearGradient(0, 0, 0, 512);
        q.addColorStop(0, '#64786e');
        q.addColorStop(0.42, '#93a69a');
        q.addColorStop(0.56, '#a9b9ad');
        q.addColorStop(1, '#a9b9ad');
        c.fillStyle = q;
        c.fillRect(0, 0, 8, 512);
      }),
    }),
  );
  const fl = new T.Mesh(
    new T.CircleGeometry(16, 64).rotateX(-PI / 2),
    new T.MeshBasicMaterial({ fog: false, toneMapped: false, color: 0xa9b9ad }),
  );
  fl.position.y = -0.1;
  const shd = new T.Mesh(
    new T.CircleGeometry(16, 48).rotateX(-PI / 2),
    new T.ShadowMaterial({ opacity: 0.34, fog: false }),
  );
  shd.position.y = -0.098;
  shd.receiveShadow = true;
  const tt = new T.Group(),
    top = new T.Mesh(
      new T.CircleGeometry(1, 96).rotateX(-PI / 2),
      new T.MeshStandardMaterial({
        roughness: 0.5,
        map: cv(1024, 1024, (c) => {
          c.translate(512, 512);
          c.fillStyle = '#3b4842';
          c.fillRect(-512, -512, 1024, 1024);
          c.strokeStyle = '#ffffff22';
          c.lineWidth = 2;
          for (const r of [150, 290, 400]) {
            c.beginPath();
            c.arc(0, 0, r, 0, 7);
            c.stroke();
          }
          for (let i = 0; i < 72; i++) {
            c.save();
            c.rotate((i * PI) / 36);
            c.fillStyle = i % 6 ? '#ffffff55' : '#f3c64b';
            c.fillRect(-(i % 6 ? 2 : 4), -496, i % 6 ? 4 : 8, i % 6 ? 22 : 44);
            c.restore();
          }
          c.fillStyle = '#f3c64b';
          c.beginPath();
          c.moveTo(0, -438);
          c.lineTo(26, -396);
          c.lineTo(-26, -396);
          c.fill();
        }),
      }),
    );
  top.receiveShadow = true;
  const rim = new T.Mesh(
    new T.CylinderGeometry(1, 1.012, 0.045, 96, 1, true),
    new T.MeshStandardMaterial({ color: 0xdfe4dd, roughness: 0.35 }),
  );
  rim.position.y = -0.0225;
  const base = new T.Mesh(
    new T.CylinderGeometry(0.93, 0.95, 0.055, 64, 1, true),
    new T.MeshStandardMaterial({ color: 0x232a27, roughness: 0.6 }),
  );
  base.position.y = -0.072;
  const led = new T.Mesh(
    new T.TorusGeometry(0.965, 0.007, 8, 96).rotateX(PI / 2),
    new T.MeshBasicMaterial({ color: 0xffd873, fog: false, toneMapped: false }),
  );
  led.position.y = -0.048;
  rim.castShadow = true;
  tt.add(top, rim, base, led);
  g.add(bg, fl, shd, tt);
  // thước đo chiều cao, vạch kéo theo đỉnh đầu
  const ru = new T.Group(),
    board = new T.Mesh(
      new T.PlaneGeometry(0.2, 1.1),
      new T.MeshBasicMaterial({
        fog: false,
        toneMapped: false,
        map: cv(186, 1024, (c) => {
          c.fillStyle = '#f4f6f1';
          c.fillRect(0, 0, 186, 1024);
          c.fillStyle = '#1c2a22';
          c.font = 'bold 44px sans-serif';
          for (let h = 91; h < 200; h++) {
            const y = 1024 * (1 - (h - 90) / 110);
            c.fillRect(0, y - 1.5, h % 10 ? (h % 5 ? 26 : 44) : 66, h % 10 ? 2 : 4);
            if (h % 10 === 0) c.fillText(h, 78, y + 16);
          }
        }),
      }),
    ),
    post = new T.Mesh(
      new T.PlaneGeometry(0.03, 1),
      new T.MeshBasicMaterial({ color: 0xdfe4dd, fog: false, toneMapped: false }),
    );
  board.position.y = 1.45;
  post.position.set(0, 0.42, -0.002);
  const mk = new T.Mesh(
    new T.PlaneGeometry(0.62, 0.011).translate(0.31, 0, 0),
    new T.MeshBasicMaterial({ color: 0xd23b2e, fog: false, toneMapped: false }),
  );
  mk.position.z = 0.003;
  ru.add(board, post, mk);
  g.add(ru);
  g.ru = ru;
  g.mk = mk;
  g.tt = tt;
  g.visible = false;
  scene.add(g);
  return g;
}

export function openWd(home = false) {
  if (state.rest || wd || air) return;
  wd = {
    home, // đang ở màn hình Nhà
    from: home, // mở phòng thay đồ từ Nhà: xong thì về Nhà
    tab: 0,
    an: 0.45,
    g: 0,
    spin: true,
    hold: 0,
    vel: 0,
    go: null,
    el: 0.07,
    z: 1,
    b: { x: pos.x, y: pos.y, z: pos.z, h: state.heading, m: state.mode, p: state.pace, tod: state.tod },
    t: 0,
    ph: null,
  };
  for (const k in keys) keys[k] = false;
  state.speed = state.vS = 0;
  state.auto = 0;
  state.intro = 1e9;
  setSig(0);
  if (state.tod >= 2) {
    setTod(1);
    save.set('tod', wd.b.tod);
  }
  studio ??= makeStudio();
  const w = wd;
  w.sc = state.scale;
  state.scale = 1;
  size();
  w.vis = scene.children.map((o) => [o, o.visible]);
  for (const [o] of w.vis)
    if (!o.isLight && o !== studio && o !== state.me.group && o !== state.myCyc.root && o !== sun.target)
      o.visible = false;
  studio.visible = true;
  const p = axis[Math.min(axis.length - 1, 16)];
  pos.x = p[0];
  pos.z = p[1];
  pos.y = 0.055;
  w.az = Math.atan2(SUN.x, SUN.z) + 0.6;
  SUN.set(Math.sin(w.az - 0.6) * 0.62, 0.62, Math.cos(w.az - 0.6) * 0.62).normalize();
  sun.color.set(0xfff1e0);
  sun.intensity = 2.6;
  rd.toneMappingExposure = TOD[1].exp;
  $('wr').classList.remove('min');
  document.body.classList.add('wd');
  document.body.classList.toggle('home', home);
  wdUI();
  ui();
}

// Nhập vai: đồ chưa mua chỉ để thử. Rời phòng thay đồ thì trả lại món chưa mua và ghi bộ đang mặc
const shopping = () => career.on && !!career.g;
const cart = () => (shopping() ? shop.missing(career.g, state.look) : []);
function putBack() {
  const g = career.g,
    o = { ...state.look };
  for (const x of cart()) o[x.slot] = g.eq[x.slot];
  state.look = fix(o);
  for (const x of cart()) state.look[x.slot] = SHOP.start.eq[x.slot];
  return dressMe();
}
function settle() {
  if (!shopping()) return;
  if (cart().length) putBack();
  career.g.eq = shop.eqOf(state.look);
  store();
}

export function closeWd() {
  if (!wd) return;
  if (!wd.home) settle();
  if (wd.from && !wd.home) {
    emit('wearDone');
    return;
  }
  const b = wd.b;
  state.scale = wd.sc;
  size();
  for (const [o, v] of wd.vis) if (o !== state.me.group && o !== state.myCyc.root) o.visible = v;
  studio.visible = false;
  state.mode = b.m;
  state.pace = b.p;
  wd = null;
  pos.x = b.x;
  pos.y = b.y;
  pos.z = b.z;
  state.heading = b.h;
  state.ch = state.heading;
  state.speed = state.vS = 0;
  state.stopK = 1;
  cam.clearViewOffset();
  setTod(b.tod);
  document.body.classList.remove('wd', 'home');
  state.eT = 1;
  ui();
}

const swap = (home) => {
  wd.home = home;
  wd.g = 0;
  wd.z = 1;
  wd.spin = true;
  document.body.classList.toggle('home', home);
};
export const showHome = () => swap(true);
export function showWear() {
  swap(false);
  $('wr').classList.remove('min');
  wdUI();
}

export function wdStep(dt) {
  const w = wd;
  w.t += dt;
  state.mode = w.g === 3 ? 'bike' : 'run';
  if (w.home) w.g = w.main ? 2 : 0;
  const v = [0, 1.35, 3.05, 4.6][w.g];
  state.speed = 0;
  if (w.g === 3) {
    state.ph += dt * 6.2;
    state.wheel += v * dt;
    state.stopK = 0;
  } else {
    state.vS += (v - state.vS) * Math.min(1, dt * 4);
    state.runT += (dt * state.vS) / Athlete.stride(state.vS, state.gs);
  }
  state.surf = 0;
  state.shake = state.land = 0;
  const H = innerHeight,
    W = innerWidth,
    P = W < H,
    mn = !w.home && $('wr').classList.contains('min'),
    T1 = w.home ? '' : TABS[w.tab][0],
    B = w.g === 3,
    top = state.me.data.top,
    face = /Mặt|Mũ|Phụ/.test(T1);
  // góc xoay: kéo tay có quán tính, tự xoay lại sau 3 giây; xem mặt thì chỉ lắc qua lại
  if (w.drag) {
    w.sw = null;
  } else if (w.go !== null) {
    w.an = ease(w.an, w.go, 6, dt);
    if (Math.abs(w.go - w.an) < 0.004) w.go = null;
  } else if (Math.abs(w.vel) > 0.05) {
    w.an += w.vel * dt;
    w.vel *= Math.exp(-dt * 2.6);
  } else if (w.spin) {
    if ((w.hold -= dt) < 0) {
      w.rs = Math.min(1, (w.rs || 0) + dt);
      if (face && !mn) {
        w.sw = (w.sw ?? 0) + dt * 0.7;
        const c = Math.round(w.an / (2 * PI)) * 2 * PI;
        w.an = ease(w.an, c + 0.95 * Math.sin(w.sw + 0.4), 1.6 * w.rs, dt);
      } else {
        w.sw = null;
        w.an += dt * 0.55 * w.rs;
      }
    } else w.rs = 0;
  }
  const pT = P ? (mn ? 118 : w.home ? $('hm').offsetHeight : H * 0.5) : 0,
    wT = P || mn ? 0 : Math.min(420, W * 0.46);
  w.ph = w.ph === null ? pT : ease(w.ph, pT, 9, dt);
  w.pw = w.pw === undefined ? wT : ease(w.pw, wT, 9, dt);
  const ph2 = w.ph,
    pw = w.pw,
    tb = 54,
    bb = 58,
    vh = (H - ph2 - tb - bb) / H,
    vw2 = (W - pw) / W;
  // toàn thân: khung hình cố định để thấy cao thấp thật
  const T0 = 1.75;
  let cy = T0 * 0.455,
    h = Math.max(T0, top) * 1.22;
  if (!mn) {
    if (face) {
      cy = B ? 1.42 * state.bikeM.G.k : top * 0.87;
      h = B ? 0.9 : 0.56;
    } else if (/Giày/.test(T1) && !B) {
      cy = 0.2;
      h = 0.62;
    } else if (/Áo/.test(T1)) {
      cy = B ? 1.15 : top * 0.7;
      h = 1.0;
    } else if (/Quần/.test(T1) && !B) {
      cy = top * 0.3;
      h = 1.15;
    } else if (B) {
      cy = 0.78;
      h = 2.0;
    }
  } else if (B) {
    cy = 0.78;
    h = 2.0;
  }
  const f = 26,
    tn = Math.tan((f * PI) / 360),
    R = B ? 1.08 : 0.6,
    full = h > 1.5,
    wide = full ? R * 2.12 : h * 0.7;
  const d = Math.max(h / (2 * tn * vh), wide / (2 * tn * (W / H) * vw2) + (full ? R * 0.6 : 0)) * w.z;
  w.cy = ease(w.cy ?? cy, cy, 6, dt);
  w.d = ease(w.d ?? d, d, 6, dt);
  w.R = ease(w.R ?? R, R, 7, dt);
  state.heading = w.az - PI - w.an;
  studio.position.set(pos.x, pos.y, pos.z);
  studio.tt.scale.set(w.R, 1, w.R);
  studio.tt.rotation.y = state.heading;
  {
    const ru = studio.ru,
      sx = Math.cos(w.az),
      sz = -Math.sin(w.az);
    ru.visible = !B && !w.main && (w.home || !/Mặt|Mũ|Phụ|Áo|Quần|Giày/.test(T1));
    ru.position.set(-sx * 0.66 - sz * -0.5, 0.022, -sz * 0.66 - sx * 0.5);
    ru.rotation.y = w.az;
    studio.mk.position.y = top;
  }
  const ce = Math.cos(w.el),
    se = Math.sin(w.el);
  cam.position.set(
    pos.x + Math.sin(w.az) * w.d * ce,
    Math.max(pos.y + 0.05, pos.y + w.cy + w.d * se),
    pos.z + Math.cos(w.az) * w.d * ce,
  );
  cam.up.set(0, 1, 0);
  cam.lookAt(pos.x, pos.y + w.cy, pos.z);
  cam.fov = f;
  cam.setViewOffset(W, H, pw / 2, (ph2 + bb - tb) / 2, W, H);
  cp.copy(cam.position);
  const q = ((Math.round(w.an / (PI / 2)) % 4) + 4) % 4;
  if (q !== w.q) {
    w.q = q;
    document.querySelectorAll('#wa [data-w]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.w === q));
  }
}

const chipT = {
  R: () => Object.entries(RUNS).map(([k, v]) => [k, v[0]]),
  W: () => Object.entries(WALKS).map(([k, v]) => [k, v[0]]),
  pre: () => [...Object.keys(PRE).map((k) => [k, k]), ['?', 'Ngẫu nhiên']],
};
let wdR = 0;
export function wdSet(k, v) {
  if (k === '_pre') state.look = { ...(v === '?' ? rand() : PRE[v]), gr: state.look.gr, grow: state.look.grow };
  else state.look = { ...state.look, [k]: v };
  if (k === 'g' && v === 'f' && /^short/.test(state.look.hair)) state.look.hair = 'pony';
  if (k === 'g' && v === 'm' && /pony|bun|long|braid|bangs/.test(state.look.hair)) state.look.hair = 'short2';
  if (k === 'g') state.look.h = BD[v].avg;
  // đổi giới tính hoặc kiểu cơ thể thì số đo về chuẩn của kiểu đó
  if (k === 'g' || k === 'body' || k === '_std') for (const n of KEYS) delete state.look['m_' + n];
  delete state.look._std;
  state.look = fix(state.look);
  if (/^(run|walk|step|arm|knee|lean)$/.test(k)) {
    state.gs = sty(state.look);
    state.me.style(state.gs);
    if (k === 'run') wd.g = 2;
    if (k === 'walk') wd.g = 1;
    save.set('look', state.look);
  } else
    dressMe().then(() => {
      if (wd && !wd.home) figure();
    });
  if (/^(bike|bikec|helm|helmc)$/.test(k)) wd.g = 3;
  if (/^hat/.test(k) && wd.g === 3) wd.g = 0;
}

export function wdUI() {
  $('wsp').setAttribute('aria-pressed', wd.spin);
  wd.q = -1;
  const el = $('wb'),
    y = el.scrollTop,
    xs = [...el.querySelectorAll('.ch')].map((e) => e.scrollLeft);
  $('wt2').innerHTML = TABS.map((t, i) => `<button data-t="${i}" aria-pressed="${i === wd.tab}">${t[0]}</button>`).join(
    '',
  );
  $('wg').innerHTML = ['Đứng', 'Đi bộ', 'Chạy', 'Đạp xe']
    .map((t, i) => `<button data-g="${i}" aria-pressed="${i === wd.g}">${t}</button>`)
    .join('');
  el.innerHTML = TABS[wd.tab][1]
    .filter((r) => {
      const w = r[4] && typeof r[4] === 'function' ? r[4] : null;
      return !w || w(state.look);
    })
    .map((r) => {
      const [k, l, t] = r,
        v = state.look[k];
      let h = '';
      const L = typeof t === 'function' ? t(state.look) : chipT[t] ? chipT[t]() : t;
      if (Array.isArray(L))
        h = `<div class="ch${k === '_pre' ? ' gr' : ''}">${L.map(([a, b]) => `<button data-k2="${k}" data-v="${a}" aria-pressed="${a == v}">${b}${tag(k, a)}</button>`).join('')}</div>`;
      else if (t === 'col' || t === 'sw')
        h = `<div class="ch cl">${r[3]
          .map((c) => {
            const [a, b] = t === 'sw' ? c : [c, c];
            return `<button data-k2="${k}" data-v="${a}" aria-pressed="${a === v}" aria-label="${l} ${b}" style="background:${b}"></button>`;
          })
          .join('')}</div>`;
      else if (t === 'tog')
        h = `<div class="ch"><button data-k2="${k}" data-v="1" data-n="1" aria-pressed="${!!v}">Có${tag(k, 1)}</button><button data-k2="${k}" data-v="0" data-n="1" aria-pressed="${!v}">Không</button></div>`;
      else if (t === 'cm') {
        const c = sizes(state.look)[k.slice(2)],
          n = normal(state.look.g, state.look.body, state.look.h)[k.slice(2)];
        h = `<div class="rg"><input type="range" data-r="${k}" data-u=" cm" min="${r[3]}" max="${r[4]}" step="${r[5]}" value="${c}" aria-label="${l}"><output>${rgT(c, ' cm')}</output></div><small>Chuẩn: ${rgT(n, ' cm')}</small>`;
      } else if (t === 'range') {
        const [, , , a, b, s, u] = r;
        h = `<div class="rg"><input type="range" data-r="${k}" data-u="${u}" min="${a}" max="${b}" step="${s}" value="${v}" aria-label="${l}"><output>${rgT(v, u)}</output></div>`;
      }
      return `<div class="rw">${l ? `<b>${l}</b>` : ''}${h}</div>`;
    })
    .join('');
  if (/Người|Số đo/.test(TABS[wd.tab][0])) {
    el.insertAdjacentHTML('afterbegin', '<div class="fg" id="fg"></div>');
    figure();
  }
  el.scrollTop = y;
  el.querySelectorAll('.ch').forEach((e, i) => {
    if (xs[i]) e.scrollLeft = xs[i];
  });
  const L = cart(),
    n = L.reduce((a, x) => a + x.price, 0);
  $('wq2').textContent = L.length ? 'Bỏ ra' : 'Ngẫu nhiên';
  $('wx').textContent = L.length ? `Mua ${L.length} món: ${n.toLocaleString('vi-VN')} xu` : 'Xong';
  $('wxu').hidden = !shopping();
  if (shopping())
    $('wxu').textContent =
      `Bạn có ${Math.floor(career.g.xu).toLocaleString('vi-VN')} xu` +
      (n > career.g.xu ? `, thiếu ${Math.ceil(n - career.g.xu).toLocaleString('vi-VN')}` : '');
}
const tag = (k, v) =>
  shopping() && SHOP.wear[k] && !shop.owned(career.g, k, v)
    ? `<small>${shop.price(k, v).toLocaleString('vi-VN')} xu</small>`
    : '';

// Tóm tắt vóc dáng: chiều cao, cân nặng ước tính từ thể tích, BMI
function figure() {
  const f = state.me?.data.fig,
    o = state.look,
    el = $('fg');
  if (!f || !el) return;
  const bmi = f.kg / (o.h / 100) ** 2;
  el.innerHTML = `<b>${o.h} cm · khoảng ${Math.round(f.kg)} kg · BMI ${bmi.toFixed(1).replace('.', ',')}</b><span>Ngực ${Math.round(f.m.nguc)} · Eo ${Math.round(f.m.eo)} · Mông ${Math.round(f.m.mong)}</span><button data-k2="_std" data-v="1">Về số đo chuẩn</button>`;
}
const rgT = (v, u) =>
  u === '%' ? Math.round(v * 100) + '%' : u === '°' ? (v * 9).toFixed(0) + '°' : String(v).replace('.', ',') + u;
$('wr').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || !wd || b.id === 'wh' || b.closest('#wa')) return;
  const d = b.dataset;
  if (d.t) {
    wd.tab = +d.t;
    wd.z = 1;
    wd.el = 0.07;
    wd.vel = 0;
    {
      const e = 0.35 - wd.an;
      wd.go = wd.an + Math.atan2(Math.sin(e), Math.cos(e));
      wd.hold = 1.5;
    }
    $('wb').scrollTop = 0;
    $('wb').innerHTML = '';
    if (/Xe đạp/.test(TABS[wd.tab][0])) wd.g = 3;
    else if (/Dáng/.test(TABS[wd.tab][0]) && (wd.g === 3 || !wd.g)) wd.g = 2;
    else if (wd.tab && wd.g) wd.g = 0;
  } else if (d.g) wd.g = +d.g;
  else if (d.k2) wdSet(d.k2, d.n ? +d.v : d.v);
  else if (b.id === 'wx') {
    const L = cart();
    if (!L.length) return closeWd();
    if (shop.buyWear(career.g, state.look)) {
      career.g.eq = shop.eqOf(state.look);
      store();
      [1568, 2093].forEach((f, i) => tone(f, 0.06, 0.25, i * 0.07));
      note('Đã mua, bạn đang mặc luôn', 2000);
    } else note('Chưa đủ xu. Bấm Bỏ ra để trả lại đồ đang thử', 2600);
  } else if (b.id === 'wq2') {
    if (cart().length) putBack();
    else wdSet('_pre', '?');
  }
  wdUI();
});
$('wr').addEventListener('input', (e) => {
  const r = e.target.dataset.r;
  if (!r) return;
  const v = +e.target.value;
  e.target.nextElementSibling.textContent = rgT(v, e.target.dataset.u);
  clearTimeout(wdR);
  wdR = setTimeout(() => wdSet(r, v), /^(h|m_)/.test(r) ? 120 : 0);
});
{
  const el = rd.domElement,
    P = new Map();
  let pd = 0,
    lt2 = 0;
  el.addEventListener('pointerdown', (e) => {
    if (!wd) return;
    P.set(e.pointerId, [e.clientX, e.clientY]);
    try {
      el.setPointerCapture(e.pointerId);
    } catch {}
    wd.drag = true;
    wd.vel = 0;
    wd.go = null;
    pd = 0;
    lt2 = e.timeStamp;
  });
  el.addEventListener('pointermove', (e) => {
    const p = P.get(e.pointerId);
    if (!wd || !p) return;
    const dx = e.clientX - p[0],
      dy = e.clientY - p[1];
    p[0] = e.clientX;
    p[1] = e.clientY;
    if (P.size > 1) {
      const [a, b] = [...P.values()],
        d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pd) wd.z = Math.max(0.45, Math.min(1.5, (wd.z * pd) / d));
      pd = d;
      return;
    }
    const k = dx * 0.0105,
      q = Math.max(0.004, (e.timeStamp - lt2) / 1000);
    lt2 = e.timeStamp;
    wd.an -= k;
    wd.vel = wd.vel * 0.6 - Math.max(-9, Math.min(9, k / q)) * 0.4;
    wd.el = Math.max(-0.02, Math.min(1.05, wd.el + dy * 0.005));
  });
  for (const n of ['pointerup', 'pointercancel'])
    el.addEventListener(n, (e) => {
      P.delete(e.pointerId);
      pd = 0;
      if (wd && !P.size) {
        wd.drag = false;
        wd.hold = 3;
        if (e.timeStamp - lt2 > 90) wd.vel = 0;
      }
    });
  el.addEventListener(
    'wheel',
    (e) => {
      if (wd) wd.z = Math.max(0.45, Math.min(1.5, wd.z * Math.exp(e.deltaY * 0.001)));
    },
    { passive: true },
  );
  $('wa').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || !wd) return;
    if (b.id === 'wsp') {
      wd.spin = !wd.spin;
      wd.hold = 0;
      wd.vel = 0;
      wd.go = null;
    } else {
      const t = (+b.dataset.w * PI) / 2;
      let d = t - wd.an;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      wd.go = wd.an + d;
      wd.vel = 0;
      wd.spin = false;
    }
    $('wsp').setAttribute('aria-pressed', wd.spin);
  });
  $('wh').addEventListener('click', () => $('wr').classList.toggle('min'));
}

// Điện thoại: nhắn tin và gọi huấn luyện viên. Mở được ở màn hình chủ và cả khi đang ở công viên.
import * as R from '../game/rules.js';
import * as chat from '../coach/chat.js';
import { state } from '../state.js';
import { save } from '../storage/index.js';
import { $ } from '../world/core.js';
import { on, emit } from '../game/events.js';
import { career, live, store } from '../game/career.js';
import { keys } from '../game/player.js';
import { tone } from '../world/ambience.js';
import { speak, hush } from './speak.js';

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const ico = {
  back: '<path d="M15 5 8 12l7 7"/>',
  call: '<path d="M6 3h3l2 5-2.500 1.500a11 11 0 0 0 5 5L15 12l5 2v3a3 3 0 0 1-3 3A14 14 0 0 1 3 6a3 3 0 0 1 3-3z"/>',
  send: '<path d="M4 12h15M13 6l6 6-6 6"/>',
};
const svg = (k) =>
  `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ico[k]}</svg>`;
let typing = false,
  call = null, // { s: 'ring'|'talk'|'end', line, t }
  timer = 0;
export const phoneOpen = () => $('ph').classList.contains('open');
const CALL = ['Hôm nay tập gì?', 'Mình thấy mệt', 'Xin nghỉ hôm nay', 'Nên mua gì?'];

function draw() {
  const g = career.g,
    N = chat.D.name;
  if (!g) return;
  const top = `<div class="pt"><span>${R.clock(g.min)}</span><span>Ngày ${g.day}</span></div>`;
  if (call) {
    const m = Math.floor(call.t / 60),
      s = String(Math.floor(call.t % 60)).padStart(2, '0');
    $('phs').innerHTML =
      `<div class="cal">${top}<div class="av big${call.s === 'ring' ? ' ring' : ''}">${N.at(4)}</div><b>${N}</b><span id="pcs">${call.s === 'ring' ? 'Đang gọi…' : call.s === 'end' ? 'Đã kết thúc' : `${m}:${s}`}</span><p id="pcl" aria-live="polite">${esc(call.line)}</p><div class="pq">${call.s === 'talk' ? CALL.map((t) => `<button data-p="ask">${t}</button>`).join('') : ''}</div><button class="hang" data-p="hang" aria-label="Kết thúc cuộc gọi">${svg('call')}</button></div>`;
    return;
  }
  let d = 0;
  const L = g.chat
    .map((m) => {
      const h = m.d !== d ? `<i>Ngày ${m.d}</i>` : '';
      d = m.d;
      return `${h}<div class="${m.me ? 'me' : 'co'}">${esc(m.t)}</div>`;
    })
    .join('');
  const old = $('pin')?.value ?? '';
  $('phs').innerHTML =
    `${top}<div class="ph1"><button data-p="close" aria-label="Đóng điện thoại">${svg('back')}</button><div class="av">${N.at(4)}</div><div><b>${N}</b><span>${typing ? 'đang nhập…' : 'Huấn luyện viên'}</span></div><button class="cl1" data-p="call" aria-label="Gọi">${svg('call')}</button></div>` +
    `<div id="pml">${L}${typing ? '<div class="co ty"><u></u><u></u><u></u></div>' : ''}</div>` +
    `<div class="pq">${chat.D.quick.map((t) => `<button data-p="quick">${t}</button>`).join('')}</div>` +
    `<form id="pf"><input id="pin" maxlength="200" autocomplete="off" enterkeyhint="send" placeholder="Nhắn cho huấn luyện viên"><button data-p="send" aria-label="Gửi">${svg('send')}</button></form>` +
    `<button class="rd" data-p="read" aria-pressed="${save.get('read', false)}">Đọc to lời nhắc khi đang tập: ${save.get('read', false) ? 'Bật' : 'Tắt'}</button>`;
  $('pin').value = old;
  $('pml').scrollTop = 1e6;
}
export function openPhone() {
  if (!career.g || !career.on) return;
  $('sheet').classList.remove('open');
  $('day').classList.remove('open');
  for (const k in keys) keys[k] = false;
  state.paused = true;
  state.speed = state.vS = 0;
  career.g.unread = 0;
  store();
  $('ph').classList.add('open');
  draw();
  emit('phone');
}
export function closePhone() {
  if (!phoneOpen()) return;
  hang(true);
  $('pin')?.blur();
  clearTimeout(timer);
  typing = false;
  if (career.g) career.g.unread = 0;
  $('ph').classList.remove('open');
  state.paused = false;
  emit('phone');
  if (live()) emit('status');
}
// Gửi một câu: trả lời được tính ngay và lưu ngay, chỉ hiện chậm một chút cho giống đang nhập
export function send(text) {
  const t = text.trim(),
    g = career.g;
  if (!t || typing) return;
  const c = R.clock(g.min);
  chat.push(g, t, 1, c);
  typing = true;
  draw();
  const a = chat.reply(g, t);
  timer = setTimeout(
    () => {
      typing = false;
      chat.push(g, a.text, 0, c);
      g.unread = 0;
      store();
      tone(1320, 0.05, 0.12);
      if (phoneOpen()) draw();
    },
    500 + Math.min(900, a.text.length * 8),
  );
}

// ---- gọi điện
let ringT = 0,
  tick = 0;
async function say(line) {
  const c = call;
  c.line = line;
  draw();
  await speak(line);
}
export function dial() {
  if (call || typing) return;
  call = { s: 'ring', line: '', t: 0 };
  draw();
  const ring = () => {
    tone(440, 0.07, 0.9);
    tone(480, 0.07, 0.9);
  };
  ring();
  const c = call;
  ringT = setTimeout(() => {
    if (call !== c) return;
    c.s = 'talk';
    tick = setInterval(() => {
      if (call !== c) return clearInterval(tick);
      c.t++;
      const e = $('pcs');
      if (e && c.s === 'talk') e.textContent = `${Math.floor(c.t / 60)}:${String(c.t % 60).padStart(2, '0')}`;
    }, 1000);
    say(chat.callHi(career.g));
  }, 1700);
}
function hang(now) {
  if (!call) return;
  clearTimeout(ringT);
  clearInterval(tick);
  hush();
  const g = career.g;
  if (call.s === 'talk') {
    chat.push(g, `Cuộc gọi ${Math.floor(call.t / 60)}:${String(call.t % 60).padStart(2, '0')}`, 1, R.clock(g.min));
    store();
  }
  call = null;
  if (!now) draw();
}
$('ph').addEventListener('click', (e) => {
  if (e.target.id === 'ph') return closePhone();
  const b = e.target.closest('[data-p]');
  if (!b) return;
  const p = b.dataset.p;
  if (p === 'close') closePhone();
  else if (p === 'call') dial();
  else if (p === 'hang') hang();
  else if (p === 'quick') send(b.textContent);
  else if (p === 'ask') {
    const a = chat.reply(career.g, b.textContent);
    store();
    say(a.text);
  } else if (p === 'read') {
    const v = !save.get('read', false);
    save.set('read', v);
    draw();
    if (v) speak('Mình sẽ đọc to lời nhắc khi bạn đang tập.');
  }
});
$('ph').addEventListener('submit', (e) => {
  e.preventDefault();
  const i = $('pin'),
    t = i.value;
  i.value = '';
  send(t);
  $('pin').focus();
});
// gõ chữ trong điện thoại không được điều khiển nhân vật
for (const n of ['keydown', 'keyup'])
  $('ph').addEventListener(n, (e) => {
    if (e.code === 'Escape' && n === 'keydown') closePhone();
    e.stopPropagation();
  });
on('voice', (t) => save.get('read', false) && speak(t));

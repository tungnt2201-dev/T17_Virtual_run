// Cầu nối giữa luật chơi (rules.js) và phần 3D: nhận chuyển động, việc vừa xảy ra; tự lưu; báo tin cho giao diện.
import * as R from './rules.js';
import * as coach from '../coach/coach.js';
import * as chat from '../coach/chat.js';
import { S as SHOP } from '../shop/shop.js';
import { save } from '../storage/index.js';
import { on, emit } from './events.js';

export const career = {
  on: false, // đang chơi kiểu nhập vai (false: tự do như bản trước)
  g: null, // nhân vật; null khi chưa tạo
  out: false, // đang ở ngoài công viên
  fast: false, // đang bấm giữ để chạy nhanh
};
export const live = () => career.on && career.out && career.g !== null;

let saveT = 0,
  tickT = 0,
  fastT = 0,
  cueT = 0,
  up = 0;
const cueAt = {};
export const store = () => {
  saveT = 0;
  if (career.g) save.setGame(career.g);
};
export function init(enabled) {
  career.on = enabled;
  career.g = R.repair(save.game());
}
export function create(opt) {
  career.g = R.newGame(opt);
  chat.push(career.g, chat.welcome(career.g), 0, R.clock(career.g.min));
  store();
}
export function goOut() {
  career.out = true;
  career.fast = false;
  cueT = -8; // chờ một lát rồi mới nhắc
  for (const k in cueAt) delete cueAt[k];
  store();
}
export function goIn() {
  career.out = false;
  career.fast = false;
  store();
}

// Tốc độ tối đa thật sự của nhân vật lúc này
export function topSpeed(max, bike) {
  const g = career.g;
  if (R.exhausted(g)) return Math.min(max, bike ? R.B.speed.exhaustedBike : R.B.speed.exhaustedRun);
  return max * R.speedK(g, bike);
}
export const EASY = R.B.speed.easy;
export const TIME = R.B.timeScale;

const say = (text, ms = 4200) => emit('note', { text, ms });
function rewards(n) {
  const g = career.g,
    c = R.checkQuests(g);
  n += c.up;
  for (const q of c.done)
    say(q.id === 'coach' ? coach.live(g, 'done') : `Xong nhiệm vụ: ${q.text}. +${q.xp} XP, +${SHOP.earn.quest} xu`);
  if (c.done.length) (store(), emit('quest'));
  if (n) (say(`Lên cấp ${g.level}! Năng lượng tối đa ${R.energyMax(g)}`, 5000), emit('level'), store());
}
// Mỗi khung hình khi ở ngoài. scale = 1 khi tốc độ đến từ cảm biến thật
export function frame(dt, m, v, top, bike, walk, scale) {
  const g = career.g,
    effort = v / Math.max(0.1, top);
  up += R.move(g, { km: (m * scale) / 1000, v, effort, bike, walk, sec: dt * scale });
  fastT = v > 0.3 && !walk && effort >= R.B.speed.fastFrom ? fastT + dt : 0;
  cueT += dt;
  saveT += dt;
  if ((tickT += dt) < 0.5) return;
  tickT = 0;
  rewards(up);
  up = 0;
  if (cueT > 14 || R.exhausted(g)) {
    const k = coach.cue(g, { fastSec: fastT, late: g.min >= R.B.lateFrom });
    if (k && !(cueAt[k] > cueClock())) {
      cueAt[k] = cueClock() + 100;
      cueT = 0;
      const t = coach.live(g, k);
      say(t, 5200);
      emit('voice', t);
    }
  }
  if (saveT > 15) store();
  emit('status');
}
const cueClock = () => performance.now() / 1000;

for (const e of ['jump', 'climb', 'greet', 'tap', 'sit'])
  on(e, () => {
    if (!live()) return;
    const n = career.g.today.sits;
    R.event(career.g, e);
    if (e === 'tap') say('Đã uống nước, cơ thể tỉnh hẳn', 2600);
    if (e === 'sit' && career.g.today.sits > n) say(`Nghỉ một lát: +${R.B.sit.energy} năng lượng`, 2600);
    rewards(0);
    emit('status');
  });
export function eat(item) {
  if (!career.g || !R.eat(career.g, item)) return false;
  store();
  emit('status');
  return true;
}
export function act(id) {
  if (!career.g || !R.doAct(career.g, id)) return false;
  rewards(0);
  store();
  return true;
}
export function sleep() {
  const r = R.sleep(career.g);
  for (const t of chat.morning(career.g)) chat.push(career.g, t, 0, R.clock(career.g.min));
  store();
  return r;
}
document.addEventListener('visibilitychange', () => document.hidden && store());

// Nhắn tin, gọi điện với huấn luyện viên: hiểu câu theo từ khóa, trả lời theo tình trạng nhân vật.
// Chạy trên máy, không cần mạng. Hàm thuần: trả về câu trả lời và việc cần đổi, không tự vẽ gì.
import D from '../../data/chat.json' with { type: 'json' };
import LV from '../../data/levels.json' with { type: 'json' };
import * as coach from './coach.js';
import * as shop from '../shop/shop.js';
export { D };

const km = (x) => (Math.round(x * 10) / 10).toString().replace('.', ',');
export const plain = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
const words = (s) => ` ${s.replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `;
// Gõ có dấu thì so có dấu (đau khác đâu), gõ không dấu thì so không dấu
export function intent(text) {
  const t = text.toLowerCase().normalize('NFC'),
    marks = plain(t) !== t,
    s = words(marks ? t : plain(t));
  for (const [k, L] of D.intents) if (L.some((w) => s.includes(` ${marks ? w : plain(w)} `))) return k;
  return 'unknown';
}
const brief = (g, day) => {
  const s = coach.session(g, day);
  return s.type === 'rest'
    ? 'nghỉ'
    : `${s.name.toLowerCase()} ${km(s.km)} km${s.fast ? `, trong đó ${km(s.fast)} km nhanh` : ''}`;
};
const WEAR = { shoe: 'giày', hat: 'mũ', watch: 'đồng hồ', top: 'áo', bike: 'xe' };
const NAME = { tempo: 'giày tập nhẹ', race: 'giày đua', cap: 'mũ lưỡi trai', singlet: 'áo ba lỗ', 1: 'đồng hồ tay' };
// Món đáng mua nhất lúc này
export function advise(g) {
  if (shop.shoeWear(g) > 0.8 && g.eq.shoe !== 'bare')
    return { item: 'đôi giày mới', price: shop.renewPrice(g.eq.shoe), why: 'giày đang đi đã mòn' };
  if (g.wear.tire < 30) return { item: 'công vá, bơm lốp', price: shop.S.service.tire.price, why: 'lốp sắp hỏng' };
  for (const [slot, v, why] of [
    ['hat', 'cap', 'đỡ mất nước khi nắng'],
    ['top', 'singlet', 'mát và nhẹ hơn áo phông'],
    ['shoe', 'tempo', 'đỡ tốn sức 6%'],
    ['watch', 1, 'kỹ thuật tăng nhanh hơn'],
  ])
    if (!shop.owned(g, slot, v)) return { item: NAME[v] ?? WEAR[slot], price: shop.price(slot, v), why };
  if (!g.house.includes('bed'))
    return { item: 'giường tốt', price: shop.S.house.bed.price, why: 'mỗi đêm hồi thêm 10 năng lượng' };
  return null;
}
export function fill(g, text) {
  const s = coach.session(g),
    next = LV.ranks[g.rank + 1],
    w = coach.weekOf(g.day),
    v = {
      today: brief(g),
      tomorrow: brief(g, g.day + 1),
      how: s.how,
      sore: Math.round(g.sore),
      soreTip: g.sore > 60 ? 'nên nghỉ hoặc đạp nhẹ.' : g.sore > 30 ? 'giãn cơ một lần sẽ đỡ.' : 'vẫn ổn.',
      energy: Math.round(g.energy),
      food: Math.round(g.food),
      water: Math.round(g.water),
      xu: Math.floor(g.xu),
      week: km(g.plan.weekKm),
      weekN: w + 1,
      weekRun: km(g.log.filter((r) => coach.weekOf(r.d) === w).reduce((a, r) => a + r.run, 0) + g.today.runKm),
      goal: coach.C.goals[g.plan.goal].name,
      shoeKm: Math.round(g.wear.shoe[g.eq.shoe] ?? 0),
      shoeLife: shop.S.fx.shoe[g.eq.shoe]?.life ?? 100,
      tire: Math.round(g.wear.tire),
      chain: Math.round(g.wear.chain),
      level: g.level,
      rank: LV.ranks[g.rank].name,
      nextRank: next ? `Lên ${next.name} cần cấp ${next.level} và chạy liền ${next.run} km.` : 'Đây là hạng cao nhất.',
      total: km(g.total.runKm + g.today.runKm),
      longest: km(g.best.longest),
      streak: g.streak,
      trend:
        g.streak >= 7
          ? 'Rất đều, cứ thế nhé.'
          : g.idle > 1
            ? 'Mấy hôm nay hơi thưa, mình bắt nhịp lại nhé.'
            : 'Đang vào nhịp rồi.',
    };
  return text.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);
}

// Trả lời một câu. act: việc giao diện cần làm sau đó ('plan': bài hôm nay đã đổi)
export function reply(g, text) {
  const k = intent(text),
    S = D.say,
    s = coach.session(g),
    W = coach.weekOf(g.day),
    out = (t, act) => ({ k, text: fill(g, t), act });
  const fresh = g.today.runKm + g.today.bikeKm < 0.3;
  switch (k) {
    case 'off':
      if (s.type === 'rest') return out(S.offAlready);
      if (g.quests[0].done) return out(S.offDone);
      if (!fresh) return out(S.offStarted);
      if (g.off && coach.weekOf(g.off) === W) return out(S.offLimit);
      g.off = g.day;
      g.quests[0] = coach.sessionQuest(coach.session(g));
      return out(S.offOk, 'plan');
    case 'easier':
    case 'harder': {
      if (g.plan.tuned === W + 1) return out(S.planLimit);
      const up = k === 'harder',
        cap = coach.C.goals[g.plan.goal].cap;
      if (up && g.sore > 50) return out(S.harderSore);
      if (up && g.plan.weekKm >= cap) return out(S.harderCap);
      g.plan.weekKm = Math.round(Math.min(cap, Math.max(8, g.plan.weekKm * (up ? 1.08 : 0.85))) * 10) / 10;
      g.plan.tuned = W + 1;
      if (fresh && !g.quests[0].done) g.quests[0] = coach.sessionQuest(coach.session(g));
      return out(up ? S.harderOk : S.easierOk, 'plan');
    }
    case 'today':
      return out(g.quests[0].done ? S.todayDone : S.today);
    case 'tired':
      return out(g.sore > 50 ? S.tiredSore : g.energy < 35 ? S.tiredLow : S.tiredOk);
    case 'shoe':
      return out(shop.shoeWear(g) > 0.8 ? S.shoeOld : S.shoeOk);
    case 'buy': {
      const a = advise(g);
      if (!a) return out(S.buyNone);
      const gap = a.price - Math.floor(g.xu);
      return out(
        S.buy
          .replace('{item}', a.item)
          .replace('{price}', a.price)
          .replace('{why}', a.why)
          .replace('{gap}', gap > 0 ? `Còn thiếu ${gap} xu.` : 'Bạn đủ xu rồi.'),
      );
    }
    default:
      return out(S[k]);
  }
}

export function push(g, text, me = 0, clock = '') {
  g.chat.push({ me, t: String(text).slice(0, 300), d: g.day, c: clock });
  if (g.chat.length > D.keep) g.chat.splice(0, g.chat.length - D.keep);
  if (!me) g.unread++;
}
// Tin huấn luyện viên chủ động gửi
export const welcome = (g) => fill(g, D.say.welcome);
export function morning(g) {
  const L = [fill(g, D.say.morning[g.plan.voice])],
    r = g.report;
  if (r?.week)
    L.push(
      `Tuần ${r.week.n}: chạy ${km(r.week.run)} km, đúng bài ${r.week.done}/${r.week.plan} buổi. ${r.week.tips[0] ?? ''}`.trim(),
    );
  if (r?.rankUp) L.push(`Chúc mừng bạn lên hạng ${r.rankUp}!`);
  if (shop.shoeWear(g) > 1) L.push(fill(g, D.say.shoeOld));
  if (g.sore > 65) L.push(fill(g, D.say.tiredSore));
  return L;
}
export const callHi = (g) => fill(g, D.say.callHi[g.plan.voice]);

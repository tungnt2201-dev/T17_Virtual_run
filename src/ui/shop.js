// Nội dung các quầy hàng. Chỉ vẽ và gọi luật trong shop/shop.js; khung bảng do home.js giữ.
import * as R from '../game/rules.js';
import * as shop from '../shop/shop.js';
import { career, store, live } from '../game/career.js';
import { state } from '../state.js';
import { emit } from '../game/events.js';
import { TABS } from '../character/wear.js';
import { KIOSKS, startJob } from '../shop/kiosks.js';
import { tone } from '../world/ambience.js';
import { note } from './menu.js';

const { S } = shop;
export const SHOPS = [
  ['food', 'Ăn uống'],
  ['gear', 'Đồ chạy'],
  ['bike', 'Xe'],
  ['care', 'Hồi phục'],
  ['house', 'Trong nhà'],
];
export const xu = (n) => Math.floor(n).toLocaleString('vi-VN') + ' xu';
const nameOf = (slot, v) => {
  for (const [, rows] of TABS)
    for (const r of rows) {
      if (r[0] !== slot) continue;
      const L = typeof r[2] === 'function' ? r[2]({ g: state.look.g }) : r[2];
      if (Array.isArray(L)) return L.find((x) => x[0] === v)?.[1] ?? v;
    }
  return v;
};
const row = (name, text, btn, act, why = '', cls = '') =>
  `<div class="it ${cls}"><b>${name}</b><small>${why || text}</small>${btn ? `<button data-h="${act}"${why ? ' aria-disabled="true"' : ''}>${btn}</button>` : ''}</div>`;
const effect = (f) =>
  [
    f.energy && `+${f.energy} năng lượng`,
    f.food && `no +${f.food}`,
    f.water && `nước ${f.water > 0 ? '+' : ''}${f.water}`,
    f.sore && `bớt mỏi ${f.sore}`,
    f.pocket ? 'mang theo được' : 'dùng tại chỗ',
  ]
    .filter(Boolean)
    .join(', ');
const meter = (label, v, bad) =>
  `<div class="br ${v < bad ? 'bad' : v < 50 ? 'mid' : ''}"><span>${label}</span><i><b style="width:${v}%"></b></i><em>${Math.round(v)}%</em></div>`;

const V = {
  food: (g) =>
    `<p>Túi: ${shop.bagUsed(g)}/${shop.bagSize(g)} món${shop.bagSize(g) < 7 ? '. Đeo vest nước hoặc ba lô thì mang được nhiều hơn.' : ''}</p>` +
    Object.entries(S.food)
      .map(([k, f]) =>
        row(f.name + (g.bag[k] ? ` (có ${g.bag[k]})` : ''), effect(f), xu(f.price), 'food:' + k, shop.cantFood(g, k)),
      )
      .join(''),
  gear: (g) => {
    const w = Math.max(0, 100 - 100 * shop.shoeWear(g)),
      v = g.eq.shoe,
      p = shop.renewPrice(v);
    return (
      (v === 'bare'
        ? ''
        : `<div class="cd"><small>Giày đang đi</small><b>${nameOf('shoe', v)}, đã chạy ${Math.round(g.wear.shoe[v] ?? 0)} km</b>${meter('Độ bền', w, 20)}${w < 60 ? `<div class="ch gr"><button data-h="renew"${g.xu < p ? ' aria-disabled="true"' : ''}>Thay đôi mới cùng loại: ${xu(p)}</button></div>` : ''}</div>`) +
      `<div class="ch gr"><button class="go2" data-h="try">Thử đồ trên bàn xoay</button></div>` +
      ['tempo', 'race', 'sneak', 'strap']
        .map((k) =>
          row(
            nameOf('shoe', k),
            S.fx.shoe[k].text + `, bền ${S.fx.shoe[k].life} km`,
            shop.owned(g, 'shoe', k) ? 'Mang' : xu(shop.price('shoe', k)),
            'try:shoe=' + k,
          ),
        )
        .join('') +
      [
        ['watch', 1, 'Đồng hồ tay', 'Kỹ thuật tăng nhanh hơn 20%'],
        ['pack', 'vest', 'Vest nước', 'Mang thêm 3 món'],
        ['hat', 'cap', 'Mũ lưỡi trai', 'Đỡ mất nước 8%'],
        ['ear', 'buds', 'Tai nghe', 'Ý chí tăng nhanh hơn 15%'],
      ]
        .map(([s, k, n, t]) => row(n, t, shop.owned(g, s, k) ? 'Mang' : xu(shop.price(s, k)), `try:${s}=${k}`))
        .join('')
    );
  },
  bike: (g) =>
    `<div class="cd"><small>Xe đang dùng</small><b>${nameOf('bike', g.eq.bike)}</b>${meter('Lốp', g.wear.tire, 30)}${meter('Xích', g.wear.chain, 30)}<div class="ch gr">${Object.entries(
      S.service,
    )
      .map(
        ([k, s]) =>
          `<button data-h="serv:${k}"${g.wear[k] >= 99 || g.xu < s.price ? ' aria-disabled="true"' : ''}>${s.name}: ${xu(s.price)}</button>`,
      )
      .join('')}</div></div>` +
    Object.entries(S.fx.bike)
      .map(([k, f]) =>
        row(
          nameOf('bike', k),
          f.text,
          g.eq.bike === k ? 'Đang dùng' : shop.owned(g, 'bike', k) ? 'Dùng' : xu(shop.price('bike', k)),
          'try:bike=' + k,
        ),
      )
      .join('') +
    once(g, 'part'),
  care: (g) =>
    `<p>Mỏi cơ hiện tại: ${Math.round(g.sore)}/100. Trên 60 thì tập kém hiệu quả.</p>` +
    Object.entries(S.care)
      .map(([k, c]) =>
        row(
          c.name,
          `Bớt mỏi ${c.sore}${c.recovery ? ', tăng chỉ số hồi phục' : ''}`,
          xu(c.price),
          'care:' + k,
          shop.cantCare(g, k),
        ),
      )
      .join(''),
  house: (g) => once(g, 'house'),
};
const once = (g, kind) =>
  Object.entries(S[kind])
    .map(([k, it]) =>
      g[kind].includes(k)
        ? row(it.name, it.text, '', '', '', 'own')
        : row(it.name, it.text, xu(it.price), `once:${kind}=${k}`),
    )
    .join('');
export const shopView = (g, tab, at) => (at ? jobCard(g, at) : '') + V[tab](g);
function jobCard(g, at) {
  if (g.job)
    return `<div class="cd up"><small>Đang giao đồ</small><b>Tới ${KIOSKS[g.job.to].place.toLowerCase()}: ${g.job.pay} xu</b></div>`;
  if (!shop.canJob(g)) return '';
  return `<div class="it job"><b>Giao đồ giúp quán</b><small>Mang gói hàng tới tiệm khác trong công viên, 30 đến 80 xu. Hôm nay còn ${S.earn.jobsPerDay - g.today.jobs} chuyến.</small><button data-h="job">Nhận</button></div>`;
}
const paid = (t) => {
  store();
  emit('status');
  [1568, 2093].forEach((f, i) => tone(f, 0.06, 0.25, i * 0.07));
  note(t, 2200);
};
const poor = (g, p) => note(g.xu < p ? `Chưa đủ xu, còn thiếu ${xu(Math.ceil(p - g.xu))}` : 'Chưa cần', 2200);
export const SHOPDO = {
  food: (k) => {
    const g = career.g,
      why = shop.cantFood(g, k);
    if (why) return note(why, 2000);
    shop.buyFood(g, k, R.give);
    paid(
      S.food[k].pocket ? `Đã cho ${S.food[k].name.toLowerCase()} vào túi` : `Đã dùng ${S.food[k].name.toLowerCase()}`,
    );
  },
  renew: () =>
    shop.renewShoe(career.g) ? paid('Đã thay giày mới') : poor(career.g, shop.renewPrice(career.g.eq.shoe)),
  serv: (k) => (shop.service(career.g, k) ? paid(S.service[k].name + ' xong') : poor(career.g, S.service[k].price)),
  care: (k) => {
    const why = shop.cantCare(career.g, k);
    if (why) return note(why, 2000);
    shop.buyCare(career.g, k, R.give);
    paid(`${S.care[k].name} xong, mỏi còn ${Math.round(career.g.sore)}`);
  },
  once: (v) => {
    const [kind, k] = v.split('=');
    shop.buyOnce(career.g, kind, k)
      ? paid(`Đã mua ${S[kind][k].name.toLowerCase()}`)
      : poor(career.g, S[kind][k].price);
  },
  job: (at) => {
    const j = startJob(at, state.mode === 'bike');
    if (j)
      note(`Mang tới ${KIOSKS[j.to].place.toLowerCase()} trong ${j.left} giây. Đi theo mũi tên và cột sáng.`, 5000);
    return !!j && live();
  },
};

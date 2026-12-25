// Vẽ lại từ bản đồ OpenStreetMap (toạ độ điểm ảnh z18 -> mét)
import { smooth, offset } from './geo.js';
export { smooth, offset };
const S = 0.6407,
  OX = 706,
  OY = 560;
export const m = (x, y) => [(x - OX) * S, (y - OY) * S];
const P = (a) => a.map(([x, y]) => m(x, y));
export const park = smooth(
  P([
    [503, 291],
    [535, 270],
    [612, 288],
    [668, 299],
    [703, 328],
    [760, 340],
    [800, 336],
    [850, 350],
    [925, 372],
    [1008, 390],
    [1026, 420],
    [985, 520],
    [955, 592],
    [922, 650],
    [918, 690],
    [885, 775],
    [845, 830],
    [790, 885],
    [735, 908],
    [700, 895],
    [640, 830],
    [601, 770],
    [560, 718],
    [525, 680],
    [490, 630],
    [460, 590],
    [450, 545],
    [460, 490],
    [478, 400],
    [490, 330],
  ]),
  true,
  3,
);
export const lake = smooth(
  P([
    [590, 530],
    [597, 508],
    [615, 492],
    [637, 487],
    [648, 497],
    [643, 512],
    [636, 532],
    [641, 556],
    [660, 578],
    [690, 592],
    [720, 595],
    [750, 583],
    [770, 558],
    [777, 536],
    [771, 522],
    [782, 511],
    [805, 506],
    [832, 512],
    [850, 530],
    [856, 555],
    [848, 580],
    [832, 610],
    [825, 640],
    [818, 670],
    [811, 700],
    [808, 722],
    [795, 740],
    [770, 748],
    [742, 740],
    [725, 722],
    [705, 705],
    [690, 690],
    [680, 660],
    [668, 637],
    [645, 620],
    [615, 600],
    [596, 570],
  ]),
  true,
  1.2,
);
export const plaza = { c: m(706, 540), r: 24 };
export const fountain = { c: m(742, 384), r: 5.4 };
export const east = { c: m(868, 613), r: 14 };
export const axisA = m(741, 405),
  axisB = m(714, 500);
const path = (pts, w, kind, closed = false) => ({ pts: smooth(P(pts), closed, 1), w, kind, closed });
export const loopPx = [
  [575, 535],
  [581, 505],
  [602, 482],
  [634, 473],
  [657, 480],
  [676, 492],
  [706, 488],
  [738, 494],
  [762, 502],
  [785, 496],
  [811, 493],
  [840, 499],
  [863, 522],
  [871, 556],
  [862, 588],
  [846, 614],
  [838, 646],
  [832, 676],
  [824, 706],
  [821, 732],
  [803, 753],
  [769, 763],
  [736, 755],
  [713, 736],
  [695, 716],
  [678, 698],
  [667, 668],
  [656, 646],
  [637, 633],
  [606, 614],
  [584, 578],
];
export const paths = [
  path(loopPx, 5.2, 'asphalt', true),
  path(
    [
      [438, 472],
      [500, 498],
      [545, 518],
      [582, 535],
    ],
    8,
    'asphalt',
  ),
  path(
    [
      [570, 714],
      [618, 722],
      [660, 738],
      [705, 742],
    ],
    6.5,
    'asphalt',
  ),
  path(
    [
      [716, 374],
      [690, 369],
      [640, 378],
      [590, 395],
      [555, 420],
      [535, 450],
      [524, 490],
      [519, 540],
      [522, 580],
      [540, 606],
      [553, 630],
      [562, 660],
      [585, 684],
      [610, 702],
      [650, 737],
      [690, 764],
      [725, 787],
      [770, 799],
      [805, 801],
      [830, 790],
      [829, 760],
      [826, 730],
    ],
    3,
    'paver',
  ),
  path(
    [
      [766, 384],
      [785, 372],
      [820, 366],
      [870, 370],
      [910, 385],
      [935, 410],
      [938, 450],
      [930, 490],
      [915, 520],
      [905, 560],
      [890, 592],
    ],
    3,
    'paver',
  ),
  path(
    [
      [712, 356],
      [690, 346],
      [655, 352],
      [652, 310],
      [612, 292],
      [560, 284],
      [518, 300],
      [503, 340],
      [494, 400],
      [487, 455],
      [500, 478],
    ],
    3,
    'paver',
  ),
  path(
    [
      [652, 345],
      [630, 362],
      [600, 380],
      [570, 398],
      [545, 430],
      [524, 462],
      [490, 468],
    ],
    2.4,
    'paver',
  ),
  path(
    [
      [935, 410],
      [965, 402],
      [990, 412],
      [1000, 432],
      [985, 462],
      [938, 470],
    ],
    2.4,
    'paver',
  ),
  path(
    [
      [886, 614],
      [915, 622],
      [964, 636],
    ],
    6,
    'asphalt',
  ),
  path(
    [
      [770, 799],
      [805, 808],
      [842, 816],
    ],
    2.4,
    'paver',
  ),
  path(
    [
      [640, 628],
      [641, 650],
      [640, 664],
    ],
    2.4,
    'paver',
  ),
  path(
    [
      [553, 632],
      [590, 640],
      [620, 652],
      [632, 668],
    ],
    2.4,
    'paver',
  ),
  path(
    [
      [640, 692],
      [646, 712],
      [655, 732],
    ],
    2.4,
    'paver',
  ),
  path(
    [
      [592, 444],
      [610, 438],
      [628, 444],
      [650, 440],
      [680, 450],
      [712, 462],
    ],
    2.4,
    'paver',
  ),
  path(
    [
      [830, 498],
      [828, 440],
      [822, 370],
    ],
    2.2,
    'paver',
  ),
];
export const forecourt = smooth(
  P([
    [700, 298],
    [735, 300],
    [770, 307],
    [798, 316],
    [794, 345],
    [780, 366],
    [770, 392],
    [757, 414],
    [748, 428],
    [736, 426],
    [728, 408],
    [714, 390],
    [704, 362],
    [698, 330],
  ]),
  true,
  1,
);
export const discs = [
  { c: m(640, 678), r: 8, k: 'pink' },
  { c: m(628, 444), r: 10, k: 'sand' },
];
const road = (name, pts, w) => ({ name, pts: smooth(P(pts), false, 2), w });
export const roads = [
  road(
    'Phố Thành Thái',
    [
      [60, 180],
      [300, 222],
      [400, 232],
      [500, 246],
      [620, 266],
      [760, 297],
      [880, 333],
      [1050, 384],
      [1200, 440],
      [1370, 495],
      [1500, 540],
    ],
    13,
  ),
  road(
    'Phố Trương Công Giai',
    [
      [600, -60],
      [560, 60],
      [520, 170],
      [494, 246],
      [470, 335],
      [446, 440],
      [430, 530],
      [443, 600],
      [484, 672],
      [552, 745],
      [632, 830],
      [700, 905],
      [770, 985],
      [830, 1050],
    ],
    9,
  ),
  road(
    'Phố Hoàng Quán Chi',
    [
      [1220, 0],
      [1200, 60],
      [1110, 250],
      [1056, 384],
      [1000, 530],
      [945, 660],
      [905, 770],
      [860, 850],
      [800, 930],
      [755, 985],
    ],
    9,
  ),
  road(
    'Phố Khúc Thừa Dụ',
    [
      [820, -60],
      [795, 60],
      [770, 180],
      [748, 293],
    ],
    9,
  ),
  road(
    'Phố Dịch Vọng',
    [
      [1000, -20],
      [960, 60],
      [920, 200],
      [882, 333],
    ],
    8,
  ),
  road(
    'Ngõ 25 Hoàng Quán Chi',
    [
      [985, 585],
      [1100, 635],
      [1240, 695],
      [1360, 740],
    ],
    7,
  ),
  road(
    'Phố Trương Công Giai',
    [
      [443, 600],
      [340, 655],
      [230, 705],
      [120, 740],
    ],
    9,
  ),
  road(
    'Phố Trần Thái Tông',
    [
      [250, 60],
      [215, 300],
      [180, 500],
      [150, 640],
      [170, 760],
      [260, 960],
    ],
    16,
  ),
];
// [đa giác, số tầng, kiểu]  kiểu: apt, glass, office, school
const B = (p, f, t) => ({ p: P(p), f, t });
export const buildings = [
  B(
    [
      [893, 283],
      [905, 268],
      [1064, 312],
      [1052, 350],
      [985, 330],
      [893, 303],
    ],
    12,
    'apt',
  ),
  B(
    [
      [1092, 335],
      [1150, 350],
      [1143, 385],
      [1088, 368],
    ],
    15,
    'apt',
  ),
  B(
    [
      [1158, 357],
      [1213, 372],
      [1205, 404],
      [1150, 388],
    ],
    15,
    'apt',
  ),
  B(
    [
      [1064, 418],
      [1172, 447],
      [1162, 482],
      [1054, 452],
    ],
    17,
    'apt',
  ),
  B(
    [
      [1205, 470],
      [1310, 505],
      [1300, 570],
      [1262, 560],
      [1200, 500],
    ],
    18,
    'apt',
  ),
  B(
    [
      [1240, 590],
      [1282, 600],
      [1258, 672],
      [1220, 655],
    ],
    16,
    'apt',
  ),
  B(
    [
      [1185, 522],
      [1236, 540],
      [1218, 588],
      [1170, 570],
    ],
    11,
    'glass',
  ),
  B(
    [
      [1140, 692],
      [1205, 715],
      [1185, 768],
      [1118, 742],
    ],
    27,
    'apt',
  ),
  B(
    [
      [930, 702],
      [1060, 742],
      [1052, 770],
      [925, 730],
    ],
    5,
    'school',
  ),
  B(
    [
      [925, 740],
      [960, 752],
      [945, 815],
      [905, 800],
    ],
    5,
    'school',
  ),
  B(
    [
      [372, 680],
      [430, 694],
      [425, 745],
      [385, 775],
      [346, 738],
    ],
    14,
    'glass',
  ),
  B(
    [
      [445, 704],
      [503, 740],
      [474, 786],
      [428, 752],
    ],
    9,
    'office',
  ),
  B(
    [
      [312, 110],
      [390, 120],
      [382, 190],
      [305, 178],
    ],
    24,
    'glass',
  ),
  B(
    [
      [300, 230],
      [345, 238],
      [338, 285],
      [292, 276],
    ],
    20,
    'office',
  ),
  B(
    [
      [560, 60],
      [655, 70],
      [645, 135],
      [550, 122],
    ],
    5,
    'school',
  ),
  B(
    [
      [250, 330],
      [300, 340],
      [290, 430],
      [240, 418],
    ],
    26,
    'glass',
  ),
  B(
    [
      [1190, 120],
      [1310, 160],
      [1285, 235],
      [1165, 200],
    ],
    5,
    'school',
  ),
  B(
    [
      [1320, 340],
      [1390, 365],
      [1365, 445],
      [1300, 425],
    ],
    19,
    'apt',
  ),
  B(
    [
      [540, 820],
      [600, 850],
      [575, 905],
      [515, 875],
    ],
    13,
    'office',
  ),
  B(
    [
      [600, 930],
      [690, 960],
      [670, 1020],
      [580, 990],
    ],
    22,
    'glass',
  ),
  B(
    [
      [330, 820],
      [420, 850],
      [400, 920],
      [310, 890],
    ],
    31,
    'glass',
  ),
  B(
    [
      [430, 900],
      [500, 925],
      [480, 985],
      [410, 960],
    ],
    25,
    'apt',
  ),
  B(
    [
      [840, 960],
      [930, 960],
      [930, 1030],
      [840, 1030],
    ],
    6,
    'school',
  ),
];
// dãy nhà ống: từ A đến B, chiều sâu, quay mặt ra bên trái đường A->B
const row = (a, b, d) => ({ a: m(...a), b: m(...b), d });
export const rows = [
  row([1028, 610], [1080, 470], 14),
  row([1110, 480], [1062, 612], 12),
  row([948, 690], [985, 600], -12),
  row([1070, 610], [1140, 635], 12),
  row([1100, 520], [1140, 535], 12),
  row([675, 62], [745, 78], 16),
  row([665, 130], [735, 148], -16),
  row([805, 70], [930, 92], 15),
  row([800, 125], [905, 150], -15),
  row([950, 95], [1110, 190], -16),
  row([955, 120], [1085, 225], 12),
  row([1130, 215], [1265, 265], 14),
  row([1125, 255], [1250, 300], -12),
  row([340, 300], [455, 325], 14),
  row([335, 440], [425, 450], 13),
  row([330, 500], [415, 520], -12),
  row([300, 580], [420, 540], 13),
];
export const lots = [
  P([
    [532, 132],
    [740, 175],
    [735, 250],
    [522, 212],
  ]),
  P([
    [785, 170],
    [895, 190],
    [870, 300],
    [780, 280],
  ]),
];
export const playground = P([
  [530, 325],
  [552, 312],
  [580, 316],
  [590, 332],
  [572, 346],
  [560, 366],
  [545, 384],
  [528, 392],
  [520, 378],
  [532, 356],
]);
export const lawn = P([
  [505, 312],
  [535, 280],
  [640, 300],
  [650, 345],
  [600, 372],
  [555, 405],
  [515, 455],
  [490, 455],
  [500, 360],
]);
// ---- nối liền các lối đi: không phải băng qua cỏ hay bồn hoa ----
const nearest = (p, a) =>
  a.reduce(
    (b, q) => {
      const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
      return d < b[1] ? [q, d] : b;
    },
    [a[0], 1e9],
  )[0];
const lineTo = (a, b) => {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]),
    n = Math.max(1, Math.round(L));
  return Array.from({ length: n }, (_, i) => [
    a[0] + ((b[0] - a[0]) * (i + 1)) / n,
    a[1] + ((b[1] - a[1]) * (i + 1)) / n,
  ]);
};
const extend = (i, end, to) => {
  const p = paths[i].pts,
    n0 = p.length;
  let j;
  if (end) {
    p.push(...lineTo(p[n0 - 1], to));
    j = n0 - 1;
  } else {
    p.unshift(...lineTo(p[0], to).reverse());
    j = p.length - n0;
  }
  for (let k = 0; k < 90; k++) {
    const q = p.map((a) => [...a]);
    for (let i = Math.max(1, j - 11); i < Math.min(p.length - 1, j + 12); i++)
      for (const c of [0, 1]) p[i][c] = (q[i - 1][c] + q[i][c] * 2 + q[i + 1][c]) / 4;
  }
};
const E = (i) => paths[i].pts[paths[i].pts.length - 1],
  F0 = (i) => paths[i].pts[0];
extend(4, 1, east.c);
extend(2, 1, nearest(E(2), paths[0].pts));
extend(2, 0, nearest(F0(2), roads[1].pts));
extend(13, 0, nearest(F0(13), paths[3].pts));
extend(9, 1, nearest(E(9), roads[2].pts));
extend(5, 1, nearest(E(5), paths[1].pts));
extend(6, 1, nearest(E(6), paths[5].pts));
export const links = [];
const link = (a, b, w) => {
  const q = { pts: [a, ...lineTo(a, b)], w, kind: 'paver', closed: false, link: 1 };
  paths.push(q);
  links.push(q);
};
const out = (q, c, d) => {
  const L = Math.hypot(q[0] - c[0], q[1] - c[1]) || 1;
  return [q[0] + ((c[0] - q[0]) / L) * d, q[1] + ((c[1] - q[1]) / L) * d];
};
// quảng trường <-> lối dạo quanh hồ
for (const a of [1.62, 2.75, 0.42]) {
  const e = [plaza.c[0] + Math.cos(a) * plaza.r, plaza.c[1] + Math.sin(a) * plaza.r],
    q = nearest([plaza.c[0] + Math.cos(a) * (plaza.r + 14), plaza.c[1] + Math.sin(a) * (plaza.r + 14)], lake);
  link([plaza.c[0] + Math.cos(a) * (plaza.r - 0.4), plaza.c[1] + Math.sin(a) * (plaza.r - 0.4)], out(q, e, 1.4), 4);
}
// đường chạy <-> lối dạo quanh hồ
{
  let last = -99;
  const L = paths[0].pts;
  for (let i = 0; i < L.length; i++) {
    const q = nearest(L[i], lake),
      d = Math.hypot(q[0] - L[i][0], q[1] - L[i][1]);
    if (d < 11 && i - last > 48) {
      last = i;
      link(out(L[i], q, 2.45), out(q, L[i], 1.4), 3.2);
    }
  }
}
// ---- đường chạy vòng ngoài: nằm giữa vỉa hè và hàng rào, khép kín quanh công viên ----
const meet = (A, B) => {
  let b = [0, 0, 1e9];
  A.forEach((p, i) =>
    B.forEach((q, j) => {
      const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (d < b[2]) b = [i, j, d];
    }),
  );
  return b;
};
const R0 = roads[0].pts,
  R1 = roads[1].pts,
  R2 = roads[2].pts,
  c01 = meet(R0, R1),
  c02 = meet(R0, R2),
  c12 = meet(R1, R2);
const seg = (a, i, j) => (i < j ? a.slice(i, j + 1) : a.slice(j, i + 1).reverse());
const inset = (pts, w, d) =>
  pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)],
      b = pts[Math.min(pts.length - 1, i + 1)],
      L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      nx = -(b[1] - a[1]) / L,
      nz = (b[0] - a[0]) / L,
      s = (plaza.c[0] - p[0]) * nx + (plaza.c[1] - p[1]) * nz > 0 ? 1 : -1;
    return [p[0] + nx * s * (w / 2 + d), p[1] + nz * s * (w / 2 + d)];
  });
const trio = (d) => {
  const S = [
    [seg(R0, c01[0], c02[0]), roads[0].w],
    [seg(R2, c02[1], c12[1]), roads[2].w],
    [seg(R1, c12[0], c01[1]), roads[1].w],
  ].map(([p, w]) => inset(p, w, d));
  // cắt phần thừa ở ba góc rồi bo tròn
  const ok = (p) =>
    Math.min(
      ...[
        [R0, roads[0].w],
        [R1, roads[1].w],
        [R2, roads[2].w],
      ].map(([a, w]) => Math.min(...a.map((q) => Math.hypot(q[0] - p[0], q[1] - p[1]))) - w / 2),
    ) >
    d - 0.35;
  let q = S.flatMap((a) => a.filter(ok));
  q = smooth(
    q.filter((_, i) => i % 3 === 0),
    true,
    1,
  );
  for (let k = 0; k < 60; k++)
    q = q.map((p, i) => {
      const a = q[(i + q.length - 1) % q.length],
        b = q[(i + 1) % q.length];
      return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4];
    });
  return q;
};
export const ring = { pts: trio(5.6), w: 3.4, kind: 'track', closed: true, ring: 1 };
{
  const g = m(738, 319),
    C = [-1, 1].map((k) => [g[0] + Math.cos(0.21) * 17.5 * k, g[1] + Math.sin(0.21) * 17.5 * k]);
  let q = ring.pts;
  for (let k = 0; k < 40; k++) {
    q = q.map((p, i) => {
      const n = q.length,
        near = C.some((c) => Math.hypot(p[0] - c[0], p[1] - c[1]) < 20);
      if (!near) return p;
      const a = q[(i + n - 1) % n],
        b = q[(i + 1) % n];
      return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4];
    });
    for (const c of C)
      q = q.map((p) => {
        const d = Math.hypot(p[0] - c[0], p[1] - c[1]);
        return d < 7.7 ? [c[0] + ((p[0] - c[0]) / d) * 7.7, c[1] + ((p[1] - c[1]) / d) * 7.7] : p;
      });
  }
  ring.pts = q;
}
paths.push(ring);
export const fence = trio(8.6);
park.length = 0;
park.push(...fence.filter((_, i) => i % 2 === 0));

// ---- những thứ mỗi bản đồ phải khai báo ----
export const id = 'caugiay';
export const mask = { c: [10, 15], s: 460 }; // tâm và cạnh của mặt nạ cỏ, bản đồ đèn (mét)
export const R = 420; // không đi xa hơn
export const HC = 700; // nửa cạnh bản đồ nhỏ (điểm ảnh, 2,4 điểm mỗi mét)
export const thumb = [220, 320, 980];
export const cross = { p: m(738, 291), a: 0.212 };
export const scooters = { p: m(690, 331), a: 0.21 };
export const traffic = {
  park: [
    [1, 1],
    [2, -1],
    [3, 1],
    [4, 1],
  ],
};
export const kiosk = [31, -98.5, [22, -92]];
export const signs = [
  ['PHỐ THÀNH THÁI', m(815, 336), -0.27],
  ['PHỐ TRƯƠNG CÔNG GIAI', m(505, 276), -0.2],
  ['PHỐ HOÀNG QUÁN CHI', m(1024, 400), 1.1],
];
export const bus = { p: m(800, 322), r: -0.27 };
export const far = [235, 330, 48];

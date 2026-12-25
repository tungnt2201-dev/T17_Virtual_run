// Phòng thay đồ: ghép người từ các mảnh MakeHuman (CC0) ngay trên máy: dáng người, khuôn mặt, tóc, áo quần
import * as THREE from 'three';
import { fixW } from './athlete.js';
import { BD, KEYS, sizes, shape, mix } from './body.js';
import WD from '../../assets/ward.json';
const dec = (s, T) => {
  const b = atob(s),
    u = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  return new T(u.buffer);
};
const memo = new Map(),
  D = (o, k, T) => {
    const id = T.name;
    let m = memo.get(o);
    if (!m) memo.set(o, (m = {}));
    return (m[k + id] ??= dec(o[k], T));
  };
const NV = D(WD, 'si', Uint8Array).length / 4;
export const SKIN = {
  s1: [0, [1, 0.95, 0.9], '#f3d3b8'],
  s2: [0, [0.95, 0.86, 0.79], '#dfb08c'],
  s3: [0, [0.74, 0.6, 0.5], '#b27b55'],
  s4: [4, [0.97, 0.9, 0.86], '#efc4a6'],
  s5: [5, [1, 1, 1], '#6d4530'],
};
export const DEF = {
  g: 'm',
  age: '1',
  skin: 's2',
  body: 'fit',
  grow: 1,
  h: 170,
  face: 'oval',
  hair: 'short2',
  hc: '#17110e',
  brow: 'b1',
  top: 'singlet',
  tc: '#f6cb1d',
  tc2: '#0a1030',
  pat: '0',
  bib: 1,
  bot: 'shorts',
  bc: '#29303f',
  sock: '1',
  sc: '#e8e8e6',
  shoe: 'run',
  shc: '#1d3f96',
  hat: 'none',
  hatc: '#c8202a',
  helm: 1,
  helmc: '#e9eaee',
  neck: 'none',
  neckc: '#c8202a',
  glass: 'sport',
  ear: 'none',
  pack: 'none',
  packc: '#e06a1a',
  watch: 1,
  glove: 0,
  run: 'end',
  walk: 'norm',
  step: 1,
  arm: 1,
  knee: 1,
  lean: 0,
  bike: 'road',
  bikec: '#d0231d',
};
const C = [
  '#f4f4f0',
  '#17181b',
  '#8b9096',
  '#c8202a',
  '#e8621c',
  '#f6cb1d',
  '#2c9a52',
  '#0f6b6b',
  '#2f8fd6',
  '#1d3f96',
  '#6a3fa0',
  '#e85a96',
  '#8a5a34',
  '#d9c7a0',
];
const mesh = {
  ao1: 'male_casualsuit04_t',
  ao2: 'male_casualsuit02_t',
  somi: 'male_casualsuit03_t',
  khoac: 'male_casualsuit05_t',
  vest: 'male_elegantsuit01_t',
  aonu: 'female_casualsuit01_t',
  thun3: 'female_sportsuit01_t',
  dam: 'toigo_halter_dress_midi_a',
  jean: 'male_casualsuit04_b',
  jeannu: 'female_casualsuit01_b',
  quanngan: 'female_casualsuit02_b',
  quantay: 'male_elegantsuit01_b',
};
export const TABS = [
  ['Mẫu có sẵn', [['_pre', '', 'pre']]],
  [
    'Người',
    [
      [
        'g',
        'Giới tính',
        [
          ['m', 'Nam'],
          ['f', 'Nữ'],
        ],
      ],
      ['body', 'Kiểu cơ thể', (o) => Object.entries(BD[o.g].types).map(([k, t]) => [k, t.name])],
      ['h', 'Chiều cao', 'range', 145, 195, 1, ' cm'],
      [
        'age',
        'Tuổi',
        [
          ['1', 'Trẻ'],
          ['2', 'Trung niên'],
          ['3', 'Cao tuổi'],
        ],
      ],
      ['skin', 'Nước da', 'sw', Object.entries(SKIN).map(([k, v]) => [k, v[2]])],
    ],
  ],
  [
    'Số đo',
    [
      ...KEYS.map((k) => ['m_' + k, BD.keys[k].name, 'cm', BD.keys[k].min, BD.keys[k].max, 0.5, ' cm']),
      ['grow', 'Cơ thể đổi theo tiến bộ (Nhập vai)', 'tog'],
    ],
  ],
  [
    'Mặt và tóc',
    [
      [
        'face',
        'Khuôn mặt',
        [
          ['oval', 'Trái xoan'],
          ['round', 'Tròn'],
          ['square', 'Vuông'],
          ['long', 'Dài'],
          ['vline', 'Cằm nhọn'],
          ['sharp', 'Góc cạnh'],
        ],
      ],
      [
        'brow',
        'Lông mày',
        [
          ['b1', 'Thường'],
          ['b2', 'Mảnh'],
          ['b3', 'Đậm'],
          ['b4', 'Cong'],
        ],
      ],
      [
        'hair',
        'Kiểu tóc',
        [
          ['none', 'Trọc'],
          ['short1', 'Ngắn 1'],
          ['short2', 'Ngắn 2'],
          ['short3', 'Ngắn 3'],
          ['short4', 'Húi cua'],
          ['bob1', 'Bob ôm'],
          ['bob2', 'Bob ngang'],
          ['bangs', 'Mái bằng'],
          ['pony', 'Đuôi ngựa'],
          ['bun', 'Búi'],
          ['long', 'Dài xõa'],
          ['braid', 'Tết bím'],
          ['afro', 'Xoăn bông'],
        ],
      ],
      [
        'hc',
        'Màu tóc',
        'col',
        ['#17110e', '#33211a', '#5b3520', '#9a6233', '#d3a55a', '#8e2a1b', '#b9b6b0', '#2b5fb8', '#d65a9a'],
      ],
    ],
  ],
  [
    'Áo',
    [
      [
        'top',
        'Kiểu áo',
        (o) => [
          ...(o.g === 'm' ? [['none', 'Cởi trần']] : [['bra', 'Áo bra']]),
          ['singlet', 'Ba lỗ chạy'],
          ['tee', 'Thun thể thao'],
          ['long', 'Dài tay ôm'],
          ['jersey', 'Áo đạp xe'],
          ['ao1', 'Áo phông'],
          ['ao2', 'Phông dài tay'],
          ['aonu', 'Phông nữ'],
          ['thun3', 'Croptop'],
          ['somi', 'Sơ mi kẻ'],
          ['khoac', 'Gi lê + sơ mi'],
          ...(o.g === 'f' ? [['dam', 'Đầm']] : []),
          ['vest', 'Vest'],
        ],
      ],
      ['tc', 'Màu áo', 'col', C, (o) => !/none|somi|khoac|vest|dam/.test(o.top)],
      [
        'pat',
        'Họa tiết',
        [
          ['0', 'Trơn'],
          ['1', 'Kẻ ngang'],
          ['2', 'Hai mảng'],
          ['3', 'Chéo'],
          ['4', 'Chuyển màu'],
        ],
        0,
        (o) => /singlet|tee|long|jersey|bra/.test(o.top),
      ],
      ['tc2', 'Màu phụ', 'col', C, (o) => /singlet|tee|long|jersey|bra/.test(o.top)],
      ['bib', 'Số đeo', 'tog', 0, (o) => /singlet|tee|long/.test(o.top)],
    ],
  ],
  [
    'Quần',
    [
      [
        'bot',
        'Kiểu quần',
        (o) => [
          ['shorts', 'Quần đùi chạy'],
          ['half', 'Bó lửng'],
          ['tight', 'Bó dài'],
          ['jean', 'Jeans'],
          ['jeannu', 'Jeans ôm'],
          ...(o.g === 'f' ? [['quanngan', 'Short bò']] : []),
          ['quantay', 'Quần âu'],
        ],
        0,
        (o) => o.top !== 'dam',
      ],
      ['bc', 'Màu quần', 'col', C, (o) => o.top !== 'dam' && /shorts|half|tight/.test(o.bot)],
    ],
  ],
  [
    'Giày, tất',
    [
      [
        'shoe',
        'Giày dép',
        [
          ['run', 'Giày phổ thông'],
          ['tempo', 'Giày tập nhẹ'],
          ['race', 'Giày đua'],
          ['sneak', 'Sneaker'],
          ['high', 'Cổ cao'],
          ['dress', 'Giày da'],
          ['sandal', 'Dép quai ngang'],
          ['strap', 'Sandal'],
          ['bare', 'Chân trần'],
        ],
      ],
      ['shc', 'Màu giày', 'col', C, (o) => o.shoe !== 'bare'],
      [
        'sock',
        'Tất',
        [
          ['0', 'Không'],
          ['1', 'Ngắn'],
          ['2', 'Cao cổ'],
        ],
      ],
      ['sc', 'Màu tất', 'col', C, (o) => o.sock !== '0'],
    ],
  ],
  [
    'Mũ, khăn',
    [
      [
        'hat',
        'Mũ',
        [
          ['none', 'Không'],
          ['cap', 'Lưỡi trai'],
          ['capb', 'Đội ngược'],
          ['visor', 'Nửa đầu'],
          ['bucket', 'Tai bèo'],
          ['non', 'Nón lá'],
          ['beanie', 'Mũ len'],
          ['band', 'Băng đô'],
        ],
      ],
      ['hatc', 'Màu mũ', 'col', C, (o) => !/none|non$/.test(o.hat)],
      [
        'neck',
        'Khăn',
        [
          ['none', 'Không'],
          ['buff', 'Khăn ống'],
          ['ran', 'Khăn rằn'],
          ['scarf', 'Khăn len'],
        ],
      ],
      ['neckc', 'Màu khăn', 'col', C, (o) => o.neck !== 'none'],
      ['helm', 'Mũ bảo hiểm khi đạp xe', 'tog'],
      ['helmc', 'Màu mũ bảo hiểm', 'col', C, (o) => o.helm],
    ],
  ],
  [
    'Phụ kiện',
    [
      [
        'glass',
        'Kính',
        [
          ['none', 'Không'],
          ['sport', 'Thể thao'],
          ['sun', 'Kính râm'],
          ['round', 'Kính cận'],
        ],
      ],
      [
        'ear',
        'Tai nghe',
        [
          ['none', 'Không'],
          ['buds', 'Nhét tai'],
          ['over', 'Chụp tai'],
        ],
      ],
      [
        'pack',
        'Đeo lưng',
        [
          ['none', 'Không'],
          ['vest', 'Vest nước'],
          ['bag', 'Ba lô'],
        ],
      ],
      ['packc', 'Màu balo, vest', 'col', C, (o) => o.pack !== 'none'],
      ['watch', 'Đồng hồ tay', 'tog'],
      ['glove', 'Găng tay', 'tog'],
    ],
  ],
  [
    'Dáng chạy',
    [
      ['run', 'Kiểu chạy', 'R'],
      ['walk', 'Kiểu đi bộ', 'W'],
      ['step', 'Độ dài bước', 'range', 0.8, 1.2, 0.01, '%'],
      ['arm', 'Vung khuỷu tay', 'range', 0.6, 1.5, 0.01, '%'],
      ['knee', 'Nâng gối', 'range', 0.75, 1.3, 0.01, '%'],
      ['lean', 'Nghiêng người', 'range', -0.4, 1, 0.05, '°'],
    ],
  ],
  [
    'Xe đạp',
    [
      [
        'bike',
        'Kiểu xe',
        [
          ['road', 'Xe đua'],
          ['mtb', 'Địa hình'],
          ['city', 'Xe phố có giỏ'],
          ['fixie', 'Fixie'],
          ['fold', 'Xe gấp'],
        ],
      ],
      ['bikec', 'Màu xe', 'col', C],
    ],
  ],
];
export const PRE = {
  'Chạy bộ nam': { ...DEF },
  'Chạy bộ nữ': {
    ...DEF,
    h: 158,
    body: 'run',
    g: 'f',
    face: 'vline',
    hair: 'pony',
    brow: 'b2',
    top: 'tee',
    tc: '#e85a96',
    tc2: '#6a3fa0',
    pat: '4',
    bot: 'half',
    bc: '#17181b',
    shc: '#e85a96',
    hat: 'visor',
    hatc: '#f4f4f0',
    glass: 'none',
    run: 'light',
    bike: 'city',
    bikec: '#0f6b6b',
  },
  'Cua-rơ': {
    ...DEF,
    h: 170,
    body: 'cyc',
    top: 'jersey',
    tc: '#c8202a',
    tc2: '#17181b',
    pat: '2',
    bot: 'half',
    bc: '#17181b',
    sock: '2',
    shc: '#f4f4f0',
    glove: 1,
    face: 'sharp',
    bib: 0,
  },
  'Chạy đường dài': {
    ...DEF,
    h: 168,
    body: 'run',
    skin: 's3',
    top: 'singlet',
    tc: '#2f8fd6',
    tc2: '#f4f4f0',
    pat: '3',
    bc: '#17181b',
    shoe: 'run',
    shc: '#e8621c',
    hat: 'cap',
    hatc: '#f4f4f0',
    pack: 'vest',
    sock: '2',
    hair: 'short3',
    run: 'light',
  },
  'Dạo phố nam': {
    ...DEF,
    top: 'khoac',
    bot: 'jean',
    shoe: 'sneak',
    shc: '#f4f4f0',
    hat: 'none',
    hair: 'short1',
    glass: 'round',
    ear: 'over',
    bib: 0,
    bike: 'fixie',
    bikec: '#2c9a52',
    walk: 'easy',
    run: 'jog',
  },
  'Dạo phố nữ': {
    ...DEF,
    h: 157,
    body: 'fit',
    g: 'f',
    face: 'oval',
    hair: 'long',
    hc: '#33211a',
    brow: 'b4',
    top: 'aonu',
    tc: '#d9c7a0',
    bot: 'jeannu',
    shoe: 'sneak',
    shc: '#f4f4f0',
    hat: 'bucket',
    hatc: '#d9c7a0',
    glass: 'none',
    pack: 'bag',
    packc: '#8a5a34',
    bib: 0,
    bike: 'city',
    bikec: '#e85a96',
    walk: 'easy',
    run: 'jog',
  },
  'Bà đi chợ': {
    ...DEF,
    h: 152,
    body: 'plump',
    g: 'f',
    age: '3',
    face: 'round',
    hair: 'bun',
    hc: '#b9b6b0',
    top: 'ao2',
    tc: '#6a3fa0',
    bot: 'tight',
    bc: '#17181b',
    shoe: 'sandal',
    shc: '#8a5a34',
    sock: '0',
    hat: 'non',
    neck: 'ran',
    glass: 'none',
    watch: 0,
    bib: 0,
    walk: 'short',
    run: 'short',
    bike: 'city',
    bikec: '#2f8fd6',
    helm: 0,
  },
  'Mùa đông': {
    ...DEF,
    top: 'long',
    tc: '#1d3f96',
    bot: 'tight',
    bc: '#17181b',
    hat: 'beanie',
    hatc: '#c8202a',
    neck: 'scarf',
    neckc: '#c8202a',
    glove: 1,
    glass: 'none',
    bib: 0,
    bike: 'mtb',
    bikec: '#e8621c',
  },
  'Phòng gym': {
    ...DEF,
    h: 174,
    body: 'muscle',
    face: 'square',
    hair: 'short4',
    top: 'none',
    bot: 'shorts',
    bc: '#17181b',
    hat: 'band',
    hatc: '#17181b',
    ear: 'buds',
    shc: '#c8202a',
    bib: 0,
    run: 'fast',
    bike: 'mtb',
  },
  'Vest đi làm': {
    ...DEF,
    top: 'vest',
    bot: 'quantay',
    shoe: 'dress',
    shc: '#17181b',
    glass: 'round',
    hat: 'none',
    bib: 0,
    hair: 'short3',
    bike: 'fold',
    bikec: '#f4f4f0',
    helm: 0,
    walk: 'brisk',
    run: 'jog',
  },
};
const pick = (a) => a[(Math.random() * a.length) | 0];
export const rand = () => {
  const o = { ...DEF };
  for (const [, rows] of TABS)
    for (const r of rows) {
      const [k, , t] = r;
      if (k === '_pre' || t === 'R' || t === 'W') continue;
      const L = typeof t === 'function' ? t(o) : t;
      if (Array.isArray(L)) o[k] = pick(L)[0];
      else if (t === 'sw') o[k] = pick(r[3])[0];
      else if (t === 'col') o[k] = pick(r[3]);
      else if (t === 'tog') o[k] = Math.random() < 0.5 ? 1 : 0;
      else if (k === 'h') {
        const B = BD[o.g];
        o.h = Math.round(B.avg + (Math.random() + Math.random() + Math.random() - 1.5) * 2 * B.sd);
      }
    }
  if (Math.random() < 0.6) o.neck = 'none';
  if (o.hc[1] > '8' && Math.random() < 0.7) o.hc = '#17110e';
  if (o.g === 'm' && /^(aonu|thun3)$/.test(o.top)) o.top = 'ao1';
  if (o.g === 'm' && o.bot === 'quanngan') o.bot = 'shorts';
  if (o.g === 'm' && /pony|bun|braid|bangs|bob/.test(o.hair)) o.hair = 'short' + (1 + ((Math.random() * 4) | 0));
  o.run = pick(['end', 'jog', 'light', 'short', 'long']);
  return o;
};
export const fix = (o) => {
  o = { ...DEF, ...o };
  if (o.g === 'f' && o.top === 'none') o.top = 'bra';
  if (o.g === 'm' && /bra|dam/.test(o.top)) o.top = 'singlet';
  if (o.g === 'm' && o.bot === 'quanngan') o.bot = 'shorts';
  if (!SKIN[o.skin]) o.skin = 's2';
  if (!BD[o.g].types[o.body]) o.body = 'fit';
  o.h = Math.min(195, Math.max(145, +o.h || 170));
  return o;
};
const ims = new Map(),
  img = (b) => {
    let p = ims.get(b);
    if (!p) {
      const i = new Image();
      i.src = 'data:image/webp;base64,' + b;
      p = i.decode().then(() => i);
      ims.set(b, p);
    }
    return p;
  };
const AW = 2048,
  AH = 1024,
  HEAD = [0, 0, 420, 814],
  FULL = [424, 0, 600, 600],
  EYE = [424, 604, 128, 128],
  BROW = [560, 604, 180, 90],
  HAIR = [1024, 0, 512, 512],
  RT = [1536, 0, 512, 512],
  RB = [1024, 512, 512, 512];
const TK = { none: 0, singlet: 1, tee: 2, long: 3, bra: 4, jersey: 5 },
  BK = { shorts: 1, half: 2, tight: 3 };
const MO = (k) => [D(WD.mo[k], 0, Uint16Array), D(WD.mo[k], 1, Int16Array)];
// Mí mắt: đỉnh -> độ dời khi nhắm
const lids = () =>
  (D.ld ??= (() => {
    const I = D(WD.blink, 0, Uint16Array),
      B = D(WD.blink, 1, Int16Array);
    return new Map([...I].map((v, k) => [v, [B[k * 3] / 20000, B[k * 3 + 1] / 20000, B[k * 3 + 2] / 20000]]));
  })());
// Bộ thước đo trên lưới gốc
const rulers = () =>
  (D.rl ??= (() => {
    const bv = D(WD, 'bv', Uint16Array),
      use = [...new Set(bv)],
      B = Object.fromEntries(WD.bones.map((b) => [b[0], b[2]]));
    return {
      body: bv,
      tri: Object.fromEntries(Object.keys(WD.ptri).map((k) => [k, D(WD.ptri, k, Uint16Array)])),
      joint: (v, n) => {
        const m = [0, 0, 0];
        for (const i of B[n]) for (let c = 0; c < 3; c++) m[c] += v[i * 3 + c] / B[n].length;
        return m;
      },
      span: (v) => {
        let a = 1e9,
          b = -1e9;
        for (const i of use) {
          const y = v[i * 3 + 1];
          if (y < a) a = y;
          if (y > b) b = y;
        }
        return [a, b];
      },
    };
  })());
export async function build(o0) {
  const o = fix(o0),
    v = new Float32Array(NV * 3),
    ty = BD[o.g].types[o.body];
  for (const k in ty.from) {
    const b = D(WD.body, o.g + '_' + k, Int16Array),
      w = ty.from[k] / 3000;
    for (let i = 0; i < v.length; i++) v[i] += b[i] * w;
  }
  for (const k in ty.add ?? {}) mix(v, MO(k), ty.add[k]);
  const fig = shape(v, rulers(), Object.fromEntries(KEYS.map((k) => [k, MO(k)])), sizes(o), o.h);
  {
    const [i, d] = WD.face[o.face],
      ii = D(WD.face[o.face], 0, Uint16Array),
      dd = D(WD.face[o.face], 1, Int16Array);
    for (let k = 0; k < ii.length; k++) for (let c = 0; c < 3; c++) v[ii[k] * 3 + c] += dd[k * 3 + c] / 20000;
  }
  const bv = D(WD, 'bv', Uint16Array),
    bu = D(WD, 'bu', Uint16Array),
    buv = D(WD, 'buv', Uint16Array);
  let y0 = 1e9,
    y1 = -1e9;
  for (const i of bv) {
    const y = v[i * 3 + 1];
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  const H = o.h / 100,
    sc = H / (y1 - y0);
  const raw = v,
    P = new Float32Array(v.length);
  for (let i = 0; i < NV; i++) {
    P[i * 3] = v[i * 3] * sc;
    P[i * 3 + 1] = (v[i * 3 + 1] - y0) * sc;
    P[i * 3 + 2] = v[i * 3 + 2] * sc;
  }
  const mean = (l) => {
    const m = [0, 0, 0];
    for (const i of l) for (let c = 0; c < 3; c++) m[c] += P[i * 3 + c] / l.length;
    return m;
  };
  const bones = WD.bones.map((b) => [b[0], b[1], mean(b[2]), mean(b[3])]),
    J = Object.fromEntries(bones.map((b) => [b[0], b[2]])),
    nb = bones.length,
    hb = bones.findIndex((b) => b[0] === 'head');
  const si = D(WD, 'si', Uint8Array),
    sw = D(WD, 'sw', Uint8Array);
  const fit = (p) => {
    const S = p.s.map(([a, b, d], k) => Math.abs(raw[a * 3 + k] - raw[b * 3 + k]) / d),
      r = D(p, 'r', Uint16Array),
      w = D(p, 'w', Int16Array),
      f = D(p, 'o', Int16Array),
      n = r.length / 3,
      Q = new Float32Array(n * 3);
    for (let i = 0; i < n; i++)
      for (let c = 0; c < 3; c++) {
        let x = 0;
        for (let k = 0; k < 3; k++) x += (raw[r[i * 3 + k] * 3 + c] * w[i * 3 + k]) / 4000;
        x += (f[i * 3 + c] / 10000) * S[c];
        Q[i * 3 + c] = (x - (c === 1 ? y0 : 0)) * sc;
      }
    return Q;
  };
  const wts = (p) => {
    const r = D(p, 'r', Uint16Array),
      w = D(p, 'w', Int16Array),
      n = r.length / 3,
      I = new Uint8Array(n * 4),
      W = new Uint8Array(n * 4),
      acc = new Float32Array(nb);
    for (let i = 0; i < n; i++) {
      acc.fill(0);
      for (let k = 0; k < 3; k++) {
        const q = r[i * 3 + k],
          a = Math.max(0, w[i * 3 + k] / 4000);
        for (let j = 0; j < 4; j++) acc[si[q * 4 + j]] += a * sw[q * 4 + j];
      }
      let s = 0;
      const t = [];
      for (let j = 0; j < 4; j++) {
        let b = 0;
        for (let m = 1; m < nb; m++) if (acc[m] > acc[b]) b = m;
        t.push([b, acc[b]]);
        s += acc[b];
        acc[b] = 0;
      }
      t.forEach(([b, x], j) => {
        I[i * 4 + j] = b;
        W[i * 4 + j] = Math.round((x / s) * 255);
      });
    }
    return [I, W];
  };
  const isArm = bones.map((b) => /upperarm|lowerarm|hand|index|middle|ring|pinky|thumb/.test(b[0])),
    isHand = bones.map((b, i) => isArm[i] && !/arm/.test(b[0]));
  const pos = [],
    nrm = [],
    uv = [],
    SI = [],
    SW = [],
    aR = [],
    aB = [],
    idx = [];
  const put = (Q, tri, tu, U, rect, part, I, W, o2 = {}) => {
    const n = Q.length / 3,
      N = new Float32Array(n * 3);
    for (let i = 0; i < tri.length; i += 3) {
      const a = tri[i] * 3,
        b = tri[i + 1] * 3,
        c = tri[i + 2] * 3,
        ux = Q[b] - Q[a],
        uy = Q[b + 1] - Q[a + 1],
        uz = Q[b + 2] - Q[a + 2],
        vx = Q[c] - Q[a],
        vy = Q[c + 1] - Q[a + 1],
        vz = Q[c + 2] - Q[a + 2],
        x = uy * vz - uz * vy,
        y = uz * vx - ux * vz,
        z = ux * vy - uy * vx;
      for (const q of [a, b, c]) {
        N[q] += x;
        N[q + 1] += y;
        N[q + 2] += z;
      }
    }
    const mp = new Map();
    for (let i = 0; i < tri.length; i += 3) {
      if (o2.skip && o2.skip[tri[i]] && o2.skip[tri[i + 1]] && o2.skip[tri[i + 2]]) continue;
      let reg = 0;
      if (o2.skin) {
        reg = 1;
        for (let k = 0; k < 3; k++) {
          const x = U[tu[i + k] * 2] / 65535,
            y = 1 - U[tu[i + k] * 2 + 1] / 65535;
          if (!(x > 0.615 && y > 0.14 && y < 0.885)) {
            reg = 0;
            break;
          }
        }
      }
      for (let k = 0; k < 3; k++) {
        const a = tri[i + k],
          t = tu[i + k],
          key = (a * 30000 + t) * 2 + reg;
        let j = mp.get(key);
        if (j === undefined) {
          j = pos.length / 3;
          mp.set(key, j);
          const l = Math.hypot(N[a * 3], N[a * 3 + 1], N[a * 3 + 2]) || 1;
          pos.push(Q[a * 3], Q[a * 3 + 1], Q[a * 3 + 2]);
          const bl = o2.blink?.get(a);
          aB.push(bl ? bl[0] * sc : 0, bl ? bl[1] * sc : 0, bl ? bl[2] * sc : 0);
          nrm.push(N[a * 3] / l, N[a * 3 + 1] / l, N[a * 3 + 2] / l);
          let x = U[t * 2] / 65535,
            y = 1 - U[t * 2 + 1] / 65535,
            R = rect;
          if (reg) {
            x = (x - 0.615) / 0.385;
            y = (y - 0.14) / 0.745;
            R = HEAD;
          }
          uv.push((R[0] + x * R[2]) / AW, 1 - (R[1] + y * R[3]) / AH);
          let am = 0,
            hn = 0;
          for (let q = 0; q < 4; q++) {
            const b = I ? I[a * 4 + q] : q ? 0 : hb,
              w = I ? W[a * 4 + q] : q ? 0 : 255;
            SI.push(b);
            SW.push(w);
            if (isArm[b]) am += w / 255;
            if (isHand[b]) hn += w / 255;
          }
          const sd = Q[a * 3] > 0 ? 'l' : 'r',
            A = J['upperarm_' + sd],
            B = J['hand_' + sd],
            d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]],
            f =
              ((Q[a * 3] - A[0]) * d[0] + (Q[a * 3 + 1] - A[1]) * d[1] + (Q[a * 3 + 2] - A[2]) * d[2]) /
              (d[0] ** 2 + d[1] ** 2 + d[2] ** 2);
          aR.push(am, Math.min(1.3, Math.max(-0.3, f)), hn, part);
        }
        idx.push(j);
      }
    }
  };
  // quần áo dạng lưới
  const armW = (i) => {
    let a = 0;
    for (let k = 0; k < 4; k++) if (isArm[si[i * 4 + k]]) a += sw[i * 4 + k] / 255;
    return a;
  };
  let hem = 9;
  const G = [],
    hide = new Uint8Array(NV),
    gt = mesh[o.top],
    gb = gt === mesh.dam ? null : mesh[o.bot];
  for (const [k, isT] of [
    [gb, 0],
    [gt, 1],
  ])
    if (k) {
      const p = WD.wear[k],
        Q = fit(p);
      let a = 1e9,
        b = -1e9;
      for (let i = 1; i < Q.length; i += 3) {
        a = Math.min(a, Q[i]);
        b = Math.max(b, Q[i]);
      }
      for (const i of D(p, 'd', Uint16Array)) {
        const y = P[i * 3 + 1],
          arm = armW(i) > 0.35;
        if (k.endsWith('_a') || (isT ? y > a + 0.03 || arm : y < b - 0.03 && !arm)) hide[i] = 1;
      }
      // quần nằm trong áo: thu nhẹ cạp quần để không lòi
      if (!isT && gt)
        for (let i = 0; i < Q.length; i += 3)
          if (Q[i + 1] > b - 0.09) {
            const t = Math.min(1, (Q[i + 1] - b + 0.09) / 0.06) * 0.05;
            Q[i] *= 1 - t;
            Q[i + 2] = J.pelvis[2] + (Q[i + 2] - J.pelvis[2]) * (1 - t);
          }
      if (isT && !/dam|thun3|vest|khoac/.test(o.top))
        for (let i = 1; i < Q.length; i += 3)
          if (Q[i] < a + 0.1 && Math.abs(Q[i - 1]) < J.upperarm_l[0] * 1.2) {
            const t = 1 - (Q[i] - a) / 0.1,
              z = J.pelvis[2];
            Q[i - 1] *= 1 + 0.075 * t;
            Q[i + 1] = z + (Q[i + 1] - z) * (1 + 0.075 * t);
            Q[i] -= 0.05 * t;
          }
      if (isT && !/dam|thun3/.test(o.top)) {
        hem = 9;
        for (let i = 1; i < Q.length; i += 3) if (Math.abs(Q[i - 1]) < J.upperarm_l[0]) hem = Math.min(hem, Q[i]);
      }
      G.push([p, Q, isT]);
    }
  // làm phẳng phần kín dưới đồ thi đấu
  {
    const near = (D.nb ??= (() => {
      const s = Array.from({ length: NV }, () => new Set());
      for (let i = 0; i < bv.length; i += 3)
        for (let k = 0; k < 3; k++) {
          const a = bv[i + k],
            b = bv[i + ((k + 1) % 3)];
          s[a].add(b);
          s[b].add(a);
        }
      return s.map((x) => [...x]);
    })());
    const hip = J.thigh_l[1],
      ch = J.upperarm_l[1],
      z = [];
    for (let i = 0; i < NV; i++)
      if (near[i].length) {
        const x = Math.abs(P[i * 3]),
          y = P[i * 3 + 1],
          q = P[i * 3 + 2];
        if (
          (x < 0.11 && y > hip - 0.12 && y < hip + 0.02 && q > -0.02) ||
          (o.top !== 'none' && x > 0.05 && x < 0.13 && y > ch - 0.17 && y < ch - 0.08 && q > 0.05)
        )
          z.push(i);
      }
    for (let it = 0; it < 14; it++) {
      const n = z.map((i) => {
        const m = [0, 0, 0];
        for (const j of near[i]) for (let c = 0; c < 3; c++) m[c] += P[j * 3 + c] / near[i].length;
        return m;
      });
      z.forEach((i, k) => {
        for (let c = 0; c < 3; c++) P[i * 3 + c] = n[k][c];
      });
    }
  }
  const foot = /bare|sandal|strap/.test(o.shoe),
    skip = hide.slice();
  if (!foot) for (let i = 0; i < NV; i++) if (P[i * 3 + 1] < (0.078 * H) / 1.75) skip[i] = 1;
  put(P, bv, bu, buv, FULL, 0, si, sw, { skip, skin: true, blink: lids() });
  for (const [p, Q, isT] of G) {
    const [I, W] = wts(p);
    put(Q, D(p, 'v', Uint16Array), D(p, 't', Uint16Array), D(p, 'u', Uint16Array), isT ? RT : RB, p.tint ? 1 : 5, I, W);
  }
  const plain = (p, rect, part) => {
    put(fit(p), D(p, 'v', Uint16Array), D(p, 't', Uint16Array), D(p, 'u', Uint16Array), rect, part);
  };
  plain(WD.eye, EYE, 3);
  plain(WD.brow[o.brow], BROW, 4);
  if (o.hair !== 'none') plain(WD.hair[o.hair], HAIR, 4);
  // ảnh gộp
  const c = document.createElement('canvas');
  c.width = AW;
  c.height = AH;
  const g = c.getContext('2d'),
    sk = SKIN[o.skin],
    sx = await img(WD.skin[o.g + (sk[0] || o.age)]);
  g.fillStyle = '#808080';
  g.fillRect(0, 0, AW, AH);
  const W0 = sx.width;
  g.drawImage(sx, ...FULL);
  g.drawImage(sx, 0.615 * W0, 0.14 * W0, 0.385 * W0, 0.745 * W0, ...HEAD);
  g.drawImage(await img(WD.eye.img), ...EYE);
  for (const r of [HAIR, BROW]) g.clearRect(r[0] - 2, r[1] - 2, r[2] + 4, r[3] + 4);
  g.drawImage(await img(WD.brow[o.brow].img), ...BROW);
  if (o.hair !== 'none') g.drawImage(await img(WD.hair[o.hair].img), ...HAIR);
  for (const [p, , isT] of G) g.drawImage(await img(WD.tex[p.tex]), ...(isT ? RT : RB));
  const tx = new THREE.CanvasTexture(c);
  tx.colorSpace = THREE.SRGBColorSpace;
  tx.anisotropy = 4;
  const q = new THREE.BufferGeometry(),
    at = (n, a, s, nz) => q.setAttribute(n, new THREE.BufferAttribute(a, s, nz));
  at('position', new Float32Array(pos), 3);
  at('normal', new Float32Array(nrm), 3);
  at('uv', new Float32Array(uv), 2);
  at('skinIndex', new Uint8Array(SI), 4);
  at('skinWeight', fixW(new Uint8Array(SW)), 4, true);
  at('aR', new Float32Array(aR), 4);
  at('aB', new Float32Array(aB), 3);
  q.setIndex(idx);
  // điểm thân người để đo khi gắn mũ, khăn, ba lô
  const used = new Uint8Array(NV);
  for (const i of bv) used[i] = 1;
  const all = [],
    torso = [];
  for (let i = 0; i < NV; i++)
    if (used[i]) {
      all.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
      let am = 0;
      for (let k = 0; k < 4; k++) if (isArm[si[i * 4 + k]]) am += sw[i * 4 + k];
      if (am < 60 && P[i * 3 + 1] > J.pelvis[1] - 0.05 && P[i * 3 + 1] < J.head[1])
        torso.push([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]);
    }
  if (G.some((x) => x[2]))
    for (const [p, Q, isT] of G)
      if (isT)
        for (let i = 0; i < Q.length; i += 3)
          if (Math.abs(Q[i]) < J.upperarm_l[0]) torso.push([Q[i], Q[i + 1], Q[i + 2]]);
  const tri = [],
    lim = J.upperarm_l[0] * 1.02,
    lo = J.pelvis[1],
    hiY = J.neck_01[1] + 0.03,
    ad = (Q, t) => {
      for (let i = 0; i < t.length; i += 3) {
        const a = t[i] * 3,
          b = t[i + 1] * 3,
          e = t[i + 2] * 3;
        if (Math.abs(Q[a]) < lim && Math.abs(Q[b]) < lim && Math.abs(Q[e]) < lim && Q[a + 1] > lo && Q[a + 1] < hiY)
          tri.push(Q[a], Q[a + 1], Q[a + 2], Q[b], Q[b + 1], Q[b + 2], Q[e], Q[e + 1], Q[e + 2]);
      }
    };
  ad(P, bv);
  for (const [p, Q, isT] of G) if (isT) ad(Q, D(p, 'v', Uint16Array));
  return {
    fig,
    hem,
    tri: new Float32Array(tri),
    bones,
    eyes: [mean(WD.eyeL), mean(WD.eyeR)],
    top: H,
    kit: 1,
    geo: q,
    P: new Float32Array(all),
    torso,
    tex: tx,
    opt: o,
    tk: gt ? 0 : (TK[o.top] ?? 0),
    bk: gb || gt === mesh.dam ? 0 : (BK[o.bot] ?? 1),
  };
}

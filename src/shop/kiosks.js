// Ki-ốt trong công viên: dựng hình, chỗ đứng mua hàng, và chuyến giao đồ giữa hai ki-ốt.
import * as T from 'three';
import { M } from '../maps/index.js';
import * as X from '../world/tex.js';
import * as G from '../world/geo.js';
import { state } from '../state.js';
import { PI, U, scene, std } from '../world/core.js';
import { plaza, east, paths, axis, AXW, nearL, solids } from '../world/solids.js';
import { mat, patch } from '../world/materials.js';
import { trees } from '../world/plants.js';
import { career, store } from '../game/career.js';
import { emit } from '../game/events.js';
import { tone } from '../world/ambience.js';
import * as shop from './shop.js';

export const KIOSKS = [
  { id: 'food', name: 'QUÁN NƯỚC', label: 'Vào quán nước', place: 'Quán nước', col: 0x2c7a4b, stripe: 0xf4f1e6 },
  { id: 'gear', name: 'ĐỒ CHẠY BỘ', label: 'Vào tiệm đồ chạy', place: 'Tiệm đồ chạy', col: 0x1d4f91, stripe: 0xf4f1e6 },
  { id: 'bike', name: 'SỬA XE ĐẠP', label: 'Vào tiệm sửa xe', place: 'Tiệm sửa xe', col: 0xb9451f, stripe: 0xf4f1e6 },
];
const box = (w, h, d, x, y, z, c, ry = 0, rx = 0) => G.paint(G.at(new T.BoxGeometry(w, h, d), x, y, z, ry, rx), c);
const cyl = (r, h, x, y, z, c, r2 = r) => G.paint(G.at(new T.CylinderGeometry(r2, r, h, 14), x, y, z), c);
function stall(k) {
  const a = [],
    wood = 0x8a6238,
    dark = 0x2d3230;
  a.push(box(3.3, 0.1, 2.5, 0, 0.05, 0, 0x9a958a));
  for (const x of [-1.5, 1.5]) for (const z of [-1.1, 1.05]) a.push(box(0.09, 2.5, 0.09, x, 1.3, z, dark));
  a.push(
    box(3.0, 2.3, 0.05, 0, 1.25, -1.1, k.col),
    box(0.05, 1.05, 2.1, -1.5, 0.62, 0, k.col),
    box(0.05, 1.05, 2.1, 1.5, 0.62, 0, k.col),
  );
  // quầy
  a.push(box(3.0, 0.92, 0.5, 0, 0.56, 0.86, k.col), box(3.16, 0.06, 0.66, 0, 1.04, 0.86, wood));
  for (let i = 0; i < 7; i++) a.push(box(0.02, 0.8, 0.02, -1.35 + i * 0.45, 0.56, 1.115, k.stripe));
  // mái và mái hiên sọc
  a.push(box(3.5, 0.09, 2.7, 0, 2.6, -0.02, dark));
  for (let i = 0; i < 10; i++) {
    const x = -1.62 + i * 0.36,
      c = i % 2 ? k.stripe : k.col;
    a.push(box(0.36, 0.03, 0.95, x, 2.36, 1.62, c, 0, 0.38), box(0.36, 0.17, 0.02, x, 2.11, 2.055, c));
  }
  // kệ sau quầy
  for (const y of [1.15, 1.6, 2.05]) a.push(box(2.8, 0.035, 0.3, 0, y, -0.93, wood));
  const R = X.rnd,
    pal = [0xd8382b, 0xf2b632, 0x2f8fd6, 0x2c9a52, 0xf4f1e6, 0xe8621c];
  if (k.id === 'food') {
    for (const y of [1.17, 1.62, 2.07])
      for (let i = 0; i < 13; i++)
        a.push(cyl(0.042, 0.2, -1.26 + i * 0.21, y + 0.1, -0.92, pal[(i + ((y * 10) | 0)) % 6], 0.034));
    // nải chuối, bình nước, nồi phở, ly
    for (let i = 0; i < 6; i++)
      a.push(
        G.paint(
          G.curve(
            [
              [-1.05 + i * 0.045, 1.09, 0.98],
              [-1.08 + i * 0.05, 1.12, 0.88],
              [-1.0 + i * 0.03, 1.2, 0.8],
            ],
            0.021,
            8,
            6,
          ),
          0xf0c830,
        ),
      );
    a.push(cyl(0.17, 0.42, 0.95, 1.29, 0.8, 0xe9a23a), cyl(0.18, 0.05, 0.95, 1.52, 0.8, 0xc9ccd0));
    a.push(cyl(0.2, 0.26, 0.42, 1.2, 0.74, 0xb9bdc0), cyl(0.21, 0.03, 0.42, 1.34, 0.74, 0x8f9498));
    for (let i = 0; i < 4; i++) a.push(cyl(0.035, 0.1, -0.5 + i * 0.1, 1.12, 0.9, 0xffffff, 0.043));
  } else if (k.id === 'gear') {
    for (const y of [1.17, 1.62, 2.07])
      for (let i = 0; i < 6; i++) {
        const x = -1.2 + i * 0.48,
          c = pal[(i * 2 + ((y * 7) | 0)) % 6];
        for (const s of [-0.055, 0.055])
          a.push(
            box(0.085, 0.07, 0.24, x + s, y + 0.065, -0.92, c),
            box(0.09, 0.03, 0.26, x + s, y + 0.015, -0.92, 0xf4f4f0),
            box(0.08, 0.05, 0.1, x + s, y + 0.11, -0.98, c),
          );
      }
    for (let i = 0; i < 5; i++) {
      const x = -1.38 + (i % 5) * 0.09;
      a.push(box(0.03, 0.6, 0.4, x, 1.86, 0.1, pal[(i + 2) % 6]));
    }
    for (let i = 0; i < 4; i++)
      a.push(
        cyl(0.1, 0.08, 0.35 + i * 0.27, 1.11, 0.85, pal[i], 0.08),
        box(0.15, 0.012, 0.13, 0.35 + i * 0.27, 1.08, 0.97, pal[i]),
      );
  } else {
    const wheel = (x, y, z, r) => [
      G.paint(G.at(new T.TorusGeometry(r, 0.022, 8, 32), x, y, z), 0x17181b),
      G.paint(G.at(new T.TorusGeometry(r - 0.03, 0.009, 6, 32), x, y, z), 0xc9ccd0),
      ...Array.from({ length: 6 }, (_, i) =>
        G.paint(G.at(new T.CylinderGeometry(0.003, 0.003, (r - 0.03) * 2, 4), x, y, z, 0, 0, (i * PI) / 6), 0xc9ccd0),
      ),
    ];
    a.push(...wheel(-0.85, 1.7, -0.7, 0.32), ...wheel(0, 1.7, -0.7, 0.32), ...wheel(0.85, 1.7, -0.7, 0.32));
    a.push(
      box(0.5, 0.2, 0.26, -0.9, 1.17, 0.85, 0xc8202a),
      box(0.52, 0.03, 0.28, -0.9, 1.27, 0.85, dark),
      cyl(0.05, 0.5, 0.95, 1.32, 0.8, 0x2f8fd6),
      box(0.24, 0.03, 0.03, 0.95, 1.58, 0.8, dark),
    );
    for (let i = 0; i < 5; i++) a.push(cyl(0.03, 0.13 + R() * 0.05, -0.2 + i * 0.12, 1.14, 0.88, pal[i]));
  }
  return G.merge(a);
}
let beam = null;
// Đèn trong quán buổi tối: hàng hóa tự sáng nhẹ, không tốn thêm nguồn sáng
const glow = { value: 0 };
const lit = () =>
  patch(
    std({ vertexColors: true, roughness: 0.5 }),
    (s) => (s.uniforms.uGlow = glow),
    (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1., .86, .62) * uGlow;',
      );
    },
    'uniform float uGlow;',
  );
export function makeKiosks() {
  const body = lit();
  X.seed(77);
  const clear = (x, z) =>
    !paths.some((p) => nearL(x, z, p, p.w / 2 + 2.3)) &&
    !axis.some((p) => Math.hypot(p[0] - x, p[1] - z) < AXW / 2 + 2.4) &&
    !trees.some((t) => Math.hypot(t.x - x, t.z - z) < 2.6) &&
    !solids.some((s) => s.c && Math.hypot(s.c[0] - x, s.c[1] - z) < s.r + 2.2);
  const disc = (D, a0) => {
    for (let i = 0; i < 48; i++) {
      const a = a0 + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * PI) / 24,
        x = D.c[0] + Math.cos(a) * (D.r - 2.6),
        z = D.c[1] + Math.sin(a) * (D.r - 2.6);
      if (clear(x, z)) return [x, z, D.c];
    }
    return [D.c[0] + D.r, D.c[1], D.c];
  };
  const P = [M.kiosk, disc(plaza, -2.4), disc(east, 0.9)];
  KIOSKS.forEach((k, i) => {
    const [x, z, to] = P[i],
      r = Math.atan2(to[0] - x, to[1] - z),
      fx = Math.sin(r),
      fz = Math.cos(r);
    Object.assign(k, { x, z, r, fx, fz, y: 0.05 });
    const g = new T.Group(),
      m = new T.Mesh(stall(k), body);
    m.castShadow = m.receiveShadow = true;
    const [c, q] = X.cv(1024, 160);
    q.fillStyle = '#' + new T.Color(k.col).getHexString();
    q.fillRect(0, 0, 1024, 160);
    q.fillStyle = '#fff6dc';
    q.font = 'bold 104px Arial';
    q.textAlign = 'center';
    q.textBaseline = 'middle';
    q.fillText(k.name, 512, 86, 960);
    const tx = X.ctex(c);
    k.sign = std({ map: tx, emissiveMap: tx, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.45 });
    const s = new T.Mesh(new T.BoxGeometry(3.1, 0.48, 0.06), [
      mat.props,
      mat.props,
      mat.props,
      mat.props,
      k.sign,
      mat.props,
    ]);
    s.position.set(0, 2.9, 1.2);
    k.lamp = std({ color: 0xfff0cf, emissive: 0xffdf9a, emissiveIntensity: 0, roughness: 0.6 });
    const l = new T.Mesh(new T.BoxGeometry(2.6, 0.04, 0.1), k.lamp);
    l.position.set(0, 2.52, 0.3);
    g.add(m, s, l);
    g.position.set(x, 0.05, z);
    g.rotation.y = r;
    add1(g);
    solids.push({ c: [x, z], r: 1.75 });
  });
  const [c, q] = X.cv(8, 128),
    lg = q.createLinearGradient(0, 0, 0, 128);
  lg.addColorStop(0, 'rgba(255,210,90,0)');
  lg.addColorStop(1, 'rgba(255,210,90,.85)');
  q.fillStyle = lg;
  q.fillRect(0, 0, 8, 128);
  beam = new T.Mesh(
    new T.CylinderGeometry(1.1, 1.1, 14, 32, 1, true),
    new T.MeshBasicMaterial({
      map: X.ctex(c),
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      fog: false,
      blending: T.AdditiveBlending,
    }),
  );
  beam.visible = false;
  scene.add(beam);
}
const add1 = (o) => scene.add(o);

export const nearKiosk = (x, z, d = 3.9) => KIOSKS.find((k) => k.x !== undefined && Math.hypot(k.x - x, k.z - z) < d);
export function startJob(from, bike) {
  const g = career.g,
    i = KIOSKS.findIndex((k) => k.id === from),
    L = KIOSKS.map((_, j) => j).filter((j) => j !== i),
    to = L[(g.day + g.today.jobs) % L.length],
    a = KIOSKS[i],
    b = KIOSKS[to];
  const j = shop.takeJob(g, i, to, Math.hypot(a.x - b.x, a.z - b.z) * 1.35, bike);
  if (j) store();
  return j;
}
// Quãng đường và hướng tới điểm giao, để thanh trạng thái vẽ mũi tên
export function jobWay(pos, heading) {
  const j = career.g?.job;
  if (!j) return null;
  const k = KIOSKS[j.to],
    dx = k.x - pos.x,
    dz = k.z - pos.z;
  return { m: Math.max(0, Math.hypot(dx, dz) - 2), a: heading - Math.atan2(-dx, -dz), k, left: j.left };
}
let night = null;
export function kioskStep(dt, pos) {
  const n = state.tod >= 2;
  if (n !== night) {
    night = n;
    glow.value = n ? 0.42 : 0;
    for (const k of KIOSKS) {
      if (!k.sign) continue;
      k.sign.emissiveIntensity = n ? 0.8 : 0;
      k.lamp.emissiveIntensity = n ? 2.2 : 0;
    }
  }
  const j = career.on && career.out ? career.g?.job : null;
  beam.visible = !!j;
  if (!j) return;
  const k = KIOSKS[j.to];
  beam.position.set(k.x + k.fx * 2.6, 7, k.z + k.fz * 2.6);
  beam.material.opacity = 0.55 + 0.2 * Math.sin(U.t.value * 3);
  const was = j.left;
  j.left -= dt;
  if (was > 0 && j.left <= 0) emit('note', { text: 'Trễ giờ giao rồi, giao xong vẫn được nửa tiền', ms: 3600 });
  if (Math.hypot(k.x + k.fx * 2.6 - pos.x, k.z + k.fz * 2.6 - pos.z) < 2.4) {
    const x = shop.endJob(career.g);
    store();
    [880, 1175, 1568].forEach((f, i) => tone(f, 0.09, 0.35, i * 0.09));
    emit('note', { text: `Giao xong ở ${k.place.toLowerCase()}: +${x} xu`, ms: 3600 });
    emit('status');
  }
}

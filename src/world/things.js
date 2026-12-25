import * as T from 'three';
import { paint, merge, at, tube, curve, loft } from './geo.js';
import { cv, ctex } from './tex.js';
const box = (w, h, d, x, y, z, c, ry = 0, rx = 0) => paint(at(new T.BoxGeometry(w, h, d), x, y, z, ry, rx), c);
const std = (o) => new T.MeshStandardMaterial(o);
export function bike() {
  const g = new T.Group(),
    mk = (a, m) => {
      const x = new T.Mesh(merge(a.map((q) => paint(q))), m);
      x.castShadow = x.receiveShadow = true;
      return x;
    };
  const pa = new T.MeshPhysicalMaterial({
      color: 0xb3121b,
      roughness: 0.35,
      metalness: 0.2,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
    }),
    bk = std({ color: 0x141416, roughness: 0.75 }),
    al = std({ color: 0xc9ccd0, roughness: 0.22, metalness: 1 }),
    dk = std({ color: 0x2a2c30, roughness: 0.38, metalness: 0.7 });
  const bb = [0, 0.29, 0.03],
    st = [0, 0.86, 0.22],
    ht = [0, 0.92, -0.36],
    hb = [0, 0.78, -0.4],
    R = [0, 0.345, 0.48],
    F = [0, 0.345, -0.56];
  g.add(
    mk(
      [
        tube(bb, [0, 0.8, 0.2], 0.018),
        tube([0, 0.8, 0.2], ht, 0.016),
        tube(bb, hb, 0.021),
        tube(hb, ht, 0.022),
        ...[-1, 1].flatMap((s) => [
          tube([s * 0.012, 0.8, 0.2], [s * 0.06, 0.345, 0.48], 0.009),
          tube([s * 0.03, 0.29, 0.05], [s * 0.06, 0.345, 0.48], 0.011),
          curve(
            [
              [s * 0.045, 0.77, -0.405],
              [s * 0.055, 0.6, -0.44],
              [s * 0.05, 0.42, -0.51],
              [s * 0.05, 0.345, -0.56],
            ],
            0.013,
            14,
          ),
        ]),
      ],
      pa,
    ),
  );
  g.add(
    mk(
      [
        tube([0, 0.8, 0.2], [0, 0.94, 0.245], 0.0135),
        tube(ht, [0, 1.03, -0.39], 0.017),
        tube([0, 1.03, -0.39], [0, 1.05, -0.45], 0.017),
        curve(
          [
            [-0.3, 1.06, -0.38],
            [-0.2, 1.07, -0.42],
            [-0.08, 1.055, -0.455],
            [0, 1.05, -0.46],
            [0.08, 1.055, -0.455],
            [0.2, 1.07, -0.42],
            [0.3, 1.06, -0.38],
          ],
          0.0135,
          30,
          12,
        ),
        new T.TorusGeometry(0.012, 0.004, 6, 12).translate(0, 1.05, -0.45),
      ],
      al,
    ),
  );
  const saddle = loft(
    [
      [-0.14, 0.012, 0.01],
      [-0.1, 0.028, 0.02],
      [0, 0.045, 0.026],
      [0.08, 0.075, 0.032],
      [0.13, 0.078, 0.03],
      [0.15, 0.05, 0.02],
    ],
    16,
  )
    .rotateX(1.57)
    .translate(0, 0.965, 0.24);
  g.add(
    mk(
      [
        saddle,
        ...[-1, 1].flatMap((s) => [
          tube([s * 0.19, 1.069, -0.422], [s * 0.31, 1.06, -0.376], 0.0185, 0.0185, 14),
          curve(
            [
              [s * 0.18, 1.06, -0.43],
              [s * 0.2, 1.045, -0.49],
              [s * 0.28, 1.045, -0.475],
            ],
            0.006,
            12,
          ),
          curve(
            [
              [s * 0.17, 1.065, -0.43],
              [s * 0.1, 1.1, -0.52],
              [s * 0.03, 0.95, -0.47],
              [s * 0.01, 0.82, -0.42],
            ],
            0.0042,
            20,
          ),
        ]),
      ],
      bk,
    ),
  );
  // bình nước + đèn + chuông
  g.add(
    mk(
      [
        loft(
          [
            [0, 0.034, 0.034],
            [0.13, 0.036, 0.036],
            [0.15, 0.026, 0.026],
            [0.18, 0.016, 0.016],
          ],
          14,
        )
          .rotateX(-0.62)
          .translate(0, 0.5, -0.15),
      ],
      std({ color: 0x3aa0d8, roughness: 0.3, transparent: true, opacity: 0.85 }),
    ),
  );
  g.add(
    mk(
      [at(new T.SphereGeometry(0.024, 16, 8, 0, 6.3, 0, 1.6), 0.13, 1.075, -0.435)],
      std({ color: 0xd8a93a, metalness: 1, roughness: 0.2 }),
    ),
  );
  // bánh
  const wheel = (p) => {
    const w = new T.Group();
    w.position.set(...p);
    const ty = new T.Mesh(new T.TorusGeometry(0.325, 0.02, 12, 64).rotateY(1.5708), bk);
    ty.castShadow = true;
    w.add(
      ty,
      mk(
        [
          new T.TorusGeometry(0.3, 0.0105, 8, 64).rotateY(1.5708),
          new T.CylinderGeometry(0.02, 0.02, 0.09, 12).rotateZ(1.5708),
          ...Array.from({ length: 28 }, (_, i) => {
            const a = (i / 28) * 6.2832,
              s = i % 2 ? 1 : -1;
            return tube(
              [
                s * 0.03,
                Math.cos(a + 0.3 * (i % 4 < 2 ? 1 : -1)) * 0.02,
                Math.sin(a + 0.3 * (i % 4 < 2 ? 1 : -1)) * 0.02,
              ],
              [0, Math.cos(a) * 0.3, Math.sin(a) * 0.3],
              0.0014,
              0.0014,
              4,
            );
          }),
        ],
        al,
      ),
    );
    g.add(w);
    return w;
  };
  const rw = wheel(R),
    fw = wheel(F);
  const cr = new T.Group();
  cr.position.set(...bb);
  cr.add(
    mk(
      [
        new T.TorusGeometry(0.085, 0.006, 6, 40).rotateY(1.57).translate(0.045, 0, 0),
        ...[0, 1, 2, 3, 4].map((i) =>
          tube([0.045, 0, 0], [0.045, Math.cos(i * 1.2566) * 0.083, Math.sin(i * 1.2566) * 0.083], 0.006, 0.006, 6),
        ),
        tube([0.055, 0, 0], [0.075, 0.17 * -1, 0], 0.011, 0.009),
        tube([-0.055, 0, 0], [-0.075, 0.17, 0], 0.011, 0.009),
        tube([-0.07, 0, 0], [0.07, 0, 0], 0.017),
      ],
      dk,
    ),
  );
  const ped = [-1, 1].map((s) => {
    const p = mk([new T.BoxGeometry(0.09, 0.018, 0.075)], bk);
    p.position.set(s * 0.12, s * -0.17, 0);
    cr.add(p);
    return p;
  });
  g.add(cr);
  g.add(
    mk(
      [
        curve(
          [
            [0.045, 0.375, 0.03],
            [0.045, 0.38, 0.48],
            [0.045, 0.31, 0.48],
            [0.045, 0.205, 0.03],
          ],
          0.0045,
          60,
          5,
          true,
        ),
        new T.TorusGeometry(0.04, 0.008, 6, 24).rotateY(1.57).translate(0.045, 0.345, 0.48),
      ],
      dk,
    ),
  );
  // đồng hồ tốc độ
  const [c, x] = cv(256, 192),
    t = ctex(c),
    sc = new T.Mesh(new T.PlaneGeometry(0.082, 0.0615), new T.MeshBasicMaterial({ map: t, toneMapped: false }));
  sc.position.set(0, 1.1035, -0.4365);
  sc.rotation.x = -0.75;
  const cs = mk([at(new T.BoxGeometry(0.096, 0.075, 0.016), 0, 1.096, -0.445, 0, -0.75)], bk);
  g.add(cs, sc);
  let last = '';
  const show = (v, d, u) => {
    const k = v + d + u;
    if (k === last) return;
    last = k;
    x.fillStyle = '#06090b';
    x.fillRect(0, 0, 256, 192);
    x.fillStyle = '#eafcff';
    x.font = 'bold 118px Arial';
    x.textAlign = 'center';
    x.fillText(v, 128, 108);
    x.font = '24px Arial';
    x.fillStyle = '#7fe3c0';
    x.fillText(u, 128, 138);
    x.fillStyle = '#fff';
    x.font = 'bold 30px Arial';
    x.fillText(d, 128, 176);
    t.needsUpdate = true;
  };
  return { g, rw, fw, cr, ped, show };
}
const prof = (pts, d, b = 0.05) => {
  const s = new T.Shape();
  pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  const g = new T.ExtrudeGeometry(s, {
    depth: d - 2 * b,
    bevelEnabled: true,
    bevelSize: b,
    bevelThickness: b,
    bevelSegments: 2,
    curveSegments: 6,
  });
  g.translate(0, 0, -d / 2 + b);
  g.rotateY(Math.PI / 2);
  return g;
}; // dài theo trục z, đầu xe -z
export function carParts() {
  const sp = (p) => new T.SplineCurve(p.map((a) => new T.Vector2(...a))).getPoints(24).map((v) => [v.x, v.y]);
  const arch = (cx, r) =>
    Array.from({ length: 11 }, (_, i) => {
      const a = Math.PI - (i / 10) * Math.PI;
      return [cx + Math.cos(a) * r, 0.3 + Math.sin(a) * r];
    });
  const top = sp([
    [2.12, 0.42],
    [2.16, 0.66],
    [1.98, 0.8],
    [1.1, 0.92],
    [0.2, 0.96],
    [-1.2, 0.98],
    [-1.95, 0.93],
    [-2.12, 0.75],
    [-2.12, 0.42],
  ]);
  const body = prof([...top, [-2.05, 0.26], ...arch(-1.32, 0.37), ...arch(1.36, 0.37), [2.05, 0.26]], 1.76, 0.07);
  const cab = prof(
    sp([
      [1.22, 0.9],
      [0.72, 1.2],
      [0.25, 1.42],
      [-0.5, 1.47],
      [-1.2, 1.38],
      [-1.8, 1.02],
      [-1.85, 0.93],
    ]),
    1.5,
    0.13,
  );
  const roof = prof(
    sp([
      [0.32, 1.42],
      [-0.1, 1.475],
      [-0.55, 1.5],
      [-1.05, 1.45],
      [-1.25, 1.39],
      [-0.5, 1.42],
      [0.32, 1.4],
    ]),
    1.36,
    0.05,
  );
  const wh = [];
  for (const z of [-1.36, 1.32])
    for (const s of [-1, 1]) {
      wh.push(
        paint(new T.CylinderGeometry(0.33, 0.33, 0.2, 28).rotateZ(1.5708).translate(s * 0.78, 0.33, z), 0x121214),
        paint(new T.CylinderGeometry(0.21, 0.21, 0.205, 14).rotateZ(1.5708).translate(s * 0.785, 0.33, z), 0x9a9da2),
        ...[0, 1, 2, 3, 4].map((i) =>
          paint(at(new T.BoxGeometry(0.21, 0.2, 0.035), s * 0.788, 0.33, z, 0, i * 0.628), 0x55585c),
        ),
      );
    }
  const tr = [
    box(1.5, 0.16, 0.05, 0, 0.55, -2.15, 0x15171a),
    box(0.5, 0.12, 0.02, 0, 0.42, -2.18, 0xf2f2f2),
    box(0.5, 0.12, 0.02, 0, 0.62, 2.15, 0xf2f2f2),
    box(1.6, 0.12, 4, 0, 0.24, 0, 0x1a1b1d),
    ...[-1, 1].flatMap((s) => [
      box(0.38, 0.13, 0.06, s * 0.62, 0.7, -2.08, 0xeef4ff),
      box(0.34, 0.14, 0.05, s * 0.66, 0.78, 2.09, 0xa30f12),
      box(0.16, 0.1, 0.09, s * 0.92, 0.99, -0.72, 0x202225),
      box(0.012, 0.03, 3.2, s * 0.885, 0.74, 0, 0x2a2c2f),
    ]),
  ];
  return { body: paint(body), glass: paint(cab), roof: paint(roof), trim: merge([...wh, ...tr]) };
}
export function scooter() {
  const paintc = merge([
    paint(
      prof(
        [
          [0.62, 0.42],
          [0.66, 0.62],
          [0.5, 0.74],
          [-0.1, 0.72],
          [-0.22, 0.5],
          [0.1, 0.4],
        ].map(([x, y]) => [-x, y]),
        0.3,
        0.07,
      ),
    ),
    paint(
      at(
        loft(
          [
            [0.32, 0.1, 0.03],
            [0.5, 0.17, 0.05],
            [0.75, 0.2, 0.05],
            [0.95, 0.13, 0.06],
            [1.03, 0.08, 0.05],
          ],
          14,
        ),
        0,
        0,
        -0.42,
        0,
        -0.2,
      ),
    ),
    paint(
      at(
        loft(
          [
            [0, 0.03, 0.1],
            [0.05, 0.07, 0.17],
            [0.1, 0.03, 0.1],
          ],
          12,
        ),
        0,
        0.5,
        -0.62,
      ),
    ),
  ]);
  const w = [];
  for (const z of [-0.62, 0.6])
    w.push(
      paint(new T.TorusGeometry(0.2, 0.055, 10, 28).rotateY(1.5708).translate(0, 0.255, z), 0x101012),
      paint(new T.CylinderGeometry(0.13, 0.13, 0.05, 14).rotateZ(1.5708).translate(0, 0.255, z), 0x8b8f94),
    );
  w.push(
    box(0.3, 0.05, 0.5, 0, 0.34, -0.18, 0x202225),
    paint(
      loft(
        [
          [-0.3, 0.09, 0.04],
          [-0.1, 0.13, 0.06],
          [0.3, 0.13, 0.06],
          [0.42, 0.08, 0.03],
        ],
        12,
      )
        .rotateX(1.57)
        .translate(0, 0.78, 0.2),
      0x141416,
    ),
    paint(tube([0, 0.35, -0.6], [0, 1, -0.42], 0.03), 0x44474b),
    paint(
      curve(
        [
          [-0.33, 1.02, -0.34],
          [-0.15, 1.05, -0.42],
          [0.15, 1.05, -0.42],
          [0.33, 1.02, -0.34],
        ],
        0.016,
        14,
      ),
      0x1b1c1e,
    ),
    ...[-1, 1].flatMap((s) => [
      paint(tube([s * 0.2, 1.04, -0.4], [s * 0.29, 1.22, -0.42], 0.007), 0x222222),
      box(0.11, 0.075, 0.02, s * 0.31, 1.24, -0.42, 0x2b2d30),
    ]),
    box(0.13, 0.09, 0.04, 0, 0.98, -0.52, 0xf4f7ff, 0, -0.3),
    box(0.18, 0.07, 0.04, 0, 0.68, 0.68, 0xb01010),
    box(0.2, 0.14, 0.015, 0, 0.52, 0.73, 0xf5f5f5),
    paint(tube([0.14, 0.3, 0.2], [0.17, 0.36, 0.75], 0.045), 0x5a5d62),
  );
  return { body: paintc, trim: merge(w) };
}
export function lamp() {
  return merge([
    paint(
      loft(
        [
          [0, 0.14, 0.14],
          [0.08, 0.14, 0.14],
          [0.12, 0.09, 0.09],
          [0.9, 0.07, 0.07],
          [1, 0.05, 0.05],
          [4.2, 0.038, 0.038],
        ],
        12,
      ),
      0x2f3a37,
    ),
    paint(
      curve(
        [
          [0, 4.1, 0],
          [0, 4.5, 0],
          [0.25, 4.72, 0],
          [0.62, 4.7, 0],
        ],
        0.028,
        16,
      ),
      0x2f3a37,
    ),
    paint(
      curve(
        [
          [0, 4.1, 0],
          [0, 4.5, 0],
          [-0.25, 4.72, 0],
          [-0.62, 4.7, 0],
        ],
        0.028,
        16,
      ),
      0x2f3a37,
    ),
    ...[-1, 1].flatMap((s) => [
      paint(
        loft(
          [
            [4.7, 0.03, 0.03],
            [4.66, 0.13, 0.13],
            [4.6, 0.2, 0.2],
            [4.58, 0.2, 0.2],
          ],
          18,
        ).translate(s * 0.62, 0, 0),
        0x2f3a37,
      ),
      paint(new T.SphereGeometry(0.12, 14, 10).translate(s * 0.62, 4.56, 0), 0xfff6dd),
    ]),
  ]);
}
// đèn hai chụp màu của công viên Thanh Xuân; bóng đèn ở cùng chỗ với lamp()
export function lampStar() {
  const s = 0xc3cacd,
    a = [
      paint(
        loft(
          [
            [0, 0.16, 0.16],
            [0.1, 0.16, 0.16],
            [0.14, 0.08, 0.08],
            [0.5, 0.06, 0.06],
          ],
          12,
        ),
        s,
      ),
    ];
  [
    [-1, 0xc92a22],
    [1, 0x1d4fb0],
  ].forEach(([k, c]) => {
    a.push(
      paint(
        curve(
          [
            [0.05 * k, 0, 0],
            [0.09 * k, 1.8, 0],
            [0.24 * k, 3.4, 0],
            [0.62 * k, 4.95, 0],
          ],
          0.034,
          18,
        ),
        s,
      ),
    );
    a.push(paint(at(new T.CylinderGeometry(0.05, 0.34, 0.42, 4), 0.62 * k, 4.72, 0, 0.785, 0, 0.12 * k), c));
    a.push(paint(at(new T.CylinderGeometry(0.34, 0.2, 0.1, 4), 0.62 * k, 4.46, 0, 0.785, 0, 0.12 * k), c));
    a.push(paint(new T.SphereGeometry(0.11, 12, 8).translate(0.62 * k, 4.42, 0), 0xfff6dd));
  });
  return merge(a);
}
// giá gỗ chống cây mới trồng
export function prop() {
  const a = [];
  for (let i = 0; i < 4; i++) {
    const t = (i / 4) * 6.283 + 0.4,
      c = Math.cos(t),
      s = Math.sin(t);
    a.push(paint(tube([c * 0.62, 0, s * 0.62], [c * 0.16, 1.35, s * 0.16], 0.036, 0.03, 6), 0x7b6248));
  }
  for (const y of [0.72, 1.22])
    for (const r of [0.3, 1.87]) a.push(box(y < 1 ? 0.86 : 0.5, 0.055, 0.055, 0, y, 0, 0x6d563f, r));
  return merge(a);
}
// chậu hoa trắng chân cao
export function urn() {
  return merge([
    paint(
      loft(
        [
          [0, 0.26, 0.26],
          [0.08, 0.24, 0.24],
          [0.14, 0.13, 0.13],
          [0.5, 0.11, 0.11],
          [0.62, 0.3, 0.3],
          [0.86, 0.5, 0.5],
          [0.95, 0.54, 0.54],
          [0.95, 0.46, 0.46],
          [0.86, 0.4, 0.4],
        ],
        20,
      ),
      0xf0efea,
    ),
    ...Array.from({ length: 26 }, (_, i) => {
      const t = i * 2.4,
        r = 0.42 * Math.sqrt(i / 26);
      return paint(
        new T.IcosahedronGeometry(0.075, 0).translate(Math.cos(t) * r, 0.98 + 0.1 * (1 - r), Math.sin(t) * r),
        [0xd3222f, 0x3d7a2a, 0xe8488a, 0x4b8a30][i % 4],
      );
    }),
  ]);
}
export function streetlamp() {
  return merge([
    paint(
      loft(
        [
          [0, 0.16, 0.16],
          [0.5, 0.13, 0.13],
          [8, 0.07, 0.07],
        ],
        12,
      ),
      0x8f989b,
    ),
    paint(
      curve(
        [
          [0, 7.9, 0],
          [0.2, 8.7, 0],
          [1.2, 9.05, 0],
          [2.1, 9.05, 0],
        ],
        0.045,
        16,
      ),
      0x8f989b,
    ),
    box(0.7, 0.09, 0.26, 2.3, 9.05, 0, 0x6c7478),
  ]);
}
export function bench() {
  const a = [];
  for (let i = 0; i < 4; i++) a.push(box(1.6, 0.035, 0.09, 0, 0.45, -0.18 + i * 0.11, [0x8a5a33, 0x7d5230][i % 2]));
  for (let i = 0; i < 3; i++) a.push(box(1.6, 0.085, 0.03, 0, 0.6 + i * 0.12, 0.24 + i * 0.03, 0x85562f, 0, -0.22));
  for (const s of [-1, 1])
    a.push(
      paint(
        curve(
          [
            [s * 0.65, 0, -0.2],
            [s * 0.65, 0.42, -0.22],
            [s * 0.65, 0.43, 0.2],
            [s * 0.65, 0.95, 0.34],
          ],
          0.024,
          20,
        ),
        0x25292a,
      ),
      paint(tube([s * 0.65, 0.42, 0.18], [s * 0.65, 0, 0.28], 0.024), 0x25292a),
    );
  return merge(a);
}
export function bin() {
  return merge([
    paint(
      loft(
        [
          [0.0, 0.2, 0.2],
          [0.05, 0.23, 0.23],
          [0.75, 0.26, 0.26],
          [0.78, 0.28, 0.28],
          [0.86, 0.24, 0.24],
          [0.95, 0.08, 0.08],
        ],
        18,
      ),
      0x1f6b45,
    ),
    paint(tube([0, 0.3, 0.255], [0, 0.55, 0.265], 0.1, 0.1, 4), 0xe9efe9),
  ]);
}
export function slide() {
  const y = 0xf2b90f,
    b = 0x1e6fd0,
    r = 0xd6312b,
    g = 0x35a84a,
    a = [];
  for (const x of [-1.1, 1.1]) for (const z of [-1.1, 1.1]) a.push(paint(tube([x, 0, z], [x, 3.6, z], 0.07), b));
  a.push(
    box(2.3, 0.12, 2.3, 0, 1.5, 0, g),
    paint(new T.ConeGeometry(2.1, 1.3, 4).rotateY(0.785).translate(0, 4.2, 0), r),
  );
  for (let i = 0; i < 9; i++) a.push(paint(tube([-1 + i * 0.25, 1.55, 1.1], [-1 + i * 0.25, 2.3, 1.1], 0.022), y));
  a.push(paint(tube([-1.1, 2.3, 1.1], [1.1, 2.3, 1.1], 0.035), y));
  const sl = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    sl.push([0, 1.55 - 1.3 * (t * t * (3 - 2 * t)), -1.1 - t * 3.1]);
  }
  for (const s of [-1, 1])
    a.push(
      paint(
        curve(
          sl.map((p) => [s * 0.36, p[1] + 0.16, p[2]]),
          0.045,
          24,
        ),
        y,
      ),
    );
  for (let i = 0; i < 16; i++) {
    const p = sl[i],
      q = sl[i + 1];
    a.push(
      box(
        0.72,
        0.035,
        Math.hypot(q[1] - p[1], q[2] - p[2]) + 0.03,
        0,
        (p[1] + q[1]) / 2,
        (p[2] + q[2]) / 2,
        y,
        0,
        -Math.atan2(q[1] - p[1], -(q[2] - p[2])) * -1,
      ),
    );
  }
  a.push(
    paint(
      curve(
        [
          [1.1, 2.2, 0],
          [2.2, 2, 0],
          [2.8, 1.6, 0.9],
          [2.1, 1.1, 1.9],
          [1.3, 0.7, 1.6],
          [1.6, 0.45, 0.4],
          [2.6, 0.4, 0.2],
        ],
        0.42,
        50,
        16,
      ),
      r,
    ),
  );
  for (let i = 0; i < 6; i++) a.push(box(0.25, 0.06, 0.9, -1.25 - i * 0.24, 1.45 - i * 0.24, 0, b));
  return merge(a);
}
export function swing() {
  const a = [],
    y = 0xf2a30f;
  for (const x of [-2, 2]) for (const s of [-1, 1]) a.push(paint(tube([x, 0, s * 1.1], [x, 2.6, 0], 0.055), y));
  a.push(paint(tube([-2, 2.6, 0], [2, 2.6, 0], 0.06), y));
  for (const x of [-1, 1]) {
    for (const s of [-1, 1])
      a.push(paint(tube([x + s * 0.24, 2.6, 0], [x + s * 0.24, 0.55, 0.1], 0.01, 0.01, 5), 0x777777));
    a.push(box(0.56, 0.05, 0.24, x, 0.53, 0.1, 0x1b6fbf));
  }
  return merge(a);
}
export function gate() {
  const w = 0xe9ecec,
    a = [];
  const R = 11.5,
    h = 8.2,
    pt = (t, k) => [Math.cos(t) * (R - k), Math.sin(t) * (h - k * 0.7)];
  const s = new T.Shape();
  for (let i = 0; i <= 60; i++) {
    const p = pt((i / 60) * Math.PI, 0);
    i ? s.lineTo(...p) : s.moveTo(...p);
  }
  for (let i = 60; i >= 0; i--) s.lineTo(...pt((i / 60) * Math.PI, 0.7 + 0.9 * Math.abs(Math.cos((i / 60) * Math.PI))));
  a.push(
    paint(
      new T.ExtrudeGeometry(s, {
        depth: 1.3,
        bevelEnabled: true,
        bevelSize: 0.06,
        bevelThickness: 0.06,
        bevelSegments: 2,
      }).translate(0, 0, -0.65),
      w,
    ),
  );
  for (const k of [-1, 1]) {
    const X = k * 17.5;
    a.push(box(10.5, 3, 5, X, 1.5, 0.6, 0xe6dcc8), box(10.7, 0.35, 5.2, X, 0.17, 0.6, 0x8c8379));
    for (let i = 0; i < 4; i++)
      a.push(
        box(1.7, 2.1, 0.12, X - 3.7 + i * 2.45, 1.3, -1.95, 0x9c2a22),
        box(1.9, 2.3, 0.06, X - 3.7 + i * 2.45, 1.35, -1.92, 0xf3efe6),
      );
    const c = new T.Shape(),
      n = 30;
    for (let i = 0; i <= n; i++) {
      const x = -6.2 + (i / n) * 12.4,
        y = 3.05 + 0.55 * Math.pow(x / 6.2, 2) + (x * k > 0 ? (0.35 * x * k) / 6.2 : 0);
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    for (let i = n; i >= 0; i--) {
      const x = -6.2 + (i / n) * 12.4,
        y = 3.35 + 0.55 * Math.pow(x / 6.2, 2) + (x * k > 0 ? (0.35 * x * k) / 6.2 : 0);
      c.lineTo(x, y);
    }
    a.push(paint(new T.ExtrudeGeometry(c, { depth: 6.6, bevelEnabled: false }).translate(X, 0, -2.7), 0x6e5b4b));
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 2; j++)
        a.push(box(1.5, 0.05, 1.9, X - 1.7 + i * 1.65, 3.55, -0.6 + j * 2.1, 0x16243d, 0, 0.12));
  }
  return merge(a);
}
export function monument() {
  const gold = new T.MeshStandardMaterial({ color: 0xc08a35, metalness: 1, roughness: 0.28 }),
    a = [];
  for (let i = 0; i < 9; i++)
    a.push(
      paint(new T.TorusGeometry(2.05 - Math.abs(i - 4) * 0.035, 0.045, 10, 90).translate(0, 2.65, -0.72 + i * 0.18)),
    );
  a.push(
    paint(
      loft(
        [
          [0.45, 1, 0.8],
          [0.6, 0.95, 0.78],
          [1, 0.8, 0.7],
          [1.05, 0.7, 0.62],
        ],
        4,
      ),
    ),
  );
  const m = new T.Mesh(merge(a), gold);
  m.castShadow = true;
  return m;
}

export function tap() {
  return merge([
    paint(
      loft(
        [
          [0, 0.19, 0.19],
          [0.05, 0.19, 0.19],
          [0.09, 0.12, 0.12],
          [0.72, 0.1, 0.1],
          [0.8, 0.2, 0.2],
          [0.88, 0.23, 0.23],
          [0.885, 0.2, 0.2],
          [0.84, 0.12, 0.12],
        ],
        20,
      ),
      0x9fb0b6,
    ),
    paint(
      curve(
        [
          [0, 0.84, 0.1],
          [0, 0.98, 0.1],
          [0, 1.0, 0.05],
        ],
        0.014,
        10,
      ),
      0xd9e0e3,
    ),
    box(0.05, 0.05, 0.03, 0, 0.7, -0.115, 0x1f6fc0),
  ]);
}
export function sparrow() {
  const b = paint(
      loft(
        [
          [-0.075, 0.004, 0.004],
          [-0.06, 0.018, 0.02],
          [-0.02, 0.034, 0.038],
          [0.03, 0.03, 0.034],
          [0.06, 0.014, 0.016],
        ],
        10,
      )
        .rotateX(Math.PI / 2)
        .translate(0, 0.062, 0),
      0x7b8088,
    ),
    h = paint(new T.SphereGeometry(0.021, 10, 8).translate(0, 0.105, -0.062), 0x55605f),
    k = paint(new T.ConeGeometry(0.006, 0.02, 5).rotateX(-Math.PI / 2).translate(0, 0.103, -0.09), 0x2a2622),
    t = box(0.03, 0.006, 0.07, 0, 0.06, 0.1, 0x4a4f55),
    l = [-1, 1].map((s) => box(0.004, 0.03, 0.004, s * 0.012, 0.015, 0, 0xa0503c));
  const w = [-1, 1].map((s) => {
    const g = new T.BufferGeometry();
    g.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        [
          0,
          0.075,
          -0.035,
          s * 0.17,
          0.075,
          -0.01,
          0,
          0.075,
          0.05,
          0,
          0.075,
          -0.035,
          s * 0.09,
          0.075,
          -0.045,
          s * 0.17,
          0.075,
          -0.01,
        ],
        3,
      ),
    );
    g.setAttribute('normal', new T.Float32BufferAttribute(Array(6).fill([0, 1, 0]).flat(), 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(new Array(12).fill(0), 2));
    return paint(g, 0x8d939c);
  });
  return merge([b, h, k, t, ...l, ...w]);
}

// Giày dép, mũ, khăn, kính, tai nghe, ba lô: dựng bằng lưới theo số đo thật của từng người
import * as THREE from 'three';
const V = THREE.Vector3,
  mat = (o) => new THREE.MeshStandardMaterial(o),
  col = (h) => new THREE.Color(h);
const cvs = (w, h, f, rx = 1, ry = 1) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 4;
  return t;
};
const tube = (pts, r, n = 48, closed = false, s = 8) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), n, r, s, closed);
// lưới từ hàm (u,v)
const grid = (f, nu, nv) => {
  const p = [],
    uv = [],
    ix = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const q = f(i / nu, j / nv);
      p.push(q[0], q[1], q[2]);
      uv.push(i / nu, j / nv);
      if (i < nu && j < nv) {
        const a = j * (nu + 1) + i;
        ix.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  // nối liền pháp tuyến ở đường khép kín
  const n = g.attributes.normal;
  for (let j = 0; j <= nv; j++) {
    const a = j * (nu + 1),
      b = a + nu;
    if (Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]) < 1e-4) {
      const x = n.getX(a) + n.getX(b),
        y = n.getY(a) + n.getY(b),
        z = n.getZ(a) + n.getZ(b),
        l = Math.hypot(x, y, z) || 1;
      n.setXYZ(a, x / l, y / l, z / l);
      n.setXYZ(b, x / l, y / l, z / l);
    }
  }
  return g;
};
export function gear(A, o, cyc) {
  const p = A.P,
    R = A.rest,
    E = new V(...A.data.eyes[0]),
    h = R.head,
    head = A.B.head,
    T2 = Math.PI * 2;
  let topY = 0;
  for (let i = 1; i < p.length; i += 3) topY = Math.max(topY, p[i]);
  const addTo = (bn, g, m, shadow = true) => {
      const r = R[bn];
      g.translate(-r.x, -r.y, -r.z);
      const x = new THREE.Mesh(g, m);
      x.castShadow = shadow;
      x.receiveShadow = true;
      A.B[bn].add(x);
      return x;
    },
    add = (g, m) => addTo('head', g, m);
  const ext = (y, d = 0.008, lim = 0.105) => {
    let x = 0,
      a = -9,
      b = 9;
    for (let i = 0; i < p.length; i += 3)
      if (Math.abs(p[i + 1] - y) < d && Math.abs(p[i]) < lim) {
        x = Math.max(x, Math.abs(p[i]));
        a = Math.max(a, p[i + 2]);
        b = Math.min(b, p[i + 2]);
      }
    return { x, f: a, b, c: (a + b) / 2, z: (a - b) / 2 };
  };
  const brow = ext(E.y + 0.055),
    eye = ext(E.y, 0.006, 0.085);
  // vòng quanh đầu: góc t, 0 là phía trước
  const S = (t, y, W, L, cz) => [W * Math.sin(t), y, cz + L * Math.cos(t)];
  const helmet = cyc && o.helm;
  let hatY = 9;
  if (helmet) hatY = A.headGear(o.helmc);
  else if (o.hat !== 'none') {
    const hm = mat({ color: col(o.hatc), roughness: 0.85, side: 2 }),
      pad = 0.014,
      W = brow.x + pad,
      L = brow.z + pad,
      cz = brow.c,
      b0 = E.y + (o.hat === 'beanie' ? 0.036 : 0.05),
      H = topY - b0;
    const tilt = (z) => -0.1 * (z - cz - L) * 0.55; // phía sau thấp hơn một chút
    const dome = (H2, W2, L2, pw = 0.55) =>
      grid(
        (u, v) => {
          const t = u * T2,
            k = Math.pow(1 - v ** 2.4, pw) * (1 - 0.0) + 0,
            [x, , z] = S(t, 0, W2 * Math.min(1, k), L2 * Math.min(1, k), cz);
          return [x, b0 + H2 * v - (1 - v) * 0.1 * (L + cz - z) * 0.5, z];
        },
        48,
        16,
      );
    const seam = (c) =>
      cvs(512, 256, (g) => {
        g.fillStyle = c;
        g.fillRect(0, 0, 512, 256);
        g.fillStyle = '#0002';
        for (let i = 0; i < 6; i++) g.fillRect(i * 85.3, 0, 2.5, 256);
        g.fillStyle = '#0003';
        for (let i = 0; i < 6; i++) {
          g.beginPath();
          g.arc(i * 85.3 + 42, 150, 5, 0, 7);
          g.fill();
        }
        g.fillStyle = '#0002';
        g.fillRect(0, 244, 512, 2);
      });
    const brim = (dir, len, m) =>
      add(
        grid(
          (u, v) => {
            const a = (u - 0.5) * 2.15,
              k = Math.cos(a * 0.73) ** 0.8,
              t = dir > 0 ? a : Math.PI + a,
              [x, , z] = S(t, 0, W + 0.001, L + 0.001, cz),
              y = b0 - 0.1 * (L + cz - z) * 0.5;
            return [x * (1 + 0.04 * v * k), y + 0.003 - v * k * 0.018 - (x / W) ** 2 * 0.02 * v, z + dir * len * v * k];
          },
          28,
          8,
        ),
        m,
      );
    if (o.hat === 'cap' || o.hat === 'capb') {
      const f = o.hat === 'cap' ? 1 : -1;
      add(dome(H + 0.014, W, L), mat({ map: seam(o.hatc), roughness: 0.85, side: 2 }));
      brim(f, 0.072, hm);
      add(new THREE.SphereGeometry(0.0075, 12, 8).translate(0, b0 + H + 0.015, cz), hm);
      hatY = b0;
    } else if (o.hat === 'visor' || o.hat === 'band') {
      const hh = o.hat === 'band' ? 0.042 : 0.034,
        W3 = W + 0.004,
        L3 = L + 0.004;
      add(
        grid(
          (u, v) => {
            const t = u * T2,
              b = Math.sin(v * Math.PI) * 0.0035,
              [x, , z] = S(t, 0, W3 - v * 0.004 + b, L3 - v * 0.006 + b, cz);
            return [x, b0 - 0.004 + v * hh - 0.1 * (L + cz - z) * 0.5, z];
          },
          56,
          6,
        ),
        hm,
      );
      if (o.hat === 'visor') brim(1, 0.074, hm);
      hatY = 9;
    } else if (o.hat === 'bucket') {
      add(
        grid(
          (u, v) => {
            const t = u * T2,
              pr = [
                [1.52, -0.04],
                [1.4, -0.022],
                [1.18, -0.004],
                [1.01, 0],
                [1, 0.02],
                [0.97, 0.55],
                [0.93, 0.9],
                [0.84, 1],
                [0.5, 1.02],
                [0.001, 1.02],
              ],
              s = v * 9,
              i = Math.min(8, s | 0),
              f = s - i,
              k = pr[i][0] + (pr[i + 1][0] - pr[i][0]) * f,
              y = pr[i][1] + (pr[i + 1][1] - pr[i][1]) * f,
              [x, , z] = S(t, 0, W * k, L * k, cz);
            return [x, b0 + (y < 0 || i < 3 ? y : y * (H + 0.012)), z];
          },
          48,
          27,
        ),
        hm,
      );
      hatY = b0;
    } else if (o.hat === 'beanie') {
      const rib = cvs(
          256,
          8,
          (g) => {
            for (let i = 0; i < 256; i++) {
              const k = 0.72 + 0.28 * Math.abs(Math.sin((i / 256) * Math.PI * 16));
              g.fillStyle = `rgb(${[1, 3, 5].map((q) => (parseInt(o.hatc.slice(q, q + 2), 16) * k) | 0)})`;
              g.fillRect(i, 0, 1, 8);
            }
          },
          3,
          1,
        ),
        m = mat({ map: rib, roughness: 1, side: 2 });
      add(dome(H + 0.03, W + 0.004, L + 0.004, 0.6), m);
      add(
        grid(
          (u, v) => {
            const t = u * T2,
              b = 0.004 + Math.sin(v * Math.PI) * 0.007,
              [x, , z] = S(t, 0, W + b, L + b, cz);
            return [x, b0 - 0.012 + v * 0.05 - 0.1 * (L + cz - z) * 0.5, z];
          },
          48,
          6,
        ),
        m,
      );
      hatY = b0;
    } else if (o.hat === 'non') {
      const m = mat({
        map: cvs(512, 256, (g) => {
          g.fillStyle = '#dcc690';
          g.fillRect(0, 0, 512, 256);
          for (let i = 0; i < 512; i += 3) {
            g.fillStyle = `rgba(${120 + (i % 50)},90,40,${0.05 + (0.1 * ((i * 7) % 5)) / 5})`;
            g.fillRect(i, 0, 1.4, 256);
          }
          g.fillStyle = '#8a6a3466';
          for (let j = 0; j < 256; j += 16) g.fillRect(0, j, 512, 1.6);
          g.fillStyle = '#7a5a2a';
          g.fillRect(0, 250, 512, 6);
        }),
        roughness: 0.8,
        side: 2,
      });
      add(new THREE.ConeGeometry(0.215, 0.165, 48, 1, true).translate(0, topY - 0.028, cz), m);
      const st = mat({ color: 0xb05070, roughness: 0.7 });
      for (const s of [-1, 1])
        add(
          tube(
            [
              new V(s * 0.105, topY - 0.05, cz),
              new V(s * (eye.x + 0.004), E.y - 0.02, h.z + 0.02),
              new V(s * 0.045, E.y - 0.105, E.z - 0.02),
              new V(0, E.y - 0.123, E.z - 0.018),
            ],
            0.0028,
          ),
          st,
        );
      hatY = topY - 0.085;
    }
  }
  // kính
  if (o.glass !== 'none') {
    if (o.glass === 'sport') A.glasses(cyc);
    else {
      const sun = o.glass === 'sun',
        r = sun ? 0.0245 : 0.0215,
        fm = mat({ color: sun ? 0x111112 : 0x2a1d14, roughness: 0.3, metalness: sun ? 0.1 : 0.5 }),
        ln = sun
          ? mat({ color: 0x0b0b0e, roughness: 0.08, metalness: 0.6, envMapIntensity: 1.6 })
          : new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, roughness: 0.05 }),
        zf = E.z + 0.021;
      for (const s of [-1, 1]) {
        const cx = s * E.x * 1.02,
          z = (x) => zf - Math.max(0, Math.abs(x) - 0.03) ** 2 * 3.2,
          pts = Array.from({ length: 28 }, (_, i) => {
            const t = (i / 28) * T2,
              x = cx + r * 1.12 * Math.cos(t) * (sun ? 1.05 : 1),
              y = E.y - 0.003 + r * (sun ? 0.88 : 0.95) * Math.sin(t);
            return new V(x, y, z(x));
          });
        add(tube(pts, sun ? 0.0021 : 0.0013, 56, true, 6), fm);
        const g = new THREE.CircleGeometry(1, 28),
          a = g.attributes.position;
        for (let i = 0; i < a.count; i++) {
          const x = cx + r * 1.12 * a.getX(i) * (sun ? 1.05 : 1);
          a.setXYZ(i, x, E.y - 0.003 + r * (sun ? 0.88 : 0.95) * a.getY(i), z(x));
        }
        g.computeVertexNormals();
        ln.side = 2;
        add(g, ln).castShadow = sun;
        add(
          tube(
            [
              new V(s * (E.x + r * 1.15), E.y + 0.004, z(E.x + r) - 0.001),
              new V(s * (eye.x + 0.003), E.y + 0.006, h.z + 0.03),
              new V(s * (eye.x - 0.002), E.y - 0.008, h.z - 0.03),
            ],
            0.0018,
            20,
            false,
            6,
          ),
          fm,
        );
      }
      add(
        tube(
          [
            new V(-E.x * 0.36, E.y + 0.001, zf + 0.001),
            new V(0, E.y + 0.005, zf + 0.004),
            new V(E.x * 0.36, E.y + 0.001, zf + 0.001),
          ],
          0.0017,
          12,
          false,
          6,
        ),
        fm,
      );
    }
  }
  // tai nghe
  if (o.ear === 'buds')
    for (const s of [-1, 1]) {
      const x = ext(E.y - 0.012, 0.006, 0.1).x;
      add(
        new THREE.SphereGeometry(0.0068, 12, 10).translate(s * (eye.x - 0.001), E.y - 0.014, h.z + 0.012),
        mat({ color: 0xf4f4f4, roughness: 0.25 }),
      );
      add(
        new THREE.CapsuleGeometry(0.0028, 0.016, 4, 8).translate(s * eye.x, E.y - 0.028, h.z + 0.015),
        mat({ color: 0xf4f4f4, roughness: 0.25 }),
      );
    }
  if (o.ear === 'over' && !helmet) {
    const m = mat({ color: 0x1b1c20, roughness: 0.4, metalness: 0.3 }),
      c2 = mat({ color: 0x2c2d31, roughness: 0.9 }),
      x = eye.x + 0.012,
      ty = topY + (hatY < 9 && hatY > 0 ? 0.028 : 0.016);
    const pts = [];
    for (let i = 0; i <= 20; i++) {
      const t = (i / 20 - 0.5) * Math.PI;
      pts.push(
        new V(
          (x + 0.006) * Math.sin(t),
          E.y + 0.01 + (ty - E.y - 0.01) * Math.max(0, Math.cos(t)) ** 0.75,
          h.z + 0.008,
        ),
      );
    }
    add(tube(pts, 0.0062, 50), m);
    for (const s of [-1, 1]) {
      add(
        new THREE.CylinderGeometry(0.034, 0.036, 0.018, 28)
          .rotateZ(Math.PI / 2)
          .translate(s * (x + 0.01), E.y - 0.01, h.z + 0.006),
        m,
      );
      add(
        new THREE.TorusGeometry(0.026, 0.01, 10, 28)
          .rotateY(Math.PI / 2)
          .translate(s * (x - 0.001), E.y - 0.01, h.z + 0.006),
        c2,
      );
    }
  }
  const TP = A.data.torso,
    TR = A.data.tri;
  // điểm chạm xa nhất của tia trong mặt phẳng x không đổi
  const far = (x, oy, oz, dy, dz) => {
    let best = -1;
    for (let i = 0; i < TR.length; i += 9) {
      const x0 = TR[i],
        x1 = TR[i + 3],
        x2 = TR[i + 6];
      if ((x0 < x && x1 < x && x2 < x) || (x0 > x && x1 > x && x2 > x)) continue;
      // đoạn cắt của tam giác với mặt phẳng x
      const p = [];
      for (let k = 0; k < 3; k++) {
        const a = i + k * 3,
          b = i + ((k + 1) % 3) * 3,
          d = TR[b] - TR[a];
        if ((TR[a] - x) * (TR[b] - x) > 0 || Math.abs(d) < 1e-9) continue;
        const u = (x - TR[a]) / d;
        p.push([TR[a + 1] + (TR[b + 1] - TR[a + 1]) * u - oy, TR[a + 2] + (TR[b + 2] - TR[a + 2]) * u - oz]);
      }
      if (p.length < 2) continue;
      const [a, b] = p,
        ey = b[0] - a[0],
        ez = b[1] - a[1],
        D = dy * ez - dz * ey;
      if (Math.abs(D) < 1e-9) continue;
      const t = (a[0] * ez - a[1] * ey) / D,
        w = (a[0] * dz - a[1] * dy) / D;
      if (w >= -0.001 && w <= 1.001 && t > best) best = t;
    }
    return best;
  };
  const zm = R.spine_03.z,
    fz = (x, y, f = 1) => {
      const t = far(x, y, zm, 0, f);
      return t < 0 ? null : zm + f * t;
    };
  // khăn
  if (o.neck !== 'none') {
    const N = R.neck_01,
      ny = N.y + 0.022,
      thick = o.neck === 'scarf' ? 0.024 : o.neck === 'ran' ? 0.017 : 0;
    let nx = 0,
      nf = -9,
      nk = 9;
    for (const q of TP)
      if (Math.abs(q[1] - ny - 0.012) < 0.014 && Math.abs(q[0]) < 0.085) {
        nx = Math.max(nx, Math.abs(q[0]));
        nf = Math.max(nf, q[2]);
        nk = Math.min(nk, q[2]);
      }
    const nc = (nf + nk) / 2,
      nz = (nf - nk) / 2;
    const chk = () =>
        cvs(128, 128, (g) => {
          g.fillStyle = '#f2efe8';
          g.fillRect(0, 0, 128, 128);
          g.fillStyle = o.neckc;
          g.globalAlpha = 0.55;
          for (let i = 0; i < 8; i += 2) {
            g.fillRect(i * 16, 0, 16, 128);
            g.fillRect(0, i * 16, 128, 16);
          }
          g.globalAlpha = 1;
        }),
      wool = () =>
        cvs(64, 64, (g) => {
          g.fillStyle = o.neckc;
          g.fillRect(0, 0, 64, 64);
          g.strokeStyle = '#0003';
          for (let i = 0; i < 64; i += 8) {
            g.beginPath();
            g.moveTo(i, 0);
            g.lineTo(i + 4, 32);
            g.lineTo(i, 64);
            g.stroke();
          }
        });
    if (o.neck === 'buff')
      addTo(
        'neck_01',
        grid(
          (u, v) => {
            const t = u * T2,
              b = 0.006 + 0.004 * Math.sin(v * 17) + 0.018 * (1 - v) ** 2 + 0.004 * Math.sin(t * 5 + v * 4) * (1 - v),
              y = ny - 0.035 + v * 0.085;
            return [
              (nx + b) * Math.sin(t),
              y + 0.012 * Math.cos(t) * (v - 1) - 0.02 * (1 - v) * Math.max(0, Math.cos(t)),
              nc + (nz + b) * Math.cos(t) - (1 - v) * 0.004,
            ];
          },
          56,
          16,
        ),
        mat({ color: col(o.neckc), roughness: 0.9, side: 2 }),
      );
    else {
      const map = o.neck === 'ran' ? chk() : wool();
      map.repeat.set(o.neck === 'ran' ? 6 : 16, o.neck === 'ran' ? 1.5 : 2);
      const m = mat({ map, roughness: 1, side: 2 });
      addTo(
        'spine_03',
        grid(
          (u, v) => {
            const t = u * T2,
              a = v * T2,
              wr = 1 + 0.1 * Math.sin(t * 4 + a * 2) + 0.06 * Math.sin(t * 9),
              r = thick * wr,
              cx = nx + thick * 0.85,
              cz = nz + thick * 0.85,
              q = cx + r * Math.cos(a),
              w = cz + r * Math.cos(a);
            return [
              q * Math.sin(t),
              ny - 0.004 + r * 1.35 * Math.sin(a) - 0.018 * Math.cos(t) + 0.012,
              nc + w * Math.cos(t),
            ];
          },
          64,
          14,
        ),
        m,
      );
      const map2 = o.neck === 'ran' ? chk() : wool();
      map2.repeat.set(o.neck === 'ran' ? 1.4 : 3, o.neck === 'ran' ? 4 : 8);
      const m2 = mat({ map: map2, roughness: 1, side: 2 }),
        len = o.neck === 'ran' ? 0.27 : 0.34;
      for (const s of [-1, 1])
        addTo(
          'spine_03',
          grid(
            (u, v) => {
              const y = ny - 0.012 - v * len * (s > 0 ? 1 : 0.86),
                x = s * (0.026 + 0.016 * v) + (u - 0.5) * (0.038 + 0.03 * v),
                q = fz(x, y) ?? nf + 0.02;
              return [
                x,
                y,
                Math.max(q, v < 0.15 ? nc + nz + thick * 0.6 : -9) +
                  0.014 +
                  0.005 * Math.sin(u * 9 + v * 4) +
                  (1 - v) * 0.01,
              ];
            },
            10,
            16,
          ),
          m2,
        );
    }
  }
  // ba lô, vest nước
  if (o.pack !== 'none') {
    const bag = o.pack === 'bag',
      m = mat({ color: col(o.packc), roughness: 0.75 }),
      dk = mat({ color: 0x1a1b1e, roughness: 0.8, side: 2 }),
      sh = R.upperarm_l,
      tpY = sh.y - 0.0,
      w = bag ? 0.135 : 0.1,
      hh = bag ? 0.36 : 0.23,
      d = bag ? 0.13 : 0.045,
      yc = tpY - hh / 2 + 0.01,
      bz = (x, y) => fz(x, y, -1) ?? -0.12;
    let zb = 0;
    for (let i = -2; i <= 2; i++) for (let j = -3; j <= 3; j++) zb = Math.min(zb, bz(i * 0.04, yc + (j * hh) / 7));
    const box = (cx, cy, cz, a, b, c, mt) => {
      const g = new THREE.SphereGeometry(1, 32, 22),
        q = g.attributes.position,
        e = 0.42,
        f = (x) => Math.sign(x) * Math.abs(x) ** e;
      for (let i = 0; i < q.count; i++)
        q.setXYZ(i, cx + f(q.getX(i)) * a, cy + f(q.getY(i)) * b, cz + f(q.getZ(i)) * c);
      g.computeVertexNormals();
      addTo('spine_03', g, mt);
    };
    box(0, yc, zb - d / 2 + 0.006, w, hh / 2, d / 2, m);
    if (bag) {
      box(0, yc - 0.07, zb - d - 0.006, w * 0.78, 0.085, 0.03, m);
      addTo(
        'spine_03',
        tube(
          [
            new V(-0.03, yc + hh / 2 - 0.005, zb - 0.03),
            new V(0, yc + hh / 2 + 0.03, zb - 0.03),
            new V(0.03, yc + hh / 2 - 0.005, zb - 0.03),
          ],
          0.006,
          16,
        ),
        dk,
      );
    }
    const sx = sh.x * 0.54;
    for (const s of [-1, 1]) {
      const cy = tpY - 0.06,
        ww = bag ? 0.036 : 0.056,
        yE = bag ? 0.25 : 0.2;
      const g = grid(
        (u, v) => {
          let x = s * sx + (u - 0.5) * ww,
            y,
            z;
          if (v < 0.55) {
            const t = Math.PI * (1.06 - (1.06 * v) / 0.55),
              dy = Math.sin(t),
              dz = Math.cos(t),
              q = Math.max(0.05, far(x, cy, zm, dy, dz)) + 0.012 + 0.012 * Math.max(0, dy) ** 2;
            y = cy + dy * q;
            z = zm + dz * q;
          } else {
            const k = (v - 0.55) / 0.45;
            x += s * 0.028 * k * k;
            y = cy - k * (yE - 0.06);
            z = (fz(x, y) ?? 0.08) + 0.011;
          }
          return [x, y, z];
        },
        4,
        40,
      );
      const q = g.attributes.position;
      for (let it = 0; it < 4; it++)
        for (let i = 0; i < 5; i++)
          for (let j = 1; j < 40; j++) {
            const a = j * 5 + i;
            for (const c of ['Z', 'Y'])
              q['set' + c](a, (q['get' + c](a - 5) + 2 * q['get' + c](a) + q['get' + c](a + 5)) / 4);
          }
      g.computeVertexNormals();
      addTo('spine_03', g, bag ? dk : Object.assign(m.clone(), { side: 2 }));
      if (!bag) {
        const y = tpY - 0.115,
          x = s * (sx + 0.012);
        const z = (fz(x, y) ?? 0.1) + 0.026;
        addTo(
          'spine_03',
          new THREE.CapsuleGeometry(0.021, 0.075, 6, 14).translate(x, y, z),
          mat({ color: 0xbfe3f2, roughness: 0.15, transparent: true, opacity: 0.85 }),
        );
        addTo('spine_03', new THREE.CylinderGeometry(0.008, 0.012, 0.022, 12).translate(x, y + 0.068, z), dk);
      }
      addTo(
        'spine_03',
        tube(
          [
            new V(s * (sx + 0.03), tpY - (bag ? 0.23 : 0.19), (fz(s * (sx + 0.03), tpY - 0.2) ?? 0.08) + 0.01),
            new V(
              s *
                (TP.reduce(
                  (m, q) =>
                    Math.abs(q[1] - tpY + (bag ? 0.25 : 0.2)) < 0.02 && Math.abs(q[0]) < sh.x * 1.15
                      ? Math.max(m, Math.abs(q[0]))
                      : m,
                  0.1,
                ) +
                  0.008),
              tpY - (bag ? 0.25 : 0.2),
              zm,
            ),
            new V(s * w * 0.8, tpY - (bag ? 0.27 : 0.2), zb - 0.004),
          ],
          0.006,
          20,
        ),
        dk,
      );
    }
    if (!bag)
      for (const y of [tpY - 0.075, tpY - 0.165])
        addTo(
          'spine_03',
          tube(
            Array.from({ length: 9 }, (_, i) => {
              const x = (i / 8 - 0.5) * 2 * sx;
              return new V(x, y, Math.max(fz(x, y) ?? 0.1, fz(sx * 0.6, y) ?? 0.1) + 0.012);
            }),
            0.0035,
            20,
          ),
          dk,
        );
  }
  return hatY;
}

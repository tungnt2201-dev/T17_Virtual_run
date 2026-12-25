// Hàm hình học dùng chung cho các bản đồ
import * as T from 'three';
export function smooth(pts, closed, step = 1.2) {
  const c = new T.CatmullRomCurve3(
    pts.map(([x, z]) => new T.Vector3(x, 0, z)),
    closed,
    'centripetal',
  );
  const n = Math.max(4, Math.round(c.getLength() / step));
  const r = c.getSpacedPoints(n).map((v) => [v.x, v.z]);
  if (closed) r.pop();
  return r;
}
export function offset(poly, d) {
  // đẩy đa giác kín ra ngoài d mét
  let A = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i],
      b = poly[(i + 1) % poly.length];
    A += a[0] * b[1] - b[0] * a[1];
  }
  const s = A > 0 ? 1 : -1,
    n = poly.length;
  return poly.map((p, i) => {
    const a = poly[(i + n - 2) % n],
      b = poly[(i + 2) % n],
      dx = b[0] - a[0],
      dz = b[1] - a[1],
      L = Math.hypot(dx, dz) || 1;
    return [p[0] + ((s * dz) / L) * d, p[1] - ((s * dx) / L) * d];
  });
}

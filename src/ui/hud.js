import { M } from '../maps/index.js';
import * as X from '../world/tex.js';
import { state } from '../state.js';
import { $ } from '../world/core.js';
import { paths, roads, lake, park, plaza, forecourt, axis, AXW } from '../world/solids.js';
import { sig, blinkOn, pos } from '../game/player.js';

const { HC } = M;
let base;
export function mini() {
  const [c, g] = X.cv(HC * 2, HC * 2),
    f = 2.4,
    p = (a) => [a[0] * f + HC, a[1] * f + HC],
    pl = (a, cl) => {
      g.beginPath();
      a.forEach((q, i) => (i ? g.lineTo(...p(q)) : g.moveTo(...p(q))));
      cl && g.closePath();
    };
  g.fillStyle = '#e6e2d8';
  g.fillRect(0, 0, HC * 2, HC * 2);
  g.lineJoin = g.lineCap = 'round';
  g.strokeStyle = '#fff';
  roads.forEach((r) => {
    g.lineWidth = (r.w + 2) * f;
    pl(r.pts);
    g.stroke();
  });
  g.fillStyle = '#cfc7b8';
  M.buildings.forEach((b) => {
    pl(b.p, 1);
    g.fill();
  });
  g.fillStyle = '#9cc487';
  pl(park, 1);
  g.fill();
  g.fillStyle = '#5d97a8';
  pl(lake, 1);
  g.fill();
  g.fillStyle = '#fbf6ea';
  pl(forecourt, 1);
  g.fill();
  g.strokeStyle = '#fbf6ea';
  g.lineWidth = AXW * f;
  pl(axis);
  g.stroke();
  paths.forEach((q) => {
    g.lineWidth = q.w * f;
    pl(q.pts, q.closed);
    g.stroke();
  });
  g.fillStyle = '#e0b7ab';
  g.beginPath();
  g.arc(...p(plaza.c), plaza.r * f, 0, 7);
  g.fill();
  base = c;
}

let th = '';
export function thumb() {
  if (th || !base) return th;
  const [c, g] = X.cv(360, 180);
  const [x, y, w] = M.thumb;
  g.drawImage(base, x, y, w, w / 2, 0, 0, 360, 180);
  return (th = c.toDataURL('image/jpeg', 0.85));
}
state.hT = 0;
export function hud() {
  state.edge.draw(base, pos, state.heading, state.mode, Math.abs(state.speed), sig, blinkOn);
  $('sp').textContent = (Math.abs(state.speed) * 3.6).toFixed(0);
  if (state.watch === 1) {
    $('ms').textContent = (Math.abs(state.speed) * 3.6).toFixed(0);
    $('md').textContent = (state.edge.d / 1000).toFixed(2) + ' km';
    $('mt').textContent = state.edge.clock();
  }
}

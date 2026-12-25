import * as T from 'three';
import { Water } from 'three/examples/jsm/objects/Water.js';
import * as X from './tex.js';
import { state } from '../state.js';
import { PI, Q, SUN, scene } from './core.js';
import { lake, bank } from './solids.js';
import { LOD, small, grass } from './plants.js';
import { npcR, npcB } from '../npc/crowd.js';
import { perf } from './render.js';

export let water;
export function lakeWater() {
  const n = X.pbr(
      256,
      (u, v) => {
        const h = X.fbm(u, v, 5, 5) * 0.7 + X.fbm(u + 0.37, v + 0.11, 11, 4) * 0.4;
        return [0, 0, 0, h * 2.4, 1];
      },
      4,
    ).normalMap,
    s = new T.Shape((bank ? bank.water : lake).map((p) => new T.Vector2(p[0], -p[1])));
  water = new Water(new T.ShapeGeometry(s), {
    textureWidth: Q.refl,
    textureHeight: Q.refl,
    waterNormals: n,
    sunDirection: SUN.clone(),
    sunColor: 0xffe0b0,
    waterColor: bank ? 0x123a2c : 0x1d3a12,
    distortionScale: 0.9,
    fog: true,
    clipBias: 0.02,
  });
  water.material.uniforms.size.value = 2.2;
  water.material.uniforms.uDk = { value: 1 };
  water.material.fragmentShader = water.material.fragmentShader
    .replace('void main() {', 'uniform float uDk;\nvoid main() {')
    .replace('vec3( 0.1 )', 'vec3( 0.1*uDk )');
  water.rotation.x = -PI / 2;
  water.position.y = bank ? bank.level : -0.45;
  scene.add(water);
  const f = water.onBeforeRender;
  water.onBeforeRender = function (...a) {
    if (state.wf++ % ([5, 3, 1][state.quality] + perf)) return;
    const h = [
      grass,
      ...(state.quality < 2 ? [...npcR.map((n) => n.group), ...npcB.map((n) => n.gr)].filter((o) => o.visible) : []),
      ...small,
      ...LOD.flatMap((l) => (l.wlo ? [l.wlo] : [])),
    ];
    h.forEach((o) => (o.visible = false));
    f.apply(this, a);
    h.forEach((o) => (o.visible = true));
  };
}

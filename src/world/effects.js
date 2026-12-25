import * as T from 'three';
import * as X from './tex.js';
import * as G from './geo.js';
import { state } from '../state.js';
import { rnd, NU, U, TOD, SUN, scene, sun, std } from './core.js';
import { park, fountain, east } from './solids.js';
import { patch, WP, MC, MS } from './materials.js';
import { trees, small, culled } from './plants.js';
import { jets } from './furniture.js';
import { npcB, carL } from '../npc/crowd.js';
import { fowl } from '../npc/birds.js';

state.flapT = 0;
export function makeRays() {
  if (!state.quality) return;
  const pick2 = trees.filter((t, i) => t.v !== 4 && i % 5 === 0 && G.inside(t.x, t.z, park)).slice(0, 70),
    g = new T.InstancedBufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, -0.5, 1, 0, 0.5, 1, 0], 3));
  g.setIndex([0, 1, 2, 2, 1, 3]);
  const o = [];
  for (const t of pick2)
    for (let k = 0; k < 3; k++) o.push(t.x + (rnd() - 0.5) * 5, t.z + (rnd() - 0.5) * 5, 0.5 + rnd() * 1.1, rnd() * 6);
  g.setAttribute('off', new T.InstancedBufferAttribute(new Float32Array(o), 4));
  g.instanceCount = o.length / 4;
  rays = new T.Mesh(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      uniforms: { S: { value: SUN }, t: U.t, C: { value: sun.color } },
      vertexShader:
        'attribute vec4 off;uniform vec3 S;uniform float t;varying vec2 v;varying float a;void main(){vec3 b=vec3(off.x,0.,off.y),V=normalize(cameraPosition-b),sd=normalize(cross(S,V));float L=6.2/max(S.y,.25);vec3 p=b+S*position.y*L+sd*position.x*off.z;v=vec2(position.x+.5,position.y);vec4 m=viewMatrix*vec4(p,1.);float d=-m.z;a=smoothstep(2.,9.,d)*smoothstep(75.,35.,d)*(.55+.45*sin(t*.35+off.w))*pow(max(dot(-V,S)*.5+.5,0.),2.);gl_Position=projectionMatrix*m;}',
      fragmentShader:
        'uniform vec3 C;varying vec2 v;varying float a;void main(){float e=sin(v.x*3.1416);gl_FragColor=vec4(C*.34*a*e*e*smoothstep(0.,.18,v.y)*smoothstep(1.,.55,v.y),1.);}',
    }),
  );
  rays.frustumCulled = false;
  scene.add(rays);
  small.push(rays);
}

export function leavesFall() {
  const n = [70, 150, 300][state.quality],
    g = new T.InstancedBufferGeometry();
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute([-0.5, 0, 0, 0, 0.02, -0.22, 0.5, 0, 0, -0.5, 0, 0, 0.5, 0, 0, 0, 0.02, 0.22], 3),
  );
  g.setAttribute('normal', new T.Float32BufferAttribute(Array(6).fill([0, 1, 0]).flat(), 3));
  const o = new Float32Array(n * 4);
  for (let i = 0; i < o.length; i++) o[i] = rnd();
  g.setAttribute('off', new T.InstancedBufferAttribute(o, 4));
  g.instanceCount = n;
  const m = std({ side: T.DoubleSide, roughness: 0.8 });
  patch(
    m,
    (s) => {
      s.vertexShader = s.vertexShader
        .replace(
          '#include <begin_vertex>',
          `float cy=11.+off.z*7.,k=fract(uT/cy+off.w),fall=smoothstep(0.,.62,k),y=mix(5.6,.03,fall);vec2 dr=WD*(fall*2.6+.25*sin(k*30.+off.z*9.)*(1.-fall));
    vec2 wp=mod(off.xy*30.-uCam.xz,30.)-15.;vec2 bs=wp+uCam.xz;vec4 mk=texture2D(uMask,(bs-vec2(${MC[0]}.,${MC[1]}.))/${MS}.+.5);float on=step(.10,mk.g)*smoothstep(1.,.93,k);
    float a=off.z*40.+(1.-fall)*uT*2.4,b=(1.-fall)*sin(uT*3.1+off.w*20.)*1.1;vec3 q=position*(.055+.05*off.z);q=vec3(q.x,q.y*cos(b)-q.z*sin(b),q.y*sin(b)+q.z*cos(b));q=vec3(q.x*cos(a)+q.z*sin(a),q.y,q.z*cos(a)-q.x*sin(a));vec3 transformed=q*on+vec3(bs.x+dr.x,on>.01?y+.03:-9.,bs.y+dr.y);vH=off.z;`,
        )
        .replace('#include <project_vertex>', WP);
    },
    (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <map_fragment>',
        'diffuseColor.rgb=mix(vec3(.42,.20,.03),mix(vec3(.50,.38,.05),vec3(.16,.22,.03),step(.7,vH)),fract(vH*3.7));',
      );
    },
    'varying float vH;',
    'attribute vec4 off;varying float vH;',
  );
  const x = new T.Mesh(g, m);
  x.frustumCulled = false;
  x.receiveShadow = true;
  scene.add(x);
  small.push(x);
}

let lights = [];
state.LMP = undefined;
export function makeLights(lm) {
  const n = lm.length,
    bl = [],
    o = new T.Object3D();
  for (const [x, z, r] of lm)
    for (const s of [-1, 1]) bl.push([x + Math.cos(r) * 0.62 * s, z - Math.sin(r) * 0.62 * s]);
  const b = new T.InstancedMesh(
    new T.SphereGeometry(0.128, 12, 8),
    new T.MeshBasicMaterial({ color: new T.Color(2.6, 2.0, 1.15), fog: false }),
    bl.length,
  );
  bl.forEach((q, i) => {
    o.position.set(q[0], 4.56, q[1]);
    o.updateMatrix();
    b.setMatrixAt(i, o.matrix);
  });
  b.frustumCulled = false;
  scene.add(b);
  culled(b, [90, 130, 400][state.quality]);
  const [c, g] = X.cv(128, 128),
    gd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gd.addColorStop(0, 'rgba(255,255,255,1)');
  gd.addColorStop(0.18, 'rgba(255,255,255,.42)');
  gd.addColorStop(0.5, 'rgba(255,255,255,.10)');
  gd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gd;
  g.fillRect(0, 0, 128, 128);
  const tx = new T.CanvasTexture(c);
  const pg = new T.BufferGeometry();
  pg.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      bl.flatMap((q) => [q[0], 4.56, q[1]]),
      3,
    ),
  );
  const h = new T.Points(
    pg,
    new T.PointsMaterial({
      map: tx,
      size: 2.3,
      color: 0xffc070,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  scene.add(h);
  lights = [b, h];
  const [mc, mg] = X.cv(1024, 1024),
    f = 1024 / MS,
    px = (x, z) => [(x - MC[0]) * f + 512, (z - MC[1]) * f + 512],
    spot3 = (x, z, r, col, k) => {
      const p = px(x, z),
        R = r * f,
        q = mg.createRadialGradient(...p, 0, ...p, R);
      for (let i = 0; i <= 8; i++) {
        const u = i / 8,
          v = k * Math.pow(1 / (1 + u * u * 7), 1.5) * (1 - u * u);
        q.addColorStop(u, `rgba(${col},${Math.max(0, v).toFixed(3)})`);
      }
      mg.fillStyle = q;
      mg.fillRect(p[0] - R, p[1] - R, 2 * R, 2 * R);
    };
  mg.fillStyle = '#000';
  mg.fillRect(0, 0, 1024, 1024);
  mg.globalCompositeOperation = 'lighter';
  for (const [x, z] of lm) spot3(x, z, 13, '255,176,92', 0.62);
  for (const [x, z] of stl) spot3(x, z, 21, '255,205,140', 0.72);
  spot3(...fountain.c, 19, '120,165,255', 0.95);
  spot3(...east.c, 12, '120,160,255', 0.4);
  {
    const P = [],
      C = [];
    for (let i = 0; i < 900; i++) {
      const y = 0.06 + 0.94 * rnd(),
        a = rnd() * 6.283,
        r = Math.sqrt(1 - y * y),
        k = Math.pow(rnd(), 3) * 0.9 + 0.1;
      P.push(Math.cos(a) * r * 1400, y * 1400, Math.sin(a) * r * 1400);
      C.push(k * (0.8 + 0.2 * rnd()), k * 0.92, k);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
    stars = new T.Points(
      g,
      new T.PointsMaterial({
        size: 1.7 * Math.min(devicePixelRatio, 2),
        sizeAttenuation: false,
        vertexColors: true,
        fog: false,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    stars.frustumCulled = false;
    scene.add(stars);
  }
  NU.uLamp.value = new T.CanvasTexture(mc);
  NU.uLamp.value.flipY = false;
  if (stl.length) {
    const s2 = new T.InstancedMesh(new T.BoxGeometry(0.6, 0.05, 0.22), b.material, stl.length),
      pp = [];
    stl.forEach(([x, z], i) => {
      o.position.set(x, 8.99, z);
      o.rotation.y = stl[i][2];
      o.updateMatrix();
      s2.setMatrixAt(i, o.matrix);
      pp.push(x, 8.95, z);
    });
    s2.frustumCulled = false;
    scene.add(s2);
    const g2 = new T.BufferGeometry();
    g2.setAttribute('position', new T.Float32BufferAttribute(pp, 3));
    const h2 = new T.Points(
      g2,
      new T.PointsMaterial({
        map: tx,
        size: 3.6,
        color: 0xffd9a0,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    scene.add(h2);
    lights.push(s2, h2);
  }
  setLights();
}

export const stl = [];
export const setLights = () => {
  const n = state.tod >= 2;
  if (stars) stars.visible = state.tod === 3;
  lights.forEach((l) => (l.visible = n));
  carL.forEach((l) => (l.visible = n));
  if (state.birds) state.birds.visible = state.tod < 3;
  if (fowl) fowl.visible = state.tod < 3;
  for (const b of [state.bikeM, ...npcB.map((n) => n.bk)]) b?.night(n);
  rays && (rays.visible = state.tod === 0 || state.tod === 2);
  if (jets) jets.material.uniforms.nt.value = TOD[state.tod].nt === 1 ? 1 : 0;
  NU.uNt.value = TOD[state.tod].nt || 0;
};
let rays;
export let stars;
state.stream = undefined;

import * as T from 'three';
import * as X from './tex.js';
import { THREE_NU } from '../character/athlete.js';
import { state } from '../state.js';
import { save } from '../storage/index.js';
import { M } from '../maps/index.js';

export const $ = (i) => document.getElementById(i);
export const { rnd, seed } = X;
export const PI = Math.PI;
const touch = matchMedia('(pointer:coarse)').matches;
export const q = new URLSearchParams(location.hash.slice(1));
// Lần trước dựng cảnh dở dang (máy yếu, hết bộ nhớ): lần này mở ở mức Nhẹ
if (save.get('loading', false) && !q.has('q')) save.set('quality', 0);
const store = save.get('quality');
export const QN = ['Nhẹ', 'Vừa', 'Cao'];
state.quality = +(q.get('q') ?? store ?? (touch ? 1 : 2));
export const Q = [
  { sh: 1024, gr: 6000, refl: 256, post: 0, px: 1, R: 15, far: 28 },
  { sh: 2048, gr: 15000, refl: 512, post: 1, px: 1.5, R: 17, far: 34 },
  { sh: 4096, gr: 85000, refl: 1024, post: 1, px: 2, R: 28, far: 60 },
][state.quality];

// ánh sáng ban đêm: đèn đường vẽ sẵn thành bản đồ sáng, đèn xe của người chơi tính trực tiếp
export const NU = {
  uLamp: { value: null },
  uNt: { value: 0 },
  uHP: { value: new T.Vector3() },
  uHD: { value: new T.Vector3(0, 0, 1) },
  uHB: { value: 0 },
};
Object.assign(THREE_NU, NU);
T.ShaderChunk.lights_physical_pars_fragment +=
  '\nuniform sampler2D uLamp;uniform float uNt,uHB;uniform vec3 uHP,uHD;\n';
T.ShaderChunk.lights_fragment_end += `
if(uNt>.001){vec3 nwP=cameraPosition+(-vViewPosition)*mat3(viewMatrix),nwN=geometryNormal*mat3(viewMatrix);
 vec3 nL=texture2D(uLamp,(nwP.xz-vec2(${M.mask.c.map((v) => v.toFixed(1))}))/${M.mask.s}.+.5).rgb*uNt*(.38+.62*clamp(nwN.y,0.,1.))*smoothstep(9.,3.2,nwP.y)*6.5;
 vec3 hv=nwP-uHP;float hd=length(hv);hv/=max(hd,.01);nL+=vec3(1.,.96,.88)*uHB*(smoothstep(.80,.985,dot(hv,uHD))+.10*smoothstep(.2,.9,dot(hv,uHD)))*max(.18,dot(nwN,-hv)*1.6)/(1.+hd*hd*.03);
 reflectedLight.directDiffuse+=material.diffuseContribution*RECIPROCAL_PI*nL;}
`;
T.MeshStandardMaterial.prototype.onBeforeCompile = function (s) {
  Object.assign(s.uniforms, NU);
};
export const tick = (t) => {
  $('lt').textContent = t;
  return new Promise((r) => setTimeout(r, 16));
};
export const U = {
  pl: { value: new T.Vector2() },
  t: { value: 0 },
  cam: { value: new T.Vector3() },
  sunV: { value: new T.Vector3() },
  mask: { value: null },
};
export const TOD = [
  {
    n: 'Sáng sớm',
    sun: [0.74, 0.36, 0.38],
    hz: [0.74, 0.73, 0.74],
    zn: [0.13, 0.3, 0.63],
    col: 0xffcf97,
    I: 4.4,
    env: 0.9,
    exp: 1.04,
  },
  {
    n: 'Ban trưa',
    sun: [0.45, 0.82, 0.35],
    hz: [0.56, 0.7, 0.85],
    zn: [0.08, 0.24, 0.62],
    col: 0xfff0dc,
    I: 3.9,
    env: 0.85,
    exp: 1,
  },
  {
    n: 'Hoàng hôn',
    sun: [-0.78, 0.22, 0.36],
    hz: [0.86, 0.58, 0.45],
    zn: [0.13, 0.19, 0.44],
    col: 0xff9a50,
    I: 3.5,
    env: 0.7,
    exp: 1.02,
    nt: 0.4,
  },
  {
    n: 'Buổi tối',
    sun: [-0.42, 0.6, 0.4],
    hz: [0.05, 0.046, 0.066],
    zn: [0.005, 0.009, 0.028],
    col: 0x9db8ff,
    I: 0.32,
    env: 1.5,
    exp: 1.25,
    nt: 1,
  },
];
state.tod = 0;
state.tod = +save.get('tod', 0) % 4;
export const SUN = new T.Vector3(...TOD[state.tod].sun).normalize();
export const HAZE = new T.Color(...TOD[state.tod].hz);
export const ZEN = new T.Vector3(...TOD[state.tod].zn);
export const rd = new T.WebGLRenderer({ antialias: !Q.post, powerPreference: 'high-performance' });
rd.shadowMap.enabled = true;
rd.shadowMap.type = T.PCFShadowMap;
rd.shadowMap.autoUpdate = false;
rd.toneMapping = T.ACESFilmicToneMapping;
rd.toneMappingExposure = TOD[state.tod].exp;
document.body.prepend(rd.domElement);
X.setAniso(Math.min(state.quality ? 16 : 4, rd.capabilities.getMaxAnisotropy()));
export const scene = new T.Scene();
export const cam = new T.PerspectiveCamera(62, 1, 0.12, 1800);
scene.fog = new T.FogExp2(HAZE.clone(), 0.00105);
export const sun = new T.DirectionalLight(TOD[state.tod].col, TOD[state.tod].I);
sun.castShadow = true;
sun.shadow.mapSize.setScalar(Q.sh);
{
  const s = sun.shadow.camera;
  s.left = s.bottom = -Q.far;
  s.right = s.top = Q.far;
  s.near = 1;
  s.far = 260;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.05;
  sun.shadow.radius = 2.2;
}
scene.add(sun, sun.target);
export const std = (o) => new T.MeshStandardMaterial(o);
export const add = (g, m, cs = true, rs = true) => {
  const x = new T.Mesh(g, m);
  x.castShadow = cs;
  x.receiveShadow = rs;
  scene.add(x);
  return x;
};

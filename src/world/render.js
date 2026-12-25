import * as T from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { state } from '../state.js';
import { Q, U, SUN, rd, scene, cam, sun } from './core.js';
import { vf, grass } from './plants.js';
import { water } from './water.js';
import { jets } from './furniture.js';
import { stars } from './effects.js';
import { pos } from '../game/player.js';

let comp;
export function post() {
  if (!Q.post) return;
  comp = new EffectComposer(
    rd,
    new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: state.quality > 1 ? 4 : 2 }),
  );
  comp.addPass(new RenderPass(scene, cam));
  comp.addPass(new UnrealBloomPass(new T.Vector2(256, 256), 0.16, 0.7, 1.05));
  comp.addPass(new OutputPass());
  comp.passes[1].enabled = state.quality > 1;
  const g = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, r: { value: new T.Vector2() } },
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 v;uniform sampler2D tDiffuse;uniform vec2 r;void main(){vec3 c=texture2D(tDiffuse,v).rgb,b=(texture2D(tDiffuse,v+vec2(r.x,0.)).rgb+texture2D(tDiffuse,v-vec2(r.x,0.)).rgb+texture2D(tDiffuse,v+vec2(0.,r.y)).rgb+texture2D(tDiffuse,v-vec2(0.,r.y)).rgb)*.25;c+=clamp(c-b,-.08,.08)*.55;float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.08);c=mix(c,c*c*(3.-2.*c),.22);c*=mix(vec3(.985,1.,1.02),vec3(1.025,1.,.965),smoothstep(.1,.8,l));vec2 d=v-.5;c*=1.-dot(d,d)*.42;gl_FragColor=vec4(c,1.);}`,
  });
  comp.addPass(g);
  comp.gr = g;
}

let px = 1;
export function size() {
  const w = innerWidth,
    h = innerHeight;
  px = Math.min(devicePixelRatio, Q.px) * state.scale;
  rd.setPixelRatio(px);
  rd.setSize(w, h);
  if (comp) {
    comp.setPixelRatio(px);
    comp.setSize(w, h);
    comp.gr.uniforms.r.value.set(1 / (w * px), 1 / (h * px));
  }
  cam.aspect = w / h;
  cam.updateProjectionMatrix();
  if (jets) jets.material.uniforms.h.value = h * px;
}

state.scale = 1;
let fc = 0;
export let perf = 0;
export function setPerf(p) {
  perf = Math.max(0, Math.min(3, p));
  grass.geometry.instanceCount = Math.round(Q.gr * [1, 0.65, 0.4, 0.25][perf]);
  if (comp) comp.passes[1].enabled = perf < 2 && state.quality > 1;
}

export function draw() {
  if (perf < 2 || !(fc & 1)) rd.shadowMap.needsUpdate = true;
  fc++;
  U.cam.value.copy(cam.position);
  if (stars) stars.position.copy(cam.position);
  const st = ((Q.far * 2) / Q.sh) * 8;
  sun.target.position.set(Math.round(pos.x / st) * st, 0, Math.round(pos.z / st) * st);
  {
    cam.getWorldDirection(vf);
    const k = Q.far * 0.55;
    sun.target.position.x = Math.round((pos.x + vf.x * k) / st) * st;
    sun.target.position.z = Math.round((pos.z + vf.z * k) / st) * st;
  }
  sun.position.copy(sun.target.position).addScaledVector(SUN, 120);
  cam.updateMatrixWorld();
  U.sunV.value.copy(SUN).transformDirection(cam.matrixWorldInverse);
  water.material.uniforms.time.value = U.t.value * 0.35;
  water.material.uniforms.eye.value.setFromMatrixPosition(cam.matrixWorld);
  comp ? comp.render() : rd.render(scene, cam);
}

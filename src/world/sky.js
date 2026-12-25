import * as T from 'three';
import { state } from '../state.js';
import { save } from '../storage/index.js';
import { NU, TOD, SUN, HAZE, ZEN, rd, scene, sun } from './core.js';
import { water } from './water.js';
import { setLights } from './effects.js';

export function sky() {
  const W = state.quality ? 2048 : 1024,
    rt = new T.WebGLRenderTarget(W, W / 2, {
      type: T.HalfFloatType,
      colorSpace: T.LinearSRGBColorSpace,
      generateMipmaps: false,
    });
  const mat2 = new T.ShaderMaterial({
    uniforms: {
      S: { value: SUN },
      Hz: { value: HAZE },
      Zn: { value: ZEN },
      Nt: { value: TOD[state.tod].nt === 1 ? 1 : 0 },
    },
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    depthTest: false,
    toneMapped: false,
    fragmentShader: `varying vec2 v;uniform vec3 S,Hz,Zn;uniform float Nt;
  float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<7;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
  void main(){float th=(v.y-.5)*3.14159,ph=(v.x-.5)*6.28318;vec3 d=vec3(cos(th)*cos(ph),sin(th),cos(th)*sin(ph));float y=max(d.y,0.),s=max(dot(d,S),0.);
   vec3 c=mix(Hz*1.12,Zn,pow(smoothstep(0.,.75,y),.62));c+=vec3(1.,.72,.42)*(pow(s,6.)*.10+pow(s,64.)*.35)*(1.-Nt*.9);
   if(d.y>.015){vec2 p=d.xz/(d.y+.12)*1.15+7.;float w=fb(p*.9),k=fb(p+w*.9),l=fb(p+w*.9+S.xz*.16);float a=smoothstep(.53,.78,k)*smoothstep(.015,.2,d.y);vec3 cl=mix(vec3(.55,.62,.72),vec3(1.5,1.42,1.3),clamp(.55+(k-l)*4.5+.25*pow(s,3.),0.,1.));cl*=mix(1.,.045,Nt);c=mix(c,cl,a*.85);
     float ci=smoothstep(.5,.85,fb(p*vec2(.5,2.2)+20.));c=mix(c,vec3(1.1),ci*.14*(1.-Nt)*smoothstep(.1,.5,d.y));}
   c+=mix(vec3(1.,.86,.62)*smoothstep(.99955,.9998,s)*30.,vec3(.9,.95,1.)*(smoothstep(.99962,.99972,s)*2.6+pow(s,900.)*.12),Nt);if(d.y<0.)c=mix(Hz*1.05,vec3(.20,.21,.17)*(1.-.93*Nt),smoothstep(0.,-.12,d.y));gl_FragColor=vec4(c,1.);}`,
  });
  const s = new T.Scene();
  s.add(new T.Mesh(new T.PlaneGeometry(2, 2), mat2));
  const tm = rd.toneMapping;
  rd.toneMapping = T.NoToneMapping;
  rd.setRenderTarget(rt);
  rd.render(s, new T.Camera());
  rd.setRenderTarget(null);
  rd.toneMapping = tm;
  rt.texture.mapping = T.EquirectangularReflectionMapping;
  scene.background = rt.texture;
  const pm = new T.PMREMGenerator(rd);
  scene.environment = pm.fromEquirectangular(rt.texture).texture;
  scene.environmentIntensity = TOD[state.tod].env;
  envRT?.dispose();
  skyRT?.dispose();
  skyRT = rt;
  envRT = scene.environment;
  pm.dispose();
  mat2.dispose();
}

let envRT;
let skyRT;
export function setTod(i) {
  state.tod = i;
  save.set('tod', i);
  const t = TOD[i];
  SUN.set(...t.sun).normalize();
  HAZE.setRGB(...t.hz);
  ZEN.set(...t.zn);
  sun.color.set(t.col);
  sun.intensity = t.I;
  rd.toneMappingExposure = t.exp;
  scene.fog.color.copy(HAZE);
  NU.uNt.value = t.nt || 0;
  setLights();
  sky();
  if (water) water.material.uniforms.uDk.value = t.nt === 1 ? 0.06 : 1;
  if (water) {
    water.material.uniforms.sunDirection.value.copy(SUN);
    water.material.uniforms.sunColor.value.set(t.col).multiplyScalar(t.nt === 1 ? 0.12 : 1);
    water.material.uniforms.waterColor.value.set(t.nt === 1 ? 0x060d08 : 0x1d3a12);
  }
  rd.shadowMap.needsUpdate = true;
}

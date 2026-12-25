import * as THREE from 'three';
import { gear } from './gear.js';
import { Gait, stride as gStride, GS0 } from './gait.js';
const V = THREE.Vector3,
  Q = THREE.Quaternion,
  M = THREE.Matrix4;
const dec = (s, T) => {
  const b = atob(s),
    u = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  return new T(u.buffer);
};
const ss = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
// tổng trọng số phải đúng 255, lệch 1 đơn vị là da lệch cỡ 5 mm
export const fixW = (w) => {
  for (let i = 0; i < w.length; i += 4) {
    let s = 0,
      m = i;
    for (let k = i; k < i + 4; k++) {
      s += w[k];
      if (w[k] > w[m]) m = k;
    }
    w[m] += 255 - s;
  }
  return w;
};
export const THREE_NU = {};
export const mat = (o) => new THREE.MeshStandardMaterial(o);
const rv = (x, y, z) => {
  const a = Math.hypot(x, y, z);
  return a < 1e-6 ? new Q() : new Q().setFromAxisAngle(new V(x / a, y / a, z / a), a);
};
const frame = (d, p) => {
  const x = d.clone().normalize(),
    z = p.clone().addScaledVector(x, -p.dot(x)).normalize(),
    y = z.clone().cross(x);
  return new M().makeBasis(x, y, z);
};
const rot = (d0, p0, d, p) => new Q().setFromRotationMatrix(frame(d, p).multiply(frame(d0, p0).transpose()));

// da, tóc, quần áo thật từ ảnh; đồ thi đấu vẽ thêm bằng shader
function clothMat(data, cyc, bib, kit, this_fp, fade, kitU, cas, tex) {
  const m = mat({
    roughness: 0.62,
    metalness: 0,
    map: tex,
    side: data.kit && !cyc ? THREE.FrontSide : THREE.DoubleSide,
  });
  m.shadowSide = THREE.BackSide;
  if (data.kit && !cyc) m.side = THREE.DoubleSide;
  const B = Object.fromEntries(data.bones.map((b) => [b[0], b[2]]));
  const u = {
    uFP: this_fp,
    uFade: fade,
    uE: { value: new V(...data.eyes[0]) },
    uHip: { value: B.thigh_l[1] },
    uKnee: { value: B.calf_l[1] },
    uSho: { value: B.upperarm_l[1] },
    uKind: { value: data.opt ? 3 : cyc ? 1 : data.kit ? 0 : 2 },
    uBib: { value: bib },
    uSkin: { value: new THREE.Color(0.95, 0.86, 0.79) },
    uTop: { value: new THREE.Color(...(kit?.[0] ?? (cyc ? [0.62, 0.028, 0.02] : [0.93, 0.62, 0.012]))) },
    uSh: { value: new THREE.Color(...(kit?.[1] ?? (cyc ? [0.014, 0.015, 0.018] : [0.022, 0.03, 0.07]))) },
    uHeadZ: { value: B.head[2] },
    uK3: { value: new V() },
    uAcc: { value: new THREE.Color() },
    uSock: { value: new THREE.Color() },
    uSk: { value: 0 },
    uFl: { value: new V() },
    uHatY: { value: 9 },
    uHatB: { value: -9 },
    uHem: { value: data.hem ?? 9 },
    uNk: { value: new THREE.Vector4() },
    uHair: { value: new THREE.Color(1, 1, 1) },
    uSway: { value: new V() },
    uBlink: { value: 0 },
  };
  if (data.opt) {
    const o = data.opt,
      c = (h) => new THREE.Color(h);
    u.uTop.value.set(o.tc);
    u.uSh.value.set(o.bc);
    u.uAcc.value.set(o.tc2);
    u.uSock.value.set(o.sc);
    u.uSk.value = /bare/.test(o.shoe) ? 0 : +o.sock;
    u.uK3.value.set(data.tk, data.bk, +o.pat);
    u.uFl.value.set(o.bib && /singlet|tee|long/.test(o.top) ? 1 : 0, o.watch, o.glove);
    u.uHair.value.copy(c(o.hc)).multiplyScalar(3.4);
    kitU.hatY = u.uHatY;
    kitU.hatB = u.uHatB;
    {
      const k = data.top / 1.75,
        N = B.neck_01,
        sg = /singlet|bra/.test(o.top);
      u.uNk.value.set(0, N[1] + (sg ? 0.012 : 0.022) * k, N[2] + (sg ? 0.03 : 0.014) * k, (sg ? 0.098 : 0.079) * k);
    }
    kitU.sway = u.uSway.value;
    kitU.blink = u.uBlink;
  }
  Object.assign(kitU, { top: u.uTop.value, sh: u.uSh.value, skin: u.uSkin.value });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, THREE_NU);
    const head = `
uniform vec3 uE;uniform float uHip,uKnee,uSho,uKind,uHeadZ;uniform sampler2D uBib;uniform vec3 uTop,uSh,uSkin,uK3,uAcc,uSock,uFl,uHair,uSway;uniform float uFP,uFade,uSk,uHatY,uHatB,uHem;uniform vec4 uNk;
float neckD(vec3 r){vec3 d=r-uNk.xyz;if(d.y>0.)d.y*=.35;return length(d)-uNk.w;}
varying vec3 vR;varying vec4 vA;varying vec3 vN0;
float torsoTop(vec3 r){
  float front=smoothstep(uHeadZ-.11,uHeadZ+.07,r.z), mid=1.-smoothstep(.0,.085,abs(r.x));
  return uKind>.5 ? uSho+.088-.03*front*mid : uSho+.085-front*.07*mid-(1.-front)*.02*mid;}
float isTop(vec3 r,vec4 a){
  if(uKind>2.5){float k=uK3.x;if(k<.5||a.w>.5||a.z>.5||r.y<uHip+(uK3.y>.5?.06:-.10)||(abs(r.x)<.07&&(r.y>uNk.y+.04||(r.y>uNk.y-.005&&r.z>uNk.z+.015)))||r.y>uNk.y+mix(.06,.0,smoothstep(.0,.035,r.z-uNk.z)))return 0.;
    float ax=abs(r.x),front=smoothstep(uHeadZ-.11,uHeadZ+.07,r.z),mid=1.-smoothstep(.0,.085,ax);
    if(k<1.5||(k>3.5&&k<4.5)){ if(k>3.5&&r.y<uSho-.25)return 0.;if(neckD(r)<0.)return 0.;float t=clamp((r.y-(uSho-.15))/.17,0.,1.);return a.x<.5&&ax<mix(.24,.128,sqrt(t))?1.:0.;}
    if(neckD(r)<0.)return 0.;
    return (a.x<.35||a.y<(k<2.5?.36:k<3.5?.965:.34))?1.:0.;}
  if(uKind>1.5||a.w>.5||r.y>torsoTop(r)||r.y<uHip+.075)return 0.;
  float ax=abs(r.x);
  if(uKind>.5) return (ax<.17||(r.y<uHip+.2&&ax<.25)||a.y<.4)?1.:0.;
  float t=clamp((r.y-(uSho-.15))/.17,0.,1.);
  return ax<mix(.2,.128,sqrt(t))?1.:0.;}
float isShort(vec3 r,vec4 a){
  if(uKind>2.5){float k=uK3.y;if(k<.5||a.w>.5||a.x>.3)return 0.;float low=k<1.5?uHip-.2:k<2.5?uKnee+.06:.12;return(r.y<uHip+.085&&r.y>low)?1.:0.;}if(uKind>1.5||a.w>.5)return 0.;float low=uKind>.5?uKnee+.085:uHip-.2; return (r.y<uHip+.085&&r.y>low&&abs(r.x)<.3)?1.:0.;}
`;
    s.vertexShader =
      head +
      'attribute vec4 aR;attribute vec3 aB;uniform float uBlink;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vR=position;vA=aR;vN0=normal;transformed+=aB*uBlink;
{float c=max(isTop(position,aR),isShort(position,aR));
 transformed+=normal*c*(uKind>2.5?(uK3.x>1.5&&uK3.x<2.5&&isTop(position,aR)>.5?.0065:.0028):uKind>.5?.0018:.0032);
 if(uKind>2.5&&aR.w>3.5&&aR.w<4.5&&position.y<uE.y){float d=uE.y-position.y;transformed+=uSway*d*smoothstep(0.,.05,d);}
 if((uKind<.5||(uKind>2.5&&uK3.y<1.5))&&isShort(position,aR)>.5) transformed+=normal*.013*(1.-smoothstep(uHip-.2,uHip-.03,position.y));}`,
      );
    s.fragmentShader =
      head +
      'float gR=.6,gSk=0.;\n' +
      s.fragmentShader
        .replace('#include <map_fragment>', '')
        .replace(
          '#include <color_fragment>',
          `
if(uFade<fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584)))))discard;
if(uFP>.5&&vA.x<.45&&vR.y>uHip-.06)discard;
vec4 tx=texture2D(map,vMapUv);if(vA.w>3.5&&vA.w<4.5&&(tx.a<.42||(vR.y>uHatY+.001-.05*(uE.z-vR.z)&&vR.z>uHatB)||(uHatY<8.&&vR.y>uHatY-.04&&vR.y>uE.y+.036&&vR.z>uE.z-.022)))discard;
if(uKind>2.5&&vA.x<.3&&vR.y>uHem+.012&&vR.y<uHip+.22&&(vA.w<.5||(vA.w>4.5&&vMapUv.x<.75)))discard;
vec3 r=vR;float ax=abs(r.x);
float n=fract(sin(dot(floor(r*420.),vec3(12.9,78.2,37.7)))*43758.5);
vec3 c=tx.rgb;float rough=.52;
if(vA.w<.5){c*=uSkin;gSk=1.;
 if(uKind>2.5){ // da hồng hơn ở má, khuỷu, gối
  float kn=vA.x<.3?exp(-pow((r.y-uKnee)/.045,2.))*smoothstep(0.,.05,r.z-uHeadZ+.06):exp(-pow((vA.y-.52)/.05,2.))*.7;
  float ch=vA.x<.3&&r.y>uE.y-.07&&r.y<uE.y-.01?exp(-pow((ax-.042)/.02,2.)-pow((r.y-uE.y+.038)/.018,2.))*smoothstep(uE.z-.05,uE.z-.01,r.z):0.;
  c*=mix(vec3(1.),vec3(1.05,.88,.85),clamp(kn*.25+ch*.7,0.,1.));
  if(vA.x<.3)c*=mix(vec3(1.),vec3(.99,1.09,1.12),1.-smoothstep(uHip-.15,uHip,r.y));}}
else if(vA.w<1.5){c*=uTop*1.75;rough=.9;}
else if(vA.w<2.5){c*=uSh*2.6;rough=.7;}
else if(vA.w<3.5){rough=.12;}
else if(vA.w<4.5){rough=.5;if(uKind>2.5)c*=uHair*(vR.y<uE.y+.03&&vR.z>uE.z-.02&&vR.y>uE.y?.7:1.);}
else rough=.85;
if(vA.w<.5&&uKind>2.5){float k=uK3.x,b=uK3.y;
 if(isTop(r,vA)>.5){vec3 a2=uAcc,sk0=c;float nd=neckD(r);c=uTop;rough=k>2.5&&k<3.5?.55:.8;float h=(r.y-uHip)/(uSho-uHip);
  if(uK3.z>.5&&uK3.z<1.5){if(fract(h*4.2)<.32)c=a2;}else if(uK3.z>1.5&&uK3.z<2.5){if(h>.66||(vA.x>.35))c=a2;}else if(uK3.z>2.5&&uK3.z<3.5){float q=h+r.x*1.5;if(q>.45&&q<.66||q>.72&&q<.78)c=a2;}else if(uK3.z>3.5)c=mix(a2,uTop,smoothstep(.1,.95,h));
  if(neckD(r)<(k>4.5?.016:.010)&&vA.x<.4)c=mix(c,a2,.85);
  if(k>1.5&&k<2.5&&vA.y>.335&&vA.x>.35)c=mix(c,a2,.85);
  if(k>4.5&&abs(r.x)<.0035&&r.z>0.)c*=.35;
  if(k>4.5&&vA.x>.35&&vA.y>.30)c=a2;
  c*=.93+.1*n;
  vec2 q=vec2((r.x+.095)/.19,(r.y-(uSho-.235))/.13);
  if(uFl.x>.5&&r.z>.03&&vN0.z>.3&&q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){c=texture2D(uBib,q).rgb;rough=.8;}
  c=mix(sk0,c,clamp(nd/max(fwidth(nd),1e-5),0.,1.));}
 if(isShort(r,vA)>.5){c=uSh*(.9+.3*n);rough=b>1.5?.5:.8;if(b<1.5&&ax>.166)c=mix(uSh*1.6,uAcc,.75);if(r.y>uHip+.062)c*=.55;if(b>1.5&&b<2.5&&r.y<uKnee+.075)c*=1.8;}
 else if(uSk>.5&&vA.x<.3&&r.y<(uSk>1.5?uKnee-.13:.155)){c=uSock*(.92+.12*n);rough=.9;}
 if(uFl.z>.5&&vA.z>.55){c=vec3(.02)*(1.+n);rough=.7;}
 if(uFl.y>.5&&r.x>0.&&vA.y>.9&&vA.y<.985&&vA.x>.5){c=vec3(.012);rough=.25;}
}
if(vA.w<.5&&uKind<1.5){
 if(isTop(r,vA)>.5){c=uTop*(.93+.1*n);rough=.8;
   if(uKind>.5){ float band=r.y-(uSho-.15);
     if(band<0.&&band>-.055&&ax<.19)c=vec3(.86); if(band<-.055&&band>-.075&&ax<.19)c=vec3(.02,.025,.05);
     if(vA.y>.34&&ax>.17)c=vec3(.02,.025,.05);
     if(ax<.0035&&r.z>0.&&ax<.19)c*=.35; if(r.y>torsoTop(r)-.016)c=vec3(.02,.025,.05); }
   else{ if(r.y<uSho-.255&&r.y>uSho-.285)c=vec3(.03,.04,.09); if(r.y>torsoTop(r)-.011)c=vec3(.03,.04,.09);
     vec2 q=vec2((r.x+.095)/.19,(r.y-(uSho-.235))/.13);
     if(r.z>.05&&vN0.z>.35&&q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){c=texture2D(uBib,q).rgb;rough=.8;} }
 }
 if(isShort(r,vA)>.5){c=uSh*(.9+.3*n);rough=uKind>.5?.5:.8;
   if(uKind>.5&&r.y<uKnee+.11)c=vec3(.6,.028,.02); if(uKind<.5&&ax>.166&&ax<.3)c=uTop;
   if(r.y>uHip+.065)c*=.5;}
 if(r.y<(uKind>.5?uKnee-.21:.17)&&vA.x<.3){c=vec3(.82)*(.92+.12*n);rough=.85;if(r.y>(uKind>.5?uKnee-.235:.148))c=uKind>.5?vec3(.6,.028,.02):vec3(.03,.04,.09);}
 if(uKind>.5&&vA.z>.55){c=vec3(.016)*(1.+n);rough=.6;}
 if(uKind<.5&&r.x>0.&&vA.y>.9&&vA.y<.985&&vA.x>.5){c=vec3(.012);rough=.25;}
}
if(vA.w>.5||isTop(r,vA)>.5||isShort(r,vA)>.5||(uKind>2.5&&uSk>.5&&vA.x<.3&&r.y<(uSk>1.5?uKnee-.13:.155)))gSk=0.;
gR=rough;diffuseColor.rgb=c;`,
        )
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;')
        .replace('#include <alphatest_fragment>', '')
        .replace(
          '#include <lights_fragment_end>',
          `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS>0
if(gSk>.5){ // ánh sáng thấm qua da: viền tối ấm và mềm hơn
 float nl=dot(normal,directionalLights[0].direction),w=smoothstep(-.4,.08,nl)*(1.-smoothstep(.05,.5,nl));
 reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.055,.018,.01)*w*directionalLights[0].color;}
#endif`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
{ // nếp vải
 float cl=max(isTop(vR,vA),isShort(vR,vA)),w=0.;if(vA.w>.5&&vA.w<2.5||vA.w>4.5)cl=.4;
 if(cl>.1){float lo=1.-smoothstep(uHip-.1,uSho,vR.y);
  w=uKind>2.5&&(isShort(vR,vA)>.5?uK3.y>1.5:(uK3.x>2.5||uK3.x<1.5))?.00022*sin(vR.y*90.+vR.x*40.+4.*sin(vR.x*21.)):(uKind>.5&&uKind<1.5)?.0007*sin(vR.y*170.+vR.x*40.+3.*sin(vR.x*21.)):(.0030*lo+.0009)*sin(vR.x*58.+2.2*sin(vR.y*13.+vR.x*7.)+vR.z*30.)+.0011*sin(vR.y*62.+3.*sin(vR.x*26.+vR.z*18.));
  w*=cl;vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),R1=cross(sy,normal),R2=cross(normal,sx);float dt=dot(sx,R1)*faceDirection;vec3 gg=sign(dt)*(dFdx(w)*R1+dFdy(w)*R2);normal=normalize(abs(dt)*normal-gg);}
}`,
        );
  };
  m.customProgramCacheKey = () => 'cloth5';
  return m;
}

export class Athlete {
  constructor(data, { cyclist = false, bib, kit, tex, glasses, shoe } = {}) {
    this.data = data;
    this.cyc = cyclist;
    this.group = new THREE.Group();
    this.shoeCol = shoe;
    const q = (x, k) => Float32Array.from(x, (v) => v / k);
    this.P = data.P ?? q(dec(data.fp, Int16Array), 16000);
    const O = data.opt;
    if (O) tex = data.tex;
    const g = (data.geo ??= (() => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(q(dec(data.p, Int16Array), 16000), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(q(dec(data.nn, Int8Array), 127), 3));
      g.setAttribute('uv', new THREE.BufferAttribute(dec(data.uv, Uint16Array), 2, true));
      g.setAttribute('skinIndex', new THREE.BufferAttribute(dec(data.si, Uint8Array), 4));
      g.setAttribute('skinWeight', new THREE.BufferAttribute(fixW(dec(data.sw, Uint8Array)), 4, true));
      g.setAttribute('aR', new THREE.BufferAttribute(q(dec(data.a, Int16Array), 8000), 4));
      g.setIndex(new THREE.BufferAttribute(dec(data.i, Uint16Array), 1));
      return g;
    })());
    this.bones = data.bones.map((b) => {
      const o = new THREE.Bone();
      o.name = b[0];
      return o;
    });
    this.B = {};
    this.rest = {};
    this.tail = {};
    data.bones.forEach(([n, par, h, t], i) => {
      const o = this.bones[i];
      this.B[n] = o;
      this.rest[n] = new V(...h);
      this.tail[n] = new V(...t);
      o.position.set(...h);
      if (par >= 0) {
        o.position.sub(new V(...data.bones[par][2]));
        this.bones[par].add(o);
      }
    });
    const mesh = new THREE.SkinnedMesh(
      g,
      clothMat(
        data,
        cyclist,
        bib,
        kit,
        (this.fp = { value: 0 }),
        (this.fade = { value: 1 }),
        (this.kitU = {}),
        (this.cas = { value: 0 }),
        tex,
      ),
    );
    mesh.add(this.bones[0]);
    mesh.updateMatrixWorld(true);
    mesh.bind(new THREE.Skeleton(this.bones));
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    this.group.add(mesh);
    this.mesh = mesh;
    this.W = {};
    if (!O || O.shoe !== 'bare') for (const s of ['l', 'r']) this.shoe(s, O?.shoe, O?.shc);
    if (O) {
      {
        const h = gear(this, O, cyclist);
        this.kitU.hatY.value = h;
        this.kitU.hatB.value =
          /cap|beanie|capb/.test(O.hat) && !cyclist ? this.rest.head.z - (0.115 * data.top) / 1.75 : -9;
      }
      this.style({ run: O.run, walk: O.walk, step: O.step, arm: O.arm, knee: O.knee, lean: O.lean });
    } else if (glasses || cyclist) {
      this.glasses(cyclist);
      if (cyclist) this.headGear();
    }
    this.hands = {};
    for (const s of ['l', 'r']) {
      const R = this.rest;
      const along = R['middle_01_' + s].clone().sub(R['hand_' + s]),
        across = R['pinky_01_' + s].clone().sub(R['index_01_' + s]);
      const n = along.clone().cross(across).normalize();
      if (n.y > 0) n.negate();
      this.hands[s] = { along: along.normalize(), n };
    }
  }
  shoe(s, kind, hex) {
    const R = this.rest,
      p = this.P,
      flat = /sandal|strap/.test(kind),
      sneak = /sneak|high/.test(kind),
      dress = kind === 'dress',
      foam = kind === 'race' ? 0.032 : kind === 'tempo' ? 0.022 : 0, // đế xốp dày
      hi = kind === 'high' ? 0.05 : 0,
      cy = this.cyc && !kind,
      hc = hex && new THREE.Color(hex),
      sg = s === 'l' ? 1 : -1,
      pts = [];
    for (let i = 0; i < p.length; i += 3) if (p[i] * sg > 0 && p[i + 1] < 0.105) pts.push([p[i], p[i + 1], p[i + 2]]);
    let z0 = 1e9,
      z1 = -1e9;
    for (const q of pts)
      if (q[1] < 0.06) {
        z0 = Math.min(z0, q[2]);
        z1 = Math.max(z1, q[2]);
      }
    z0 -= 0.012;
    z1 += 0.014;
    const N = 16,
      K = 20,
      sl = [];
    for (let i = 0; i <= N; i++) {
      const z = z0 + ((z1 - z0) * i) / N;
      let a = 1e9,
        b = -1e9,
        t = 0;
      for (const q of pts)
        if (Math.abs(q[2] - z) < 0.02) {
          a = Math.min(a, q[0]);
          b = Math.max(b, q[0]);
          t = Math.max(t, q[1]);
        }
      sl.push([a, b, t]);
    }
    for (let i = 0; i <= N; i++) if (sl[i][0] > 1e8) sl[i] = sl[i - 1] || sl[i + 1];
    const pos = [],
      col = [],
      ind = [];
    const up = hc
        ? hc
        : this.shoeCol
          ? new THREE.Color(...this.shoeCol)
          : this.cyc
            ? new THREE.Color(0.72, 0.73, 0.76)
            : new THREE.Color(0.015, 0.06, 0.3),
      acc = hc
        ? sneak || dress
          ? hc
          : hc.clone().lerp(new THREE.Color(hc.getHSL({}).l > 0.4 ? 0x15161a : 0xffffff), 0.75)
        : this.cyc
          ? new THREE.Color(0.6, 0.03, 0.02)
          : this.shoeCol
            ? up.clone().multiplyScalar(0.6)
            : new THREE.Color(0.9, 0.3, 0.02);
    const sole = flat
      ? new THREE.Color(0.035, 0.03, 0.028)
      : dress
        ? new THREE.Color(0.015, 0.012, 0.01)
        : cy
          ? new THREE.Color(0.02, 0.02, 0.02)
          : kind === 'race'
            ? new THREE.Color(0.95, 0.95, 0.93)
            : new THREE.Color(0.85, 0.85, 0.82);
    for (let i = 0; i <= N; i++) {
      const u = i / N,
        z = z0 + (z1 - z0) * u,
        sm = (k) => (sl[Math.max(0, i - 1)][k] + 2 * sl[i][k] + sl[Math.min(N, i + 1)][k]) / 4;
      const end = Math.min(1, Math.sqrt(Math.sin(Math.PI * Math.min(0.985, Math.max(0.015, u))) * 2.2));
      const cx = (sm(0) + sm(1)) / 2,
        w = ((sm(1) - sm(0)) / 2 + 0.0025 + foam * 0.12) * end;
      let top = Math.min(
        sm(2) + 0.004,
        u < 0.45 ? 0.092 + hi * (u < 0.3 ? 1 : 1 - (u - 0.3) / 0.15) : 0.092 - (u - 0.45) * 0.13,
      );
      if (flat) top = 0.002;
      const bot = -0.022 + (u > 0.8 ? (u - 0.8) ** 2 * 0.45 : 0) + (cy ? 0.006 : 0) - (sneak ? 0.002 : 0);
      top = flat ? 0.004 : Math.max(bot + 0.028, bot + (top - bot) * (0.45 + 0.55 * end));
      for (let k = 0; k < K; k++) {
        const th = (k / K) * Math.PI * 2,
          c = Math.cos(th),
          sn = Math.sin(th);
        const x = cx + w * Math.sign(c) * Math.abs(c) ** 0.7,
          mid = flat ? -0.004 : 0.016,
          y =
            sn > 0
              ? mid + (top - mid) * (flat ? Math.abs(sn) ** 0.3 : sn ** 0.8)
              : mid + (bot - mid) * Math.abs(sn) ** 0.4;
        pos.push(x, y, z);
        const cc = flat
          ? sn > 0.3
            ? up.clone().multiplyScalar(0.55)
            : sole
          : y < (foam || (dress ? 0.0 : sneak ? 0.016 : 0.012))
            ? foam && y < -0.012
              ? acc
              : sole
            : sneak && u > 0.86 && y < 0.05
              ? sole
              : y < 0.04 && u > 0.15 && u < 0.7 && Math.abs(c) > 0.8
                ? acc
                : up;
        col.push(cc.r, cc.g, cc.b);
      }
      if (i < N)
        for (let k = 0; k < K; k++) {
          const a = i * K + k,
            b = i * K + ((k + 1) % K);
          ind.push(a, b, a + K, b, b + K, a + K);
        }
    }
    for (const [i, flip] of [
      [0, true],
      [N, false],
    ]) {
      const c = pos.length / 3;
      let x = 0,
        y = 0;
      for (let k = 0; k < K; k++) {
        x += pos[(i * K + k) * 3];
        y += pos[(i * K + k) * 3 + 1];
      }
      pos.push(x / K, y / K, pos[i * K * 3 + 2]);
      col.push(up.r, up.g, up.b);
      for (let k = 0; k < K; k++) {
        const a = i * K + k,
          b = i * K + ((k + 1) % K);
        flip ? ind.push(c, b, a) : ind.push(c, a, b);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(ind);
    g.computeVertexNormals();
    g.translate(...R['foot_' + s].clone().negate().toArray());
    const m = new THREE.Mesh(g, mat({ vertexColors: true, roughness: dress ? 0.18 : 0.5 }));
    m.castShadow = true;
    this.B['foot_' + s].add(m);
    // dây giày, quai dép
    const F = R['foot_' + s],
      strapM = mat({ color: flat ? hc : sneak || dress ? 0xf4f4f0 : 0xffffff, roughness: 0.7 }),
      at = (z, x0, x1, y0, n, w, t) => {
        const q = [];
        for (let i = 0; i <= n; i++) {
          const k = x0 + ((x1 - x0) * i) / n;
          let y = -1;
          for (const v of pts) if (Math.abs(v[2] - z) < 0.012 && Math.abs(v[0] - k) < 0.01) y = Math.max(y, v[1]);
          q.push([k, y < 0 ? y0 : y]);
        }
        return q;
      };
    if (flat) {
      const bands =
        kind === 'sandal'
          ? [
              [0.6, 0.03, 0],
              [0.74, 0.026, 0],
            ]
          : [
              [0.72, 0.011, 0],
              [0.5, 0.011, 0],
              [0.22, 0.01, 1],
            ];
      for (const [u, w, an] of bands) {
        const z = z0 + (z1 - z0) * u,
          i = Math.round(u * N),
          a = sl[i][0] - 0.003,
          b = sl[i][1] + 0.003,
          Q0 = at(z, a + 0.006, b - 0.006, 0.02, 10),
          pp = [],
          ix = [];
        const L = [[a, -0.004], ...Q0.map(([x, y]) => [x, y + 0.0035]), [b, -0.004]];
        if (an) {
          for (let j = 1; j < L.length - 1; j++) L[j][1] = Math.max(L[j][1], 0.066);
        }
        for (let it = 0; it < 2; it++)
          for (let j = 1; j < L.length - 1; j++) L[j][1] = Math.max(L[j][1], (L[j - 1][1] + L[j + 1][1]) / 2);
        L.forEach(([x, y], j) => {
          for (const d of [-1, 1]) pp.push(x, y, z + ((d * w) / 2) * (j === 0 || j === L.length - 1 ? 1.15 : 1));
          if (j < L.length - 1) {
            const k = j * 2;
            ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
          }
        });
        const g2 = new THREE.BufferGeometry();
        g2.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3));
        g2.setIndex(ix);
        g2.computeVertexNormals();
        g2.translate(-F.x, -F.y, -F.z);
        const o2 = new THREE.Mesh(g2, strapM);
        strapM.side = 2;
        o2.castShadow = true;
        this.B['foot_' + s].add(o2);
      }
    } else if (kind) {
      const P2 = g.attributes.position;
      for (let r = 0; r < 4 + (hi ? 2 : 0); r++) {
        const i = Math.round(N * (0.58 - r * 0.055)),
          a = [];
        for (let k = 1; k < K / 2; k++) {
          const x = P2.getX(i * K + k),
            y = P2.getY(i * K + k),
            z = P2.getZ(i * K + k);
          if (k >= 3 && k <= 7) a.push(new V(x, y + 0.0022, z + (k % 2 ? 0.002 : -0.002)));
        }
        const o2 = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(a), 10, 0.0021, 5), strapM);
        this.B['foot_' + s].add(o2);
      }
    }
  }
  headGear(hc) {
    return this.wearHead(1, true, hc);
  }
  glasses(cyc) {
    this.wearHead(0, cyc);
  }
  wearHead(which, cyc, hc) {
    const E = new V(...this.data.eyes[0]),
      p = this.P,
      h = this.rest.head,
      head = this.B.head;
    const ext = (y, d = 0.006) => {
      let x = 0,
        a = -9,
        b = 9;
      for (let i = 0; i < p.length; i += 3)
        if (Math.abs(p[i + 1] - y) < d && Math.abs(p[i]) < 0.11) {
          x = Math.max(x, Math.abs(p[i]));
          a = Math.max(a, p[i + 2]);
          b = Math.min(b, p[i + 2]);
        }
      return { x, f: a, b };
    };
    const add = (g, m) => {
      g.translate(-h.x, -h.y, -h.z);
      const o = new THREE.Mesh(g, m);
      o.castShadow = true;
      head.add(o);
      return o;
    };
    const eye = ext(E.y),
      brow = ext(E.y + 0.055);
    const loop = (y, pad, half) => {
      const e = ext(y, 0.01),
        cz = (e.f + e.b) / 2,
        rz = (e.f - e.b) / 2 + pad,
        rx = e.x + pad,
        pts = [];
      for (let i = 0; i <= 40; i++) {
        const t = half ? -half + (2 * half * i) / 40 : (i / 40) * Math.PI * 2;
        pts.push(new V(rx * Math.sin(t), y, cz + rz * Math.cos(t)));
      }
      return pts;
    };
    const tube = (pts, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, r, 6);
    if (!which) {
      const cz = h.z,
        rz = E.z + 0.026 - cz,
        rx = Math.min(eye.x, 0.076) + 0.004,
        pos = [],
        ind = [],
        topPts = [];
      for (let i = 0; i <= 48; i++) {
        const t = -1.2 + (2.4 * i) / 48,
          x = rx * Math.sin(t),
          z = cz + rz * Math.pow(Math.cos(t), 0.6);
        const nose = Math.exp(-((t / 0.17) ** 2)),
          end = 1 - Math.pow(Math.abs(t) / 1.2, 4);
        const top = E.y + 0.012 - 0.002 * t * t,
          bot = top - (0.026 * end + 0.003) + 0.014 * nose;
        pos.push(x, top, z, x, (top + bot) / 2, z + 0.0015, x, bot, z - 0.003);
        if (i % 6 === 0) topPts.push(new V(x, top + 0.001, z + 0.001));
        if (i < 48) {
          const a = i * 3;
          for (const k of [0, 1]) ind.push(a + k, a + k + 1, a + k + 3, a + k + 1, a + k + 4, a + k + 3);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(ind);
      g.computeVertexNormals();
      add(
        g,
        mat({
          color: cyc ? 0x2b5a8a : 0x3a2418,
          metalness: 0.75,
          roughness: 0.06,
          side: 2,
          transparent: true,
          opacity: 0.78,
          envMapIntensity: 2.2,
        }),
      );
      const frameM = mat({ color: cyc ? 0xf2f2f2 : 0x111111, roughness: 0.3 });
      add(tube(topPts, 0.0022), frameM);
      for (const s of [-1, 1])
        add(
          tube(
            [
              topPts[s < 0 ? 0 : topPts.length - 1],
              new V(s * (eye.x + 0.004), E.y + 0.006, cz + 0.002),
              new V(s * (eye.x - 0.003), E.y - 0.008, cz - 0.034),
            ],
            0.0022,
          ),
          frameM,
        );
      return;
    }
    // helmet
    let topY = 0;
    for (let i = 1; i < p.length; i += 3) topY = Math.max(topY, p[i]);
    const hg = new THREE.SphereGeometry(1, 64, 28, 0, Math.PI * 2, 0, Math.PI * 0.56),
      a = hg.attributes.position;
    const base = E.y + 0.045,
      H = topY - base + 0.034,
      W = brow.x + 0.022,
      cz2 = (brow.f + brow.b) / 2 - 0.004,
      L = (brow.f - brow.b) / 2 + 0.022;
    for (let i = 0; i < a.count; i++) {
      let x = a.getX(i),
        y = a.getY(i),
        z = a.getZ(i);
      const up = Math.max(0, y);
      const tail = z < 0 ? 1 + 0.17 * -z * (1 - up) : 1;
      const ridge = 1 + 0.022 * Math.cos(x * 16) * up;
      a.setXYZ(
        i,
        W * x * ridge,
        base + H * (y > 0 ? Math.pow(y, 0.85) : y * 0.8) * ridge + (z < 0 ? 0.022 * z : 0.008 * z) * (1 - up),
        cz2 + L * z * tail,
      );
    }
    hg.computeVertexNormals();
    // vents painted in top-view projection
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const q = c.getContext('2d');
    q.fillStyle = hc || '#e9eaee';
    q.fillRect(0, 0, 512, 512);
    q.fillStyle = hc && hc !== '#e9eaee' ? '#f2f2f0' : '#b8140e';
    q.fillRect(236, 0, 40, 512);
    q.fillStyle = '#0c0c0f';
    const slot = (x, y, w, h, r) => {
      q.save();
      q.translate(x, y);
      q.rotate(r);
      q.beginPath();
      q.roundRect(-w / 2, -h / 2, w, h, w / 2);
      q.fill();
      q.restore();
    };
    for (const s of [-1, 1]) {
      slot(256 + s * 55, 185, 30, 130, -s * 0.12);
      slot(256 + s * 62, 345, 28, 115, s * 0.14);
      slot(256 + s * 125, 230, 30, 125, -s * 0.28);
      slot(256 + s * 128, 372, 24, 80, s * 0.4);
      slot(256 + s * 185, 300, 22, 95, -s * 0.15);
    }
    const uv = hg.attributes.uv;
    for (let i = 0; i < a.count; i++) uv.setXY(i, 0.5 + a.getX(i) / (W * 2.1), 0.5 - (a.getZ(i) - cz2) / (L * 2.3));
    const tx = new THREE.CanvasTexture(c);
    tx.colorSpace = THREE.SRGBColorSpace;
    tx.anisotropy = 8;
    add(hg, mat({ map: tx, roughness: 0.2, side: 2 }));
    add(
      tube(
        Array.from({ length: 41 }, (_, i) => {
          const t = (i / 40) * Math.PI * 2,
            y = Math.cos(Math.PI * 0.56);
          return new V(
            W * Math.sin(t),
            base + H * y * 0.8 + (Math.cos(t) < 0 ? 0.022 : 0.008) * Math.cos(t),
            cz2 + L * Math.cos(t) * (Math.cos(t) < 0 ? 1 + 0.17 * -Math.cos(t) : 1),
          );
        }),
        0.0055,
      ),
      mat({ color: 0x16161a, roughness: 0.5 }),
    );
    const strap = mat({ color: 0x151515, roughness: 0.8 });
    for (const s of [-1, 1]) {
      add(
        tube(
          [
            new V(s * (W - 0.014), base + 0.004, cz2 + 0.035),
            new V(s * 0.072, E.y - 0.05, h.z + 0.004),
            new V(s * 0.03, E.y - 0.122, E.z - 0.012),
          ],
          0.0024,
        ),
        strap,
      );
      add(
        tube(
          [
            new V(s * (W - 0.016), base - 0.004, cz2 - 0.06),
            new V(s * 0.076, E.y - 0.035, h.z - 0.012),
            new V(s * 0.072, E.y - 0.05, h.z + 0.004),
          ],
          0.0024,
        ),
        strap,
      );
    }
    return base;
  }
  /* ---- posing ---- */
  dispose() {
    this.group.parent?.remove(this.group);
    this.group.traverse((o) => {
      if (o.isMesh) {
        o.geometry.dispose();
        for (const m of [o.material].flat()) {
          m.map && m.map !== this.data.tex && m.map.dispose();
          m.dispose();
        }
      }
    });
    this.mesh.skeleton.dispose();
  }
  begin(pelvis, rx = 0, ry = 0) {
    for (const b of this.bones) b.quaternion.identity();
    this.W = {};
    this.pos = {};
    const q = new Q().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ'));
    this.B.pelvis.position.copy(pelvis);
    this.B.pelvis.quaternion.copy(q);
    this.W.pelvis = q;
    this.pos.pelvis = pelvis.clone();
  }
  worldQ(n) {
    if (n === 'Root') return new Q();
    if (this.W[n]) return this.W[n];
    const b = this.B[n],
      par = b.parent.isBone ? this.worldQ(b.parent.name) : new Q();
    return (this.W[n] = par.clone().multiply(b.quaternion));
  }
  worldP(n) {
    if (this.pos[n]) return this.pos[n];
    const par = this.B[n].parent.name;
    return (this.pos[n] = this.rest[n]
      .clone()
      .sub(this.rest[par])
      .applyQuaternion(this.worldQ(par))
      .add(this.worldP(par)));
  }
  setW(n, q) {
    const par = this.B[n].parent.name;
    this.B[n].quaternion.copy(this.worldQ(par).clone().invert().multiply(q));
    this.W[n] = q;
  }
  turn(n, rx, ry = 0, rz = 0) {
    const par = this.B[n].parent.name;
    this.setW(n, new Q().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).multiply(this.worldQ(par)));
  }
  // two bone IK
  limb(a, b, c, target, pole, restPole) {
    const R = this.rest,
      root = this.worldP(a),
      l1 = R[a].distanceTo(R[b]),
      l2 = R[b].distanceTo(R[c]);
    const d = target.clone().sub(root);
    let L = d.length(),
      mx = l1 + l2,
      k0 = 0.965;
    if (L > k0 * mx) L = mx * (k0 + (0.997 - k0) * Math.tanh((L / mx - k0) / (0.997 - k0)));
    this.reach = Math.max(this.reach || 0, d.length() / mx);
    d.normalize();
    const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L),
      h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    const p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize();
    const mid = root.clone().addScaledVector(d, x).addScaledVector(p, h),
      end = root.clone().addScaledVector(d, L);
    this.setW(a, rot(R[b].clone().sub(R[a]), restPole, mid.clone().sub(root), p));
    this.setW(b, rot(R[c].clone().sub(R[b]), restPole, end.clone().sub(mid), p));
  }
  leg(s, ankle, pitch, pole = new V(0, 0, 1)) {
    this.limb('thigh_' + s, 'calf_' + s, 'foot_' + s, ankle, pole, new V(0, 0, 1));
    this.setW('foot_' + s, new Q().setFromAxisAngle(new V(1, 0, 0), pitch));
    this.W['ball_' + s] = undefined;
  }
  arm(s, wrist, pole, along, palm, curl) {
    this.limb('upperarm_' + s, 'lowerarm_' + s, 'hand_' + s, wrist, pole, new V(0, 0, -1));
    const H = this.hands[s];
    this.setW('hand_' + s, rot(H.along, H.n, along, palm));
    for (const f of ['index', 'middle', 'ring', 'pinky', 'thumb'])
      for (let k = 1; k <= 3; k++) {
        const n = f + '_0' + k + '_' + s,
          dir = this.tail[n].clone().sub(this.rest[n]).normalize(),
          ax = dir.cross(H.n).normalize();
        this.B[n].quaternion.setFromAxisAngle(ax, curl * (f === 'thumb' ? 0.55 : k === 1 ? 0.9 : 1.05));
      }
  }
  // chớp mắt: 3–5 giây một lần, mỗi lần khoảng 0,15 giây
  life(t) {
    if (!this.kitU.blink) return;
    if (!(this.bt > t - 0.2) || this.bt > t + 8) this.bt = t + 2.6 + 2.4 * Math.abs(Math.sin(t * 7.3));
    this.kitU.blink.value = Math.max(0, 1 - Math.abs(t - this.bt) / 0.075);
  }
  setFade(k) {
    this.fade.value = k;
    for (const m of (this.extra ??= this.bones.flatMap((b) => b.children.filter((c) => c.isMesh)))) m.visible = k > 0.5;
  }
  head(v) {
    this.fp.value = v ? 0 : 1;
    this.B.neck_01.scale.setScalar(v ? 1 : 0.001);
  }
  static stride(v, g) {
    return gStride(v, g || GS0);
  }
  style(g) {
    this.gt ??= new Gait(g);
    this.gt.g = { ...GS0, ...g };
    this.gt.v = -1;
  }
  // vị trí cổ chân khi bàn chân đang tì đất: quay quanh gót lúc tiếp đất, quanh mũi chân lúc nhấc gót
  contact(p0, z0) {
    const p = Math.sign(p0) * (Math.sqrt(p0 * p0 + 0.0081) - 0.09),
      R = this.rest,
      h = R.foot_l.y + 0.022,
      b = R.ball_l.z - R.foot_l.z,
      zz = p >= 0 ? b : -0.05,
      c = Math.cos(p),
      s = Math.sin(p);
    return [z0 + zz - (-h * s + zz * c), h * c + zz * s];
  }
  move(f, v, t = 0, ex = {}) {
    if (this.kitU.sway) {
      const k = Math.min(1, v / 3),
        w = f * Math.PI * 2;
      this.kitU.sway.set(
        0.3 * k * Math.sin(w),
        0.1 * k * Math.sin(w * 2),
        -0.12 * k - 0.16 * k * Math.max(-1, Math.sin(w * 2 + 0.9)),
      );
    }
    const R = this.rest,
      G = (this.gt ??= new Gait(this.gs));
    G.set(v);
    f = ((f % 1) + 1) % 1;
    const L = (this.Lg ??= R.thigh_l.distanceTo(R.calf_l) + R.calf_l.distanceTo(R.foot_l)),
      { S, D, q } = G,
      o = G.ev(f, G.o, 0, 12),
      br = Math.sin(t * 1.6) * 0.004 * (1 - q),
      lk = ex.look || 0,
      E = THREE.Euler;
    const h = R.foot_l.y + 0.022,
      hipD = R.pelvis.y - R.thigh_l.y,
      py = h + (o[1] - G.a0 - 0.012 * q - 0.016 * G.k * q - 0.03 * Math.max(0, S - 2.25) * G.k) * L - (ex.drop || 0);
    // hông: đặt sao cho khớp háng đúng độ cao đo được
    const pel = new V(o[0] * L + (ex.side || 0), py + hipD * 0.98 + br, o[2] * L * 0.5 - (ex.lean || 0) * 0.12);
    for (const b of this.bones) b.quaternion.identity();
    this.W = {};
    this.pos = {};
    const lq = new Q().setFromEuler(new E((ex.lean || 0) * 0.6, 0, 0));
    this.B.pelvis.position.copy(pel);
    const Pq = lq.multiply(rv(o[3] + G.lean * 0.35, o[4], o[5]));
    this.B.pelvis.quaternion.copy(Pq);
    this.W.pelvis = Pq.clone();
    this.pos.pelvis = pel.clone();
    const Cq = rv(o[6] * 0.9 + G.lean + (ex.lean || 0) * 1.0, o[7] + lk * 0.18, o[8] - (ex.tilt || 0)),
      hx = o[9] * 0.55 + (ex.nod || 0) * 0.38 + (ex.lean || 0) * 0.55,
      Hq = new Q().setFromEuler(new E(hx, o[10] * 0.4 + lk, o[11] * 0.4, 'YXZ'));
    this.setW('spine_01', Pq.clone().slerp(Cq, 0.3));
    this.setW('spine_02', Pq.clone().slerp(Cq, 0.68));
    this.setW('spine_03', Cq);
    this.setW('neck_01', Cq.clone().slerp(Hq, 0.5));
    this.setW('head', Hq);
    const K = (1 - D) / D;
    for (const [s, off, sg] of [
      ['l', 0, 1],
      ['r', 0.5, -1],
    ]) {
      const w = (f + off) % 1,
        m = G.ev(w, G.o2, 12, 25);
      // tâm vệt chân: bám theo dữ liệu ở giữa pha tì
      if (G.cv !== G.v || G.cz === undefined) {
        let c = 0;
        const x = new Float32Array(25);
        for (let i = 0; i < 8; i++) {
          const u = D * (0.15 + (0.7 * i) / 7);
          G.ev(u, x, 14, 15);
          c += x[14] * L + S * u;
        }
        G.cz = c / 8;
        G.cz += Math.max(0, S * D - G.cz - 0.43) * 0.8 * G.k;
        const J = (u) => {
            G.ev(u, x, 12, 16);
            const p = x[15],
              k = this.contact(p, G.cz - S * u);
            return [k[0] - x[14] * L, k[1] - h - x[13] * L];
          },
          e = 0.004,
          a = J(D),
          a2 = J(D - e),
          b = J(0),
          b2 = J(e);
        G.J = [a, [(a[0] - a2[0]) / e, (a[1] - a2[1]) / e], [b[0] + 0, b[1]], [(b2[0] - b[0]) / e, (b2[1] - b[1]) / e]];
        G.cv = G.v;
      }
      let az,
        ay,
        p = m[15];
      if (w < D) {
        [az, ay] = this.contact(p, G.cz - S * w);
      } else {
        const u = (w - D) / (1 - D),
          n = 1 - u,
          sm = u * u * u * (u * (u * 6 - 15) + 10),
          J = G.J,
          d = 1 - D,
          cr = (i) => J[0][i] * (1 - sm) + J[2][i] * sm + J[1][i] * d * u * n ** 4 - J[3][i] * d * n * u ** 4;
        az = m[14] * L + cr(0);
        ay = h + m[13] * L + cr(1);
        const lo = this.contact(p, 0)[1],
          ov = ay - lo,
          ee = 0.1 * u * n;
        ay = lo + 0.5 * (ov + Math.sqrt(ov * ov + 4 * ee * ee));
      }
      if (ex.air > 0.001) {
        const k = ex.air,
          fr = sg === (ex.side2 || 1);
        az += ((fr ? 0.36 : -0.3) - az) * k;
        ay += (h + (fr ? 0.5 : 0.46) - ay) * k;
        p += ((fr ? 0.15 : 1.15) - p) * k;
      }
      const wd = 0.095 + 0.03 * (1 - q),
        ax = sg * (wd + (Math.max(0.035, Math.abs(m[12] * L) * 0.75) - wd) * q * 0.6);
      this.leg(
        s,
        new V(ax, ay, az),
        Math.sign(p) * (Math.sqrt(p * p + 0.0081) - 0.09),
        new V(sg * (0.05 + 0.12 * (ex.air || 0) + Math.min(0.12, Math.max(-0.02, m[16])) * q), 0, 1),
      );
      // tay: hướng bắp tay và cẳng tay lấy thẳng từ người thật
      const sh = this.worldP('upperarm_' + s),
        l1 = R['upperarm_' + s].distanceTo(R['lowerarm_' + s]),
        l2 = R['lowerarm_' + s].distanceTo(R['hand_' + s]);
      const d1 = new V(sg * Math.max(0.07, m[19] * 0.9 + 0.05), m[20], m[21]).normalize(),
        d2 = new V(sg * (m[22] * 0.85 + 0.05), m[23], m[24]).normalize();
      const el = sh.clone().addScaledVector(d1, l1),
        wr = el.clone().addScaledVector(d2, l2),
        pole = el
          .clone()
          .sub(sh.clone().add(wr).multiplyScalar(0.5))
          .add(new V(sg * 0.004, 0, -0.012)),
        palm = new V(-sg, 0.12 * G.k, 0.1);
      let curl = 0.52 + 0.4 * G.k;
      d2.y -= 0.1 * (1 - G.k);
      d2.normalize();
      const X =
        ex[s] ||
        (ex.air > 0.001
          ? {
              w: ex.air * 0.75,
              o: [0.24, sg === (ex.side2 || 1) ? -0.02 : -0.12, sg === (ex.side2 || 1) ? -0.16 : 0.3],
              a: [0.1, 0.35, 0.8],
              p: [-0.4, -0.8, 0],
              e: [0.6, -0.6, -0.4],
              c: 0.5,
            }
          : null);
      if (X && X.w > 0.001) {
        const k = X.w;
        wr.lerp(sh.clone().add(new V(sg * X.o[0], X.o[1], X.o[2])), k);
        pole.normalize().lerp(new V(sg * (X.e?.[0] ?? 0.5), X.e?.[1] ?? -0.8, X.e?.[2] ?? -0.3), k);
        d2.lerp(new V(sg * X.a[0], X.a[1], X.a[2]).normalize(), k).normalize();
        palm.lerp(new V(sg * X.p[0], X.p[1], X.p[2]), k);
        curl += ((X.c ?? 0.1) - curl) * k;
      }
      this.arm(s, wr, pole, d2, palm, curl);
    }
  }
  /* trèo hàng rào cao h, k 0..1; rào nằm ở z=0, đi từ -z sang +z */
  climb(k, h) {
    const R = this.rest,
      H = R.pelvis.y,
      fy = R.foot_l.y + 0.022,
      key = (T, t) => {
        let i = 0;
        while (i < T.length - 2 && t > T[i + 1][0]) i++;
        const a = T[i],
          b = T[i + 1],
          u = ss(a[0], b[0], t);
        return a.slice(1).map((q, j) => q + (b[j + 1] - q) * u);
      };
    const [pz, py, ln] = key(
      [
        [0, -0.45, H, 0],
        [0.14, -0.42, H - 0.08, 0.12],
        [0.38, -0.36, H + 0.42, 0.1],
        [0.56, -0.16, h + 0.42, 0.95],
        [0.7, 0.14, h + 0.36, 0.8],
        [0.88, 0.46, H - 0.02, 0.25],
        [1, 0.55, H, 0],
      ],
      k,
    );
    this.begin(new V(0, py, pz), ln * 0.7);
    this.turn('spine_02', ln * 0.25);
    this.turn('neck_01', -ln * 0.3);
    this.turn('head', -ln * 0.35);
    const F = {
      l: [
        [0, -0.45, 0, 0],
        [0.12, -0.45, 0, 0.3],
        [0.26, -0.12, 0.5, 0.1],
        [0.44, -0.12, 0.5, 0.5],
        [0.6, 0.02, h + 0.2, 0.7],
        [0.74, 0.36, h - 0.35, 0.6],
        [0.9, 0.53, 0.03, 0.1],
        [1, 0.55, 0, 0],
      ],
      r: [
        [0, -0.45, 0, 0],
        [0.24, -0.45, 0, 0.5],
        [0.42, -0.12, 0.92, 0.2],
        [0.56, -0.14, 0.95, 0.8],
        [0.71, 0.0, h + 0.22, 1],
        [0.84, 0.34, h - 0.45, 0.7],
        [0.95, 0.54, 0.04, 0.2],
        [1, 0.55, 0, 0],
      ],
    };
    for (const [s, sg] of [
      ['l', 1],
      ['r', -1],
    ]) {
      const [z, y, p] = key(F[s], k);
      this.leg(s, new V(sg * 0.13, fy + y, z), p, new V(sg * 0.35, 0.1, 1));
      const sh = this.worldP('upperarm_' + s),
        w = ss(0.03, 0.13, k) * (1 - ss(s === 'l' ? 0.7 : 0.8, 0.92, k)),
        free = sh.clone().add(new V(sg * 0.13, -0.44, 0.12)),
        bar = new V(sg * 0.24, h + 0.05, -0.02);
      this.arm(
        s,
        free.lerp(bar, w),
        new V(sg * 0.6, -0.5, -0.6),
        new V(0, -1 + 1.15 * w, 0.2 + w).normalize(),
        new V(-sg * (1 - w), -w, 0),
        0.3 + 0.6 * w,
      );
    }
  }
  /* ngồi ghế: k 0 đứng trước ghế .. 1 đã ngồi */
  sit(k, t = 0, gy = 0, ex = {}) {
    const R = this.rest,
      e = k * k * (3 - 2 * k),
      lk = ex.look || 0,
      mx = (a, b) => a + (b - a) * e,
      br = Math.sin(t * 1.5) * 0.004;
    this.begin(
      new V(0, mx(R.pelvis.y + 0.002, 0.575 - gy) + br, mx(0.42, 0.0)),
      mx(0.02, -0.1) + 0.62 * Math.sin(Math.PI * e),
    );
    this.turn('spine_02', mx(0, 0.1) + 0.1 * Math.sin(Math.PI * e));
    this.turn('spine_03', mx(0, 0.08), lk * 0.2);
    this.turn('neck_01', -0.03 - 0.2 * Math.sin(Math.PI * e), lk * 0.34);
    this.turn('head', 0.02 - 0.1 * Math.sin(Math.PI * e) + (ex.nod || 0) * 0.3, lk * 0.46);
    for (const [s, sg] of [
      ['l', 1],
      ['r', -1],
    ]) {
      this.leg(s, new V(sg * (0.12 + 0.02 * e), R.foot_l.y + 0.022, 0.42), 0, new V(sg * 0.12 * e, 0.2 * e, 1));
      const sh = this.worldP('upperarm_' + s),
        kn = this.worldP('thigh_' + s)
          .clone()
          .add(new V(0, 0, 0)),
        down = sh.clone().add(new V(sg * 0.09, -0.5, 0.05)),
        lap = this.worldP('calf_' + s)
          .clone()
          .add(new V(-sg * 0.01, 0.085, -0.1));
      this.arm(
        s,
        down.lerp(lap, e),
        new V(sg * (0.3 + 0.5 * e), -0.2, -1),
        new V(-sg * 0.12 * e, mx(-1, -0.15), mx(0.1, 1)).normalize(),
        new V(-sg * (1 - e), -e, 0),
        0.3,
      );
    }
  }
  /* cycling: bike supplies contact points; crank angle a */
  ride(bike, a, stop = 0) {
    const R = this.rest,
      G = bike.G,
      L = G.lean ?? 1,
      Kz = G.k || 1;
    const sway = Math.sin(a);
    this.begin(
      new V(sway * 0.008 * (1 - stop) + 0.02 * stop, G.hipY + 0.012 * Kz - 0.075 * stop, G.hipZ + 0.17 * stop),
      0.62 * L - 0.2 * stop * L,
    );
    this.turn('spine_01', 0.16 * L, 0, sway * 0.015);
    this.turn('spine_02', 0.12 * L);
    this.turn('spine_03', 0.1 * L, 0, -sway * 0.012);
    this.turn('neck_01', -0.42 * L);
    this.turn('head', -0.36 * L);
    for (const [s, off, sg] of [
      ['l', 0, 1],
      ['r', Math.PI, -1],
    ]) {
      const q = a + off,
        pedal = new V(sg * 0.125 * Kz, G.bbY - G.crank * Math.cos(q), -G.crank * Math.sin(q));
      const pitch = 0.28 + 0.18 * Math.sin(q - 0.2);
      const ankle = pedal.clone().add(new V(0, (0.022 + 0.082 * Math.cos(pitch)) * Kz, -0.11 * Math.cos(pitch) * Kz));
      let p2 = pitch;
      if (sg > 0 && stop > 0) {
        ankle.lerp(new V(0.27, R.foot_l.y + 0.022, 0.07), stop);
        p2 = pitch * (1 - stop);
      }
      this.leg(s, ankle, p2, new V(sg * (0.02 + 0.25 * stop), 0.1, 1));
      const grip = new V(sg * G.barX, G.barY, G.barZ);
      if (G.flat) {
        const e = G.sweep || 0;
        this.arm(
          s,
          grip.clone().add(new V(sg * (0.0 + 0.05 * e), 0.036, -0.078 + 0.02 * e)),
          new V(sg * 0.75, -0.55, -0.7),
          new V(-sg * (0.1 + 0.45 * e), -0.22, 1).normalize(),
          new V(0, -1, -0.2),
          0.95,
        );
      } else {
        const wrist = grip.clone().add(new V(sg * 0.012, 0.034, -0.07));
        this.arm(s, wrist, new V(sg * 0.5, -0.25, -1), new V(-sg * 0.05, -0.28, 1), new V(-sg * 0.75, -0.65, 0), 0.8);
      }
    }
  }
}

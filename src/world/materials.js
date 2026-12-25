import * as T from 'three';
import * as X from './tex.js';
import { M } from '../maps/index.js';
import PHOTO from '../../assets/photo.json';
import { NU, tick, U, std } from './core.js';
import { loadImg } from '../character/assets.js';

export let mat = {};
export function patch(m, vert, frag, fragHead = '', vertHead = '') {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, NU, { uT: U.t, uCam: U.cam, uSunV: U.sunV, uMask: U.mask, uPl: U.pl });
    s.vertexShader =
      'const vec2 WD=vec2(.82,.57);uniform vec2 uPl;uniform float uT;\nfloat gust(){return .55+.28*sin(uT*.29)+.17*sin(uT*.73+1.3);}\nuniform vec3 uCam;uniform sampler2D uMask;varying vec3 vW;\n' +
      vertHead +
      '\n' +
      s.vertexShader;
    s.fragmentShader =
      'uniform vec3 uSunV;uniform sampler2D uMask;varying vec3 vW;\n' + fragHead + '\n' + s.fragmentShader;
    vert && vert(s);
    frag && frag(s);
  };
  m.customProgramCacheKey = () => vertHead + fragHead + String(vert) + String(frag);
  return m;
}

export const WP = '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;';
const NOI =
  'float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}\n';
export const MC = M.mask.c;
export const MS = M.mask.s;

// tâm & cạnh của mặt nạ
const MUV = `((vW.xz-vec2(${MC[0]}.,${MC[1]}.))/${MS}.+.5)`;
export function foliage(map, o = {}) {
  const m = std({
    map,
    alphaTest: o.at ?? 0.42,
    side: T.DoubleSide,
    vertexColors: true,
    roughness: 0.72,
    color: o.c ?? 0xffffff,
    envMapIntensity: 0.5,
  });
  return patch(
    m,
    (s) => {
      s.vertexShader = s.vertexShader
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
  vec4 o0=instanceMatrix*vec4(0.,0.,0.,1.);float ph=o0.x*.31+o0.z*.23,ky=max(position.y-${(o.y0 ?? 2).toFixed(1)},0.)*.012*${(o.w ?? 1).toFixed(2)};vec2 wl=normalize((vec4(WD.x,0.,WD.y,0.)*instanceMatrix).xz);float gw=gust();transformed.xz+=wl*ky*gw*(2.2+2.*sin(uT*1.15-dot(o0.xz,WD)*.12)+1.*sin(uT*2.6+ph));transformed.x+=sin(uT*5.2+position.x*3.+position.z*2.+ph)*.026*gw;transformed.y+=cos(uT*4.7+position.x*2.+position.z*3.+ph)*.02*gw;`,
        )
        .replace(
          '#include <project_vertex>',
          '#include <project_vertex>\nvW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;',
        );
    },
    (s) => {
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <normal_fragment_begin>',
          '#include <normal_fragment_begin>\nnormal=normalize(vNormal);nonPerturbedNormal=normal;',
        )
        .replace(
          '#include <opaque_fragment>',
          `float bl=pow(max(dot(-normalize(vViewPosition),uSunV),0.),2.5);outgoingLight+=(1.-.97*uNt)*diffuseColor.rgb*vec3(1.25,1.2,.45)*(.22+.75*bl)*vColor.g;\n#include <opaque_fragment>`,
        );
    },
  );
}

function groundMat(g, s) {
  const m = std({ ...g, color: 0xffffff });
  return patch(
    m,
    (v) => {
      v.vertexShader = v.vertexShader.replace('#include <project_vertex>', WP);
    },
    (f) => {
      f.uniforms.uSoil = { value: s.map };
      f.fragmentShader = f.fragmentShader.replace(
        '#include <map_fragment>',
        `vec4 g1=texture2D(map,vMapUv),g2=texture2D(map,vMapUv*.31+.3),so=texture2D(uSoil,vMapUv*1.7);vec4 mk=texture2D(uMask,${MUV});
   float n1=nn(vW.xz*.09),n2=nn(vW.xz*.6),n3=nn(vW.xz*2.7);float sl=smoothstep(.45,.75,mk.g*.75+n2*.3+n1*.28+n3*.12-.12);vec3 gc=mix(g1.rgb,g2.rgb,.45)*mix(vec3(.82,.95,.8),vec3(1.28,1.16,.82),n1)*(.8+.4*n2);
   diffuseColor.rgb*=mix(gc,so.rgb,sl)*mix(1.,.62,mk.g);`,
      );
    },
    'uniform sampler2D uSoil;' + NOI,
  );
}

const weather = (m) =>
  patch(
    m,
    (v) => {
      v.vertexShader = v.vertexShader.replace('#include <project_vertex>', WP);
    },
    (f) => {
      f.fragmentShader = f.fragmentShader
        .replace(
          '#include <map_fragment>',
          '#include <map_fragment>\nfloat w1=nn(vW.xz*.13),w2=nn(vW.xz*.9),w3=nn(vW.xz*4.);diffuseColor.rgb*=.74+.3*w1+.16*w2+.08*w3;',
        )
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor*=.86+.2*w2;');
    },
    NOI,
  );
export async function materials() {
  await tick('Nhựa đường và đá lát');
  const as = X.asphalt(),
    pv = X.paver(),
    lt = X.paver([0.8, 0.78, 0.73], 3, 6),
    co = X.stucco();
  mat.asphalt = weather(std({ ...as }));
  mat.paver = weather(std({ ...pv }));
  mat.light = weather(std({ ...lt }));
  mat.pink = weather(std({ ...X.paver([0.66, 0.44, 0.4], 6, 6, 256) }));
  mat.curb = std({ ...co, color: 0xc9c5bb });
  mat.city = weather(std({ ...co, color: 0x8d8a80 }));
  mat.asphalt.normalScale.set(0.9, 0.9);
  await tick('Cỏ và đất');
  const gr = X.grassTex(),
    so = X.soilTex();
  gr.map = await loadImg(PHOTO.grass, true, true);
  gr.normalMap = await loadImg(PHOTO.grassN, false, true);
  mat.ground = groundMat(gr, so);
  mat.sand = std({ ...so, color: 0xffd9a0 });
  mat.bark = std({ ...X.barkTex(), color: 0xffffff });
  mat.props = std({ vertexColors: true, roughness: 0.5 });
  mat.plaster = std({ ...co, vertexColors: true });
  mat.white = std({ color: 0xf0efe9, roughness: 0.7 });
  mat.water2 = new T.MeshPhysicalMaterial({ color: 0x0c3a22, roughness: 0.06, normalMap: null });
  await tick('Mặt tiền nhà');
  for (const [i, k] of ['apt', 'glass', 'office', 'school', 'tube'].entries()) {
    mat[k] = patch(
      std({ ...X.facade(k, 21 + i), side: T.DoubleSide, vertexColors: true }),
      null,
      (f) => {
        f.fragmentShader = f.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>\nif(uNt>.01){float gl=1.-smoothstep(.16,.32,texture2D(roughnessMap,vRoughnessMapUv).g);vec2 ce=floor(vMapUv*4.)+floor(vColor.rg*60.+.5);float hs=hh(ce*.173+.31);totalEmissiveRadiance+=smoothstep(.3,1.,uNt)*gl*step(${k === 'glass' ? '.66' : '.5'},hs)*mix(vec3(1.,.70,.36),vec3(.80,.90,1.),step(.82,hh(ce*.29+4.7)))*(.25+.75*hh(ce*.41+1.9))*.95;}`,
        );
      },
      NOI,
    );
    mat[k].envMapIntensity = k === 'glass' ? 1.7 : 1.1;
  }
  mat.shop = patch(
    std({ map: X.shopTex(), roughness: 0.4, side: T.DoubleSide, vertexColors: true }),
    null,
    (f) => {
      f.fragmentShader = f.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=uNt*diffuseColor.rgb*.85;',
      );
    },
    '/*shop*/',
  );
}

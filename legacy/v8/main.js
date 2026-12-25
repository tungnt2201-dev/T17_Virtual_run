import * as T from 'three';
import {Water} from 'three/examples/jsm/objects/Water.js';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js';
import * as M from './map.js';
import * as X from './tex.js';
import * as G from './geo.js';
import {stand,wave,People,gait,cycle,sit,scoot,tai} from './people.js';
import * as K from './things.js';
import {Athlete,THREE_NU} from './athlete.js';
import {makeBike} from './bike.js';
import {Edge} from './edge.js';
import {build,fix,rand,TABS,PRE,DEF} from './wear.js';
import {RUNS,WALKS} from './gait7.js';
import C_cyc from './ch_cyc.json';
import C_rm from './ch_rm.json';
import C_rf from './ch_rf.json';
import C_cm from './ch_cm.json';
import C_cf from './ch_cf.json';
import C_om from './ch_om.json';
import C_of from './ch_of.json';
import C_km from './ch_km.json';
import C_kf from './ch_kf.json';
import PHOTO from './photo.json';
import {Sound} from './sound.js';
const $=i=>document.getElementById(i),{rnd,seed}=X,PI=Math.PI;
const touch=matchMedia('(pointer:coarse)').matches, q=new URLSearchParams(location.hash.slice(1));
let store=null;try{store=localStorage.getItem('cvq')}catch{}
const QN=['Nhẹ','Vừa','Cao'];let quality=+(q.get('q')??store??(touch?1:2));
const Q=[{sh:1024,gr:6000,refl:256,post:0,px:1,R:15,far:28},{sh:2048,gr:15000,refl:512,post:1,px:1.5,R:17,far:34},{sh:4096,gr:85000,refl:1024,post:1,px:2,R:28,far:60}][quality];
const CHR={cyc:C_cyc,rm:C_rm,rf:C_rf,cm:C_cm,cf:C_cf,om:C_om,of:C_of,km:C_km,kf:C_kf},CT={},PT={};
const loadImg=async(b,srgb=true,rep=false)=>{const im=new Image();im.src='data:image/webp;base64,'+b;await im.decode();const t=new T.Texture(im);if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=quality?8:2;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;t.needsUpdate=true;return t};
// ánh sáng ban đêm: đèn đường vẽ sẵn thành bản đồ sáng, đèn xe của người chơi tính trực tiếp
const NU={uLamp:{value:null},uNt:{value:0},uHP:{value:new T.Vector3()},uHD:{value:new T.Vector3(0,0,1)},uHB:{value:0}};Object.assign(THREE_NU,NU);
T.ShaderChunk.lights_physical_pars_fragment+='\nuniform sampler2D uLamp;uniform float uNt,uHB;uniform vec3 uHP,uHD;\n';
T.ShaderChunk.lights_fragment_end+=`
if(uNt>.001){vec3 nwP=cameraPosition+(-vViewPosition)*mat3(viewMatrix),nwN=geometryNormal*mat3(viewMatrix);
 vec3 nL=texture2D(uLamp,(nwP.xz-vec2(10.,15.))/460.+.5).rgb*uNt*(.38+.62*clamp(nwN.y,0.,1.))*smoothstep(9.,3.2,nwP.y)*6.5;
 vec3 hv=nwP-uHP;float hd=length(hv);hv/=max(hd,.01);nL+=vec3(1.,.96,.88)*uHB*(smoothstep(.80,.985,dot(hv,uHD))+.10*smoothstep(.2,.9,dot(hv,uHD)))*max(.18,dot(nwN,-hv)*1.6)/(1.+hd*hd*.03);
 reflectedLight.directDiffuse+=material.diffuseContribution*RECIPROCAL_PI*nL;}
`;
T.MeshStandardMaterial.prototype.onBeforeCompile=function(s){Object.assign(s.uniforms,NU)};
const tick=t=>{$('lt').textContent=t;return new Promise(r=>setTimeout(r,16))};
const U={pl:{value:new T.Vector2()},t:{value:0},cam:{value:new T.Vector3()},sunV:{value:new T.Vector3()},mask:{value:null}};
const TOD=[{n:'Sáng sớm',sun:[.74,.36,.38],hz:[.74,.73,.74],zn:[.13,.30,.63],col:0xffcf97,I:4.4,env:.9,exp:1.04},
 {n:'Ban trưa',sun:[.45,.82,.35],hz:[.56,.70,.85],zn:[.08,.24,.62],col:0xfff0dc,I:3.9,env:.85,exp:1},
 {n:'Hoàng hôn',sun:[-.78,.22,.36],hz:[.86,.58,.45],zn:[.13,.19,.44],col:0xff9a50,I:3.5,env:.7,exp:1.02,nt:.4},
 {n:'Buổi tối',sun:[-.42,.60,.40],hz:[.050,.046,.066],zn:[.005,.009,.028],col:0x9db8ff,I:.32,env:1.5,exp:1.25,nt:1}];
let tod=0;try{tod=+(localStorage.getItem('cvt')||0)%4}catch{}
const SUN=new T.Vector3(...TOD[tod].sun).normalize(),HAZE=new T.Color(...TOD[tod].hz),ZEN=new T.Vector3(...TOD[tod].zn);
const rd=new T.WebGLRenderer({antialias:!Q.post,powerPreference:'high-performance'});
rd.shadowMap.enabled=true;rd.shadowMap.type=T.PCFShadowMap;rd.shadowMap.autoUpdate=false;rd.toneMapping=T.ACESFilmicToneMapping;rd.toneMappingExposure=TOD[tod].exp;document.body.prepend(rd.domElement);
X.setAniso(Math.min(quality?16:4,rd.capabilities.getMaxAnisotropy()));
const scene=new T.Scene(),cam=new T.PerspectiveCamera(62,1,.12,1800);scene.fog=new T.FogExp2(HAZE.clone(),.00105);
const sun=new T.DirectionalLight(TOD[tod].col,TOD[tod].I);sun.castShadow=true;sun.shadow.mapSize.setScalar(Q.sh);{const s=sun.shadow.camera;s.left=s.bottom=-Q.far;s.right=s.top=Q.far;s.near=1;s.far=260;sun.shadow.bias=-.0004;sun.shadow.normalBias=.05;sun.shadow.radius=2.2}scene.add(sun,sun.target);
const std=o=>new T.MeshStandardMaterial(o);
const add=(g,m,cs=true,rs=true)=>{const x=new T.Mesh(g,m);x.castShadow=cs;x.receiveShadow=rs;scene.add(x);return x};
// ---- trời ----
function sky(){const W=quality?2048:1024,rt=new T.WebGLRenderTarget(W,W/2,{type:T.HalfFloatType,colorSpace:T.LinearSRGBColorSpace,generateMipmaps:false});
  const mat2=new T.ShaderMaterial({uniforms:{S:{value:SUN},Hz:{value:HAZE},Zn:{value:ZEN},Nt:{value:TOD[tod].nt===1?1:0}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',depthTest:false,toneMapped:false,fragmentShader:`varying vec2 v;uniform vec3 S,Hz,Zn;uniform float Nt;
  float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<7;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
  void main(){float th=(v.y-.5)*3.14159,ph=(v.x-.5)*6.28318;vec3 d=vec3(cos(th)*cos(ph),sin(th),cos(th)*sin(ph));float y=max(d.y,0.),s=max(dot(d,S),0.);
   vec3 c=mix(Hz*1.12,Zn,pow(smoothstep(0.,.75,y),.62));c+=vec3(1.,.72,.42)*(pow(s,6.)*.10+pow(s,64.)*.35)*(1.-Nt*.9);
   if(d.y>.015){vec2 p=d.xz/(d.y+.12)*1.15+7.;float w=fb(p*.9),k=fb(p+w*.9),l=fb(p+w*.9+S.xz*.16);float a=smoothstep(.53,.78,k)*smoothstep(.015,.2,d.y);vec3 cl=mix(vec3(.55,.62,.72),vec3(1.5,1.42,1.3),clamp(.55+(k-l)*4.5+.25*pow(s,3.),0.,1.));cl*=mix(1.,.045,Nt);c=mix(c,cl,a*.85);
     float ci=smoothstep(.5,.85,fb(p*vec2(.5,2.2)+20.));c=mix(c,vec3(1.1),ci*.14*(1.-Nt)*smoothstep(.1,.5,d.y));}
   c+=mix(vec3(1.,.86,.62)*smoothstep(.99955,.9998,s)*30.,vec3(.9,.95,1.)*(smoothstep(.99962,.99972,s)*2.6+pow(s,900.)*.12),Nt);if(d.y<0.)c=mix(Hz*1.05,vec3(.20,.21,.17)*(1.-.93*Nt),smoothstep(0.,-.12,d.y));gl_FragColor=vec4(c,1.);}`});
  const s=new T.Scene();s.add(new T.Mesh(new T.PlaneGeometry(2,2),mat2));const tm=rd.toneMapping;rd.toneMapping=T.NoToneMapping;rd.setRenderTarget(rt);rd.render(s,new T.Camera());rd.setRenderTarget(null);rd.toneMapping=tm;
  rt.texture.mapping=T.EquirectangularReflectionMapping;scene.background=rt.texture;const pm=new T.PMREMGenerator(rd);scene.environment=pm.fromEquirectangular(rt.texture).texture;scene.environmentIntensity=TOD[tod].env;envRT?.dispose();skyRT?.dispose();skyRT=rt;envRT=scene.environment;pm.dispose();mat2.dispose()}
let envRT,skyRT;
function setTod(i){tod=i;try{localStorage.setItem('cvt',i)}catch{}const t=TOD[i];SUN.set(...t.sun).normalize();HAZE.setRGB(...t.hz);ZEN.set(...t.zn);sun.color.set(t.col);sun.intensity=t.I;rd.toneMappingExposure=t.exp;scene.fog.color.copy(HAZE);NU.uNt.value=t.nt||0;setLights();sky();if(water)water.material.uniforms.uDk.value=t.nt===1?.06:1;if(water){water.material.uniforms.sunDirection.value.copy(SUN);water.material.uniforms.sunColor.value.set(t.col).multiplyScalar(t.nt===1?.12:1);water.material.uniforms.waterColor.value.set(t.nt===1?0x060d08:0x1d3a12)}rd.shadowMap.needsUpdate=true}
// ---- vật cản & vùng cứng ----
const {paths,roads,lake,park,plaza,fountain,east,forecourt,discs}=M;
const axN=(()=>{const d=[M.axisB[0]-M.axisA[0],M.axisB[1]-M.axisA[1]],L=Math.hypot(...d);return[d[0]/L,d[1]/L]})(),axis=M.smooth([M.axisA,M.axisB],false,1),AXW=8.5;
const inC=(x,z,o,k=0)=>Math.hypot(x-o.c[0],z-o.c[1])<o.r+k;
const bb=p=>[Math.min(...p.map(a=>a[0])),Math.min(...p.map(a=>a[1])),Math.max(...p.map(a=>a[0])),Math.max(...p.map(a=>a[1]))];
paths.forEach(p=>p.bb=bb(p.pts));roads.forEach(p=>p.bb=bb(p.pts));
const nearL=(x,z,p,k)=>x>p.bb[0]-k&&z>p.bb[1]-k&&x<p.bb[2]+k&&z<p.bb[3]+k&&G.dist(x,z,p.pts,p.closed)<k;
const onRoad=(x,z,k=0)=>roads.some(r=>nearL(x,z,r,r.w/2+k));
function hard(x,z,k=0,skip){for(const p of paths)if(p!==skip&&nearL(x,z,p,p.w/2+k))return true;return inC(x,z,plaza,k)||inC(x,z,east,k)||discs.some(d=>inC(x,z,d,k))||(skip!=='f'&&G.inside(x,z,forecourt))||(k>0&&G.dist(x,z,forecourt,true)<k&&skip!=='f')||(skip!=='a'&&G.dist(x,z,axis)<AXW/2+3+k)}
const lakeOut=M.offset(lake,3.4),solids=[],tcol=[];
// ---- vật liệu ----
let mat={};
function patch(m,vert,frag,fragHead='',vertHead=''){m.onBeforeCompile=s=>{Object.assign(s.uniforms,NU,{uT:U.t,uCam:U.cam,uSunV:U.sunV,uMask:U.mask,uPl:U.pl});s.vertexShader='const vec2 WD=vec2(.82,.57);uniform vec2 uPl;uniform float uT;\nfloat gust(){return .55+.28*sin(uT*.29)+.17*sin(uT*.73+1.3);}\nuniform vec3 uCam;uniform sampler2D uMask;varying vec3 vW;\n'+vertHead+'\n'+s.vertexShader;s.fragmentShader='uniform vec3 uSunV;uniform sampler2D uMask;varying vec3 vW;\n'+fragHead+'\n'+s.fragmentShader;vert&&vert(s);frag&&frag(s)};m.customProgramCacheKey=()=>vertHead+fragHead+String(vert)+String(frag);return m}
const WP='#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;';
const NOI='float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}\n';
const MC=[10,15],MS=460; // tâm & cạnh của mặt nạ
const MUV=`((vW.xz-vec2(${MC[0]}.,${MC[1]}.))/${MS}.+.5)`;
function foliage(map,o={}){const m=std({map,alphaTest:o.at??.42,side:T.DoubleSide,vertexColors:true,roughness:.72,color:o.c??0xffffff,envMapIntensity:.5});
  return patch(m,s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  vec4 o0=instanceMatrix*vec4(0.,0.,0.,1.);float ph=o0.x*.31+o0.z*.23,ky=max(position.y-${(o.y0??2).toFixed(1)},0.)*.012*${(o.w??1).toFixed(2)};vec2 wl=normalize((vec4(WD.x,0.,WD.y,0.)*instanceMatrix).xz);float gw=gust();transformed.xz+=wl*ky*gw*(2.2+2.*sin(uT*1.15-dot(o0.xz,WD)*.12)+1.*sin(uT*2.6+ph));transformed.x+=sin(uT*5.2+position.x*3.+position.z*2.+ph)*.026*gw;transformed.y+=cos(uT*4.7+position.x*2.+position.z*3.+ph)*.02*gw;`).replace('#include <project_vertex>','#include <project_vertex>\nvW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;')},
  s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);nonPerturbedNormal=normal;').replace('#include <opaque_fragment>',`float bl=pow(max(dot(-normalize(vViewPosition),uSunV),0.),2.5);outgoingLight+=(1.-.97*uNt)*diffuseColor.rgb*vec3(1.25,1.2,.45)*(.22+.75*bl)*vColor.g;\n#include <opaque_fragment>`)})}
function groundMat(g,s){const m=std({...g,color:0xffffff});return patch(m,v=>{v.vertexShader=v.vertexShader.replace('#include <project_vertex>',WP)},f=>{f.uniforms.uSoil={value:s.map};f.fragmentShader=f.fragmentShader.replace('#include <map_fragment>',`vec4 g1=texture2D(map,vMapUv),g2=texture2D(map,vMapUv*.31+.3),so=texture2D(uSoil,vMapUv*1.7);vec4 mk=texture2D(uMask,${MUV});
   float n1=nn(vW.xz*.09),n2=nn(vW.xz*.6),n3=nn(vW.xz*2.7);float sl=smoothstep(.45,.75,mk.g*.75+n2*.3+n1*.28+n3*.12-.12);vec3 gc=mix(g1.rgb,g2.rgb,.45)*mix(vec3(.82,.95,.8),vec3(1.28,1.16,.82),n1)*(.8+.4*n2);
   diffuseColor.rgb*=mix(gc,so.rgb,sl)*mix(1.,.62,mk.g);`)},'uniform sampler2D uSoil;'+NOI)}
const weather=m=>patch(m,v=>{v.vertexShader=v.vertexShader.replace('#include <project_vertex>',WP)},f=>{f.fragmentShader=f.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nfloat w1=nn(vW.xz*.13),w2=nn(vW.xz*.9),w3=nn(vW.xz*4.);diffuseColor.rgb*=.74+.3*w1+.16*w2+.08*w3;').replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor*=.86+.2*w2;')},NOI);
async function materials(){
  await tick('Nhựa đường và đá lát');const as=X.asphalt(),pv=X.paver(),lt=X.paver([.80,.78,.73],3,6),co=X.stucco();
  mat.asphalt=weather(std({...as}));mat.paver=weather(std({...pv}));mat.light=weather(std({...lt}));mat.pink=weather(std({...X.paver([.66,.44,.40],6,6,256)}));mat.curb=std({...co,color:0xc9c5bb});mat.city=weather(std({...co,color:0x8d8a80}));
  mat.asphalt.normalScale.set(.9,.9);
  await tick('Cỏ và đất');const gr=X.grassTex(),so=X.soilTex();gr.map=await loadImg(PHOTO.grass,true,true);gr.normalMap=await loadImg(PHOTO.grassN,false,true);mat.ground=groundMat(gr,so);mat.sand=std({...so,color:0xffd9a0});mat.bark=std({...X.barkTex(),color:0xffffff});
  mat.props=std({vertexColors:true,roughness:.5});mat.plaster=std({...co,vertexColors:true});mat.white=std({color:0xf0efe9,roughness:.7});mat.water2=new T.MeshPhysicalMaterial({color:0x0c3a22,roughness:.06,normalMap:null});
  await tick('Mặt tiền nhà');for(const[i,k]of['apt','glass','office','school','tube'].entries()){mat[k]=patch(std({...X.facade(k,21+i),side:T.DoubleSide,vertexColors:true}),null,f=>{f.fragmentShader=f.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\nif(uNt>.01){float gl=1.-smoothstep(.16,.32,texture2D(roughnessMap,vRoughnessMapUv).g);vec2 ce=floor(vMapUv*4.)+floor(vColor.rg*60.+.5);float hs=hh(ce*.173+.31);totalEmissiveRadiance+=smoothstep(.3,1.,uNt)*gl*step(${k==='glass'?'.66':'.5'},hs)*mix(vec3(1.,.70,.36),vec3(.80,.90,1.),step(.82,hh(ce*.29+4.7)))*(.25+.75*hh(ce*.41+1.9))*.95;}`)},NOI);mat[k].envMapIntensity=k==='glass'?1.7:1.1}mat.shop=patch(std({map:X.shopTex(),roughness:.4,side:T.DoubleSide,vertexColors:true}),null,f=>{f.fragmentShader=f.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=uNt*diffuseColor.rgb*.85;')},'/*shop*/')}
// ---- mặt đất ----
const holeGeo=(outer,holes,y,sc)=>{const s=new T.Shape(outer.map(p=>new T.Vector2(p[0],-p[1])));holes.forEach(h=>s.holes.push(new T.Path(h.map(p=>new T.Vector2(p[0],-p[1])))));const g=new T.ShapeGeometry(s);g.rotateX(-PI/2);g.translate(0,y,0);G.wuv(g,sc);return g};
const disc=(o,y,sc,n=64)=>G.area(Array.from({length:n},(_,i)=>[o.c[0]+Math.cos(i/n*6.2832)*o.r,o.c[1]+Math.sin(i/n*6.2832)*o.r]),y,sc);
const circ=(c,r,n=80)=>Array.from({length:n},(_,i)=>[c[0]+Math.cos(i/n*6.2832)*r,c[1]+Math.sin(i/n*6.2832)*r]);
function runs(pts,ok){const o=[];let c=[];for(const p of pts){if(ok(p[0],p[1]))c.push(p);else{if(c.length>2)o.push(c);c=[]}}if(c.length>2)o.push(c);return o}
function ground(){
  const big=[[-1500,-1500],[1500,-1500],[1500,1500],[-1500,1500]];add(holeGeo(big,[park],-.03,6),mat.city,false);add(holeGeo(park,[lake],0,3.2),mat.ground,false);
  const tk=[],as=[],pv=[],lt=[],pk=[],cu=[];
  paths.forEach((p,i)=>{const a=p.kind==='asphalt';(p.ring?tk:a?as:pv).push(G.paint(G.ribbon(p.pts,p.w,p.ring?.066:p.link?.105:a?.045:.03,p.closed,a?3:2.4)));
    for(const s of[-1,1]){const c=G.curb(p.pts,p.closed,s*(p.w/2+.08),.16,.13,(x,z)=>hard(x,z,.45,p)||!G.inside(x,z,park)||G.inside(x,z,lakeOut)||(p.link&&nearL(x,z,paths[0],3)));c&&cu.push(G.paint(c))}});
  as.push(G.area(forecourt,.05,3));{const c=G.curb(forecourt,true,0,.18,.13,(x,z)=>hard(x,z,.6,'f')||!G.inside(x,z,park)||onRoad(x,z,4));c&&cu.push(G.paint(c))}
  as.push(G.paint(G.ribbon(axis,AXW,.052,false,3)));
  for(const s of[-1,1]){lt.push(G.paint(G.ribbon(axis.slice(6),3,.1,false,1.8,s*(AXW/2+1.5))));for(const k of[0,3]){const c=G.curb(axis.slice(6),false,s*(AXW/2+k),.16,.14,(x,z)=>inC(x,z,plaza,.2)||nearL(x,z,paths[0],2.7));c&&cu.push(G.paint(c))}}
  as.push(disc(east,.048,3));{const c=G.curb(circ(east.c,east.r+.08),true,0,.16,.13,(x,z)=>paths.some(p=>nearL(x,z,p,p.w/2+.45)));c&&cu.push(G.paint(c))}
  for(const d of discs){(d.k==='pink'?pk:lt).push(disc(d,.056,d.k==='pink'?2:1.8));const c=G.curb(circ(d.c,d.r+.08),true,0,.16,.13,(x,z)=>paths.some(p=>nearL(x,z,p,p.w/2+.45)));c&&cu.push(G.paint(c))}
  // lối dạo đá quanh hồ
  const N=G.norms(lake,true)[0],sg=G.inside(lake[0][0]+N[0],lake[0][1]+N[1],lake)?-1:1;
  lt.push(G.paint(G.ribbon(lake,3.4,.11,true,1.8,sg*1.7)));cu.push(G.paint(G.curb(lake,true,sg*3.45,.14,.14,(x,z)=>paths.some((p,i)=>i&&nearL(x,z,p,p.w/2+.05)))),G.paint(G.curb(lake,true,sg*.12,.42,.34)));
  const w=[],n=lake.length;for(let i=0;i<n;i++){const a=lake[i],b=lake[(i+1)%n];w.push(a[0],-1.6,a[1],b[0],-1.6,b[1],b[0],.2,b[1],a[0],-1.6,a[1],b[0],.2,b[1],a[0],.2,a[1])}const wg=new T.BufferGeometry();wg.setAttribute('position',new T.Float32BufferAttribute(w,3));wg.computeVertexNormals();const wm=add(G.paint(wg),std({color:0x8c897c,roughness:.9,side:T.DoubleSide}),false);
  // lan can hồ
  const rail=std({color:0xe9ebe6,roughness:.35,metalness:.25}),rp=lake.map((p,i)=>{const e=G.norms(lake,true)[0];return p}),off=G.norms(lake,true).map((k,i)=>[lake[i][0]+k[0]*sg*.14,lake[i][1]+k[1]*sg*.14]);
  add(G.merge([.62,.98].map(y=>G.paint(G.curve(off.filter((_,i)=>i%2===0).map(p=>[p[0],y,p[1]]),y>.9?.034:.02,700,6,true)))),rail);
  const post=G.loft([[.3,.05,.05],[.36,.036,.036],[.96,.032,.032],[1.0,.05,.05],[1.06,.045,.045],[1.09,.01,.01]],8),pi=new T.InstancedMesh(post,rail,Math.floor(off.length/2)),o=new T.Object3D();for(let i=0;i<pi.count;i++){const p=off[i*2];o.position.set(p[0],0,p[1]);o.updateMatrix();pi.setMatrixAt(i,o.matrix)}pi.castShadow=true;scene.add(pi);
  // đường phố
  const ln=[];roads.forEach((r,ri)=>{as.push(G.paint(G.ribbon(r.pts,r.w,.01+ri*.003,false,3)));const N=G.norms(r.pts,false);
    for(let i=2;i+2<r.pts.length;i+=5){if(roads.some((s,k)=>k!==ri&&nearL(r.pts[i][0],r.pts[i][1],s,s.w/2+2)))continue;ln.push(G.paint(G.ribbon(r.pts.slice(i,i+3),.14,.04,false,1)))}
    for(const s of[-1,1]){const e=r.pts.map((p,i)=>[p[0]+N[i][0]*s*(r.w/2+1.9),p[1]+N[i][1]*s*(r.w/2+1.9)]);for(const c of runs(e,(x,z)=>!roads.some((k,j)=>j!==ri&&nearL(x,z,k,k.w/2+2.1))&&!hard(x,z,1.2))){pv.push(G.paint(G.ribbon(c,3.6,.12,false,2.4)));const a=G.curb(c,false,-s*1.85*1,.2,.15),b=G.curb(c,false,s*1.85,.14,.13);a&&cu.push(G.paint(a),G.paint(b))}
      ln.push(...runs(r.pts.map((p,i)=>[p[0]+N[i][0]*s*(r.w/2-.35),p[1]+N[i][1]*s*(r.w/2-.35)]),(x,z)=>!roads.some((k,j)=>j!==ri&&nearL(x,z,k,k.w/2+1))).map(c=>G.paint(G.ribbon(c,.12,.04,false,1))))}});
  // vạch qua đường trước cổng
  {const p=M.m(738,291),a=.212;for(let i=0;i<11;i++){const g=new T.PlaneGeometry(.5,3.6);g.rotateX(-PI/2);G.at(g,0,.046,0,PI/2-a);const d=(i-5)*1.1;g.translate(p[0]-Math.sin(a)*d+3,0,p[1]+Math.cos(a)*d);ln.push(G.paint(g))}}
  /*as*/add(G.merge(as),mat.asphalt,false);add(G.merge(pv),mat.paver,false);add(G.merge(lt),mat.light,false);add(G.merge(pk),mat.pink,false);{const m=mat.asphalt.clone();m.onBeforeCompile=mat.asphalt.onBeforeCompile;m.customProgramCacheKey=mat.asphalt.customProgramCacheKey;m.color.setRGB(1.75,.80,.60);add(G.merge(tk),m,false);const L=M.ring.pts;for(const s of[-1,1])ln.push(G.paint(G.ribbon(L,.09,.074,true,1,s*1.6)));for(let i=0;i<L.length-3;i+=6)ln.push(G.paint(G.ribbon(L.slice(i,i+3),.07,.074,false,1)))}add(G.merge(cu),mat.curb,quality>1);add(G.merge(ln),std({color:0xdedcd2,roughness:.7,polygonOffset:true,polygonOffsetFactor:-2}),false);
  const pg=new T.CircleGeometry(plaza.r,96);pg.rotateX(-PI/2);const pm=add(pg,std({map:X.plazaTex(),roughness:.34,envMapIntensity:.8}),false);pm.position.set(plaza.c[0],.12,plaza.c[1]);pm.rotation.y=Math.atan2(-axN[0],-axN[1]);
  add(G.curb(circ(plaza.c,plaza.r+.1),true,0,.24,.13,(x,z)=>paths.some(p=>nearL(x,z,p,p.w/2+.05))||G.dist(x,z,axis)<AXW/2+3),mat.curb);
  // sân chơi cao su
  const blob=(pts,c,y)=>add(G.area(M.smooth(pts,true,.6),y,1),std({color:c,roughness:.95,normalMap:mat.asphalt.normalMap}),false),cc=kidC,sc=(k,dx=0,dz=0)=>M.playground.map(p=>[cc[0]+(p[0]-cc[0])*k+dx,cc[1]+(p[1]-cc[1])*k+dz]);
  blob(sc(1),0xe0a800,.03);blob(sc(.86,.6,-.5),0xd8489a,.036);blob(sc(.6,3,-3),0x1450c8,.042);blob(circ([cc[0]-6,cc[1]+9],3.4),0x1450c8,.048);blob(circ([cc[0]-6,cc[1]+9],2.3),0xe0a800,.054);blob(circ([cc[0]-6,cc[1]+9],1.2),0x5a1c8c,.06);
  add(G.at(K.slide(),cc[0]+4,.04,cc[1]-6,.7),mat.props);add(G.at(K.swing(),cc[0]-14,0,cc[1]+16,.9),mat.props);add(G.at(K.swing(),cc[0]+24,0,cc[1]+4,.2),mat.props);solids.push({c:[cc[0]+4,cc[1]-6],r:2.6});
  // vòng cát vàng
  const D=discs[1];add(G.merge([0,1].map(i=>G.paint(G.at(new T.TorusGeometry(6.5-i*2.6,.55,10,60),D.c[0],.12,D.c[1],0,PI/2),i?0xe88a12:0xf2b51d))),mat.props);add(disc({c:D.c,r:3.6},.075,2),mat.sand,false);
  // mặt nạ cỏ
  const Z=1840,[c,g]=X.cv(Z,Z),f=Z/MS,px=p=>[(p[0]-MC[0])*f+Z/2,(p[1]-MC[1])*f+Z/2],pl=(p,cl)=>{g.beginPath();p.forEach((a,i)=>i?g.lineTo(...px(a)):g.moveTo(...px(a)));cl&&g.closePath()};
  g.fillStyle='#000';g.fillRect(0,0,Z,Z);g.fillStyle='#f00';pl(park,1);g.fill();g.fillStyle=g.strokeStyle='#000';g.lineJoin='round';pl(lakeOut,1);g.fill();pl(forecourt,1);g.fill();pl(M.smooth(sc(1.05),true,.6),1);g.fill();g.beginPath();g.arc(...px([cc[0]-6,cc[1]+9]),3.7*f,0,7);g.fill();g.lineWidth=(AXW+6.6)*f;pl(axis);g.stroke();
  for(const p of paths){g.lineWidth=(p.w+.5)*f;pl(p.pts,p.closed);g.stroke()}for(const d of[plaza,east,...discs]){g.beginPath();g.arc(...px(d.c),(d.r+.4)*f,0,7);g.fill()}
  roads.forEach(r=>{g.lineWidth=(r.w+7.8)*f;pl(r.pts);g.stroke()});
  return{c,g,px,f}}
// ---- cây cối ----
const FN=[];
function makeFence(){const L=M.fence,g=[],bar=(x,h)=>g.push(G.paint(new T.BoxGeometry(.018,h,.018).translate(x,.32+h/2,0),0x1f3d31),G.paint(new T.ConeGeometry(.022,.09,4).translate(x,.36+h,0),0x1f3d31));for(let i=0;i<7;i++)bar(-.43+i*.143,1.08+.07*Math.sin((i+.5)/7*PI));
  for(const y of[.46,1.28])g.push(G.paint(new T.BoxGeometry(1.03,.035,.03).translate(0,y,0),0x1f3d31));g.push(G.paint(new T.BoxGeometry(1.06,.34,.16).translate(0,.15,0),0xb9b2a2));
  const pn=[],ps=[];for(let i=0;i<L.length;i++){const a=L[i],b=L[(i+1)%L.length],x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;if(paths.some(p=>nearL(x,z,p,p.w/2+.9))||onRoad(x,z,.5)||G.dist(x,z,forecourt,true)<.8||G.inside(x,z,forecourt)||M.lots.some(l=>G.inside(x,z,l))||solids.some(s=>s.p&&G.inside(x,z,s.p)))continue;const r=-Math.atan2(b[1]-a[1],b[0]-a[0]);pn.push([x,z,r,0]);FN.push({x,z,nx:-Math.sin(-r),nz:Math.cos(-r)});for(const k of[-.33,0,.33])obst(x+Math.cos(r)*k,z-Math.sin(r)*k,.13,1.55);if(i%5===0)ps.push([x,z,r,0])}
  inst(G.merge(g),mat.props,pn).castShadow=quality>1;inst(G.merge([G.paint(new T.BoxGeometry(.3,1.62,.3).translate(0,.8,0),0xc2ab84),G.paint(new T.BoxGeometry(.38,.09,.38).translate(0,1.64,0),0xe2d8c2)]),mat.props,ps)}
const trees=[],LOD=[],small=[];let wf=0;
function vegetation(mk){
  seed(77);const lawnSide=(x,z)=>{const d=G.dist(x,z,axis);return d<24},ok=(x,z)=>G.inside(x,z,park)&&G.dist(x,z,park,true)>1.6&&!hard(x,z,1.5)&&!G.inside(x,z,lakeOut)&&!inC(x,z,plaza,7);
  const grid=new Map(),key=(x,z)=>Math.floor(x/7)+','+Math.floor(z/7),clear=(x,z,r)=>{for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const t of grid.get(key(x+i*7,z+j*7))||[])if(Math.hypot(t.x-x,t.z-z)<r)return false;return true},put=(x,z,v,s)=>{const t={x,z,v,s:s*(.85+rnd()*.35),r:rnd()*6.28};trees.push(t);const k=key(x,z);(grid.get(k)||grid.set(k,[]).get(k)).push(t);tcol.push([x,z])};
  // cọ dọc trục chính
  for(const s of[-1,1])for(let i=12;i<axis.length-4;i+=7){const p=axis[i],x=p[0]-axN[1]*s*(AXW/2+3.9),z=p[1]+axN[0]*s*(AXW/2+3.9);if(!paths.some(w=>nearL(x,z,w,w.w/2+.6)))put(x,z,4,1)}
  for(let i=0;i<9;i++){const a=i/9*6.28+.4,p=[plaza.c[0]+Math.cos(a)*(plaza.r+4.2),plaza.c[1]+Math.sin(a)*(plaza.r+4.2)];if(!G.inside(p[0],p[1],lakeOut)&&!hard(p[0],p[1],1))put(p[0],p[1],4,.9)}
  const b=bb(park);for(let i=0;i<14000&&trees.length<560;i++){const x=b[0]+rnd()*(b[2]-b[0]),z=b[1]+rnd()*(b[3]-b[1]);if(!ok(x,z))continue;const L=G.inside(x,z,M.lawn);if(L&&rnd()>.05||lawnSide(x,z)&&rnd()>.06)continue;if(G.inside(x,z,M.playground))continue;if(!clear(x,z,6.3))continue;const c=X.vn(x*.03+9,z*.03+9,64);put(x,z,c>.62?2:c>.42?0:rnd()>.5?1:3,1)}
  roads.slice(0,5).forEach(r=>{const N=G.norms(r.pts,false);for(const s of[-1,1])for(let i=3;i<r.pts.length;i+=5){const x=r.pts[i][0]+N[i][0]*s*(r.w/2+1),z=r.pts[i][1]+N[i][1]*s*(r.w/2+1);if(!onRoad(x,z,.6)&&!hard(x,z,2)&&clear(x,z,6)&&Math.hypot(x,z)<330)put(x,z,rnd()>.4?0:3,.85)}});
  for(const t of trees)if(t.v<4){const d=G.dist(t.x,t.z,lakeOut,true);if(d<7&&rnd()<.42)t.v=5;else if(d>12&&Math.hypot(t.x,t.z)<230&&rnd()<.035)t.v=6}
  const lf=[X.leafTex(98,150,50,20,3),X.leafTex(84,190,40,13,4),X.leafTex(108,130,60,25,5),X.leafTex(76,170,42,16,6)],mats=[foliage(lf[0]),foliage(lf[1]),foliage(lf[2]),foliage(lf[3]),foliage(X.frondTex(),{w:1.3,y0:3,at:.35}),foliage(willowTex(),{w:2.6,y0:1.2,at:.3,c:0xb9c2a4}),foliage(flameTex())];
  const V=[G.tree(11,{h:3.1,r:.21,lv:3,b0:5,k0:.86,spread:.72,jit:1.5,n:560,s:1.22}),G.tree(23,{h:3.7,r:.17,lv:3,b0:5,k0:.74,spread:.55,jit:1.4,n:520,s:1.15}),G.tree(37,{h:3.4,r:.3,lv:3,b0:6,k0:1.02,spread:.86,jit:1.7,n:680,s:1.35}),G.tree(52,{h:2.7,r:.14,lv:3,b0:4,k0:.8,spread:.66,jit:1.3,n:440,s:1.1}),G.palm(9,4.6),G.willow(71),G.tree(88,{h:2.9,r:.2,lv:3,b0:5,k0:1.05,spread:.98,jit:1.5,n:520,s:1.2})];
  V.forEach((v,i)=>{const T0=trees.filter(t=>t.v===i),n=T0.length;const mkI=(g,m,cs=true)=>{const x=new T.InstancedMesh(g,m,n);x.castShadow=cs;x.receiveShadow=true;x.frustumCulled=false;scene.add(x);return x};const o=new T.Object3D();T0.forEach(t=>{o.position.set(t.x,0,t.z);o.rotation.y=t.r;o.scale.set(t.s,t.s*(.92+rnd()*.2),t.s);o.updateMatrix();t.m=o.matrix.clone()});
    const lt=quality<2,sh=lt?mkI(v.lo,mats[i]):null,sw=lt&&v.wlo?mkI(v.wlo,mat.bark):null;for(const q of[sh,sw])if(q){q.count=0;q.k=0;q.onBeforeShadow=function(){this.count=this.k};q.onAfterShadow=function(){this.count=0}}
    LOD.push({T0,sh,sw,wood:mkI(v.wood,mat.bark,!lt||!v.wlo),wlo:v.wlo?mkI(v.wlo,mat.bark,false):null,hi:mkI(v.hi,mats[i],!lt),lo:v.lo===v.hi?null:mkI(v.lo,mats[i],false)})});
  const{g,px,f,c}=mk;g.globalCompositeOperation='lighter';for(const t of trees){const p=px([t.x,t.z]),R=4.6*t.s*f*(t.v===4?.5:1),q=g.createRadialGradient(...p,0,...p,R);q.addColorStop(0,'rgba(0,215,0,1)');q.addColorStop(.5,'rgba(0,130,0,1)');q.addColorStop(1,'rgba(0,0,0,1)');g.fillStyle=q;g.fillRect(p[0]-R,p[1]-R,2*R,2*R)}g.globalCompositeOperation='source-over';
  const t=new T.CanvasTexture(c);t.flipY=false;t.anisotropy=4;U.mask.value=t;
  // bụi cây, hàng rào hoa
  const sh=[],red=[],push=(a,x,z,s)=>a.push([x,z,s*(.85+rnd()*.35),rnd()*6.28]);
  for(const s of[-1,1])for(let i=10;i<axis.length-3;i+=.62){const p=axis[Math.floor(i)],q=[p[0]-axN[1]*s*(AXW/2+5)+axN[0]*(i%1),p[1]+axN[0]*s*(AXW/2+5)+axN[1]*(i%1)];if(!paths.some(p=>nearL(q[0],q[1],p,p.w/2+.55)))push(sh,...q,.95)}
  for(let i=0;i<2600&&sh.length<640;i++){const x=b[0]+rnd()*(b[2]-b[0]),z=b[1]+rnd()*(b[3]-b[1]);if(ok(x,z)&&!G.inside(x,z,M.lawn)&&X.vn(x*.05,z*.05,64)>.52)push(sh,x,z,.8+rnd()*.9)}
  for(let i=0;i<150;i++){const a=rnd()*6.28,r=Math.sqrt(rnd())*2.1;push(red,fountain.c[0]+Math.cos(a)*r,fountain.c[1]+Math.sin(a)*r,.5)}
  for(const s of[-1,1])for(let i=14;i<axis.length-6;i+=1){if(i%7<2)continue;const p=axis[i],rx=p[0]-axN[1]*s*(AXW/2+3.7),rz=p[1]+axN[0]*s*(AXW/2+3.7);if(!paths.some(w=>nearL(rx,rz,w,w.w/2+.4)))push(red,rx,rz,.48)}
  const sg=G.shrub(3),inst=(a,m,y)=>{const I=new T.InstancedMesh(sg,m,a.length),o=new T.Object3D();a.forEach(([x,z,s,r],i)=>{o.position.set(x,y(i),z);o.rotation.y=r;o.scale.setScalar(s);o.updateMatrix();I.setMatrixAt(i,o.matrix)});I.castShadow=quality>1;I.receiveShadow=true;I.frustumCulled=false;scene.add(I);culled(I,[45,65,200][quality]);small.push(I)};
  for(const[x,z,k]of sh)obst(x,z,.3*k,.82*k,1);inst(sh,foliage(X.leafTex(92,260,34,13,8),{y0:0}),()=>-.03);inst(red,foliage(flower(),{y0:0}),i=>i<150?.92:.05)}
function willowTex(){seed(12);const[c,g]=X.cv(256,512);for(let i=0;i<17;i++){let x=10+i*15+rnd()*8;const L=330+rnd()*170,y0=18+rnd()*150*Math.pow(Math.abs(i-8)/8,1.2)+rnd()*46;g.strokeStyle='#5d6b2a';g.lineWidth=1.6;g.beginPath();g.moveTo(x,y0);g.lineTo(x+4,L);g.stroke();for(let y=y0;y<L;y+=9){for(const s of[-1,1]){g.fillStyle=`hsl(${78+rnd()*18},${42+rnd()*16}%,${24+rnd()*20}%)`;g.save();g.translate(x+y/L*4,y+rnd()*5);g.rotate(s*(.35+rnd()*.35));g.beginPath();g.ellipse(0,11,2.6,12,0,0,7);g.fill();g.restore()}}}const t=X.ctex(c);X.bleed(g,256,512,'hsl(84,45%,26%)');return t}
function flameTex(){seed(31);const[c,g]=X.cv(512,512);for(let i=0;i<520;i++){const a=rnd()*6.28,r=Math.sqrt(rnd())*215,x=256+Math.cos(a)*r,y=256+Math.sin(a)*r,f=i>300;g.fillStyle=f?`hsl(${4+rnd()*16},${82+rnd()*14}%,${36+rnd()*22}%)`:`hsl(${92+rnd()*18},45%,${18+rnd()*18}%)`;g.beginPath();if(f)for(let k=0;k<5;k++)g.ellipse(x+Math.cos(k*1.26)*7,y+Math.sin(k*1.26)*7,7,4.5,k*1.26,0,7);else g.ellipse(x,y,17,4,rnd()*3,0,7);g.fill()}X.bleed(g,512,512,'hsl(12,70%,34%)');return X.ctex(c)}
function flower(){seed(4);const[c,g]=X.cv(256,256);for(let i=0;i<150;i++){const a=rnd()*6.28,r=Math.sqrt(rnd())*110;g.fillStyle=i<80?`hsl(${95+rnd()*20},45%,${17+rnd()*14}%)`:`hsl(${352+rnd()*10},${75+rnd()*20}%,${34+rnd()*18}%)`;g.beginPath();g.ellipse(128+Math.cos(a)*r,128+Math.sin(a)*r,4+rnd()*8,3+rnd()*4,rnd()*3,0,7);g.fill()}return X.ctex(c)}
const vf=new T.Vector3();
// chỉ gửi card đồ hoạ những vật đủ gần và nằm phía trước
const CU=[];function culled(I,max){I.src=I.instanceMatrix.array.slice();I.csrc=I.instanceColor?I.instanceColor.array.slice():null;I.max=max;CU.push(I);return I}
const vw={x:0,z:0,fx:0,fz:1};function setVw(){cam.getWorldDirection(vf);const L=Math.hypot(vf.x,vf.z)||1;vw.x=cam.position.x;vw.z=cam.position.z;vw.fx=vf.x/L;vw.fz=vf.z/L;vw.hi=cam.position.y>12}
const seen=(x,z,max,b=5)=>{const dx=x-vw.x,dz=z-vw.z,d=Math.hypot(dx,dz);return d<max*(vw.hi?3:1)&&(d<b||dx*vw.fx+dz*vw.fz>d*.3-b)};
function pack(I){const s=I.src,m=I.instanceMatrix.array,c=I.csrc,q=I.instanceColor?.array,n=s.length/16;let k=0;for(let i=0;i<n;i++){const o=i*16;if(!seen(s[o+12],s[o+14],I.max,8))continue;for(let j=0;j<16;j++)m[k*16+j]=s[o+j];if(c)for(let j=0;j<3;j++)q[k*3+j]=c[i*3+j];k++}I.count=k;I.instanceMatrix.needsUpdate=true;if(c)I.instanceColor.needsUpdate=true}
function lod(px,pz,all){setVw();for(const I of CU)pack(I);cam.getWorldDirection(vf);const L=Math.hypot(vf.x,vf.z)||1,fx=vf.x/L,fz=vf.z/L,hd=[13,22,55][quality]*[1,.8,.65,.5][perf],cx=cam.position.x,cz=cam.position.z;
  for(const g of LOD){if(g.sh){let k=0;const sx=sun.target.position.x+SUN.x*9,sz=sun.target.position.z+SUN.z*9,sr=Q.far*1.42+12;for(const t of g.T0)if(Math.hypot(t.x-sx,t.z-sz)<sr){g.sh.setMatrixAt(k,t.m);g.sw?.setMatrixAt(k,t.m);k++}g.sh.k=k;g.sh.instanceMatrix.needsUpdate=true;if(g.sw){g.sw.k=k;g.sw.instanceMatrix.needsUpdate=true}}
    let a=0,b=0,w=0;for(const t of g.T0){const dx=t.x-cx,dz=t.z-cz,d=Math.hypot(dx,dz);if(!all&&d>26&&(dx*fx+dz*fz)/d<.42)continue;if(!g.lo||d<hd){g.wood.setMatrixAt(w++,t.m);g.hi.setMatrixAt(a++,t.m)}else{g.wlo.setMatrixAt(b,t.m);g.lo.setMatrixAt(b++,t.m)}}
    g.wood.count=w;g.hi.count=a;g.wood.instanceMatrix.needsUpdate=g.hi.instanceMatrix.needsUpdate=true;if(g.lo){g.wlo.count=b;g.wlo.instanceMatrix.needsUpdate=true;g.lo.count=b;g.lo.instanceMatrix.needsUpdate=true}}}
// ---- cỏ ----
let grass;
function makeGrass(){seed(5);const bl=[];for(let i=0;i<4;i++){const a=rnd()*6.28,x=(rnd()-.5)*.16,z=(rnd()-.5)*.16,h=.075+rnd()*.075,w=.006+rnd()*.004,l=.03+rnd()*.05,ca=Math.cos(a),sa=Math.sin(a),v=[[-w,0,0],[w,0,0],[-w*.8,h*.55,l*.35],[w*.8,h*.55,l*.35],[0,h,l]],p=v.map(([X,Y,Z])=>[x+X*ca+Z*sa,Y,z-X*sa+Z*ca]);for(const k of[0,1,2,2,1,3,2,3,4])bl.push(...p[k])}
  const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(bl,3));const n=new Float32Array(bl.length);for(let i=1;i<n.length;i+=3)n[i]=1;g.setAttribute('normal',new T.BufferAttribute(n,3));
  const o=new Float32Array(Q.gr*4);for(let i=0;i<o.length;i++)o[i]=rnd();g.setAttribute('off',new T.InstancedBufferAttribute(o,4));g.instanceCount=Q.gr;
  const m=std({color:0xffffff,roughness:.8,side:T.DoubleSide,envMapIntensity:.6}),R=(Q.R*2).toFixed(1);
  patch(m,s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`vec2 wp=mod(off.xy*${R}-uCam.xz,${R})-${R}*.5;vec3 vW0=vec3(wp.x+uCam.x,0.,wp.y+uCam.z);vec4 mk=texture2D(uMask,(vW0.xz-vec2(${MC[0]}.,${MC[1]}.))/${MS}.+.5);
   float fd=1.-smoothstep(${R}*.3,${R}*.5,length(wp)),sc=step(.5,mk.r)*fd*(.7+.75*off.z)*smoothstep(.95,.35,mk.g+off.w*.35);float ca=cos(off.w*6.28),sa=sin(off.w*6.28);vec3 transformed=vec3(position.x*ca+position.z*sa,position.y,position.z*ca-position.x*sa)*vec3(1.+(1.-fd)*1.5,1.,1.+(1.-fd)*1.5)*sc;
   transformed.xz+=WD*gust()*(.35+.55*sin(uT*1.9-dot(vW0.xz,WD)*.7)+.2*sin(uT*4.1+off.z*6.))*position.y*.42*sc;vec2 dp=vW0.xz-uPl;float tr=exp(-dot(dp,dp)*4.);transformed.xz+=normalize(dp+.001)*tr*position.y*.9*sc;transformed.y*=1.-.65*tr;transformed+=vW0;vH=position.y*8.;vR=off.z;if(sc<.02)transformed=vec3(0.,-50.,0.);`).replace('#include <project_vertex>',WP)},
   s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);').replace('#include <map_fragment>','diffuseColor.rgb=mix(vec3(.030,.062,.010),mix(vec3(.13,.22,.035),vec3(.25,.27,.06),vR*vR),clamp(vH,0.,1.));').replace('#include <opaque_fragment>','float bl=pow(max(dot(-normalize(vViewPosition),uSunV),0.),2.);outgoingLight+=(1.-.97*uNt)*diffuseColor.rgb*vec3(1.1,1.1,.4)*(.15+bl);\n#include <opaque_fragment>')},'varying float vH,vR;','attribute vec4 off;varying float vH,vR;');
  grass=new T.Mesh(g,m);grass.frustumCulled=false;grass.receiveShadow=true;scene.add(grass)}
// ---- nước ----
let water;
function lakeWater(){const n=X.pbr(256,(u,v)=>{const h=X.fbm(u,v,5,5)*.7+X.fbm(u+.37,v+.11,11,4)*.4;return[0,0,0,h*2.4,1]},4).normalMap,s=new T.Shape(lake.map(p=>new T.Vector2(p[0],-p[1])));
  water=new Water(new T.ShapeGeometry(s),{textureWidth:Q.refl,textureHeight:Q.refl,waterNormals:n,sunDirection:SUN.clone(),sunColor:0xffe0b0,waterColor:0x1d3a12,distortionScale:.9,fog:true,clipBias:.02});water.material.uniforms.size.value=2.2;water.material.uniforms.uDk={value:1};water.material.fragmentShader=water.material.fragmentShader.replace('void main() {','uniform float uDk;\nvoid main() {').replace('vec3( 0.1 )','vec3( 0.1*uDk )');water.rotation.x=-PI/2;water.position.y=-.45;scene.add(water);
  const f=water.onBeforeRender;water.onBeforeRender=function(...a){if(wf++%([5,3,1][quality]+perf))return;const h=[grass,...(quality<2?[...npcR.map(n=>n.group),...npcB.map(n=>n.gr)].filter(o=>o.visible):[]),...small,...LOD.flatMap(l=>l.wlo?[l.wlo]:[])];h.forEach(o=>o.visible=false);f.apply(this,a);h.forEach(o=>o.visible=true)}}
// ---- nhà cửa ----
function city(){
  const bk={},put=(k,g)=>(bk[k]??=[]).push(g),V=[],WH=0xffffff;
  const wall=(k,a,b,y0,y1,col=WH,bays,vh=13.2,c0)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=bays??Math.max(1,Math.round(L/4)),u0=Math.floor(rnd()*4)/4,u1=u0+n/4,v0=0,v1=(y1-y0)/vh,g=new T.BufferGeometry();let nx=-(b[1]-a[1])/L,nz=(b[0]-a[0])/L,mx=(a[0]+b[0])/2-c0[0],mz=(a[1]+b[1])/2-c0[1],f=nx*mx+nz*mz<0;if(f){nx=-nx;nz=-nz}
    const q=[[a,y0,u0,v0],[b,y0,u1,v0],[b,y1,u1,v1],[a,y1,u0,v1]],id=f?[0,1,2,0,2,3]:[0,2,1,0,3,2];const p=[],u=[],N=[];for(const i of id){p.push(q[i][0][0],q[i][1],q[i][0][1]);u.push(q[i][2],q[i][3]);N.push(nx,0,nz)}
    // chiều mặt phải khớp pháp tuyến
    const A=new T.Vector3(p[3]-p[0],p[4]-p[1],p[5]-p[2]),B=new T.Vector3(p[6]-p[0],p[7]-p[1],p[8]-p[2]);if(A.cross(B).dot(new T.Vector3(nx,0,nz))<0)for(const[s,arr]of[[3,p],[2,u]])for(let t=0;t<2;t++)for(let c=0;c<s;c++){const i=(t*3+1)*s+c,j=(t*3+2)*s+c;[arr[i],arr[j]]=[arr[j],arr[i]]}
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));put(k,G.paint(g,col))};
  const cen=p=>[p.reduce((s,a)=>s+a[0],0)/p.length,p.reduce((s,a)=>s+a[1],0)/p.length];
  const slab=(p,d,y,h,col)=>{const c=cen(p),e=p.map(a=>{const L=Math.hypot(a[0]-c[0],a[1]-c[1]);return[c[0]+(a[0]-c[0])*(1+d/L),c[1]+(a[1]-c[1])*(1+d/L)]}),g=new T.ExtrudeGeometry(new T.Shape(e.map(a=>new T.Vector2(a[0],-a[1]))),{depth:h,bevelEnabled:false});g.rotateX(-PI/2);g.translate(0,y,0);put('plaster',G.paint(g,col))};
  const tank=(x,z,y)=>{put('steel',G.paint(new T.CylinderGeometry(.55,.55,1.5,16).rotateZ(PI/2).translate(x,y+1.2,z)));put('plaster',G.paint(new T.BoxGeometry(1.2,.5,.8).translate(x,y+.25,z),0x7a7d80))};
  const tower=(p,fl,k,near,col=WH)=>{const c=cen(p),n=p.length,base=near?4.2:0,H=base+fl*3.3;for(let i=0;i<n;i++){const a=p[i],b=p[(i+1)%n];if(base)wall(k==='school'?'school':'shop',a,b,0,4.2,WH,Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/5))*(k==='school'?1:.5),4.2,c);wall(k,a,b,base,H,col,undefined,13.2,c)}
    if(near){slab(p,.9,4.0,.35,0xcfcac0);if(k!=='glass')for(let f=1;f<=fl;f++)slab(p,.28,base+f*3.3-.1,.2,k==='school'?0xb9563c:0xe2ddd2)}slab(p,.35,H,1.1,k==='glass'?0x8c979c:0xd8d2c4);
    for(let i=0;i<(near?4:1);i++){const x=c[0]+(rnd()-.5)*7,z=c[1]+(rnd()-.5)*4;near?tank(x,z,H+1):0;}put('plaster',G.paint(new T.BoxGeometry(6,3.6,5).translate(c[0],H+2.6,c[1]),0xcac4b6));return H};
  for(const b of M.buildings){tower(b.p,b.f,b.t,true,b.t==='apt'?[0xfff4de,0xffffff,0xf6e2c6,0xf4ecec][Math.floor(rnd()*4)]:WH);solids.push({p:b.p,bb:bb(b.p)})}
  const pal=[0xfff2cf,0xffe3a8,0xf6f3ea,0xdfeadb,0xffd9bd,0xd7e4ee,0xf3d6cc,0xffffff,0xeec98a];
  const house=(a,b,d,fl,near)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=[(b[1]-a[1])/L*d,-(b[0]-a[0])/L*d],c=[b[0]+n[0],b[1]+n[1]],e=[a[0]+n[0],a[1]+n[1]],p=[a,b,c,e],o=cen(p),H=4+fl*3.3,col=pal[Math.floor(rnd()*pal.length)];
    wall('shop',a,b,0,4,WH,.5,4,o);wall('tube',a,b,4,H,col,1,13.2,o);wall('tube',e,c,0,H,col,1,13.2,o);const pc=new T.Color(col).multiplyScalar(.8).getHex();for(const[s,t]of[[b,c],[a,e]])wall('plaster',s,t,0,H,pc,3,8,o);
    const q=(s,y,h,out)=>{const x=(a[0]+b[0])/2-n[0]/Math.abs(d)*out,z=(a[1]+b[1])/2-n[1]/Math.abs(d)*out;return G.at(new T.BoxGeometry(L*s,h,out*2),x,y,z,-Math.atan2(b[1]-a[1],b[0]-a[0]))};
    if(near){for(let f=1;f<=fl;f++)put('plaster',G.paint(q(.96,4+(f-1)*3.3+.02,.16,.45),0xe9e4d8));put('plaster',G.paint(q(1,3.75,.12,.75),[0x9c2a22,0x1d5b86,0x2f6b45,0x8a6a3a][Math.floor(rnd()*4)]))}
    if(rnd()>.55){const g=new T.CylinderGeometry(0.01,1,1,4,1).rotateY(PI/4);g.scale(L*.78,2.4,Math.abs(d)*.76);G.at(g,o[0],H+1.2,o[1],-Math.atan2(b[1]-a[1],b[0]-a[0]));g.computeVertexNormals();put('plaster',G.paint(g,[0xa83a26,0x8c2f22,0xb5492d][Math.floor(rnd()*3)]))}
    else{slab(p,.12,H,.9,pc);const g=G.at(new T.BoxGeometry(L*.8,2.6,Math.abs(d)*.4),o[0]+n[0]*.2,H+1.3,o[1]+n[1]*.2,-Math.atan2(b[1]-a[1],b[0]-a[0]));put('plaster',G.paint(g,pc));near&&tank(o[0],o[1],H+2.5)}return p};
  for(const r of M.rows){const L=Math.hypot(r.b[0]-r.a[0],r.b[1]-r.a[1]),n=Math.round(L/4.8),pt=t=>[r.a[0]+(r.b[0]-r.a[0])*t,r.a[1]+(r.b[1]-r.a[1])*t];for(let i=0;i<n;i++)house(pt(i/n),pt((i+1)/n-.004),r.d,3+Math.floor(rnd()*3),true);const d=r.d/L,nx=(r.b[1]-r.a[1])*d,nz=-(r.b[0]-r.a[0])*d,p=[r.a,r.b,[r.b[0]+nx,r.b[1]+nz],[r.a[0]+nx,r.a[1]+nz]];solids.push({p,bb:bb(p)})}
  // khu phố xa (ước đoán)
  seed(303);let n=0;const occ=[...M.buildings.map(b=>cen(b.p)),...M.rows.map(r=>[(r.a[0]+r.b[0])/2,(r.a[1]+r.b[1])/2])];
  for(let i=0;i<9000&&n<420;i++){const a=rnd()*6.28,r=235+rnd()*330,x=Math.cos(a)*r,z=Math.sin(a)*r;if(G.inside(x,z,park)||G.dist(x,z,park,true)<48||onRoad(x,z,9)||occ.some(o=>Math.hypot(o[0]-x,o[1]-z)<15))continue;occ.push([x,z]);const t=.21+Math.floor(rnd()*2)*PI/2,L=5+rnd()*5,ax=[Math.cos(t)*L/2,Math.sin(t)*L/2];house([x-ax[0],z-ax[1]],[x+ax[0],z+ax[1]],10+rnd()*5,2+Math.floor(rnd()*4),false);n++}
  n=0;for(let i=0;i<4000&&n<74;i++){const a=rnd()*6.28,r=330+rnd()*620,x=Math.cos(a)*r,z=Math.sin(a)*r;if(onRoad(x,z,16)||occ.some(o=>Math.hypot(o[0]-x,o[1]-z)<24))continue;occ.push([x,z]);const w=11+rnd()*9,d=10+rnd()*7,t=.21+rnd()*.2,R=(u,v)=>[x+u*Math.cos(t)-v*Math.sin(t),z+u*Math.sin(t)+v*Math.cos(t)];tower([R(-w,-d),R(w,-d),R(w,d),R(-w,d)],14+Math.floor(rnd()*24),['apt','glass','office','apt'][Math.floor(rnd()*4)],false,[0xfff4de,0xffffff,0xf0dcc0][Math.floor(rnd()*3)]);n++}
  for(const k in bk)add(G.merge(bk[k]),k==='steel'?std({color:0xd5d9dc,metalness:1,roughness:.25}):mat[k],quality>1)
  // lô đất trống: hàng rào tôn
  const f=[];for(const l of M.lots)for(let i=0;i<4;i++){const a=l[i],b=l[(i+1)%4],L=Math.hypot(b[0]-a[0],b[1]-a[1]);f.push(G.paint(G.at(new T.BoxGeometry(L,2.2,.06),(a[0]+b[0])/2,1.1,(a[1]+b[1])/2,-Math.atan2(b[1]-a[1],b[0]-a[0])),0x3f7f96))}add(G.merge(f),mat.props)}
// ---- đồ đạc ----
let jets,jetN=0;
function inst(g,m,list){const I=new T.InstancedMesh(g,m,list.length),o=new T.Object3D();list.forEach(([x,z,r,y=0,s=1],i)=>{o.position.set(x,y,z);o.rotation.y=r;o.scale.setScalar(s);o.updateMatrix();I.setMatrixAt(i,o.matrix)});I.castShadow=I.receiveShadow=true;I.frustumCulled=false;scene.add(I);return culled(I,[60,85,260][quality])}
const benches=[];
function furniture(){seed(9);
  const lm=[],bn=[],bi=[],side=(p,i,o)=>{const N=G.norms(p.pts,p.closed)[i],q=p.pts[i];return[q[0]+N[0]*o,q[1]+N[1]*o,Math.atan2(N[0],N[1])]};
  const lp=paths[0],oS=G.inside(...side(lp,0,4).slice(0,2),lakeOut)?-1:1;
  for(let i=6;i<lp.pts.length;i+=17){const s=side(lp,i,oS*3.3);if(!hard(s[0],s[1],.3))lm.push([s[0],s[1],s[2]])}
  for(let i=12;i<lp.pts.length;i+=17){const s=side(lp,i,-oS*3.55);if(G.inside(s[0],s[1],lakeOut)&&!hard(s[0],s[1],-.4)&&!paths.some(p=>p.link&&nearL(s[0],s[1],p,p.w/2+1))){const r=s[2]+(oS>0?0:PI);bn.push([s[0],s[1],r]);if(i%2)bi.push([...side(lp,(i+3)%lp.pts.length,-oS*3.3).slice(0,2),r])}}
  for(const j of[3,4,5])for(let i=10;i<paths[j].pts.length-4;i+=22){const p=paths[j],s=side(p,i,p.w/2+.7);if(!hard(s[0],s[1],.2)&&G.inside(s[0],s[1],park))lm.push(s);const k=Math.min(i+9,p.pts.length-1),t=side(p,k,-(p.w/2+.6));if(!hard(t[0],t[1],.3)&&G.inside(t[0],t[1],park)&&!G.inside(t[0],t[1],lakeOut)){bn.push([t[0],t[1],t[2]+PI])}}
  for(const s of[-1,1])for(let i=9;i<axis.length;i+=14){const p=axis[i];lm.push([p[0]-axN[1]*s*(AXW/2+.5),p[1]+axN[0]*s*(AXW/2+.5),Math.atan2(axN[0],axN[1])])}
  for(let i=8;i<M.ring.pts.length;i+=25){for(const o of[2.25,-2.25]){const q=side(M.ring,i,o);if(G.inside(q[0],q[1],park)||Math.min(G.dist(q[0],q[1],M.fence,true))<1.3){if(!hard(q[0],q[1],.2)&&!onRoad(q[0],q[1],.3))lm.push(q);break}}}
  small.push(inst(K.bench(),mat.props,bn));inst(K.lamp(),mat.props,lm).castShadow=quality>0;inst(K.bin(),mat.props,bi.length?bi:[[0,0,0,-9]]);benches.push(...bn);
  for(const[x,z]of lm)obst(x,z,.1);for(const[x,z]of bi)obst(x,z,.24);for(const[x,z,r]of bn)for(const k of[-.6,-.2,.2,.6])obst(x+Math.cos(r)*k,z-Math.sin(r)*k,.22);for(const t of trees)obst(t.x,t.z,(t.v===4?.2:.24)*t.s+.03);
  const tp=[];for(const j of[40,205,380,520]){for(let i=j;i<j+30;i++){const q=side(lp,i%lp.pts.length,oS*3.35);if(!hard(q[0],q[1],.4)&&G.inside(q[0],q[1],park)&&!lm.some(l=>Math.hypot(l[0]-q[0],l[1]-q[1])<1.6)&&!trees.some(l=>Math.hypot(l.x-q[0],l.z-q[1])<1.2)){const w=lp.pts[i%lp.pts.length];tp.push([q[0],q[1],Math.atan2(-(w[0]-q[0]),-(w[1]-q[1]))]);break}}}
  inst(K.tap(),mat.props,tp);taps.push(...tp);for(const[x,z]of tp)obst(x,z,.2);
  stream=new T.Mesh(G.curve([[0,1.0,.05],[0,1.045,0],[0,1.03,-.05],[0,.88,-.1]],.007,14),new T.MeshPhysicalMaterial({color:0xdff3ff,roughness:.05,transparent:true,opacity:.7}));stream.visible=false;scene.add(stream);LMP=lm;
  const st=[];roads.slice(0,3).forEach(r=>{const N=G.norms(r.pts,false);for(let i=6;i<r.pts.length;i+=14)for(const s of[-1,1]){const x=r.pts[i][0]+N[i][0]*s*(r.w/2+.6),z=r.pts[i][1]+N[i][1]*s*(r.w/2+.6);if(!onRoad(x,z,.2)&&!hard(x,z,2)&&(i/14|0)%2===(s>0?0:1))st.push([x,z,Math.atan2(N[i][1]*s,-N[i][0]*s)])}});inst(K.streetlamp(),mat.props,st);for(const[x,z,r]of st){stl.push([x+Math.cos(r)*2.3,z-Math.sin(r)*2.3,r]);obst(x,z,.16)}makeLights(LMP);makeFence();
  // cổng
  const gp=M.m(738,319),ga=-.21;add(G.at(K.gate(),gp[0],0,gp[1],ga),mat.props);for(const s of[-1,1])solids.push({c:[gp[0]+Math.cos(.21)*17.5*s,gp[1]+Math.sin(.21)*17.5*s],r:5.6});
  const sign=(txt,w,h,bg,fg,x,y,z,ry,fs=.62)=>{const[c,g]=X.cv(1024,Math.round(1024*h/w));g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);g.fillStyle=fg;g.font=`bold ${c.height*fs}px Arial`;g.textAlign='center';g.textBaseline='middle';g.fillText(txt,512,c.height*.54,980);const me=add(new T.BoxGeometry(w,h,.08),[0,1,2,3,4,5].map(i=>i>3?std({map:X.ctex(c),roughness:.4}):mat.white));me.position.set(x,y,z);me.rotation.y=ry;return me};
  sign('CÔNG VIÊN CẦU GIẤY',8.4,.95,'#8f1d1d','#f7dc8a',gp[0],6.75,gp[1],ga);
  // đài phun nước chính
  const F=fountain,fc=(r,y0,y1,m)=>{const g=G.loft([[y0,r[0],r[0]],[y1-.03,r[0],r[0]],[y1,r[0]-.03,r[0]-.03],[y1,r[1],r[1]],[y0,r[1],r[1]]],72);const x=add(G.paint(g),m);x.position.set(F.c[0],0,F.c[1]);x.material.side=T.DoubleSide};
  fc([F.r,F.r-.62],-.05,.55,mat.curb);fc([2.75,2.2],-.05,.9,mat.curb);const wd=add(new T.CircleGeometry(F.r-.5,64).rotateX(-PI/2),new T.MeshPhysicalMaterial({color:0x0a3d1f,roughness:.05,normalMap:water.material.uniforms.normalSampler.value,normalScale:new T.Vector2(.12,.12)}),false);wd.position.set(F.c[0],.36,F.c[1]);const sl=add(new T.CircleGeometry(2.25,40).rotateX(-PI/2),mat.sand,false);sl.position.set(F.c[0],.86,F.c[1]);
  const mo=K.monument();mo.position.set(F.c[0],.55,F.c[1]);mo.rotation.y=Math.atan2(axN[0],axN[1]);scene.add(mo);solids.push({c:F.c,r:F.r+.35});
  {const pad=[];for(let i=0;i<46;i++){const a=(i%9)/9*6.28+rnd()*.5,r=3.2+rnd()*1.3,s=.14+rnd()*.16,g=new T.CircleGeometry(s,14,.2,5.9).rotateX(-PI/2);pad.push(G.paint(G.at(g,F.c[0]+Math.cos(a)*r,.375+rnd()*.03,F.c[1]+Math.sin(a)*r,rnd()*6),[0x2f6d2a,0x3f7f30,0x5b7a2a][i%3]))}add(G.merge(pad),mat.props,false)}
  // sân phía đông
  const E=east.c;for(const[r,y,m]of[[5,.07,mat.light],[3.6,.16,mat.pink],[1.7,.42,mat.curb]]){const x=add(new T.CylinderGeometry(r,r,.3,64),m);x.position.set(E[0],y-.08,E[1])}solids.push({c:E,r:1.9});
  // tia nước
  const P=[],J=[];for(let j=0;j<14;j++){const a=j/12*6.28;const S=j<12?[F.c[0]+Math.cos(a)*4.1,.4,F.c[1]+Math.sin(a)*4.1,-Math.cos(a)*1.0,4.4,-Math.sin(a)*1.0]:[E[0],.4,E[1],0,j===12?7.6:6.4,0];for(let i=0;i<(j<12?70:190);i++){P.push(...S.slice(0,3));const k=j<12?.12:.55;J.push(S[3]+(rnd()-.5)*k,S[4]*(.93+rnd()*.12),S[5]+(rnd()-.5)*k,rnd())}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('jv',new T.Float32BufferAttribute(J,4));jets=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:U.t,h:{value:800},nt:{value:0}},vertexShader:'attribute vec4 jv;uniform float t,h;varying float a;void main(){float L=2.*jv.y/9.8,s=fract(t/L+jv.w)*L;vec3 p=position+jv.xyz*s-vec3(0.,4.9*s*s,0.);a=1.-s/L*.55;vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(h*(.05+.05*s)/-m.z,28.);}',fragmentShader:'varying float a;uniform float t,nt;void main(){float d=length(gl_PointCoord-.5);vec3 c=mix(vec3(.92,.97,1.),.12+.75*(.5+.5*cos(t*.55+vec3(0.,2.1,4.2))),nt);gl_FragColor=vec4(c,smoothstep(.5,.05,d)*.5*a);}'}));jets.frustumCulled=false;scene.add(jets);
  // dây cờ ngang trục chính
  const[c,x]=X.cv(96,64);x.fillStyle='#d0121b';x.fillRect(0,0,96,64);x.fillStyle='#ffdf1a';x.beginPath();for(let i=0;i<10;i++){const a=-PI/2+i*PI/5,r=i%2?7.5:19;x.lineTo(48+Math.cos(a)*r,32+Math.sin(a)*r)}x.fill();const fl=[],wi=[];
  for(const i of[24,33,42,51]){if(i>=axis.length)continue;const p=axis[i],W=AXW/2+2.6,e=s=>[p[0]-axN[1]*s*W,p[1]+axN[0]*s*W],sag=t=>4.5-.75*(1-(2*t-1)**2),a=e(-1),b=e(1);wi.push(G.paint(G.curve(Array.from({length:9},(_,k)=>[a[0]+(b[0]-a[0])*k/8,sag(k/8),a[1]+(b[1]-a[1])*k/8]),.008,20,4),0x222222));for(const s of[a,b])wi.push(G.paint(G.tube([s[0],0,s[1]],[s[0],4.6,s[1]],.035),0x9aa0a2));for(let k=1;k<18;k++){const t=k/18;fl.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,Math.atan2(axN[0],axN[1])+(rnd()-.5)*.5,sag(t)-.2])}}
  add(G.merge(wi),mat.props);inst(new T.PlaneGeometry(.54,.36,3,2),patch(std({map:X.ctex(c),side:T.DoubleSide,roughness:.8}),v=>{v.vertexShader=v.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat hg=.18-position.y,fp=instanceMatrix[3].x*2.+instanceMatrix[3].z;transformed.z+=hg*gust()*(.7+.5*sin(uT*3.3+fp)+.25*sin(uT*7.+fp+position.x*8.));')}),fl);
  // biển tên phố
  for(const[t,x,y,r]of[['PHỐ THÀNH THÁI',815,336,-.27],['PHỐ TRƯƠNG CÔNG GIAI',505,276,-.2],['PHỐ HOÀNG QUÁN CHI',1024,400,1.1]]){const p=M.m(x,y),s=sign(t,1.5,.42,'#0b3f9c','#fff',p[0],2.5,p[1],r,.42);add(G.at(G.paint(G.loft([[0,.03,.03],[2.75,.03,.03]],8),0x9aa0a2),p[0],0,p[1]-.06),mat.props)}}
// ---- người & xe ----
const DGS={run:'end',walk:'norm',step:1,arm:1,knee:1,lean:0};let ppl;const actors=[],taiN=[],gymC=[0,0],kidC=M.playground.reduce((a,p)=>[a[0]+p[0]/M.playground.length,a[1]+p[1]/M.playground.length],[0,0]);let edge,me,myCyc,bikeM,bib,npcR=[],npcB=[],birds;const NP=quality?30:16,EX=[16,18,20][quality];let traffic=[];const carL=[];
const len=p=>p.length;
function crowd(){const fab=X.pbr(128,(u,v)=>[0,0,0,X.fbm(u,v,5,3)*1.4+.12*Math.sin(u*400)*Math.sin(v*400),1],3).normalMap;ppl=new People(scene,NP+1+14+EX,fab);seed(61);const skin=['#d9a57e','#cc946b','#e3b693','#c08860'],tops=['#d8dde0','#1f4e8c','#b8322a','#e8b62c','#1c1f23','#2e7d5b','#d977a0','#5c6b7a','#f1efe8','#e2632b'],pan=['#22252b','#2c3a55','#4d4a44','#15171a','#6d6357'];const pk=a=>a[Math.floor(rnd()*a.length)];
  ppl.dress(0,{skin:'#d2a07a',top:'#0f62ad',pants:'#16181c',short:true,helmet:'#f3f4f5',glove:'#1b1c1f',shoe:'#e94f2e',long:false});
  for(let i=1;i<=NP;i++){const f=rnd()>.5,r=i%5;ppl.dress(i,{skin:pk(skin),top:pk(tops),pants:pk(pan),short:i%5<3,long:false,bun:f&&i%6>3,w:f?.9:1+rnd()*.06,hair:pk(['#15110f','#241a14','#4a4a4a','#15110f'])});
    if(i%6===5&&benches.length){const b=benches[(i*7)%benches.length];actors.push({i,k:'sit',b})}
    else if(i%6===4)taiN.push(i);
    else{const run=r<3,p=i%4===3?paths[3]:i%7===2?M.ring:paths[0];actors.push({i,k:run?'run':'walk',p,s:rnd()*p.pts.length,d:rnd()>.35?1:-1,v:run?2.5+rnd()*.9:1.15+rnd()*.3,o:p===paths[0]?(run?.6+rnd()*1.5:1+rnd()*1.2)*(rnd()>.5?1:-1):(rnd()-.5)*1.4,ph:rnd(),sc:f?.94:1.02})}}
  {let e=NP+15;const add2=(k,x,z,h,o={},d={})=>{const i=e++;ppl.dress(i,{skin:pk(skin),top:pk(tops),pants:pk(pan),short:false,long:false,hair:pk(['#15110f','#241a14','#4a4a4a']),...d});const a={i,k,bx:x,bz:z,bh:h,x,z,h,sc:.94+rnd()*.08,...o};actors.push(a);return a};
    // nhóm tập: xếp hàng nhìn về người hướng dẫn
    const sx=-axN[1],sz=axN[0],c=[plaza.c[0]+axN[0]*4+sx*7,plaza.c[1]+axN[1]*4+sz*7],hh=Math.atan2(-sx,-sz);gymC[0]=c[0]+sx*3;gymC[1]=c[1]+sz*3;const xt=EX-12;let q=0;const spot2=()=>{const r=Math.floor(q/4),k=q%4-1.5;q++;return[c[0]-sx*r*1.8+axN[0]*k*1.7,c[1]-sz*r*1.8+axN[1]*k*1.7]};
    add2('tai',c[0]+sx*3,c[1]+sz*3,hh+PI,{lead:1},{top:'#e2632b',pants:'#15171a'});for(const i of taiN){const p=spot2();actors.push({i,k:'tai',bx:p[0],bz:p[1],bh:hh,x:p[0],z:p[1],h:hh,sc:1})}for(let i=1;i<xt;i++){const p=spot2();add2('tai',p[0],p[1],hh)}
    // hai nhóm nói chuyện
    const talk=(x,z,n,r,o)=>{for(let k=0;k<n;k++){const a=o+k/n*2*PI,X1=x+Math.cos(a)*r,Z1=z+Math.sin(a)*r;add2('talk',X1,Z1,Math.atan2(-(x-X1),-(z-Z1)),{gz:t=>.32*Math.sin(t*.5+k*2)})}};
    talk(plaza.c[0]-sx*15-axN[0]*3,plaza.c[1]-sz*15-axN[1]*3,3,.62,.4);{const N=G.norms(lake,true),i=Math.floor(lake.length*.42),g=G.inside(lake[i][0]+N[i][0],lake[i][1]+N[i][1],lake)?-1:1;talk(lake[i][0]+N[i][0]*g*1.5,lake[i][1]+N[i][1]*g*1.5,2,.5,1)}
    // chụp ảnh trước đài phun nước
    {const F=fountain,p=[F.c[0]+sx*(F.r+1.7),F.c[1]+sz*(F.r+1.7)],q2=[p[0]+sx*3.1,p[1]+sz*3.1];add2('photo',p[0],p[1],Math.atan2(-sx,-sz));add2('photo',q2[0],q2[1],Math.atan2(sx,sz),{shoot:1})}
    for(let i=0;i<5;i++){const q3=M.playground[i*2],x=kidC[0]+(q3[0]-kidC[0])*.5,z=kidC[1]+(q3[1]-kidC[1])*.5;add2('kid',x,z,rnd()*6,{tx:x,tz:z,tt:0,v:2,ph:rnd()*6,sc:.60+rnd()*.12},{top:pk(['#e8b62c','#d977a0','#2e7d5b','#e2632b','#3b7dd8']),short:true})}}
  {let n=0;const W=['of','cm','cf','om','cf','cm'],TA=['of','cf','om','of','cf','cm'],TK=['cf','cm','of','om','cf'],SI=['om','cf','of','cm'];const JE='#41597a';let r2=0,w2=0,t2=0,k2=0,s2=0,d2=0;
    for(const a of actors){a.ty=a.k==='run'?(r2++%2?'rf':'rm'):a.k==='walk'?W[w2++%6]:a.k==='tai'?TA[t2++%6]:a.k==='talk'?TK[k2++%5]:a.k==='sit'?SI[s2++%4]:a.k==='photo'?(a.shoot?'cm':'cf'):(d2++%2?'kf':'km');
      const F=a.ty[1]==='f'||a.ty==='of',old=a.ty[0]==='o',L=ppl.look[a.i],kid=a.ty[0]==='k';a.gs={...DGS,run:['jog','end','light','short','long'][a.i%5],walk:old?(a.i%2?'short':'easy'):['norm','easy','norm','brisk','long'][a.i%5],arm:.85+(a.i*7%10)*.035,step:.94+(a.i*3%7)*.02};a.sc=kid?a.sc:(F?.93:1)*(old?.955:1)*(.98+rnd()*.05);if(old&&a.k==='walk')a.v*=.82;a.hat=a.ty==='of'&&a.k==='walk'&&n++%2===0;
      const tp=F?pk(['#c23a6b','#e9e4dc','#7a4fa0','#d98a2b','#2f8f83','#c94f4f','#8fb3d9']):old?pk(['#8d97a3','#d9d4c8','#5a6f86','#7c6a58']):pk(tops);
      ppl.dress(a.i,{...L,top:tp,pants:a.k==='run'?pk(['#1a1c22','#232a44','#2a2a2a']):JE,short:a.ty==='rm',long:a.ty==='om',hair:old?'#9b9995':'#1b1410',bun:a.ty==='rf'||a.ty==='of',w:F?.86:1})}}
  // ô tô + xe máy
  const C=K.carParts(),cols=['#e9eaea','#15171a','#8d1717','#a9afb3','#23456e','#e9eaea','#5a5d60'],pm=new T.MeshPhysicalMaterial({roughness:.32,metalness:.35,clearcoat:1,clearcoatRoughness:.04}),gm=new T.MeshPhysicalMaterial({color:0x0b0f12,roughness:.04,metalness:.1,clearcoat:1});
  const list=[];seed(88);const sl=(r,k,s,off,mv)=>{const N=G.norms(r.pts,false),p=r.pts[k];return{x:p[0]+N[k][0]*s*off,z:p[1]+N[k][1]*s*off}};
  [[1,1],[2,-1],[3,1],[4,1]].forEach(([ri,s])=>{const r=roads[ri];for(let k=4;k<r.pts.length-3;k+=3){if(rnd()>.52)continue;const o=sl(r,k,s,r.w/2-1.15);if(roads.some((q,j)=>j!==ri&&nearL(o.x,o.z,q,q.w/2+5))||hard(o.x,o.z,6)||Math.hypot(o.x,o.z)>330)continue;const a=r.pts[k-1],b=r.pts[k+1];list.push({x:o.x,z:o.z,h:Math.atan2(-(b[0]-a[0]),-(b[1]-a[1]))+(s<0?PI:0)});solids.push({c:[o.x,o.z],r:1.5})}});
  const mvC=quality?9:6;for(let i=0;i<mvC;i++)list.push({mv:1,r:roads[i%3?0:1+i%2],s:rnd()*180,d:i%2?1:-1,v:6+rnd()*3});
  const I=(g,m)=>{const x=new T.InstancedMesh(g,m,list.length);x.castShadow=x.receiveShadow=true;x.frustumCulled=false;scene.add(x);return x},cb=I(C.body,pm),cr=I(C.roof,pm),cg=I(C.glass,gm),ct=I(C.trim,mat.props),cc=new T.Color();list.forEach((l,i)=>{cc.set(cols[Math.floor(rnd()*cols.length)]);cb.setColorAt(i,cc);cr.setColorAt(i,cc)});
  const S=K.scooter(),sc=[];for(let i=0;i<14;i++){sc.push({mv:1,r:roads[[0,0,1,2,0,1,2,0,1,2,0,2,1,0][i]],s:rnd()*190,d:i%2?1:-1,v:6+rnd()*4,p:NP+1+i});ppl.dress(NP+1+i,{skin:pk(skin),top:pk(tops),pants:pk(pan),long:true,helmet:pk(['#d43a2c','#f0f0f0','#2b5fa8','#222','#e7a9bd'])})}
  for(let i=0;i<26;i++){const t=i*.72,p=M.m(690,331);sc.push({x:p[0]-14+t*.95,z:p[1]+6.2+t*.2,h:-.21+PI+.12*(rnd()-.5)})}
  const SI=(g,m)=>{const x=new T.InstancedMesh(g,m,sc.length);x.castShadow=x.receiveShadow=true;x.frustumCulled=false;scene.add(x);return x},sb=SI(S.body,pm),st=SI(S.trim,mat.props);sc.forEach((l,i)=>{cc.set(['#b51d22','#f1f1ee','#1c1d20','#33537a','#8d9296','#e9d9b0'][Math.floor(rnd()*6)]);sb.setColorAt(i,cc)});
  const LM=new T.MeshBasicMaterial({vertexColors:true,toneMapped:true}),bx=(w,h,x,y,z,c)=>G.paint(new T.BoxGeometry(w,h,.05).translate(x,y,z),c),[bc,bg2]=X.cv(128,256);{const q=bg2.createRadialGradient(64,250,4,64,215,215);q.addColorStop(0,'rgba(255,255,255,.95)');q.addColorStop(.35,'rgba(255,255,255,.35)');q.addColorStop(1,'rgba(255,255,255,0)');bg2.fillStyle=q;bg2.fillRect(0,0,128,256);bg2.globalCompositeOperation='destination-in';const e=bg2.createLinearGradient(0,0,128,0);e.addColorStop(0,'rgba(0,0,0,0)');e.addColorStop(.5,'#000');e.addColorStop(1,'rgba(0,0,0,0)');bg2.fillStyle=e;bg2.fillRect(0,0,128,256)}
  const BM=new T.MeshBasicMaterial({map:X.ctex(bc),color:0xfff0cf,transparent:true,opacity:.6,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),beam=(w,l,z)=>new T.PlaneGeometry(w,l).rotateX(-PI/2).translate(0,.09,z-l/2);
  const IL=(g,m,n)=>{const x=new T.InstancedMesh(g,m,n);x.frustumCulled=false;x.mvo=1;scene.add(x);carL.push(x);return x},WHT=0xfff6e0,RED=0xff2a1c;
  const cl=IL(G.merge([bx(.38,.13,-.62,.68,-2.2,WHT),bx(.38,.13,.62,.68,-2.2,WHT),bx(.34,.14,-.66,.78,2.2,RED),bx(.34,.14,.66,.78,2.2,RED)]),LM,list.length),cb2=IL(beam(4.6,13,-2.2),BM,list.length),sl2=IL(G.merge([bx(.14,.1,0,.98,-.55,WHT),bx(.19,.08,0,.68,.71,RED)]),LM,sc.length),sb2=IL(beam(2.4,8,-.7),BM,sc.length);
  const[hc2,hg2]=X.cv(64,64);{const q=hg2.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'#fff');q.addColorStop(.1,'rgba(255,255,255,.5)');q.addColorStop(.3,'rgba(255,255,255,.12)');q.addColorStop(.6,'rgba(255,255,255,.03)');q.addColorStop(1,'rgba(255,255,255,0)');hg2.fillStyle=q;hg2.fillRect(0,0,64,64)}
  const HM=new T.MeshBasicMaterial({map:X.ctex(hc2),vertexColors:true,transparent:true,opacity:.9,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}),hq=(r,x,y,z,c)=>G.paint(new T.PlaneGeometry(r,r).translate(x,y,z),c),ch2=IL(G.merge([hq(1.5,-.62,.7,-2.26,0xfff0d0),hq(1.5,.62,.7,-2.26,0xfff0d0),hq(.95,-.66,.78,2.26,0xff2010),hq(.95,.66,.78,2.26,0xff2010)]),HM,list.length),sh2=IL(G.merge([hq(1.1,0,.98,-.62,0xfff0d0),hq(.6,0,.68,.76,0xff2010)]),HM,sc.length);
  traffic=[{list,m:[cb,cr,cg,ct,cl,cb2,ch2],lane:q=>q.r.w/4+.4},{list:sc,m:[sb,st,sl2,sb2,sh2],lane:q=>q.r.w/2-2.6}];
  for(const T0 of traffic)for(const m of T0.m)culled(m,[80,120,400][quality]);athletes()}
const PV=[50,75,220][quality];const o3=new T.Object3D(),samp=(pts,s,closed)=>{const n=pts.length;if(closed)s=(s%n+n)%n;else s=Math.max(0,Math.min(n-1.001,s));const i=Math.floor(s),f=s-i,a=pts[i],b=pts[(i+1)%n];return{x:a[0]+(b[0]-a[0])*f,z:a[1]+(b[1]-a[1])*f,dx:b[0]-a[0],dz:b[1]-a[1]}};
// ---- người trong công viên: nhìn, né, chào, va chạm ----
const wrap=e=>Math.atan2(Math.sin(e),Math.cos(e)),ease=(v,to,k,dt)=>v+(to-v)*(1-Math.exp(-dt*k)),groundY=(x,z)=>inC(x,z,plaza)?.125:G.inside(x,z,lakeOut)?.112:.05;
let shake=0,surf=0,surfT=0,jog=0;
function exArms(u){const a=.12+2.55*u,o=[Math.sin(a)*.5,-Math.cos(a)*.5,.05];return{w:1,o,a:[Math.sin(a+.1),-Math.cos(a+.1),.08],p:[Math.cos(a)*-1,-Math.sin(a),.2],e:[.2,-.3,-1],c:.12}}
function animate(dt,first){const t=U.t.value;setVw();
  for(const T0 of traffic){T0.list.forEach((l,i)=>{if(!l.mv&&!first)return;if(l.mv){const n=l.r.pts.length;l.s+=l.d*l.v*dt/2;if(l.s>n-2)l.s=1;if(l.s<1)l.s=n-2;const p=samp(l.r.pts,l.s),L=Math.hypot(p.dx,p.dz)||1,o=T0.lane(l);l.x=p.x-p.dz/L*o*l.d;l.z=p.z+p.dx/L*o*l.d;l.h=Math.atan2(-p.dx*l.d,-p.dz*l.d)}
      o3.position.set(l.x,.02,l.z);o3.rotation.set(0,l.h,0);o3.scale.setScalar(1);o3.updateMatrix();for(const m of T0.m)if(m.mvo&&!l.mv){m.src.fill(0,i*16,i*16+16);m.src[i*16+12]=9e5}else o3.matrix.toArray(m.src,i*16);if(l.p){if(first||seen(l.x,l.z,PV))ppl.put(l.p,o3.matrix,scoot());else ppl.hide(l.p)}});for(const m of T0.m)pack(m)}
  const bt=snd.beat()??t*112/60;
  for(const a of actors){const px=a.x,pz=a.z;let P=null,vs=0,ex={};
    a.look=ease(a.look||0,a.lookT>t?Math.max(-1.2,Math.min(1.2,wrap(Math.atan2(-(pos.x-a.x),-(pos.z-a.z))-a.h))):a.gz?.(t)??0,6,dt);a.wv=ease(a.wv||0,a.waveT>t?1:0,7,dt);
    const nod=a.nodT>t?Math.sin((a.nodT-t)*7)**2:0;ex.look=a.look;ex.nod=nod;if(a.ty&&a.ty[0]==='o')ex.lean=.16;
    if(a.k==='run'||a.k==='walk'){
      a.go=ease(a.go??1,a.stun>t?0:1,a.stun>t?9:2.2,dt);const v=a.v*a.go;a.s+=a.d*v*dt;if(!a.p.closed&&(a.s>a.p.pts.length-3||a.s<2)){a.d*=-1;a.s=Math.max(2,Math.min(a.p.pts.length-3,a.s))}
      const o0=a.dl||0,want=(a.tgT>t?a.tg:0)-o0,mv=Math.sign(want)*Math.min(Math.abs(want)*2.6,1.7)*dt;a.dl=o0+mv;
      const p=samp(a.p.pts,a.s,a.p.closed),L=Math.hypot(p.dx,p.dz)||1,nx=-p.dz/L,nz=p.dx/L,o=a.o+a.dl;a.nx=nx;a.nz=nz;a.x=p.x+nx*o;a.z=p.z+nz*o;const lv=dt?mv/dt:0,fv=Math.max(v,.9)*a.d;
      const h=a.stun>t?Math.atan2(-(pos.x-a.x),-(pos.z-a.z)):Math.atan2(-(p.dx/L*fv+nx*lv),-(p.dz/L*fv+nz*lv));a.h=(a.h??h)+wrap(h-(a.h??h))*(1-Math.exp(-dt*5));
      vs=Math.hypot(v,Math.min(Math.abs(lv),1.5))/a.sc;a.f=(a.f??a.ph)+dt*vs/Math.max(.2,Athlete.stride(vs,a.gs));a.gyy=.05;if(a.fk!==1)P=vs>.5?gait(a.f*2*PI+1.7,a.k==='run'):stand(ex)}
    else if(a.k==='kid'){let dx=a.tx-a.x,dz=a.tz-a.z,d=Math.hypot(dx,dz);if(d<.5||(a.tt-=dt)<0){const q=M.playground[Math.floor(Math.random()*M.playground.length)],k=Math.random()*.8;a.tx=kidC[0]+(q[0]-kidC[0])*k;a.tz=kidC[1]+(q[1]-kidC[1])*k;a.tt=6;a.v=Math.random()<.2?1:1.8+Math.random()*1.1}
      else{const sl=[kidC[0]+4,kidC[1]-6],sx=a.x-sl[0],sz=a.z-sl[1],sd=Math.hypot(sx,sz);dx/=d;dz/=d;if(sd<3.2){dx+=sx/sd*1.4;dz+=sz/sd*1.4}const w=Math.atan2(-dx,-dz);a.h+=wrap(w-a.h)*(1-Math.exp(-dt*4));if(!(a.stun>t)){a.x-=Math.sin(a.h)*a.v*dt;a.z-=Math.cos(a.h)*a.v*dt}}
      a.ph+=dt*a.v*5.2;a.gyy=.06;vs=a.stun>t?0:a.v/a.sc;a.f=(a.f||0)+dt*vs/Math.max(.2,Athlete.stride(vs,a.gs));if(a.fk!==1)P=a.stun>t?stand(ex):gait(a.ph,true)}
    else if(a.k==='sit'){a.x=a.b[0];a.z=a.b[1];a.h=a.b[2];a.gyy=0;if(a.fk!==1){P=sit(t+a.i);if(a.lookT>t||Math.abs(a.look)>.1)P.turn=a.look}}
    else{ // đứng tại chỗ: nói chuyện, chụp ảnh, tập thể dục; né sang bên rồi trở lại
      const ax=a.tgT>t?a.ax:0,az=a.tgT>t?a.az:0;a.ox??=0;a.oz??=0;const dx=ax-a.ox,dz=az-a.oz,d=Math.hypot(dx,dz),st=Math.min(d,1.35*dt);if(d>.01){a.ox+=dx/d*st;a.oz+=dz/d*st}vs=d>.03&&dt?1.2:0;a.f=(a.f||0)+dt*vs/1.3;a.x=a.bx+a.ox;a.z=a.bz+a.oz;a.h=a.bh;a.gyy=groundY(a.x,a.z);
      if(a.k==='tai'){const u=(1-Math.cos(bt*PI/2))/2,sw=Math.sin(bt*PI/8),q=(a.go=ease(a.go??1,a.tgT>t?0:1,4,dt));ex.drop=.075*Math.sin(bt*PI/2)**2*q;ex.side=.05*sw*q;ex.tilt=.16*sw*q;if(a.fk!==1){P=stand({...ex,raise:(.12+2.55*u)*q+.1})}const X=exArms(u);X.w=q;ex.l=ex.r=X}
      else if(a.k==='photo'){if(a.shoot){const X={w:1,o:[-.09,.05,.36],a:[-.12,.9,.35],p:[-.35,0,-1],e:[.5,-.9,.1],c:.55};ex.r=X;ex.l={...X,o:[-.13,.03,.34]};if(a.fk!==1)P=stand({...ex,fwd:1})}else{ex.r={w:1,o:[.08,.14,.24],a:[.05,1,.05],p:[0,0,1],e:[.7,-.8,0],c:.35};ex.tilt=.08*Math.sin(t*.7);if(a.fk!==1)P=wave(stand(ex),1,0)}}
      else{const w=Math.max(0,Math.sin(t*.55+a.i*2.1));ex[a.i%2?'r':'l']={w:Math.min(1,w*1.6),o:[.02,-.27+.05*Math.sin(t*3.1+a.i),.3+.03*Math.sin(t*2.3)],a:[-.2,.25+.2*Math.sin(t*3.1+a.i),1],p:[-.4,.9,0],e:[.3,-1,-.4],c:.3};ex.nod=Math.max(nod,Math.sin(t*.9+a.i)>.82?Math.sin(t*6)**2*.5:0);ex.side=.02*Math.sin(t*.4+a.i);if(a.fk!==1)P=stand(ex)}}
    if(a.wv>.01){ex.r={w:a.wv,o:[.17,.27,.13],a:[.30*Math.sin(t*11),1,.05],p:[0,0,1],e:[.8,-.6,0],c:.05};if(P&&a.k!=='sit'&&a.k!=='kid')wave(P,a.wv,t)}
    if(P&&(a.k==='run'||a.k==='walk'))P.turn=a.look;
    a.vx=dt&&px!==undefined?(a.x-px)/dt:0;a.vz=dt&&px!==undefined?(a.z-pz)/dt:0;if(Math.hypot(a.vx,a.vz)>6)a.vx=a.vz=0;
    o3.position.set(a.x,a.gyy,a.z);o3.rotation.set(0,a.h,0);o3.scale.setScalar(a.sc??1);o3.updateMatrix();
    if(a.full){const A=a.full;a.fk=Math.max(0,Math.min(1,a.fk+(a.want?dt:-dt)/.45));if(a.fk===0&&!a.want){A.group.visible=false;A.used=false;a.full=null}else{A.group.visible=true;A.setFade(a.fk);A.phone.visible=!!a.shoot&&a.fk>.5;A.group.position.copy(o3.position);A.group.rotation.y=a.h+PI;A.group.scale.setScalar(a.sc??1);
        if(a.k==='sit')A.sit(1,t+a.i,0,ex);else{A.move(a.f||0,vs,t+a.i,ex);const st=Math.floor((a.f||0)*2);if(st!==a.st){a.st=st;const d=Math.hypot(a.x-pos.x,a.z-pos.z);if(d<14&&vs>.5)snd.shot('step0',a.k==='run'?.5:.25,.9+Math.random()*.2,[a.x,0,a.z],2)}}}}
    if(P&&seen(a.x,a.z,PV))ppl.put(a.i,o3.matrix,P);else ppl.hide(a.i)}}
// phản ứng, tính 10 lần mỗi giây
let socT=0,cheer=6,sayT=0;
const dodge=(a,x,z,amt,sec)=>{const t=U.t.value;if(a.nx!==undefined){let g=Math.sign(x*a.nx+z*a.nz)||1;const o=a.o+g*amt;if(blocked(a.x+a.nx*g*amt,a.z+a.nz*g*amt))g=-g;a.tg=g*amt}else{const L=Math.hypot(x,z)||1;a.ax=x/L*amt;a.az=z/L*amt}a.tgT=t+sec};
function say(a,list,gain){if(sayT>0||!snd.ready&&!window.APP)return;const n=list[Math.floor(Math.random()*list.length)];snd.shot(n,gain??1.15,.93+((a.i??3)*37%10)/10*.17,[a.x,1.6,a.z],4);sayT=2;if(window.APP)APP.said=[...(APP.said||[]),n]}
function social(dt){sayT-=dt;if((socT+=dt)<.1)return;socT=0;const t=U.t.value,v=Math.abs(speed),sg=speed<0?-1:1,fx=-Math.sin(heading)*sg,fz=-Math.cos(heading)*sg,vx=fx*v,vz=fz*v,B=mode==='bike';
  const near=[];
  for(const a of actors){if(a.x===undefined)continue;const rx=a.x-pos.x,rz=a.z-pos.z,d=Math.hypot(rx,rz);if(d<45)near.push(a);if(d>22||rest)continue;
    const wx=a.vx-vx,wz=a.vz-vz,w2=wx*wx+wz*wz,ts=w2>.2?-(rx*wx+rz*wz)/w2:99,mx=rx+wx*ts,mz=rz+wz*ts,miss=Math.hypot(mx,mz),f=rx*fx+rz*fz,l=rx*-fz+rz*fx,opp=(a.vx*fx+a.vz*fz)<-.5;
    if(v>1&&ts>0&&ts<2.6&&miss<(B?1.15:1)&&f>0){if(a.k!=='sit'){if(!(a.tgT>t+.3)){const s=Math.abs(l)>.08?Math.sign(l):(a.i%2?1:-1);dodge(a,-fz*s,fx*s,1.25,2)}}a.lookT=t+1.8;if(ts<1.9&&!(a.mu>t)){a.mu=t+9;say(a,['m_can','f_can','f_tu','m_dung'])}}
    else if(opp&&f>1&&f<9&&Math.abs(l)<4.5&&v>1.2&&a.k!=='kid'&&!(a.gr>t)){a.gr=t+40;a.lookT=t+2.4;if(a.k==='run'||Math.random()<.35)a.waveT=t+1.5;else a.nodT=t+1.35;if(a.k==='run'&&cheer<t){cheer=t+20;say(a,B?['m_co','f_co']:['m_co','m_nhanh','f_co'])}}
    else if(d<3.2&&!(a.gr>t)&&(a.k==='sit'||a.k==='talk')){a.gr=t+25;a.lookT=t+2;a.nodT=t+1.2}}
  // người tránh người
  const mov=near.filter(a=>a.nx!==undefined);for(const a of mov){if(a.tgT>t)continue;for(const b of near){if(a===b||b.k==='kid')continue;const rx=b.x-a.x,rz=b.z-a.z;if(rx*rx+rz*rz>60)continue;const wx=b.vx-a.vx,wz=b.vz-a.vz,w2=wx*wx+wz*wz,ts=w2>.05?-(rx*wx+rz*wz)/w2:99;if(ts<0||ts>3)continue;const mx=rx+wx*ts,mz=rz+wz*ts;if(mx*mx+mz*mz>.7)continue;const av=Math.hypot(a.vx,a.vz)||1,ux=a.vx/av,uz=a.vz/av;if(rx*ux+rz*uz<0)continue;const same=ux*b.vx+uz*b.vz>.3,l=rx*-uz+rz*ux,s=Math.abs(l)>.15?-Math.sign(l):same?-1:1;dodge(a,-uz*s,ux*s,same?1.1:.65,2.2);break}}
  // xe đạp khác tránh người
  for(const n of npcB){const p=n.gr.position,h=n.h??0,ux=Math.sin(h),uz=Math.cos(h);let tg=0;for(const b of[...near,{x:pos.x,z:pos.z,me:1}]){const rx=b.x-p.x,rz=b.z-p.z,f=rx*ux+rz*uz,l=rx*uz-rz*ux;if(f<-1||f>11||Math.abs(l-(0))>1.15)continue;tg=l>0?-1.5:1.5;if(b.me&&f>0&&!(n.mu>t)){n.mu=t+15;say({x:p.x,z:p.z,i:3},['m_nho'])}break}n.tg=tg}}
// bấm chuông: người phía trước dạt sang bên
function ring(){const t=U.t.value,fx=-Math.sin(heading),fz=-Math.cos(heading);let first=true;for(const a of actors){if(a.x===undefined)continue;const rx=a.x-pos.x,rz=a.z-pos.z,f=rx*fx+rz*fz,l=rx*-fz+rz*fx;if(f<0||f>17||Math.abs(l)>2.6)continue;a.lookT=t+1.6;if(a.k!=='sit'&&a.k!=='kid'){const s=Math.abs(l)>.08?Math.sign(l):1;dodge(a,-fz*s,fx*s,1.4,3.2)}if(first||Math.random()<.35)a.waveT=t+1.7;first=false}for(const b of flock)if(Math.hypot(b.x-pos.x,b.z-pos.z)<9)b.scare=1}
// va chạm với người, cây, đèn, ghế
const cells=new Map(),ck=(x,z)=>Math.floor(x/4)*4096+Math.floor(z/4);
function obst(x,z,r,h=9,sh=0){const c={x,z,r,h,sh},k=ck(x,z);(cells.get(k)||cells.set(k,[]).get(k)).push(c)}
function bump(power,a){const t=U.t.value;shake=Math.min(1,.35+power*.2);snd.shot('thud',Math.min(1,.4+power*.15),.9+Math.random()*.2);try{navigator.vibrate?.(60)}catch{}if(a){a.stun=t+1.3;a.lookT=t+2.4;a.mu=t+6;sayT=0;say(a,['m_dung','f_tu','m_can'])}if(window.APP)APP.bumps=(APP.bumps||0)+1}
function collide(dt){const t=U.t.value,B=mode==='bike',fx=-Math.sin(heading),fz=-Math.cos(heading),sg=Math.sign(speed)||1;
  const pts=B?[[.55,.24],[0,.3],[-.4,.22]]:[[0,.27]];
  const hit=(x,z,r,a)=>{for(const[o,pr]of pts){const cx=pos.x+fx*o,cz=pos.z+fz*o,dx=cx-x,dz=cz-z,d=Math.hypot(dx,dz)||.001,R=r+pr;if(d>=R)continue;const nx=dx/d,nz=dz/d,ox=pos.x+nx*(R-d),oz=pos.z+nz*(R-d);if(!blocked(ox,oz)){pos.x=ox;pos.z=oz}
      const c=-(fx*nx+fz*nz)*sg,ap=Math.abs(speed)*c-(a?(a.vx||0)*-nx+(a.vz||0)*-nz:0)*-1*0;if(c>.05){if(Math.abs(speed)*c>1&&!((a?a.bT:hitT)>t)){a?a.bT=t+2:hitT=t+.7;bump(Math.abs(speed)*c,a);speed*=.15}else speed*=Math.max(0,1-c*c*Math.min(1,dt*18))}return true}};
  if(jy<1.2)for(const a of actors){if(a.x===undefined||Math.abs(a.x-pos.x)>2.2||Math.abs(a.z-pos.z)>2.2)continue;hit(a.x,a.z,a.k==='kid'?.18:a.k==='sit'?.1:.22,a)}
  for(const n of npcB){const p=n.gr.position;if(Math.hypot(p.x-pos.x,p.z-pos.z)<2.5){n.x=p.x;n.z=p.z;if(hit(p.x,p.z,.32,n))n.hold=t+1.2}}
  const X=Math.floor(pos.x/4),Z=Math.floor(pos.z/4);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const L=cells.get((X+i)*4096+Z+j);if(L)for(const c of L){if(c.h<jy+.38||(air&&c.sh&&c.h<1.15))continue;hit(c.x,c.z,c.r)}}}
let hitT=0;
let jy=0,vy=0,air=false,land=0,airK=0,jSide=1;
const lowAt=(x,z,pad)=>{const X=Math.floor(x/4),Z=Math.floor(z/4);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const L=cells.get((X+i)*4096+Z+j);if(L)for(const c of L)if(c.sh&&c.h<1.15&&Math.hypot(c.x-x,c.z-z)<c.r+pad)return c}return null};
function jump(p){if(air||rest)return;if(!p&&mode==='run'&&spot&&spot.k==='climb'){useSpot();return}air=true;vy=p||(mode==='bike'?2.7:3.25);jSide=-jSide;snd.shot('out',.5,1.25);snd.shot('step'+surf,.6,1.15);if(window.APP)APP.jumps=(APP.jumps||0)+1}
function airborne(dt){airK=ease(airK,air?1:0,air?14:11,dt);land=Math.max(0,land-dt*3.4);const v=Math.abs(speed);
  if(!air){ // thấy bụi thấp ngay trước mặt thì tự nhảy qua
    if(speed>1){const fx=-Math.sin(heading),fz=-Math.cos(heading),r=mode==='bike'?.75:.3,d=r+v*.17;const c=lowAt(pos.x+fx*d,pos.z+fz*d,.28)||lowAt(pos.x+fx*(d-.25),pos.z+fz*(d-.25),.2);if(c&&(c.x-pos.x)*fx+(c.z-pos.z)*fz>0){speed=Math.max(speed,2.4);jump(Math.sqrt(19.6*Math.max(.32,c.h-(mode==='bike'?.12:.2))))}}return}
  jy+=vy*dt;vy-=9.81*dt;if(jy<=0&&vy<0){jy=0;const c=lowAt(pos.x,pos.z,.12);if(c){speed=Math.max(speed,2);vy=Math.sqrt(19.6*Math.max(.3,c.h-.25));snd.shot('step2',.7);return}air=false;land=Math.min(1,.35+Math.abs(vy)*.17);snd.shot('step'+surf,.95,.82);snd.shot('thud',mode==='bike'?.45:.2,1.3);if(mode==='bike')jog=1}}
// mặt đường đổi: cỏ và gạch làm chậm, rung nhẹ
const SLOW={bike:[1,.9,.5],run:[1,.97,.74]};
function terrain(dt){if((surfT+=dt)>.12){surfT=0;const s=surface(pos.x,pos.z);if(s!==surf){if(Math.abs(speed)>1.2){jog=1;if(mode==='bike')snd.shot('thud',.22,1.5)}surf=s}}
  jog=Math.max(0,jog-dt*5);shake=Math.max(0,shake-dt*2.6);const v=Math.abs(speed),a=(mode==='bike'?[0.0008,.004,.011]:[0,.001,.005])[surf]*Math.min(1,v/3);
  rough=(Math.sin(wheel*9.1)+Math.sin(wheel*14.7+1)*.7+Math.sin(wheel*23.3+2)*.4)*a+Math.sin(jog*PI)*.022*(mode==='bike'?1:.4)}
let rough=0;
// ---- nghỉ ghế, uống nước ----
let rest=null,spot=null,useT=0;const taps=[];
function findSpot(){spot=null;if(rest)return;if(mode==='run'&&FN.length){let b=1.15;for(const q of FN){const d=Math.hypot(q.x-pos.x,q.z-pos.z);if(d<b){b=d;spot={k:'climb',q}}}if(spot)return}if(Math.abs(speed)>2.2)return;let b=2.7;for(const q of taps){const d=Math.hypot(q[0]-pos.x,q[1]-pos.z);if(d<b){b=d;spot={k:'drink',q}}}for(const q of benches){if(actors.some(a=>a.b===q))continue;const d=Math.hypot(q[0]-pos.x,q[1]-pos.z);if(d<b){b=d;spot={k:'sit',q}}}}
function useSpot(){if(rest){if(rest.k==='sit'&&rest.p==='stay'){rest.p='up';rest.t=0}return}if(!spot)return;if(spot.k==='climb'){const q=spot.q,sd=(pos.x-q.x)*q.nx+(pos.z-q.z)*q.nz>0?1:-1,h=Math.atan2(q.nx*sd,q.nz*sd),tx=-q.nz,tz=q.nx,al=Math.max(-.5,Math.min(.5,(pos.x-q.x)*tx+(pos.z-q.z)*tz)),fxx=q.x+tx*al,fzz=q.z+tz*al;speed=0;vS=0;auto=0;ui();rest={k:'climb',p:'climb',t:0,mix:0,e:0,b:{x:fxx,z:fzz,h},to:{x:fxx-q.nx*sd*.55,z:fzz-q.nz*sd*.55,h},s:0,q:[fxx,fzz,h]};if(window.APP)APP.climbs=(APP.climbs||0)+1;return}const[x,z,r]=spot.q,o=spot.k==='sit'?.42:.52,fx=-Math.sin(r),fz=-Math.cos(r);speed=0;vS=0;auto=0;ui();
  const to={x:x+fx*o,z:z+fz*o,h:spot.k==='sit'?r:wrap(r+PI)},from={x:pos.x,z:pos.z,h:heading};rest={k:spot.k,p:'go',t:0,q:spot.q,from,to,T:Math.max(.5,Math.hypot(to.x-from.x,to.z-from.z)/1.15),b:{...from},f:0,e:0,mix:0,g:0};intro=Math.max(intro,FLY)}
function resting(dt){const R=rest;R.t+=dt;R.mix=ease(R.mix,R.p==='back'?0:1,3,dt);if(R.k==='climb'){const n=[.25,.45,.75,1.05,1.7];while(R.s<n.length&&R.t>n[R.s]){snd.shot(R.s===4?'thud':'step1',R.s===4?.6:.4,.8+Math.random()*.3);if(R.s===1)snd.shot('in',.6);if(R.s===3)snd.shot('out',.7);R.s++}edge.hr=Math.min(175,edge.hr+dt*6);edge.tick(dt,{v:0,mode,max:1,up:false,d:0,x:pos.x,z:pos.z,h:heading,sig:0});if(R.t>=2.05){pos.x=R.to.x;pos.z=R.to.z;heading=R.to.h;ch=heading;land=.8;rest=null}return}const walk=(A,B,k)=>{const dx=B.x-A.x,dz=B.z-A.z,d=Math.hypot(dx,dz),e=k*k*(3-2*k),h0=d>.3?Math.atan2(-dx,-dz):A.h;R.b.x=A.x+dx*e;R.b.z=A.z+dz*e;const w=k<.72?h0:B.h;R.b.h+=wrap(w-R.b.h)*(1-Math.exp(-dt*8));R.v=d/R.T*6*k*(1-k);R.f+=dt*R.v/Math.max(.25,Athlete.stride(R.v))};
  if(R.p==='go'){walk(R.from,R.to,Math.min(1,R.t/R.T));if(R.t>=R.T+.25){R.p='down';R.t=0;R.v=0;Object.assign(R.b,R.to)}}
  else if(R.p==='down'){R.e=Math.min(1,R.t/(R.k==='sit'?1:.7));if(R.e>=1){R.p='stay';R.t=0;if(R.k==='drink')R.wt=snd.on&&snd.loop('pour',[R.q[0],.9,R.q[1]],2);if(R.wt)snd.set(R.wt,.8)}}
  else if(R.p==='stay'){if(R.k==='drink'){if(R.t>R.g*.62+.5&&R.t<3.6){R.g++;snd.shot('gulp',.8,.92+Math.random()*.16)}edge.hr=ease(edge.hr,70,.35,dt);if(R.t>4){R.p='up';R.t=0;R.wt&&R.wt.stop();R.wt=null}}else if(keys.up||keys.down||keys.left||keys.right){R.p='up';R.t=0}}
  else if(R.p==='up'){R.e=1-Math.min(1,R.t/.9);if(R.e<=0){if(mode==='run'){pos.x=R.to.x;pos.z=R.to.z;heading=R.to.h;rest=null;stream.visible=false;return}R.p='back';R.t=0;R.from2={...R.b}}}
  else{walk(R.from2,R.from,Math.min(1,R.t/R.T));if(R.t>=R.T+.15){rest=null;stream.visible=false;return}}
  stream.visible=R.k==='drink'&&R.p==='stay';if(stream.visible){stream.position.set(R.q[0],0,R.q[1]);stream.rotation.y=R.q[2]}
  edge.tick(dt,{v:0,mode,max:1,up:false,d:0,x:pos.x,z:pos.z,h:heading,sig:0,rest:R.k==='sit'&&R.p==='stay'})}
function restPose(){const R=rest;if(R.k==='climb'){const g=me.group;myCyc.root.visible=false;me.group.visible=true;g.position.set(R.b.x,groundY(R.b.x,R.b.z)-.02,R.b.z);g.rotation.set(0,R.b.h+PI,0);me.head(true);me.climb(Math.min(1,R.t/2.05),1.36);return}const A=mode==='bike'?myCyc:me,g=A.group,gy=groundY(R.b.x,R.b.z),t=U.t.value;if(mode==='bike'){const r=myCyc.root;r.position.copy(pos);r.rotation.set(0,heading+PI,-.05,'YXZ');r.updateMatrixWorld();bikeM.set(ph,wheel);bikeM.lamps(0,0,0);o3.position.set(R.b.x,gy,R.b.z);o3.rotation.set(0,R.b.h+PI,0);o3.scale.setScalar(1);o3.updateMatrix();o3.matrix.premultiply(r.matrixWorld.clone().invert());o3.matrix.decompose(g.position,g.quaternion,g.scale)}else{g.position.set(R.b.x,gy,R.b.z);g.rotation.set(0,R.b.h+PI,0)}
  A.head(true);const e=R.e*R.e*(3-2*R.e);if(R.k==='sit'&&R.p!=='go'&&R.p!=='back')A.sit(R.e,t,gy,{look:.45*Math.sin(t*.35)*e});else{const X={w:e,o:[-.05,-.24,.43],a:[-.2,-.1,1],p:[-.2,-1,0],e:[.5,-.7,-.4],c:.4};A.move(R.f,R.v||0,t,R.k==='drink'?{lean:1.05*e,nod:.55*e,drop:.05*e,r:X}:{})}}
// ---- chim đậu dưới đất, bay lên khi tới gần ----
const flock=[];let fowl,fowlF;
function makeFowl(){const g=K.sparrow(),p=g.attributes.position,w=new Float32Array(p.count);for(let i=0;i<w.length;i++)w[i]=i>=p.count-12?1:0;g.setAttribute('wg',new T.BufferAttribute(w,1));
  const spots=[[plaza.c[0]+9,plaza.c[1]-6],[axis[22][0]+1.4,axis[22][1]],[paths[0].pts[70][0],paths[0].pts[70][1]],[paths[0].pts[330][0]+1,paths[0].pts[330][1]],[forecourt[10][0]*.5+fountain.c[0]*.5,forecourt[10][1]*.5+fountain.c[1]*.5],[paths[3].pts[210][0],paths[3].pts[210][1]]];
  spots.forEach((s,k)=>{for(let i=0;i<[5,7,9][quality];i++){const x=s[0]+(rnd()-.5)*4.5,z=s[1]+(rnd()-.5)*4.5;flock.push({k,x,z,hx:x,hz:z,y:0,h:rnd()*6.28,ph:rnd()*9,st:0,t:rnd()*3,sc:1.25+rnd()*.5})}});
  fowlF=new T.InstancedBufferAttribute(new Float32Array(flock.length*2),2);g.setAttribute('fl',fowlF);const m=std({vertexColors:true,roughness:.8,side:T.DoubleSide});
  patch(m,v=>{v.vertexShader=v.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nif(wg>.5){float s=fl.x;transformed.x*=mix(.12,1.,s);transformed.y+=abs(position.x)*sin(uT*44.+fl.y)*1.5*s;}')},null,'','attribute float wg;attribute vec2 fl;');
  fowl=new T.InstancedMesh(g,m,flock.length);fowl.frustumCulled=false;fowl.castShadow=false;fowl.receiveShadow=true;scene.add(fowl)}
function birdsGround(dt){const v=Math.abs(speed);let n=0,heard=null;for(const b of flock){const dx=b.x-pos.x,dz=b.z-pos.z,d=Math.hypot(dx,dz);
    if(b.st===0){if(b.scare||d<2.2+v*.55&&v>.4||shake>.3&&d<7){b.scare=0;b.st=1;b.t=0;const a=Math.atan2(dx,dz)+(Math.random()-.5)*1.1;b.vx=Math.sin(a)*(3.5+Math.random()*2);b.vz=Math.cos(a)*(3.5+Math.random()*2);b.vy=3.2+Math.random()*1.4;b.wait=9+Math.random()*7;heard=b;for(const c of flock)if(c.k===b.k&&!c.st&&Math.random()<.5)c.scare=1}
      else{b.t-=dt;if(b.t<0){b.t=.6+Math.random()*2.4;b.hop=Math.random()<.45?.22:0;if(b.hop)b.h+=(Math.random()-.5)*2.4}if(b.hop>0){b.hop-=dt;if(Math.hypot(b.x-b.hx,b.z-b.hz)>2.6)b.h=Math.atan2(-(b.hx-b.x),-(b.hz-b.z));b.x-=Math.sin(b.h)*dt*1.1;b.z-=Math.cos(b.h)*dt*1.1}}}
    else if(b.st===1){b.t+=dt;b.x+=b.vx*dt;b.z+=b.vz*dt;b.y+=b.vy*dt;b.vy=ease(b.vy,b.y>9?0:1.6,.8,dt);b.h+=wrap(Math.atan2(-b.vx,-b.vz)-b.h)*Math.min(1,dt*8);if(b.t>b.wait&&Math.hypot(b.hx-pos.x,b.hz-pos.z)>16){b.st=2;b.t=0;b.fx=b.x;b.fy=b.y;b.fz=b.z;if(Math.hypot(b.x-b.hx,b.z-b.hz)>60){b.fx=b.hx+(Math.random()-.5)*30;b.fz=b.hz+(Math.random()-.5)*30;b.fy=11}}}
    else{b.t+=dt/3.6;const k=Math.min(1,b.t),e=k*k*(3-2*k),ox=b.x,oz=b.z;b.x=b.fx+(b.hx-b.fx)*e;b.z=b.fz+(b.hz-b.fz)*e;b.y=b.fy*(1-e);b.h+=wrap(Math.atan2(-(b.x-ox),-(b.z-oz))-b.h)*Math.min(1,dt*6);if(k>=1){b.st=0;b.y=0;b.t=1}}
    if(d<60&&seen(b.x,b.z,60)){const pk=b.st===0&&b.hop<=0&&Math.sin(U.t.value*7+b.ph)>.35&&Math.sin(U.t.value*.9+b.ph*3)>.1?.75:0;o3.position.set(b.x,groundY(b.hx,b.hz)+b.y+(b.hop>0?.05*Math.sin(b.hop*28)**2:0),b.z);o3.rotation.set(-pk+(b.st===1?.35:0),b.h,0,'YXZ');o3.scale.setScalar(b.sc);o3.updateMatrix();o3.matrix.toArray(fowl.instanceMatrix.array,n*16);fowlF.array[n*2]=b.st?1:0;fowlF.array[n*2+1]=b.ph;n++}}
  o3.rotation.order='XYZ';fowl.count=n;fowl.instanceMatrix.needsUpdate=true;fowlF.needsUpdate=true;if(heard&&U.t.value>(flapT??0)){flapT=U.t.value+.5;snd.shot('flap',1,.95+Math.random()*.15,[heard.x,.6,heard.z],3);if(window.APP)APP.flew=(APP.flew||0)+1}}
let flapT=0;
function makeRays(){if(!quality)return;const pick2=trees.filter((t,i)=>t.v!==4&&i%5===0&&G.inside(t.x,t.z,park)).slice(0,70),g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,-.5,1,0,.5,1,0],3));g.setIndex([0,1,2,2,1,3]);const o=[];for(const t of pick2)for(let k=0;k<3;k++)o.push(t.x+(rnd()-.5)*5,t.z+(rnd()-.5)*5,.5+rnd()*1.1,rnd()*6);g.setAttribute('off',new T.InstancedBufferAttribute(new Float32Array(o),4));g.instanceCount=o.length/4;
  rays=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{S:{value:SUN},t:U.t,C:{value:sun.color}},vertexShader:'attribute vec4 off;uniform vec3 S;uniform float t;varying vec2 v;varying float a;void main(){vec3 b=vec3(off.x,0.,off.y),V=normalize(cameraPosition-b),sd=normalize(cross(S,V));float L=6.2/max(S.y,.25);vec3 p=b+S*position.y*L+sd*position.x*off.z;v=vec2(position.x+.5,position.y);vec4 m=viewMatrix*vec4(p,1.);float d=-m.z;a=smoothstep(2.,9.,d)*smoothstep(75.,35.,d)*(.55+.45*sin(t*.35+off.w))*pow(max(dot(-V,S)*.5+.5,0.),2.);gl_Position=projectionMatrix*m;}',fragmentShader:'uniform vec3 C;varying vec2 v;varying float a;void main(){float e=sin(v.x*3.1416);gl_FragColor=vec4(C*.34*a*e*e*smoothstep(0.,.18,v.y)*smoothstep(1.,.55,v.y),1.);}'}));rays.frustumCulled=false;scene.add(rays);small.push(rays)}
// ---- lá rơi ----
function leavesFall(){const n=[70,150,300][quality],g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,0,.02,-.22,.5,0,0, -.5,0,0,.5,0,0,0,.02,.22],3));g.setAttribute('normal',new T.Float32BufferAttribute(Array(6).fill([0,1,0]).flat(),3));const o=new Float32Array(n*4);for(let i=0;i<o.length;i++)o[i]=rnd();g.setAttribute('off',new T.InstancedBufferAttribute(o,4));g.instanceCount=n;
  const m=std({side:T.DoubleSide,roughness:.8});patch(m,s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`float cy=11.+off.z*7.,k=fract(uT/cy+off.w),fall=smoothstep(0.,.62,k),y=mix(5.6,.03,fall);vec2 dr=WD*(fall*2.6+.25*sin(k*30.+off.z*9.)*(1.-fall));
    vec2 wp=mod(off.xy*30.-uCam.xz,30.)-15.;vec2 bs=wp+uCam.xz;vec4 mk=texture2D(uMask,(bs-vec2(${MC[0]}.,${MC[1]}.))/${MS}.+.5);float on=step(.10,mk.g)*smoothstep(1.,.93,k);
    float a=off.z*40.+(1.-fall)*uT*2.4,b=(1.-fall)*sin(uT*3.1+off.w*20.)*1.1;vec3 q=position*(.055+.05*off.z);q=vec3(q.x,q.y*cos(b)-q.z*sin(b),q.y*sin(b)+q.z*cos(b));q=vec3(q.x*cos(a)+q.z*sin(a),q.y,q.z*cos(a)-q.x*sin(a));vec3 transformed=q*on+vec3(bs.x+dr.x,on>.01?y+.03:-9.,bs.y+dr.y);vH=off.z;`).replace('#include <project_vertex>',WP)},s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','diffuseColor.rgb=mix(vec3(.42,.20,.03),mix(vec3(.50,.38,.05),vec3(.16,.22,.03),step(.7,vH)),fract(vH*3.7));')},'varying float vH;','attribute vec4 off;varying float vH;');
  const x=new T.Mesh(g,m);x.frustumCulled=false;x.receiveShadow=true;scene.add(x);small.push(x)}
// ---- đèn tự sáng lúc hoàng hôn ----
let lights=[],LMP;
function makeLights(lm){const n=lm.length,bl=[],o=new T.Object3D();for(const[x,z,r]of lm)for(const s of[-1,1])bl.push([x+Math.cos(r)*.62*s,z-Math.sin(r)*.62*s]);
  const b=new T.InstancedMesh(new T.SphereGeometry(.128,12,8),new T.MeshBasicMaterial({color:new T.Color(2.6,2.0,1.15),fog:false}),bl.length);bl.forEach((q,i)=>{o.position.set(q[0],4.56,q[1]);o.updateMatrix();b.setMatrixAt(i,o.matrix)});b.frustumCulled=false;scene.add(b);culled(b,[90,130,400][quality]);
  const[c,g]=X.cv(128,128),gd=g.createRadialGradient(64,64,0,64,64,64);gd.addColorStop(0,'rgba(255,255,255,1)');gd.addColorStop(.18,'rgba(255,255,255,.42)');gd.addColorStop(.5,'rgba(255,255,255,.10)');gd.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gd;g.fillRect(0,0,128,128);const tx=new T.CanvasTexture(c);
  const pg=new T.BufferGeometry();pg.setAttribute('position',new T.Float32BufferAttribute(bl.flatMap(q=>[q[0],4.56,q[1]]),3));const h=new T.Points(pg,new T.PointsMaterial({map:tx,size:2.3,color:0xffc070,transparent:true,opacity:.75,depthWrite:false,blending:T.AdditiveBlending}));scene.add(h);
  lights=[b,h];
  const[mc,mg]=X.cv(1024,1024),f=1024/MS,px=(x,z)=>[(x-MC[0])*f+512,(z-MC[1])*f+512],spot3=(x,z,r,col,k)=>{const p=px(x,z),R=r*f,q=mg.createRadialGradient(...p,0,...p,R);for(let i=0;i<=8;i++){const u=i/8,v=k*Math.pow(1/(1+u*u*7),1.5)*(1-u*u);q.addColorStop(u,`rgba(${col},${Math.max(0,v).toFixed(3)})`)}mg.fillStyle=q;mg.fillRect(p[0]-R,p[1]-R,2*R,2*R)};
  mg.fillStyle='#000';mg.fillRect(0,0,1024,1024);mg.globalCompositeOperation='lighter';for(const[x,z]of lm)spot3(x,z,13,'255,176,92',.62);for(const[x,z]of stl)spot3(x,z,21,'255,205,140',.72);spot3(...fountain.c,19,'120,165,255',.95);spot3(...east.c,12,'120,160,255',.4);
  {const P=[],C=[];for(let i=0;i<900;i++){const y=.06+.94*rnd(),a=rnd()*6.283,r=Math.sqrt(1-y*y),k=Math.pow(rnd(),3)*.9+.1;P.push(Math.cos(a)*r*1400,y*1400,Math.sin(a)*r*1400);C.push(k*(.8+.2*rnd()),k*.92,k)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));stars=new T.Points(g,new T.PointsMaterial({size:1.7*Math.min(devicePixelRatio,2),sizeAttenuation:false,vertexColors:true,fog:false,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));stars.frustumCulled=false;scene.add(stars)}
  NU.uLamp.value=new T.CanvasTexture(mc);NU.uLamp.value.flipY=false;
  if(stl.length){const s2=new T.InstancedMesh(new T.BoxGeometry(.6,.05,.22),b.material,stl.length),pp=[];stl.forEach(([x,z],i)=>{o.position.set(x,8.99,z);o.rotation.y=stl[i][2];o.updateMatrix();s2.setMatrixAt(i,o.matrix);pp.push(x,8.95,z)});s2.frustumCulled=false;scene.add(s2);const g2=new T.BufferGeometry();g2.setAttribute('position',new T.Float32BufferAttribute(pp,3));const h2=new T.Points(g2,new T.PointsMaterial({map:tx,size:3.6,color:0xffd9a0,transparent:true,opacity:.8,depthWrite:false,blending:T.AdditiveBlending}));scene.add(h2);lights.push(s2,h2)}
  setLights()}
const stl=[],setLights=()=>{const n=tod>=2;if(stars)stars.visible=tod===3;lights.forEach(l=>l.visible=n);carL.forEach(l=>l.visible=n);if(birds)birds.visible=tod<3;if(fowl)fowl.visible=tod<3;for(const b of[bikeM,...npcB.map(n=>n.bk)])b?.night(n);rays&&(rays.visible=tod===0||tod===2);if(jets)jets.material.uniforms.nt.value=TOD[tod].nt===1?1:0;NU.uNt.value=TOD[tod].nt||0};
let rays,stars;
let stream;
// ---- vận động viên chi tiết ----
let pickT=0;
function athletes(){
  const[c,g]=X.cv(380,260);g.fillStyle='#f4f4f0';g.fillRect(0,0,380,260);g.fillStyle='#c4151c';g.fillRect(0,0,380,62);g.fillStyle='#fff';g.font='bold 34px sans-serif';g.textAlign='center';g.fillText('CẦU GIẤY RUN',190,44);g.fillStyle='#111';g.font='bold 140px sans-serif';g.fillText('1707',190,205);bib=X.ctex(c);
  edge=new Edge(X);
  const add1=A=>{scene.add(A);return A};
  const kits=[[[.02,.22,.6],[.012,.012,.015]],[[.75,.75,.72],[.3,.02,.03]],[[.015,.3,.1],[.012,.015,.03]],[[.8,.16,.01],[.015,.015,.018]],[[.5,.02,.22],[.012,.012,.015]]];
  const SH=[[.75,.75,.74],[.05,.05,.06],[.35,.08,.07],[.6,.55,.5]];let ui2=0;
  for(const[ty,n]of Object.entries({rm:[1,2,3],rf:[1,2,3],cm:[1,2,3],cf:[1,2,3],om:[1,2,2],of:[1,2,3],km:[1,1,2],kf:[1,1,2]}))for(let i=0;i<n[quality];i++){const A=new Athlete(CHR[ty],{bib,tex:CT[ty],kit:kits[i%5],shoe:SH[ui2++%4]});A.ty=ty;A.group.visible=false;add1(A.group);npcR.push(A);
    if(ty==='of'){const hat=new T.Mesh(new T.ConeGeometry(.235,.15,28,1,true),std({color:0xd9c48a,roughness:.85,side:T.DoubleSide}));hat.position.set(0,CHR.of.top-A.rest.head.y+.005,.02);hat.castShadow=true;hat.visible=false;A.B.head.add(hat);A.hat=hat}
    const ph=new T.Mesh(new T.BoxGeometry(.075,.15,.009),std({color:0x111317,roughness:.25,metalness:.4})),H=A.hands.r;const ax=H.along.clone().cross(H.n);ph.matrix.makeBasis(H.along.clone().cross(ax).negate(),H.along,ax).setPosition(H.along.clone().multiplyScalar(.1).addScaledVector(H.n,.03));ph.matrixAutoUpdate=false;ph.visible=false;A.B.hand_r.add(ph);A.phone=ph}
  makeFowl();leavesFall();makeRays();
  for(let i=0;i<[1,1,2][quality];i++){const A=new Athlete(CHR.cyc,{cyclist:true,bib,tex:CT.cyc,kit:kits[(i*2)%5]}),bk=makeBike(null,[{type:'city',color:0x0f6b6b},{type:'mtb',color:0xe8621c}][i]),gr=new T.Group();gr.add(bk.g,A.group);add1(gr);npcB.push({A,bk,gr,s:paths[0].pts.length*(.3+.45*i),v:5.4+i*.7,a:i*2,d:0})}
  // đàn chim
  const bg=new T.BufferGeometry();bg.setAttribute('position',new T.Float32BufferAttribute([0,0,-.12,.55,0,.06,0,0,.14, 0,0,-.12,0,0,.14,-.55,0,.06],3));
  const bm=new T.MeshBasicMaterial({color:0x22262a,side:T.DoubleSide});patch(bm,v=>{v.vertexShader=v.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.y+=abs(position.x)*sin(uT*7.+instanceMatrix[3].x*.9)*.75;')});
  birds=new T.InstancedMesh(bg,bm,14);birds.frustumCulled=false;scene.add(birds)}
// người chơi: dựng lại mỗi khi đổi đồ
let look=DEF;try{look=fix(JSON.parse(localStorage.getItem('cvl')||'{}'))}catch{look=fix({})}
let gs=null,busy=false,dirty=false;
const sty=o=>({run:o.run,walk:o.walk,step:o.step*o.h/174,arm:o.arm,knee:o.knee,lean:o.lean});let dp=null;const dressMe=()=>{if(busy){dirty=true;return dp}busy=true;return dp=dress1()};async function dress1(){try{do{dirty=false;const o=look=fix(look),d=await build(o),A=new Athlete(d,{bib}),C=new Athlete(d,{cyclist:true,bib}),b=makeBike(edge.tex,{type:o.bike,color:o.bikec,k:d.top/1.77}),rg=new T.Group();
  rg.add(b.g,C.group);C.root=rg;A.group.visible=rg.visible=false;const old=[me,myCyc,bikeM];scene.add(A.group,rg);me=A;myCyc=C;bikeM=b;b.night(tod>=2);gs=sty(o);me.style(gs);
  if(old[0]){old[0].dispose();const r=old[1].root;old[1].dispose();old[2].dispose();r.removeFromParent();old[0].data.tex.dispose()}try{localStorage.setItem('cvl',JSON.stringify(o))}catch{}}while(dirty)}finally{busy=false}}
const cT=0;
const CAP=[4,7,12][quality];let used=0;
function pick(){const c=cam.position,l=actors.filter(a=>a.x!==undefined),lim=[18,28,40][quality];for(const a of l){a.d2=Math.hypot(a.x-c.x,a.z-c.z)*((a.x-c.x)*vw.fx+(a.z-c.z)*vw.fz<-3?2:1);if(a.full&&a.want)a.want=a.d2<lim+7}
  l.sort((a,b)=>a.d2-b.d2);used=npcR.filter(n=>n.used).length;for(const a of l){if(a.d2>lim)break;if(a.full)continue;const A=used<CAP&&npcR.find(n=>!n.used&&n.ty===a.ty);if(A){used++;A.used=true;a.full=A;A.style(a.gs);a.fk=0;a.want=true;const L=ppl.look[a.i];A.kitU.top.set(L.top);A.kitU.sh.set(L.pants);A.kitU.skin.setRGB(.95,.86,.79).multiplyScalar(.88+(a.i%5)*.035);if(A.hat)A.hat.visible=!!a.hat}
    else{const far=l.filter(q=>q.full&&q.want&&(used>=CAP||q.ty===a.ty)).pop();if(far&&far.d2>a.d2+5)far.want=false}}}
function social2(n,dt){n.dl=ease(n.dl||0,n.tg||0,1.6,dt);n.go=ease(n.go??1,n.hold>U.t.value?0:1,3,dt);n.s+=n.v*n.go*dt}
function others(dt){social(dt);birdsGround(dt);if((pickT+=dt)>.4){pickT=0;pick()}
  for(const n of npcB){const L=paths[0].pts;social2(n,dt);const p=samp(L,n.s,true),q=samp(L,n.s+3,true),l=Math.hypot(p.dx,p.dz)||1,off=.5+n.dl,x=p.x+p.dz/l*off,z=p.z-p.dx/l*off,h=Math.atan2(p.dx,p.dz);n.h=h;
    const far=Math.hypot(x-cam.position.x,z-cam.position.z)>[30,45,60][quality];n.gr.visible=!far;n.gr.position.set(x,.055,z);if(!n.gr.visible)continue;
    let e=Math.atan2(q.dx,q.dz)-h;e=Math.atan2(Math.sin(e),Math.cos(e));n.gr.position.set(x,.055,z);n.gr.rotation.set(0,h,-Math.max(-.22,Math.min(.22,e*1.2)),'YXZ');n.a+=dt*8.4*n.go;n.d+=n.v*n.go*dt;n.A.ride(n.bk,n.a);n.bk.set(n.a,n.d)}
  const o=o3,t=U.t.value;for(let i=0;i<14;i++){const a=t*.11+i*.13+(i%3)*.05,r=42+(i*7)%23;o.position.set(plaza.c[0]+Math.cos(a)*r,21+(i%5)*1.4+Math.sin(t*.7+i)*.8,plaza.c[1]+Math.sin(a)*r);o.rotation.set(0,-a,0);o.scale.setScalar(.8);o.updateMatrix();birds.setMatrixAt(i,o.matrix)}birds.instanceMatrix.needsUpdate=true}
// ---- người chơi ----
let mode='bike',view=0,auto=0,heading=0,speed=0,dist=0,time=0,ph=0,runT=0,wheel=0,stopK=1,vS=0,pedal=false,lean=0,steer=0,intro=1e9,sig=0,sigTurn=0,braking=false,blinkOn=false;const pos=new T.Vector3(),keys={};
function reset(){if(rest){rest.wt&&rest.wt.stop();rest=null;stream.visible=false}const p=axis[9];pos.set(p[0]-axN[1]*1.5,.055,p[1]+axN[0]*1.5);heading=Math.atan2(-axN[0],-axN[1]);speed=0}
const blocked=(x,z)=>G.inside(x,z,lakeIn)||solids.some(s=>s.c?Math.hypot(x-s.c[0],z-s.c[1])<s.r+.3:x>s.bb[0]&&z>s.bb[1]&&x<s.bb[2]&&z<s.bb[3]&&G.inside(x,z,s.p))||Math.hypot(x,z)>420;
const lakeIn=M.offset(lake,.75);
let avo=0;let pace=0;const MAXV=()=>mode==='bike'?32/3.6:pace?6.4/3.6:14/3.6;
// chế độ nút gọn: xi nhan tự bật khi rẽ bằng xe, tự tắt khi đi thẳng
let revT=0,joyX=0,pads=0,sgT=0,sgA=false;function autoSig(dt,B,tn){if(pads===1||auto)return;const t=Math.abs(tn)>.55&&B&&speed>1?Math.sign(tn):0;if(t){sgT=Math.max(0,sgT)+dt;if(sgT>.35&&sig!==-t){setSig(-t);sgA=true}}else{sgT=Math.max(-.7,Math.min(0,sgT)-dt);if(sgA&&sgT<=-.7){sgA=false;if(sig)setSig(0)}}}
function step(dt){U.pl.value.set(pos.x,pos.z);if(rest){resting(dt);braking=false;steer=0;lean=0;if((useT+=dt)>.15){useT=0;showUse()}return}terrain(dt);airborne(dt);if((useT+=dt)>.15){useT=0;findSpot();showUse()}const B=mode==='bike';let up=keys.up,tn=Math.max(-1,Math.min(1,(keys.left?1:0)-(keys.right?1:0)-joyX));const brk=keys.brake||(keys.db&&speed>.05),dn=keys.down||(keys.db&&(speed<-.05||revT>.5));revT=keys.db&&!brk?revT+dt:0;autoSig(dt,B,tn);
  if(auto&&!brk){if(!dn)up=true;if(!tn){const L=(auto===2?M.ring:paths[0]).pts;let b=1e9,k=0;for(let i=0;i<L.length;i+=2){const d=(L[i][0]-pos.x)**2+(L[i][1]-pos.z)**2;if(d<b){b=d;k=i}}let av=0;for(const a of actors){if(a.x===undefined)continue;const rx=a.x-pos.x,rz=a.z-pos.z,f=-rx*Math.sin(heading)-rz*Math.cos(heading),l=rx*Math.cos(heading)-rz*Math.sin(heading);if(f>.2&&f<7&&Math.abs(l)<1.1){av=(l>0?-1:1)*1.25;break}}avo=ease(avo,av,3,dt);const w0=L[(k+(b>60?2:7))%L.length],w=[w0[0]+Math.cos(heading)*avo,w0[1]-Math.sin(heading)*avo],h=Math.atan2(-(w[0]-pos.x),-(w[1]-pos.z));let e=h-heading;e=Math.atan2(Math.sin(e),Math.cos(e));tn=Math.max(-1,Math.min(1,e*2.2))}}
  const max=MAXV()*SLOW[mode][surf],cruise=auto&&!keys.up?max*(B?.62:pace?.82:.72):max;
  if(speed>max+.05)speed-=Math.min(speed-max,3.2*dt);
  if(brk)speed+=(speed>0?-1:1)*Math.min(Math.abs(speed),(B?6.5:5)*dt);
  else if(dn){if(speed>.02)speed=Math.max(0,speed-(B?2.4:2)*dt);else speed=Math.max(-.9,speed-1.6*dt)}
  else if(up){if(speed<cruise)speed=Math.min(cruise,speed+(speed<0?3:(B?2.1:1.7)*(1-.6*Math.max(0,speed)/max))*dt);else speed-=Math.min(speed-cruise,1.2*dt)}
  else speed-=Math.sign(speed)*Math.min(Math.abs(speed),(B?.45:1.6)*dt);
  braking=!!(brk||dn)&&Math.abs(speed)>.05;
  steer+=(tn-steer)*Math.min(1,dt*6);const v=Math.abs(speed),dh=steer*dt*(B?Math.min(1.35,.55+v*.3)/(1+Math.max(0,v-5)*.12):2.1)*(v>.2||!B?1:.6)*(speed<0?-1:1);heading+=dh;
  if(sig){sigTurn+=dh*sig*-1;if(sigTurn>.75&&Math.abs(steer)<.15)setSig(0)}
  const nx=pos.x-Math.sin(heading)*speed*dt,nz=pos.z-Math.cos(heading)*speed*dt;let m=v*dt;if(!blocked(nx,nz)){pos.x=nx;pos.z=nz}else if(!blocked(nx,pos.z)){pos.x=nx;m*=.5}else if(!blocked(pos.x,nz)){pos.z=nz;m*=.5}else{if(Math.abs(speed)>1.5&&!(hitT>U.t.value)){hitT=U.t.value+.7;bump(v)}speed*=.3;m=0}
  collide(dt);
  dist+=m;wheel+=speed*dt;time+=v>.3?dt:0;
  lean+=((B?steer*v*.04:0)-lean)*Math.min(1,dt*5);
  stopK+=((v<.35&&!up?1:0)-stopK)*Math.min(1,dt*5);
  pedal=B&&up&&speed>.05;if(B){if(up&&speed>.05)ph+=dt*Math.min(9.6,3.4+speed*.85);else if(speed>.1){const t=Math.round((ph-Math.PI/2)/Math.PI)*Math.PI+Math.PI/2;ph+=(t-ph)*Math.min(1,dt*4)}}
  else{vS+=(v-vS)*Math.min(1,dt*7);if(v>.02)runT+=dt*speed/Athlete.stride(vS,gs)}
  edge.tick(dt,{v,mode,max,up,d:m,x:pos.x,z:pos.z,h:heading,sig})}
const snd=new Sound(quality>1);
const env={fountains:[fountain.c,east.c],gym:gymC,kidsP:[],chat:[],kids:kidC,cars:[],road:{x:0,z:0,d:99},lake:{x:0,z:0,d:99},trees:0,tree:null,surf:0};let eT=1;
function surface(x,z){if(G.dist(x,z,axis)<AXW/2||inC(x,z,east)||G.inside(x,z,forecourt)||onRoad(x,z))return 0;for(const p of paths)if(nearL(x,z,p,p.w/2))return p.kind==='asphalt'?0:1;if(inC(x,z,plaza)||discs.some(d=>inC(x,z,d))||G.dist(x,z,axis)<AXW/2+3.05)return 1;if(!G.inside(x,z,park)||onRoad(x,z,3.75))return 1;return G.inside(x,z,lakeOut)?1:2}
function hear(dt){if(!snd.on)return;const e=env;if((eT+=dt)>.15){eT=0;let b=1e9;for(const p of lake){const d=(p[0]-pos.x)**2+(p[1]-pos.z)**2;if(d<b){b=d;e.lake.x=p[0];e.lake.z=p[1]}}e.lake.d=Math.sqrt(b);b=1e9;for(const r of roads.slice(0,5))for(let i=0;i<r.pts.length;i+=3){const p=r.pts[i],d=(p[0]-pos.x)**2+(p[1]-pos.z)**2;if(d<b){b=d;e.road.x=p[0];e.road.z=p[1]}}e.road.d=Math.sqrt(b);
    const nr=trees.filter(t=>Math.abs(t.x-pos.x)<14&&Math.abs(t.z-pos.z)<14);e.trees=nr.length;e.tree=nr[Math.floor(Math.random()*nr.length)]||null;e.surf=surf;
    if(!e.kidsP.length){e.kidsP=actors.filter(a=>a.k==='kid');e.chat=actors.filter(a=>a.k==='talk'||a.k==='photo')}if(!e.cars.length)e.cars=traffic.flatMap((q,i)=>q.list.filter(l=>l.mv).map(l=>(l.moto=i===1,l)))}
  cam.getWorldDirection(vf);const L=Math.hypot(vf.x,vf.z)||1;Object.assign(e,{nt:TOD[tod].nt===1?1:0,t:U.t.value,x:pos.x,z:pos.z,fx:vf.x/L,fz:vf.z/L,v:Math.abs(speed),bike:mode==='bike',pedal,cad:Math.min(9.6,3.4+Math.abs(speed)*.85),brake:!!(keys.brake||(keys.db&&speed>.05)),steps:Math.floor(runT*2),effort:Math.max(0,Math.min(1,(edge.hr-76)/104))});snd.update(dt,e)}
const tone=(f,v,len,d=0)=>{try{if(!snd.on)return;const ac=snd.c,o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+d;o.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(g).connect(snd.master);o.start(t);o.stop(t+len+.05)}catch{}};
const bell=()=>{for(const d of[0,.16])for(const[f,v]of[[2100,.12],[3370,.07],[5200,.03]])tone(f,v,1.1,d)};
function setSig(v){sig=v;sigTurn=0;blinkT=0;blinkOn=false;for(const[id,k]of[['sigL',-1],['sigR',1]])$(id).setAttribute('aria-pressed',sig===k)}
let blinkT=0;function blink(dt){const was=blinkOn;blinkOn=!!sig&&(blinkT%.7)<.38;blinkT+=dt;if(blinkOn!==was&&sig)tone(blinkOn?1500:1100,.05,.05);$('aL').classList.toggle('on',blinkOn&&sig<0);$('aR').classList.toggle('on',blinkOn&&sig>0)}
function rider(dt){{const n=TOD[tod].nt||0,sh=Math.sin(heading),chh=Math.cos(heading),q=rest?{x:pos.x,z:pos.z}:pos;NU.uHP.value.set(q.x-sh*(mode==='bike'?.62:.15),mode==='bike'?.95:1.25,q.z-chh*(mode==='bike'?.62:.15));NU.uHD.value.set(-sh,-.13,-chh).normalize();NU.uHB.value=n*(mode==='bike'?22:9)}const B=mode==='bike',fp=view===1&&intro>=FLY&&!wd;blink(dt);
  myCyc.root.visible=B;me.group.visible=!B;if(rest){restPose();return}if(B&&myCyc.group.position.lengthSq()+Math.abs(myCyc.group.quaternion.w-1)>0){myCyc.group.position.set(0,0,0);myCyc.group.quaternion.identity()}const wb=shake*shake*Math.sin(U.t.value*31);
  if(B){const g=myCyc.root;g.position.copy(pos);g.position.y+=rough+jy;g.rotation.set(air?-Math.max(-.22,Math.min(.3,vy*.085)):0,heading+PI,-lean-stopK*.045*(1-airK)+wb*.09,'YXZ');myCyc.ride(bikeM,ph,stopK*(1-airK));myCyc.head(!fp);bikeM.set(ph,wheel);bikeM.lamps(blinkOn&&sig<0,blinkOn&&sig>0,braking)}
  else{const g=me.group;g.position.copy(pos);g.position.y+=rough+jy;g.rotation.set(0,heading+PI,-lean,'YXZ');me.move(runT,vS,U.t.value,{lean:-shake*.55+land*.35,tilt:wb*.2,air:airK,side2:jSide,drop:land*land*.17});me.head(!fp)}}
const FLY=6,cp=new T.Vector3(),ct=new T.Vector3(),a1=new T.Vector3(),a2=new T.Vector3();
let ch=0;
function camera(dt){{let e=heading-ch;e=Math.atan2(Math.sin(e),Math.cos(e));ch=view===1||dt===0?heading:ch+e*(1-Math.exp(-dt*5))}const s=Math.sin(ch),c=Math.cos(ch),B=mode==='bike',P=innerWidth<innerHeight;
  if(view===1){const bob=B?0:.018*Math.sin(runT*4*PI)*Math.min(1,vS/2);const back=B?(P?.0:-.04):-.12;a1.set(pos.x+s*back,pos.y+(B?(1.43-(bikeM.G.lean<.9?-.10-.16*(1-bikeM.G.lean):0))*bikeM.G.k:me.data.top-.07)+bob,pos.z+c*back);const pt=B?(P?-.52:-.47):-.1;a2.set(a1.x-s*10,a1.y+10*Math.tan(pt),a1.z-c*10)}
  else if(view===0){const D=P?3.7:3.2,off=P?.35:.8;a1.set(pos.x+s*D+c*off,pos.y+1.75,pos.z+c*D-s*off);a2.set(pos.x-s*2.2,pos.y+.8,pos.z-c*2.2)}
  else{const D=P?5:3.3;a1.set(pos.x+c*D-s*.9,pos.y+1.1,pos.z-s*D-c*.9);a2.set(pos.x,pos.y+.85,pos.z)}
  {const r2=rough*(view===1?.8:.25),q=shake*shake*.05;a1.y+=r2+Math.sin(U.t.value*37)*q+jy*(view===1?1:.45);if(view===1)a2.y+=jy;a1.x+=Math.sin(U.t.value*29)*q;if(view===1)a2.y+=r2}
  if(rest){const b=rest.b,s2=Math.sin(rest.to.h),c2=Math.cos(rest.to.h),e=rest.mix,k=P?1.35:1;const sit=rest.k==='sit';if(rest.k==='climb')a2.y+=.15;const r1=new T.Vector3(b.x-s2*(sit?2.5:rest.k==='climb'?-1.9:-.5)*k+c2*(sit?1.5:rest.k==='climb'?1.7:2.3)*k,1.45,b.z-c2*(sit?2.5:rest.k==='climb'?-1.9:-.5)*k-s2*(sit?1.5:rest.k==='climb'?1.7:2.3)*k),r2=new T.Vector3(b.x,sit?.85:1,b.z);a1.lerp(r1,e);a2.lerp(r2,e)}
  const f=view===1?(P?76:68):view===2?(P?48:40):(P?62:52);
  if(intro<FLY){intro+=dt;const k=Math.min(1,intro/FLY),e=k*k*(3-2*k),r=(1-e),an=-.9*r+heading,h=95*Math.pow(r,1.3);const q1=new T.Vector3(pos.x+Math.sin(an)*(170*r),a1.y+h,pos.z+Math.cos(an)*(170*r));q1.lerp(a1,Math.pow(e,6));const q2=new T.Vector3(plaza.c[0],0,plaza.c[1]).lerp(a2,Math.pow(e,2.2));cam.position.copy(q1);cam.up.set(0,1,0);cam.lookAt(q2);ct.copy(a2);cp.copy(a1)}
  else{cp.copy(a1);ct.copy(a2);cam.position.copy(cp);cam.up.set(0,1,0);cam.lookAt(ct);if(view===1)cam.rotateZ(lean*.45)}
  if(cam.fov!==f){cam.fov=f;cam.updateProjectionMatrix()}}
// ---- phòng thay đồ ----
let wd=null;const wq={x:0,z:0,h:0};
// Studio: nền trơn, bàn xoay; cả công viên được ẩn đi nên máy rất nhẹ
let studio=null;function makeStudio(){const g=new T.Group(),cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
  const bg=new T.Mesh(new T.CylinderGeometry(16,16,24,48,1,true),new T.MeshBasicMaterial({side:T.BackSide,fog:false,toneMapped:false,map:cv(8,512,c=>{const q=c.createLinearGradient(0,0,0,512);q.addColorStop(0,'#64786e');q.addColorStop(.42,'#93a69a');q.addColorStop(.56,'#a9b9ad');q.addColorStop(1,'#a9b9ad');c.fillStyle=q;c.fillRect(0,0,8,512)})}));
  const fl=new T.Mesh(new T.CircleGeometry(16,64).rotateX(-PI/2),new T.MeshBasicMaterial({fog:false,toneMapped:false,color:0xa9b9ad}));fl.position.y=-.10;
  const shd=new T.Mesh(new T.CircleGeometry(16,48).rotateX(-PI/2),new T.ShadowMaterial({opacity:.34,fog:false}));shd.position.y=-.098;shd.receiveShadow=true;
  const tt=new T.Group(),top=new T.Mesh(new T.CircleGeometry(1,96).rotateX(-PI/2),new T.MeshStandardMaterial({roughness:.5,map:cv(1024,1024,c=>{c.translate(512,512);c.fillStyle='#3b4842';c.fillRect(-512,-512,1024,1024);c.strokeStyle='#ffffff22';c.lineWidth=2;for(const r of[150,290,400]){c.beginPath();c.arc(0,0,r,0,7);c.stroke()}
    for(let i=0;i<72;i++){c.save();c.rotate(i*PI/36);c.fillStyle=i%6?'#ffffff55':'#f3c64b';c.fillRect(-(i%6?2:4),-496,i%6?4:8,i%6?22:44);c.restore()}
    c.fillStyle='#f3c64b';c.beginPath();c.moveTo(0,-438);c.lineTo(26,-396);c.lineTo(-26,-396);c.fill()})}));top.receiveShadow=true;
  const rim=new T.Mesh(new T.CylinderGeometry(1,1.012,.045,96,1,true),new T.MeshStandardMaterial({color:0xdfe4dd,roughness:.35}));rim.position.y=-.0225;const base=new T.Mesh(new T.CylinderGeometry(.93,.95,.055,64,1,true),new T.MeshStandardMaterial({color:0x232a27,roughness:.6}));base.position.y=-.072;const led=new T.Mesh(new T.TorusGeometry(.965,.007,8,96).rotateX(PI/2),new T.MeshBasicMaterial({color:0xffd873,fog:false,toneMapped:false}));led.position.y=-.048;
  rim.castShadow=true;tt.add(top,rim,base,led);g.add(bg,fl,shd,tt);g.tt=tt;g.visible=false;scene.add(g);return g}
function openWd(){if(rest||wd||air)return;wd={tab:0,an:.45,g:0,spin:true,hold:0,vel:0,go:null,el:.07,z:1,b:{x:pos.x,y:pos.y,z:pos.z,h:heading,m:mode,p:pace,tod},t:0,ph:null};for(const k in keys)keys[k]=false;speed=vS=0;auto=0;intro=1e9;setSig(0);if(tod>=2){setTod(1);try{localStorage.setItem('cvt',wd.b.tod)}catch{}}
  studio??=makeStudio();const w=wd;w.sc=scale;scale=1;size();w.vis=scene.children.map(o=>[o,o.visible]);for(const[o]of w.vis)if(!o.isLight&&o!==studio&&o!==me.group&&o!==myCyc.root&&o!==sun.target)o.visible=false;studio.visible=true;
  const p=axis[Math.min(axis.length-1,16)];pos.x=p[0];pos.z=p[1];pos.y=.055;w.az=Math.atan2(SUN.x,SUN.z)+.6;SUN.set(Math.sin(w.az-.6)*.62,.62,Math.cos(w.az-.6)*.62).normalize();sun.color.set(0xfff1e0);sun.intensity=2.6;rd.toneMappingExposure=TOD[1].exp;$('wr').classList.remove('min');document.body.classList.add('wd');wdUI();ui()}
function closeWd(){if(!wd)return;const b=wd.b;scale=wd.sc;size();for(const[o,v]of wd.vis)if(o!==me.group&&o!==myCyc.root)o.visible=v;studio.visible=false;mode=b.m;pace=b.p;wd=null;pos.x=b.x;pos.y=b.y;pos.z=b.z;heading=b.h;ch=heading;speed=vS=0;stopK=1;cam.clearViewOffset();setTod(b.tod);document.body.classList.remove('wd');eT=1;ui()}
function wdStep(dt){const w=wd;w.t+=dt;mode=w.g===3?'bike':'run';const v=[0,1.35,3.05,4.6][w.g];speed=0;if(w.g===3){ph+=dt*6.2;wheel+=v*dt;stopK=0}else{vS+=(v-vS)*Math.min(1,dt*4);runT+=dt*vS/Athlete.stride(vS,gs)}surf=0;shake=land=0;
  const H=innerHeight,W=innerWidth,P=W<H,mn=$('wr').classList.contains('min'),T1=TABS[w.tab][0],B=w.g===3,top=me.data.top,face=/Mặt|Mũ|Phụ/.test(T1);
  // góc xoay: kéo tay có quán tính, tự xoay lại sau 3 giây; xem mặt thì chỉ lắc qua lại
  if(w.drag){w.sw=null}else if(w.go!==null){w.an=ease(w.an,w.go,6,dt);if(Math.abs(w.go-w.an)<.004)w.go=null}else if(Math.abs(w.vel)>.05){w.an+=w.vel*dt;w.vel*=Math.exp(-dt*2.6)}else if(w.spin){if((w.hold-=dt)<0){w.rs=Math.min(1,(w.rs||0)+dt);if(face&&!mn){w.sw=(w.sw??0)+dt*.7;const c=Math.round(w.an/(2*PI))*2*PI;w.an=ease(w.an,c+.95*Math.sin(w.sw+.4),1.6*w.rs,dt)}else{w.sw=null;w.an+=dt*.55*w.rs}}else w.rs=0}
  const pT=P?(mn?118:H*.5):0,wT=P||mn?0:Math.min(420,W*.46);w.ph=w.ph===null?pT:ease(w.ph,pT,9,dt);w.pw=w.pw===undefined?wT:ease(w.pw,wT,9,dt);const ph2=w.ph,pw=w.pw,tb=54,bb=58,vh=(H-ph2-tb-bb)/H,vw2=(W-pw)/W;
  let cy=top*.455,h=top*1.22;if(!mn){if(face){cy=B?1.42*bikeM.G.k:top*.87;h=B?.9:.56}else if(/Giày/.test(T1)&&!B){cy=.20;h=.62}else if(/Áo/.test(T1)){cy=B?1.15:top*.70;h=1.0}else if(/Quần/.test(T1)&&!B){cy=top*.30;h=1.15}else if(B){cy=.78;h=2.0}}else if(B){cy=.78;h=2.0}
  const f=26,tn=Math.tan(f*PI/360),R=B?1.08:.60,full=h>1.5,wide=full?R*2.12:h*.7;const d=Math.max(h/(2*tn*vh),wide/(2*tn*(W/H)*vw2)+(full?R*.6:0))*w.z;w.cy=ease(w.cy??cy,cy,6,dt);w.d=ease(w.d??d,d,6,dt);w.R=ease(w.R??R,R,7,dt);
  heading=w.az-PI-w.an;studio.position.set(pos.x,pos.y,pos.z);studio.tt.scale.set(w.R,1,w.R);studio.tt.rotation.y=heading;
  const ce=Math.cos(w.el),se=Math.sin(w.el);cam.position.set(pos.x+Math.sin(w.az)*w.d*ce,Math.max(pos.y+.05,pos.y+w.cy+w.d*se),pos.z+Math.cos(w.az)*w.d*ce);cam.up.set(0,1,0);cam.lookAt(pos.x,pos.y+w.cy,pos.z);cam.fov=f;cam.setViewOffset(W,H,pw/2,(ph2+bb-tb)/2,W,H);cp.copy(cam.position);
  const q=((Math.round(w.an/(PI/2))%4)+4)%4;if(q!==w.q){w.q=q;document.querySelectorAll('#wa [data-w]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.w===q))}}
const chipT={R:()=>Object.entries(RUNS).map(([k,v])=>[k,v[0]]),W:()=>Object.entries(WALKS).map(([k,v])=>[k,v[0]]),pre:()=>[...Object.keys(PRE).map(k=>[k,k]),['?','Ngẫu nhiên']]};
let wdR=0;
function wdSet(k,v){if(k==='_pre')look=v==='?'?rand():{...PRE[v]};else look={...look,[k]:v};if(k==='g'&&v==='f'&&/^short/.test(look.hair))look.hair='pony';if(k==='g'&&v==='m'&&/pony|bun|long|braid|bangs/.test(look.hair))look.hair='short2';if(k==='g')look.h=v==='f'?162:174;look=fix(look);
  if(/^(run|walk|step|arm|knee|lean)$/.test(k)){gs=sty(look);me.style(gs);if(k==='run')wd.g=2;if(k==='walk')wd.g=1;try{localStorage.setItem('cvl',JSON.stringify(look))}catch{}}else dressMe();if(/^(bike|bikec|helm|helmc)$/.test(k))wd.g=3;if(/^hat/.test(k)&&wd.g===3)wd.g=0}
function wdUI(){$('wsp').setAttribute('aria-pressed',wd.spin);wd.q=-1;const el=$('wb'),y=el.scrollTop,xs=[...el.querySelectorAll('.ch')].map(e=>e.scrollLeft);$('wt2').innerHTML=TABS.map((t,i)=>`<button data-t="${i}" aria-pressed="${i===wd.tab}">${t[0]}</button>`).join('');$('wg').innerHTML=['Đứng','Đi bộ','Chạy','Đạp xe'].map((t,i)=>`<button data-g="${i}" aria-pressed="${i===wd.g}">${t}</button>`).join('');
  el.innerHTML=TABS[wd.tab][1].filter(r=>{const w=r[4]&&typeof r[4]==='function'?r[4]:null;return !w||w(look)}).map(r=>{const[k,l,t]=r,v=look[k];let h='';const L=typeof t==='function'?t(look):chipT[t]?chipT[t]():t;
    if(Array.isArray(L))h=`<div class="ch${k==='_pre'?' gr':''}">${L.map(([a,b])=>`<button data-k2="${k}" data-v="${a}" aria-pressed="${a==v}">${b}</button>`).join('')}</div>`;
    else if(t==='col'||t==='sw')h=`<div class="ch cl">${r[3].map(c=>{const[a,b]=t==='sw'?c:[c,c];return`<button data-k2="${k}" data-v="${a}" aria-pressed="${a===v}" aria-label="${l} ${b}" style="background:${b}"></button>`}).join('')}</div>`;
    else if(t==='tog')h=`<div class="ch"><button data-k2="${k}" data-v="1" data-n="1" aria-pressed="${!!v}">Có</button><button data-k2="${k}" data-v="0" data-n="1" aria-pressed="${!v}">Không</button></div>`;
    else if(t==='range'){const[,,,a,b,s,u]=r;h=`<div class="rg"><input type="range" data-r="${k}" data-u="${u}" min="${a}" max="${b}" step="${s}" value="${v}" aria-label="${l}"><output>${rgT(v,u)}</output></div>`}
    return `<div class="rw">${l?`<b>${l}</b>`:''}${h}</div>`}).join('');el.scrollTop=y;el.querySelectorAll('.ch').forEach((e,i)=>{if(xs[i])e.scrollLeft=xs[i]})}
const rgT=(v,u)=>u==='%'?Math.round(v*100)+'%':u==='°'?(v*9).toFixed(0)+'°':v+u;
$('wr').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!wd||b.id==='wh'||b.closest('#wa'))return;const d=b.dataset;if(d.t){wd.tab=+d.t;wd.z=1;wd.el=.07;wd.vel=0;{const e=.35-wd.an;wd.go=wd.an+Math.atan2(Math.sin(e),Math.cos(e));wd.hold=1.5}$('wb').scrollTop=0;$('wb').innerHTML='';if(/Xe đạp/.test(TABS[wd.tab][0]))wd.g=3;else if(/Dáng/.test(TABS[wd.tab][0])&&(wd.g===3||!wd.g))wd.g=2;else if(wd.tab&&wd.g)wd.g=0}else if(d.g)wd.g=+d.g;else if(d.k2)wdSet(d.k2,d.n?+d.v:d.v);else if(b.id==='wx'){closeWd();return}else if(b.id==='wq2'){wdSet('_pre','?')}wdUI()});
$('wr').addEventListener('input',e=>{const r=e.target.dataset.r;if(!r)return;const v=+e.target.value;e.target.nextElementSibling.textContent=rgT(v,e.target.dataset.u);clearTimeout(wdR);wdR=setTimeout(()=>wdSet(r,v),r==='h'?120:0)});
{const el=rd.domElement,P=new Map();let pd=0,lt2=0;el.addEventListener('pointerdown',e=>{if(!wd)return;P.set(e.pointerId,[e.clientX,e.clientY]);try{el.setPointerCapture(e.pointerId)}catch{}wd.drag=true;wd.vel=0;wd.go=null;pd=0;lt2=e.timeStamp});
  el.addEventListener('pointermove',e=>{const p=P.get(e.pointerId);if(!wd||!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;if(P.size>1){const[a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pd)wd.z=Math.max(.45,Math.min(1.5,wd.z*pd/d));pd=d;return}
    const k=dx*.0105,q=Math.max(.004,(e.timeStamp-lt2)/1000);lt2=e.timeStamp;wd.an-=k;wd.vel=wd.vel*.6-Math.max(-9,Math.min(9,k/q))*.4;wd.el=Math.max(-.02,Math.min(1.05,wd.el+dy*.005))});
  for(const n of['pointerup','pointercancel'])el.addEventListener(n,e=>{P.delete(e.pointerId);pd=0;if(wd&&!P.size){wd.drag=false;wd.hold=3;if(e.timeStamp-lt2>90)wd.vel=0}});el.addEventListener('wheel',e=>{if(wd)wd.z=Math.max(.45,Math.min(1.5,wd.z*Math.exp(e.deltaY*.001)))},{passive:true});
  $('wa').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!wd)return;if(b.id==='wsp'){wd.spin=!wd.spin;wd.hold=0;wd.vel=0;wd.go=null}else{const t=+b.dataset.w*PI/2;let d=t-wd.an;d=Math.atan2(Math.sin(d),Math.cos(d));wd.go=wd.an+d;wd.vel=0;wd.spin=false}$('wsp').setAttribute('aria-pressed',wd.spin)});
  $('wh').addEventListener('click',()=>$('wr').classList.toggle('min'))}
// ---- hậu kỳ ----
let comp;
function post(){if(!Q.post)return;comp=new EffectComposer(rd,new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:quality>1?4:2}));comp.addPass(new RenderPass(scene,cam));comp.addPass(new UnrealBloomPass(new T.Vector2(256,256),.16,.7,1.05));comp.addPass(new OutputPass());comp.passes[1].enabled=quality>1;
  const g=new ShaderPass({uniforms:{tDiffuse:{value:null},r:{value:new T.Vector2()}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`varying vec2 v;uniform sampler2D tDiffuse;uniform vec2 r;void main(){vec3 c=texture2D(tDiffuse,v).rgb,b=(texture2D(tDiffuse,v+vec2(r.x,0.)).rgb+texture2D(tDiffuse,v-vec2(r.x,0.)).rgb+texture2D(tDiffuse,v+vec2(0.,r.y)).rgb+texture2D(tDiffuse,v-vec2(0.,r.y)).rgb)*.25;c+=clamp(c-b,-.08,.08)*.55;float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.08);c=mix(c,c*c*(3.-2.*c),.22);c*=mix(vec3(.985,1.,1.02),vec3(1.025,1.,.965),smoothstep(.1,.8,l));vec2 d=v-.5;c*=1.-dot(d,d)*.42;gl_FragColor=vec4(c,1.);}`});comp.addPass(g);comp.gr=g}
let px=1;
function size(){const w=innerWidth,h=innerHeight;px=Math.min(devicePixelRatio,Q.px)*scale;rd.setPixelRatio(px);rd.setSize(w,h);if(comp){comp.setPixelRatio(px);comp.setSize(w,h);comp.gr.uniforms.r.value.set(1/(w*px),1/(h*px))}cam.aspect=w/h;cam.updateProjectionMatrix();if(jets)jets.material.uniforms.h.value=h*px}
let scale=1;
let fc=0,perf=0;
function setPerf(p){perf=Math.max(0,Math.min(3,p));grass.geometry.instanceCount=Math.round(Q.gr*[1,.65,.4,.25][perf]);if(comp)comp.passes[1].enabled=perf<2&&quality>1}
function draw(){if(perf<2||!(fc&1))rd.shadowMap.needsUpdate=true;fc++;U.cam.value.copy(cam.position);if(stars)stars.position.copy(cam.position);const st=Q.far*2/Q.sh*8;sun.target.position.set(Math.round(pos.x/st)*st,0,Math.round(pos.z/st)*st);{cam.getWorldDirection(vf);const k=Q.far*.55;sun.target.position.x=Math.round((pos.x+vf.x*k)/st)*st;sun.target.position.z=Math.round((pos.z+vf.z*k)/st)*st}sun.position.copy(sun.target.position).addScaledVector(SUN,120);cam.updateMatrixWorld();U.sunV.value.copy(SUN).transformDirection(cam.matrixWorldInverse);water.material.uniforms.time.value=U.t.value*.35;water.material.uniforms.eye.value.setFromMatrixPosition(cam.matrixWorld);comp?comp.render():rd.render(scene,cam)}
// ---- bản đồ nhỏ, bảng số ----
let base;
function mini(){const[c,g]=X.cv(1400,1400),f=2.4,p=a=>[a[0]*f+700,a[1]*f+700],pl=(a,cl)=>{g.beginPath();a.forEach((q,i)=>i?g.lineTo(...p(q)):g.moveTo(...p(q)));cl&&g.closePath()};g.fillStyle='#e6e2d8';g.fillRect(0,0,1400,1400);g.lineJoin=g.lineCap='round';g.strokeStyle='#fff';roads.forEach(r=>{g.lineWidth=(r.w+2)*f;pl(r.pts);g.stroke()});g.fillStyle='#cfc7b8';M.buildings.forEach(b=>{pl(b.p,1);g.fill()});g.fillStyle='#9cc487';pl(park,1);g.fill();g.fillStyle='#5d97a8';pl(lake,1);g.fill();g.fillStyle='#fbf6ea';pl(forecourt,1);g.fill();g.strokeStyle='#fbf6ea';g.lineWidth=AXW*f;pl(axis);g.stroke();paths.forEach(q=>{g.lineWidth=q.w*f;pl(q.pts,q.closed);g.stroke()});g.fillStyle='#e0b7ab';g.beginPath();g.arc(...p(plaza.c),plaza.r*f,0,7);g.fill();base=c}
let hT=0;function hud(){edge.draw(base,pos,heading,mode,Math.abs(speed),sig,blinkOn);$('sp').textContent=(Math.abs(speed)*3.6).toFixed(0);if(watch===1){$('ms').textContent=(Math.abs(speed)*3.6).toFixed(0);$('md').textContent=(edge.d/1000).toFixed(2)+' km';$('mt').textContent=edge.clock()}}
// ---- điều khiển ----
const km={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'brake'};
const VN=['Sau lưng','Người lái','Bên cạnh'];
const PN=['Gọn','Đầy đủ','Ẩn hết'],HOW=['<b>Vuốt nhanh lên</b>: nhảy, trèo rào<br><b>Chạm vào cảnh</b>: chuông, gọi người<br><b>Giữ và kéo</b>: đi, rẽ, kéo xuống để phanh','<b>Vuốt nhanh lên</b>: nhảy, trèo rào · <b>Chạm vào cảnh</b>: chuông, gọi người'];
const ui=()=>{$('mode').textContent=mode==='bike'?'Đạp xe':pace?'Đi bộ':'Chạy bộ';$('view').textContent=VN[view];$('auto').setAttribute('aria-pressed',!!auto);$('au').textContent=['Tắt','Quanh hồ','Vòng ngoài'][+auto];$('ql').textContent=QN[quality];$('tod').textContent=TOD[tod].n;$('mute').setAttribute('aria-pressed',snd.mute);$('mu').textContent=snd.mute?'Tắt':'Bật';$('pd').textContent=PN[pads];$('how').innerHTML=HOW[pads===1?1:0];document.body.classList.remove('p0','p1','p2');document.body.classList.add('p'+pads);$('vol').value=Math.round(snd.vol*100)};
for(const n of['pointerdown','pointerup','keydown','touchend'])addEventListener(n,()=>snd.start(),{passive:true,capture:true});
$('vcar').addEventListener('input',e=>{snd.car=e.target.value/100;snd.save()});$('vcar').value=Math.round(snd.car*100);
$('vol').addEventListener('input',e=>{snd.vol=e.target.value/100;snd.mute=false;snd.save();ui()});
function showUse(){const el=$('use'),k=rest?(rest.k==='sit'&&rest.p==='stay'?'Đứng dậy':''):spot?(spot.k==='sit'?'Ngồi nghỉ':spot.k==='climb'?'Trèo qua':'Uống nước'):'';if(el.dataset.t!==k){el.dataset.t=k;el.textContent=k;el.classList.toggle('on',!!k)}}
const WN=['Lớn','Gọn','Ẩn'];let watch=1;try{watch=+(localStorage.getItem('cvw2')??1)%3;pads=+(localStorage.getItem('cvp')||0)%3}catch{}
const saveW=()=>{try{localStorage.setItem('cvw2',watch)}catch{}setWatch()};
const setWatch=()=>{$('dev').className='sl w'+watch;document.body.classList.toggle('w2',watch===2);$('wt').textContent=WN[watch]};
const act={wear(){$('sheet').classList.remove('open');openWd()},watch(){watch=(watch+1)%3;saveW()},wbig(){watch=0;saveW()},wsm(){watch=1;saveW()},pads(){pads=(pads+1)%3;setSig(0);try{localStorage.setItem('cvp',pads)}catch{}},mode(){if(rest)return;if(mode==='bike'){mode='run';pace=0;speed=0;vS=0}else if(!pace)pace=1;else{pace=0;mode='bike';speed=0;vS=0}},view(){view=(view+1)%3;intro=Math.max(intro,FLY)},auto(){if(rest)return;auto=((+auto)+1)%3;if(auto){const L=(auto===2?M.ring:paths[0]).pts;let b=1e9,k=0;L.forEach((p,i)=>{const d=Math.hypot(p[0]-pos.x,p[1]-pos.z);if(d<b){b=d;k=i}});const ins=G.inside(pos.x,pos.z,M.fence);if(b>30||(auto===2)===ins){const p=L[k],q=L[(k+3)%L.length];pos.x=p[0];pos.z=p[1];heading=Math.atan2(-(q[0]-p[0]),-(q[1]-p[1]));ch=heading;speed=0;eT=1}}intro=Math.max(intro,FLY)},reset,bell(){bell();ring()},use(){useSpot()},jump(){jump()},
  tod(){setTod((tod+1)%4)},ql(){quality=(quality+1)%3;try{localStorage.setItem('cvq',quality)}catch{}location.hash='q='+quality;location.reload()},
  mute(){snd.start();snd.mute=!snd.mute;snd.save()},sigL(){setSig(sig<0?0:-1)},sigR(){setSig(sig>0?0:1)},menu(){$('sheet').classList.toggle('open')},
  rec(){edge.toggle();$('rec').textContent=edge.rec?'Dừng':'Bắt đầu';if(!edge.rec&&edge.t>1){$('sumb').innerHTML=edge.summary();$('sum').classList.add('open')}},
  lap(){if(edge.rec){edge.lap();tone(1900,.08,.12)}},page(){edge.page=(edge.page+1)%3},close(){$('sum').classList.remove('open')},clear(){edge.clear();$('sum').classList.remove('open');$('rec').textContent='Bắt đầu'}};
addEventListener('keydown',e=>{if(wd){if(e.code==='Escape'||e.code==='KeyC')closeWd();return}const k=km[e.code];if(k){keys[k]=true;intro=Math.max(intro,FLY);e.preventDefault();document.querySelector(`[data-k=${k}]`)?.classList.add('down')}if(e.repeat)return;const a={KeyV:'view',KeyR:'mode',KeyT:'auto',KeyB:'bell',KeyQ:'sigL',KeyE:'sigR',KeyL:'lap',KeyP:'page',KeyM:'mute',KeyF:'use',KeyJ:'jump',KeyG:'watch',KeyN:'tod',KeyC:'wear'}[e.code];if(a){act[a]();ui()}});
addEventListener('keyup',e=>{const k=km[e.code];if(k){keys[k]=false;document.querySelector(`[data-k=${k}]`)?.classList.remove('down')}});addEventListener('blur',()=>{for(const k in keys)keys[k]=false});
document.querySelectorAll('[data-k]').forEach(b=>{const k=b.dataset.k;b.addEventListener('pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch{}keys[k==='down'&&pads!==1?'db':k]=true;b.classList.add('down');intro=Math.max(intro,FLY)});for(const n of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,()=>{keys[k]=false;if(k==='down')keys.db=false;b.classList.remove('down')});b.oncontextmenu=e=>e.preventDefault()});
document.querySelectorAll('[data-a]').forEach(b=>b.addEventListener('click',()=>{act[b.dataset.a]();ui();b.blur?.()}));
// cử chỉ trên cảnh: giữ và kéo để đi, vuốt nhanh lên để nhảy, chạm để bấm chuông
{const el=rd.domElement,P=new Map(),joy=$('joy'),knob=joy.firstElementChild;let own=null;const rel=()=>{own=null;joyX=0;keys.up=keys.db=false;joy.style.display='none'};
  el.addEventListener('pointerdown',e=>{if(wd)return;$('sheet').classList.remove('open');P.set(e.pointerId,{x:e.clientX,y:e.clientY,t:e.timeStamp,m:0});try{el.setPointerCapture(e.pointerId)}catch{}});
  el.addEventListener('pointermove',e=>{const p=P.get(e.pointerId);if(!p||wd)return;const dx=e.clientX-p.x,dy=e.clientY-p.y,d=Math.hypot(dx,dy);p.m=Math.max(p.m,d);if(own===null&&d>12&&e.timeStamp-p.t>200){own=e.pointerId;intro=Math.max(intro,FLY);joy.style.cssText=`display:block;left:${p.x}px;top:${p.y}px`}
    if(own===e.pointerId){const k=Math.min(1,42/Math.max(d,1));knob.style.transform=`translate(${dx*k}px,${dy*k}px)`;const ax=dx/55;joyX=Math.abs(ax)<.18?0:Math.max(-1,Math.min(1,(ax-Math.sign(ax)*.18)*1.2));keys.up=dy<18;keys.db=dy>34}});
  const end=e=>{const p=P.get(e.pointerId);if(!p)return;P.delete(e.pointerId);if(own===e.pointerId){rel();return}if(wd||e.type==='pointercancel')return;const dx=e.clientX-p.x,dy=e.clientY-p.y,t=e.timeStamp-p.t;intro=Math.max(intro,FLY);if(dy<-36&&-dy>Math.abs(dx)*1.2&&t<450){jump();$('tip').classList.remove('on')}else if(p.m<12&&t<320){act.bell()}};
  el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);
  let idT=0;const wake=()=>{document.body.classList.remove('idle');clearTimeout(idT);idT=setTimeout(()=>document.body.classList.add('idle'),4000)};for(const n of['pointerdown','pointerup','keydown'])addEventListener(n,wake,{passive:true,capture:true});wake()}
const tip=()=>{let n=0;try{n=+(localStorage.getItem('cvh')||0);localStorage.setItem('cvh',n+1)}catch{}if(n>2||!matchMedia('(pointer:coarse)').matches)return;$('tip').innerHTML=HOW[pads===1?1:0];setTimeout(()=>$('tip').classList.add('on'),1500);setTimeout(()=>$('tip').classList.remove('on'),11000)};
// ---- chạy ----
(async()=>{try{
  await tick('Bầu trời');sky();await materials();await tick('Mặt bằng công viên');const mk=ground();await tick('Trồng cây');vegetation(mk);await tick('Cỏ và mặt hồ');makeGrass();lakeWater();await tick('Dựng phố xung quanh');city();await tick('Đèn, ghế, đài phun nước');furniture();await tick('Âm thanh');snd.build();await tick('Người và xe');for(const k in CHR){CT[k]=await loadImg(CHR[k].tex);delete CHR[k].tex}crowd();await dressMe();setTod(tod);reset();post();mini();size();addEventListener('resize',()=>{size();draw()});animate(0,true);rider(0);ppl.flush();ui();setWatch();$('edge').appendChild(edge.canvas);hud();
  if(q.has('test')){window.JP=()=>({jy,air,airK});window.JUMP=jump;window.TR=()=>traffic.flatMap(t=>t.list);window.APP={get me(){return me},get myCyc(){return myCyc},get bikeM(){return bikeM},openWd,closeWd,wdSet,wdUI,dressMe,get wd(){return wd},get look(){return look},set look(v){look=v},pace(v){pace=v},wdGo(dt,n=1){for(let i=0;i<n;i++){U.t.value+=dt;wdStep(dt);rider(dt)}draw()},get auto2(){return auto},get jumping(){return air},get sig(){return sig},setWatch(v){watch=v;setWatch()},NU,see(p,l,f=50,n=40,dt=.033){for(let i=0;i<n;i++){U.t.value+=dt;cam.position.set(...p);cam.fov=f;cam.updateProjectionMatrix();cam.lookAt(...l);cam.updateMatrixWorld();animate(dt);others(dt)}rider(0);ppl.flush();lod();draw()},sim(dt){U.t.value+=dt;step(dt);animate(dt);others(dt);rider(dt);camera(0);hear(dt)},ring,useSpot,flock,taps,benches,cells,npcB,surface,get rest(){return rest},get spot(){return spot},get surf(){return surf},get rough(){return rough},gait(f,v){me.move(f,v);camera(0);draw()},snd,hear,env,npcR,T,scene,cam,trees,actors,samp,keys,setSig,setTod,edge,get speed(){return speed},set(o){if(o.at){pos.x=o.at[0];pos.z=o.at[1]}if('h'in o)heading=o.h;if(o.mode)mode=o.mode;if('view'in o)view=o.view;speed=o.v??0;stopK=speed<.35?1:0;ph=o.ph??1;runT=o.ph??1;intro=o.intro??1e9},go(dt,n=1){for(let i=0;i<n;i++){U.t.value+=dt;step(dt);animate(dt);others(dt);rider(dt);blink(0)}ppl.flush();camera(0);lod();draw();hud()},free(p,l,f=60){cam.position.set(...p);cam.fov=f;cam.updateProjectionMatrix();cam.lookAt(...l);cp.copy(cam.position);lod(0,0);draw()},info:()=>{rd.info.autoReset=false;rd.info.reset();draw();return rd.info.render},M,auto(v){auto=v},pos,get h(){return heading},dist:()=>dist,time:()=>time,tri(){rd.info.autoReset=false;const r=[];const vis=[];scene.traverse(o=>{if(o.isMesh||o.isPoints){const g=o.geometry,n=(g.index?g.index.count:g.attributes.position.count)/3*(o.isInstancedMesh?o.count:g.instanceCount<1e9?g.instanceCount:1);vis.push([Math.round(n),o.castShadow?1:0,g.type])}});return vis.sort((a,b)=>b[0]-a[0]).slice(0,12).join(' | ')}};$('load').remove();document.title='ready';return}
  const hid=[...npcR.map(n=>n.group),...npcB.map(n=>n.gr),me.group];hid.forEach(o=>o.visible=true);camera(0);lod();draw();npcR.forEach(n=>n.group.visible=false);intro=0;camera(0);rider(0);draw();tip();$('load').classList.add('off');setTimeout(()=>$('load').remove(),900);
  let last=performance.now(),lt=0,acc=0,fr=0,slow=0,quick=0,ups=0,sdt=.016,debt=0;
  const loop=now=>{requestAnimationFrame(loop);const raw=(now-last)/1000,rc=Math.min(.1,raw);last=now;debt+=rc-sdt;sdt+=(rc-sdt)*.12;const dt=Math.max(.002,Math.min(.1,sdt+debt*.08));debt=Math.max(-.05,Math.min(.05,debt-(dt-sdt)));U.t.value+=dt;if(wd){wdStep(dt);rider(dt)}else{step(dt);animate(dt);others(dt);rider(dt);ppl.flush();camera(dt);if((lt+=dt)>.18){lt=0;lod()}}hear(dt);draw();if((hT+=dt)>.08){hT=0;hud()}
    if(wd){fr=acc=0}else fr++,acc+=raw;if(acc>.6){const a=acc/fr;$('fps').textContent=Math.round(1/a)+' FPS';acc=fr=0;const o=scale;
      if(a>.034){if(++slow>0){slow=0;if(scale>.7)scale=Math.max(.7,scale*.85);else if(perf<3)setPerf(perf+1);else scale=Math.max(.5,scale*.9)}}else if(a<.0185){slow=0;if(++quick>12&&ups<3){quick=0;ups++;if(perf>0)setPerf(perf-1);else scale=Math.min(1,scale*1.08)}}else slow=quick=0;if(o!==scale){size();draw()}}};requestAnimationFrame(loop);
 }catch(e){console.error(e);$('lt').textContent='Không dựng được cảnh 3D trên máy này: '+e.message}})();

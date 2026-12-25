import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {mat} from './athlete.js';
const V=THREE.Vector3;
const TY={
  road:{},
  fixie:{barX:.215,barY:.955,barZ:.345,flat:1,lean:.80,st:[.905,.362]},
  mtb:{R:.352,rz:-.43,fz:.655,bbY:.305,hipY:.975,hipZ:-.19,barX:.325,barY:1.02,barZ:.335,flat:1,lean:.62,tire:.029,sp:.075,seat:[.66,-.135],ht:[.86,.355],hb:[.755,.392],st:[.955,.322]},
  city:{R:.335,rz:-.46,fz:.60,bbY:.275,hipY:.93,hipZ:-.215,barX:.275,barY:1.075,barZ:.165,flat:1,sweep:1,lean:.16,tire:.019,seat:[.62,-.14],ht:[.84,.335],hb:[.70,.385],st:[1.055,.27]},
  fold:{R:.255,rz:-.40,fz:.56,bbY:.285,hipY:.955,hipZ:-.215,barX:.265,barY:1.045,barZ:.245,flat:1,lean:.32,tire:.021,seat:[.50,-.075],ht:[.60,.415],hb:[.46,.455],st:[1.03,.262]}};
export function makeBike(screen,{type='road',color,k=1}={}){
  const Y=TY[type]||TY.road,road=type==='road',city=type==='city',mtb=type==='mtb',fold=type==='fold',fix=type==='fixie',flat=!!Y.flat;
  const G={R:.338,rz:-.405,fz:.585,bbY:.272,crank:.1725,hipY:.985,hipZ:-.2,barX:.2,barY:.975,barZ:.45,lean:1,...Y};
  const g=new THREE.Group();
  const carbon=mat({color:color??0x9c0f0c,roughness:.22,metalness:color?.12:.35}),black=mat({color:0x101112,roughness:.4,metalness:.3}),
    rubber=mat({color:0x17171a,roughness:.85}),alloy=mat({color:0xb9bec4,roughness:.25,metalness:.9}),white=mat({color:0xe8e8e8,roughness:.3});
  const put=(parent,geo,m)=>{const o=new THREE.Mesh(geo,m);o.castShadow=o.receiveShadow=true;parent.add(o);return o};
  const tube=(a,b,r1,r2=r1,sx=1)=>{const d=b.clone().sub(a),geo=new THREE.CylinderGeometry(r2,r1,d.length(),14,1);geo.scale(sx,1,1);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0,1,0),d.normalize()));geo.translate(...a.clone().add(b).multiplyScalar(.5).toArray());return geo;};
  const path=(pts,r,seg=24)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),seg,r,8);
  const P=(y,z,x=0)=>new V(x,y,z);
  const bb=P(G.bbY,0),seatTop=P(...(Y.seat||[.755,-.155])),htTop=P(...(Y.ht||[.855,.375])),htBot=P(...(Y.hb||[.71,.42])),tr=Y.tire||.013,sp=Y.sp||.052,rear=P(G.R,G.rz),front=P(G.R,G.fz);
  const fr=[tube(bb,seatTop,.022,.017),fold?tube(P(.395,-.05),htBot.clone().add(P(.07,-.018)),.030,.034,.85):city?path([P(.40,-.055),P(.42,.08),P(.55,.24),htTop.clone().add(P(-.05,.012))],.018):tube(seatTop,htTop.clone().add(P(-.02,.006)),mtb?.02:.017,mtb?.023:.02),tube(bb,htBot.clone().add(P(.012,-.008)),.032,.025,.8),tube(htBot.clone().add(P(-.012,.004)),htTop,.028,.025)];
  for(const s of [-1,1]){fr.push(tube(P(G.bbY,-.01,s*.03),P(G.R,G.rz,s*.062),.014,.009),tube(P(seatTop.y-.085,seatTop.z+.02,s*.016),P(G.R,G.rz,s*.062),.01,.008));if(!mtb){const q=htBot,y=q.y-G.R,z=G.fz-q.z;fr.push(path([P(q.y+.005,q.z,s*.02),P(q.y-y*.3,q.z+z*.24,s*.048),P(q.y-y*.7,q.z+z*.64,s*.052),P(G.R,G.fz,s*.052)],.012))}}
  put(g,mergeGeometries(fr.map(f=>f.index?f.toNonIndexed():f)),carbon);
  if(mtb){for(const s of[-1,1]){const a=P(.80,.402,s*.066),b=P(G.R,G.fz,s*.066),m=a.clone().lerp(b,.42);put(g,tube(a,m,.0165),alloy);put(g,tube(m,b,.022,.019),black)}put(g,tube(P(.80,.402,-.075),P(.80,.402,.075),.021),black);put(g,tube(htBot,P(.80,.402),.022),black)}
  if(city||fold){ // chắn bùn, gác-ba-ga, chắn xích
    const fend=(z,a0,a1,m)=>{const R1=G.R+.022,n=22,p=[],ix=[];for(let i=0;i<=n;i++){const t=a0+(a1-a0)*i/n;for(let j=0;j<=6;j++){const w=(j/6-.5)*2,r=R1-w*w*.012;p.push(w*.030,G.R+r*Math.sin(t),z+r*Math.cos(t));if(i<n&&j<6){const q=i*7+j;ix.push(q,q+1,q+7,q+1,q+8,q+7)}}}const e=new THREE.BufferGeometry();e.setAttribute('position',new THREE.Float32BufferAttribute(p,3));e.setIndex(ix);e.computeVertexNormals();put(g,e,m)};
    const fm=carbon.clone();fm.side=2;fend(G.rz,.55,3.35,fm);fend(G.fz,.62,2.75,fm);
    if(city){const ry=G.R*2+.055;for(const s of[-1,1]){put(g,tube(P(ry,-.20,s*.055),P(ry,-.62,s*.055),.006),black);put(g,tube(P(ry,-.50,s*.055),P(G.R,G.rz,s*.066),.005),black)}for(let i=0;i<5;i++)put(g,tube(P(ry,-.24-i*.09,-.055),P(ry,-.24-i*.09,.055),.004),black);
      const cg=new THREE.BoxGeometry(.012,.075,.50);cg.translate(-.064,.30,-.20);put(g,cg,fm);
      // giỏ
      const bs=[],by=.80,bz=.56,hx=.165,hz=.115,ht2=.20,ring2=(y,q)=>{const c=[P(y,bz-hz*q,-hx*q),P(y,bz-hz*q,hx*q),P(y,bz+hz*q,hx*q),P(y,bz+hz*q,-hx*q)];c.forEach((a,i)=>bs.push(tube(a,c[(i+1)%4],.004)))};for(let i=0;i<=5;i++)ring2(by+ht2*i/5,.82+.18*i/5);
      for(let i=0;i<=7;i++)for(const e of[-1,1]){const x=(i/7-.5)*2*hx;bs.push(tube(P(by,bz+e*hz*.82,x*.82),P(by+ht2,bz+e*hz,x),.0028))}for(let i=1;i<5;i++)for(const e of[-1,1]){const z=(i/5-.5)*2*hz;bs.push(tube(P(by,bz+z*.82,e*hx*.82),P(by+ht2,bz+z,e*hx),.0028))}for(let i=0;i<6;i++)bs.push(tube(P(by,bz-hz*.8,(i/5-.5)*2*hx*.8),P(by,bz+hz*.8,(i/5-.5)*2*hx*.8),.0028));
      put(g,mergeGeometries(bs),mat({color:0x8c6a42,roughness:.8}));for(const s of[-1,1])put(g,tube(P(by,bz,s*.06),P(G.R+.02,G.fz,s*.066),.005),black)}}
  // seatpost + saddle
  const sY=G.hipY-.063,sZ=G.hipZ+.0,sw2=city||fold?1.45:1;put(g,tube(seatTop,P(sY-.022,sZ),.0135),fold?alloy:black);
  const sad=new THREE.SphereGeometry(1,24,12),a=sad.attributes.position;
  for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i);const w=.02+.052*Math.pow(Math.max(0,(1-z)/2),2.2);a.setXYZ(i,x*w*sw2,sY+y*(sw2>1?.026:.016)-(z>.6?(z-.6)*.012:0),sZ+z*(sw2>1?.125:.135));}
  sad.computeVertexNormals();put(g,sad,city?mat({color:0x5a3520,roughness:.6}):black);
  // cockpit
  const st=P(...(Y.st||[.88,.367]));put(g,tube(htTop,st,fold?.024:.02,fold?.019:.02),fold||city?alloy:black);
  if(flat){const cp=P(G.barY,G.barZ+(city?.115:.02));put(g,tube(st,cp,.016),city?alloy:black);
    for(const s of[-1,1]){const x=G.barX;put(g,path(city?[cp,P(G.barY+.045,G.barZ+.125,s*.09),P(G.barY+.03,G.barZ+.09,s*.2),P(G.barY,G.barZ+.035,s*.255),P(G.barY-.01,G.barZ-.07,s*.29)]:[cp,P(G.barY+(mtb?.018:0),G.barZ+.018,s*.09),P(G.barY+(mtb?.012:0),G.barZ+.006,s*(x-.07)),P(G.barY,G.barZ-.006,s*(x+.065))],.0115,40),city?alloy:black);
      const e1=city?P(G.barY+.004,G.barZ+.045,s*.25):P(G.barY+.001,G.barZ+.004,s*(x-.055)),e2=city?P(G.barY-.012,G.barZ-.08,s*.293):P(G.barY,G.barZ-.007,s*(x+.07));put(g,tube(e1,e2,.0165),city?mat({color:0x5a3520,roughness:.8}):rubber);
      if(!fix||s<0){const q=e1.clone().lerp(e2,-.12);put(g,path([q,P(q.y-.012,q.z+.05,q.x+s*.02),P(q.y-.02,q.z+.055+(city?-.03:0),q.x+s*.10)],.0045,16),alloy)}}}
  else for(const s of [-1,1]){
    const bar=[P(.918,.45,0),P(.918,.452,s*.1),P(.92,.455,s*.185),P(.935,.5,s*.2),P(.922,.54,s*.2),P(.87,.56,s*.2),P(.805,.535,s*.2),P(.79,.47,s*.2),P(.79,.43,s*.2)];
    put(g,path(bar,.0125,60),black);
    const hood=new THREE.CapsuleGeometry(.019,.055,4,12);hood.rotateX(1.2);hood.translate(s*.2,.95,.515);put(g,hood,black);
    put(g,path([P(.96,.545,s*.2),P(.93,.565,s*.2),P(.87,.575,s*.2),P(.85,.562,s*.2)],.006),alloy);
  }
  // wheels
  const wheel=()=>{const w=new THREE.Group();
    const tor=(R,r,m,sx=1)=>{const geo=new THREE.TorusGeometry(R,r,10,72);geo.rotateY(Math.PI/2);geo.scale(sx,1,1);put(w,geo,m);};
    tor(G.R-tr+.001,tr,rubber);const rd=G.R-tr*2-.008;tor(rd,fix?.020:.016,fix?carbon:city?alloy:black,.62);tor(rd-.014,.004,alloy,2.6);if(mtb){const kn=[];for(let i=0;i<54;i++){const t=i/54*Math.PI*2;for(const x of(i%2?[-.017,.017]:[0])){const b=new THREE.BoxGeometry(.012,.009,.016);b.translate(x,G.R-.001-Math.abs(x)*.35,0);b.rotateX(t);kn.push(b)}}put(w,mergeGeometries(kn),rubber)}
    const sp=[];for(let i=0;i<20;i++){const t=i/20*Math.PI*2,s=i%2?1:-1;sp.push(tube(P(0,0,s*.028),P(Math.cos(t+s*.25)*(rd-.012),Math.sin(t+s*.25)*(rd-.012),0),.0012));}
    put(w,mergeGeometries(sp),alloy);
    const hub=new THREE.CylinderGeometry(.016,.016,.09,14);hub.rotateZ(Math.PI/2);put(w,hub,black);
    if(road){const dec=new THREE.TorusGeometry(G.R-.036,.0165,6,14,.7);dec.rotateY(Math.PI/2);dec.scale(.68,1,1);put(w,dec,white);const d2=dec.clone();d2.rotateX(Math.PI);put(w,d2,white)}
    if(mtb||fold){const dg=new THREE.RingGeometry(.045,.08,36);dg.rotateY(Math.PI/2);dg.translate(.044,0,0);const dm=alloy.clone();dm.side=2;put(w,dg,dm)}
    return w;};
  const rw=wheel(),fw=wheel();rw.position.copy(rear);fw.position.copy(front);g.add(rw,fw);
  const disc=(r,x,y,z,m,teeth,parent)=>{const sh=new THREE.Shape();const n=teeth*2;for(let i=0;i<=n;i++){const t=i/n*Math.PI*2,rr=r+(i%2?.004:0);i?sh.lineTo(Math.cos(t)*rr,Math.sin(t)*rr):sh.moveTo(rr,0);}
    const h=new THREE.Path();h.absarc(0,0,r*.68,0,Math.PI*2,true);sh.holes.push(h);const geo=new THREE.ExtrudeGeometry(sh,{depth:.003,bevelEnabled:false});geo.rotateY(Math.PI/2);geo.translate(x,y,z);return put(parent,geo,m);};
  // drivetrain (right side = -x)
  for(let i=0;i<(city||fix?1:6);i++)disc(.028+i*.0075,-.028-i*.005,0,0,alloy,12+i*3,rw);
  const ring=new THREE.Group();ring.position.copy(bb);g.add(ring);
  disc(.102,-.052,0,0,black,50,ring);
  for(let i=0;i<5;i++){const t=i/5*Math.PI*2;put(ring,tube(P(0,0,-.052),P(Math.cos(t)*.075,Math.sin(t)*.075,-.052),.009,.006,.4),black);}
  const cr=[],pedals=[];
  for(const [s,off] of [[1,0],[-1,Math.PI]]){const c=new THREE.Group();c.position.copy(bb);g.add(c);
    put(c,tube(P(0,0,s*.062),P(-G.crank,0,s*.075),.015,.01,.6),black);
    const pd=put(g,new THREE.BoxGeometry(.075,.018,.085),black);pedals.push({pd,s,off});cr.push({c,off});}
  put(g,path([P(G.bbY+.102,0,-.052),P(G.R+.062,G.rz,-.042),P(G.R+.01,G.rz-.062,-.042),P(G.R-.06,G.rz,-.042),P(.22,G.rz+.03,-.044),P(G.bbY-.102,-.01,-.052),P(G.bbY-.072,.07,-.052),P(G.bbY,.104,-.052),P(G.bbY+.102,0,-.052)],.0042,100),mat({color:0x55585c,metalness:.9,roughness:.35}));
  // bottle
  if(road||mtb){const bd=seatTop.clone();const dt=htBot.clone().sub(bb).normalize(),bp=bb.clone().addScaledVector(dt,.2).add(P(.062,-.045));
  put(g,tube(bp,bp.clone().addScaledVector(dt,.18),.035,.034),white);put(g,tube(bp.clone().addScaledVector(dt,.18),bp.clone().addScaledVector(dt,.22),.02,.015),black)}
  const lampM=c=>new THREE.MeshBasicMaterial({color:c,toneMapped:false});
  const L={l:lampM(0x3a2200),r:lampM(0x3a2200),b:lampM(0x4a0503)};
  const lamp=(m,x,y,z,sx=.022,sy=.016,sz=.016)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),m);o.position.set(x,y,z);g.add(o)};
  if(road){lamp(L.l,.214,.79,.44,.02,.02,.03);lamp(L.r,-.214,.79,.44,.02,.02,.03)}else{const x=G.barX+(city?.02:.075),z=G.barZ-(city?.085:.008),y=G.barY-(city?.012:0);lamp(L.l,x,y,z,.024,.026,.026);lamp(L.r,-x,y,z,.024,.026,.026)}
  const tl=G.hipY-.13,tz=G.hipZ-.05;put(g,tube(P(tl,tz+.01,-.085),P(tl,tz+.01,.085),.007),black);
  lamp(L.l,.075,tl,tz,.034,.024,.02);lamp(L.r,-.075,tl,tz,.034,.024,.02);lamp(L.b,0,tl,tz-.002,.044,.03,.02);
  if(screen){const body=new THREE.BoxGeometry(.062,.09,.016);body.rotateX(1.1);const sy=road?0:G.barY+.022-.944+(city?.045:0),sz=road?0:G.barZ+(city?.14:.05)-.475;body.translate(0,.944+sy,.475+sz);put(g,body,black);
    const pl=new THREE.PlaneGeometry(.052,.074);pl.rotateY(Math.PI);pl.rotateX(1.1);pl.translate(0,.9522+sy,.4712+sz);g.add(new THREE.Mesh(pl,new THREE.MeshBasicMaterial({map:screen,toneMapped:false})));}
  L.f=lampM(0x777777);const fy=road?.895:city?.775:G.barY-.035,fz=road?.512:city?.70:G.barZ+.06;lamp(L.f,0,fy,fz,.04,.03,.03);
  const hc=document.createElement('canvas');hc.width=hc.height=64;{const q=hc.getContext('2d'),r=q.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(.2,'rgba(255,255,255,.45)');r.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=r;q.fillRect(0,0,64,64);}
  const ht=new THREE.CanvasTexture(hc),hm=c=>new THREE.SpriteMaterial({map:ht,color:c,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}),h1=new THREE.Sprite(hm(0xfff2d8)),h2=new THREE.Sprite(hm(0xff3020));h1.position.set(0,fy,fz+.038);h1.scale.setScalar(.55);h2.position.set(0,tl,tz-.05);h2.scale.setScalar(.34);h1.visible=h2.visible=false;g.add(h1,h2);
  g.scale.setScalar(k);const GO={...G,k};for(const n of['R','rz','fz','bbY','crank','hipY','hipZ','barX','barY','barZ'])GO[n]*=k;
  return {g,G:GO,type,dispose(){g.parent?.remove(g);g.traverse(o=>{if(o.isMesh||o.isSprite){o.isMesh&&o.geometry.dispose();o.material.map!==screen&&o.material.map?.dispose();o.material.dispose()}})},night(on){L.f.color.set(on?0xffffff:0x777777);if(on)L.f.color.multiplyScalar(3);h1.visible=h2.visible=on;this.on=on},lamps(sl,sr,brake){L.l.color.setRGB(sl?3:.05,sl?1.5:.025,0);L.r.color.setRGB(sr?3:.05,sr?1.5:.025,0);L.b.color.setRGB(brake?3:this.on?1.4:.25,brake?.05:.008,.005);},set(a,dist){rw.rotation.x=fw.rotation.x=dist/(G.R*k);ring.rotation.x=a;
    for(const {c,off} of cr){c.rotation.x=a+off;}
    for(const {pd,s,off} of pedals){const q=a+off;pd.position.set(s*.12,G.bbY-G.crank*Math.cos(q),-G.crank*Math.sin(q));pd.rotation.x=.28+.18*Math.sin(q-.2);}}};
}

import * as T from 'three';
import {loft,paint,merge,at,tube} from './geo.js';
const V=(x,y,z)=>new T.Vector3(x,y,z), Q=T.MathUtils;
const cap=(r0,r1,r2,k=.0)=>loft([[.035,r0*.6,r0*.6],[.02,r0*.92,r0*.92],[0,r0,r0],[-.12,r0*1.06,r0*1.08,k],[-.4,(r0+r1)/2*1.04,(r0+r1)/2*1.06,k],[-.75,r1,r1],[-.97,r2,r2],[-1.03,r2*.95,r2*.95],[-1.07,r2*.6,r2*.6]],14,true);
const G={};
G.thigh=cap(.083,.066,.055,-.008);G.shin=cap(.056,.047,.036,.012);G.uarm=cap(.052,.042,.038);G.farm=cap(.041,.035,.026,-.004);
G.sleeve=cap(.068,.063,.062).scale(1,.58,1).translate(0,.045,0);G.shorts=cap(.098,.098,.1).scale(1,.62,1);
G.torso=loft([[0,.135,.095],[.06,.148,.105],[.18,.132,.098],[.32,.158,.112,-.01],[.42,.172,.108,-.008],[.485,.15,.085],[.52,.08,.06],[.535,.045,.045]],20);
G.pelvis=loft([[-.09,.09,.085],[-.05,.15,.115],[.03,.152,.112],[.1,.137,.098]],18);
// đầu: hộp sọ + cằm + mũi + tai
{const h=loft([[-.13,.034,.036,-.035],[-.115,.048,.056,-.03],[-.08,.062,.074,-.016],[-.03,.072,.086,-.006],[.03,.076,.094],[.075,.07,.088,.004],[.105,.046,.06,.008],[.118,.012,.016,.01]],20),nose=loft([[.012,.006,.008,-.088],[-.02,.013,.018,-.096],[-.034,.016,.017,-.092],[-.042,.007,.008,-.086]],8);
 G.head=merge([paint(h),paint(loft([[-.24,.052,.05,.012],[-.16,.046,.046,.005],[-.1,.046,.046,.004]],12)),paint(nose),...[-1,1].map(s=>paint(at(new T.SphereGeometry(.02,8,6).scale(.45,1.2,.8),s*.076,-.012,.006)))]);
 G.hair=merge([paint(loft([[-.085,.052,.03,.066],[-.05,.08,.066,.036],[.0,.083,.08,.024],[.05,.083,.092,.012],[.09,.069,.082,.008],[.12,.042,.052,.008],[.132,.01,.012,.008]],20))]);
 G.bun=paint(new T.SphereGeometry(.045,12,8).translate(0,.03,.125));
 G.eyes=merge([-1,1].flatMap(s=>[paint(at(new T.SphereGeometry(.0085,8,6).scale(1.2,.8,.5),s*.029,.004,-.0835)),paint(at(new T.BoxGeometry(.028,.005,.006),s*.03,.024,-.084,s*-.25))]));
 G.helmet=merge([paint(loft([[.02,.098,.122,.004],[.05,.1,.124,.004],[.1,.085,.106,.004],[.14,.05,.064,.006],[.152,.01,.012,.006]],20))]);}
G.shoe=merge([paint(at(loft([[-.17,.03,.022,.0],[-.15,.042,.03],[-.08,.046,.036],[0,.036,.045,.006],[.06,.034,.05,.008],[.09,.026,.034,.006]],12),0,-.035,-.02,0,1.57))]);
G.sole=paint(at(loft([[-.175,.034,.008],[-.15,.045,.013],[-.05,.044,.013],[.06,.038,.014],[.095,.03,.01]],12),0,-.072,-.02,0,1.57));
G.hand=merge([paint(loft([[.02,.022,.018],[-.03,.036,.02],[-.075,.038,.018],[-.09,.03,.014]],10)),...[0,1,2,3].map(i=>paint(tube([-.028+i*.018,-.08,0],[-.03+i*.019,-.125,-.022],.0095,.008,6))),paint(tube([.03,-.03,0],[.05,-.075,-.02],.011,.009,6))]);
// tay nắm ghi đông
G.fist=merge([paint(at(loft([[.03,.026,.024],[0,.04,.034],[-.045,.043,.036],[-.07,.03,.026]],12),0,0,0)),...[0,1,2,3].map(i=>paint(new T.TorusGeometry(.024,.0125,8,10,4.4).rotateY(1.57).translate(-.033+i*.022,-.062,-.028))),paint(tube([.03,-.02,0],[.02,-.07,.03],.013,.011,8))]);
const parts=['thigh','shin','uarm','farm','sleeve','shorts','torso','pelvis','head','hair','bun','eyes','helmet','shoe','sole','hand','fist'];
const two=new Set(['thigh','shin','uarm','farm','sleeve','shorts','shoe','sole','hand','fist']);
const Z0=new T.Matrix4().makeScale(0,0,0);
export class People{
  constructor(scene,n,fab){this.n=n;this.m={};for(const p of parts){const c=two.has(p)?2*n:n;const cloth=['sleeve','shorts','torso','pelvis'].includes(p);
      const M=new T.MeshStandardMaterial({side:two.has(p)?T.DoubleSide:T.FrontSide,roughness:p==='helmet'?.25:cloth?.92:p==='eyes'?.2:.62,normalMap:cloth?fab:null});M.shadowSide=T.BackSide;if(cloth)M.normalScale.set(.35,.35);
      const im=new T.InstancedMesh(G[p].index?G[p]:G[p],M,c);im.castShadow=p!=='eyes';im.receiveShadow=true;im.frustumCulled=false;for(let i=0;i<c;i++){im.setMatrixAt(i,Z0);im.setColorAt(i,new T.Color(1,1,1))}this.m[p]=im;scene.add(im)}
    this.look=[];this.vis=new Uint8Array(n);this.src={};this.csrc={};for(const p of parts){this.src[p]=new Float32Array(this.m[p].instanceMatrix.array.length);this.csrc[p]=new Float32Array(this.m[p].instanceColor.array.length)}}
  dress(i,o){this.look[i]=o;const c=new T.Color(),s=(p,col)=>{c.set(col);if(two.has(p)){c.toArray(this.csrc[p],i*6);c.toArray(this.csrc[p],i*6+3)}else c.toArray(this.csrc[p],i*3)};
    s('head',o.skin);s('uarm',o.long?o.top:o.skin);s('farm',o.long?o.top:o.skin);s('hand',o.skin);s('fist',o.glove||o.skin);s('thigh',o.short?o.skin:o.pants);s('shin',o.short?o.skin:o.pants);s('shorts',o.pants);s('pelvis',o.pants);s('torso',o.top);s('sleeve',o.top);s('hair',o.hair||'#15110f');s('bun',o.hair||'#15110f');s('eyes','#120d0a');s('helmet',o.helmet||'#fff');s('shoe',o.shoe||'#e8e8e8');s('sole','#f3f3f0')}
  // pose: hip,chest(tilt),knee.. tính theo hệ toạ độ người (tiến = -z)
  put(i,M,p,hide={}){this.vis[i]=1;const L=this.look[i],X=V(),Y=V(),Zz=V(),b=new T.Matrix4(),right=V(1,0,0);
    const seg=(part,k,A,B,sc=1)=>{Y.copy(A).sub(B);const l=Y.length();Y.divideScalar(l);Zz.crossVectors(right,Y).normalize();X.crossVectors(Y,Zz);b.makeBasis(X.multiplyScalar(sc),Y.multiplyScalar(l),Zz.multiplyScalar(sc));b.setPosition(A);b.premultiply(M);b.toArray(this.src[part],k*16)};
    const free=(part,k,A,rx,ry=0,sc=1)=>{b.makeRotationFromEuler(new T.Euler(rx,ry,0,'YXZ'));b.scale(V(sc,sc,sc));b.setPosition(A);b.premultiply(M);b.toArray(this.src[part],k*16)};
    const none=(part,k)=>this.src[part].fill(0,k*16,k*16+16);
    const w=L.w||1;
    for(const s of[0,1]){const k=i*2+s,g=s?1:-1,H=p.hip.clone().add(V(g*.082,-.03,0));
      seg('thigh',k,H,p.knee[s],w);seg('shin',k,p.knee[s],p.ank[s],w);free('shoe',k,p.ank[s],p.foot[s]);free('sole',k,p.ank[s],p.foot[s]);
      if(L.short)seg('shorts',k,H,p.knee[s],w);else none('shorts',k);
      const S=p.sho.clone().add(V(g*.17*w,0,0));seg('uarm',k,S,p.elb[s],w);seg('farm',k,p.elb[s],p.wri[s],w);L.long?none('sleeve',k):seg('sleeve',k,S,p.elb[s],w);if(hide.body){none('sleeve',k);none('uarm',k)}
      const d=p.wri[s].clone().sub(p.elb[s]).normalize().multiplyScalar(.99).add(p.wri[s]);
      if(p.grip){none('hand',k);free('fist',k,p.wri[s],p.grip,0,1)}else{none('fist',k);seg('hand',k,p.wri[s],d,1)}}
    if(hide.body){for(const q of['torso','pelvis','head','hair','eyes','bun','helmet'])none(q,i);for(const s of[0,1]){}return}
    free('torso',i,p.hip.clone().add(V(0,.02,0)),p.lean,0,w);free('pelvis',i,p.hip,p.lean*.4,0,w);
    const hd=p.sho.clone().add(V(0,.198,-.02-Math.sin(-p.lean)*.05));free('head',i,hd,p.nod||0,p.turn||0);free('eyes',i,hd,p.nod||0,p.turn||0);
    if(L.helmet){free('helmet',i,hd,p.nod||0,p.turn||0);none('hair',i)}else{none('helmet',i);free('hair',i,hd,p.nod||0,p.turn||0)}
    L.bun&&!L.helmet?free('bun',i,hd,p.nod||0,p.turn||0):none('bun',i)}
  flush(){for(const p of parts){const I=this.m[p],w=two.has(p)?2:1,s=this.src[p],c=this.csrc[p],m=I.instanceMatrix.array,q=I.instanceColor.array;let k=0;
    for(let i=0;i<this.n*w;i++){const o=i*16;if(!this.vis[i/w|0]||(s[o]===0&&s[o+1]===0&&s[o+2]===0))continue;for(let j=0;j<16;j++)m[k*16+j]=s[o+j];q[k*3]=c[i*3];q[k*3+1]=c[i*3+1];q[k*3+2]=c[i*3+2];k++}
    I.count=k;I.instanceMatrix.needsUpdate=true;I.instanceColor.needsUpdate=true}}
  hide(i){this.vis[i]=0}
}
function ik(A,B,l1,l2,bend){const d=B.clone().sub(A);let L=Math.min(d.length(),(l1+l2)*.999);d.normalize();const a=(l1*l1-l2*l2+L*L)/(2*L),h=Math.sqrt(Math.max(0,l1*l1-a*a)),n=bend.clone().addScaledVector(d,-bend.dot(d)).normalize();return A.clone().addScaledVector(d,a).addScaledVector(n,h)}
export function gait(ph,run){const amp=run?.72:.42,fl=run?1.55:.85,k=[],an=[],ft=[],el=[],wr=[];let low=9;const lean=run?-.13:-.03,y0=.9;
  for(const s of[0,1]){const p=ph+s*Math.PI,g=s?1:-1,th=amp*Math.sin(p)+(run?.16:.06),kn=(run?.28:.1)+fl*Math.pow(Math.max(0,Math.cos(p+.55)),1.4),H=V(g*.082,y0-.03,0),K=H.clone().add(V(0,-.43*Math.cos(th),-.43*Math.sin(th))),A=K.clone().add(V(0,-.42*Math.cos(th-kn),-.42*Math.sin(th-kn)));
    k.push(K);an.push(A);const fr=Math.max(-.9,Math.min(.35,(th-kn)*.85+(run?.12:.12)));ft.push(fr);low=Math.min(low,A.y-.075-Math.max(0,-fr)*.1);
    const af=-amp*(run?.85:.75)*Math.sin(p)-(run?.12:0),be=run?1.55:.28,S=V(g*(run?.19:.178),1.38,lean*.45),E=S.clone().add(V(g*.05,-.285*Math.cos(af),-.285*Math.sin(af)));el.push(E);wr.push(E.clone().add(V(run?-g*.07:0,-.25*Math.cos(af+be),-.25*Math.sin(af+be))))}
  const dy=-low+(run?.045*Math.abs(Math.sin(ph+.6)):0);const up=v=>{v.y+=dy;return v};
  return{hip:V(0,y0+dy,0),sho:V(0,1.38+dy,lean*.45),lean,knee:k.map(up),ank:an.map(up),foot:ft,elb:el.map(up),wri:wr.map(up)}}
export const CR=.17,BB=V(0,.29,.03);
export function cycle(ph){const hip=V(0,.99,.27),sho=V(0,1.42,-.05),k=[],a=[],f=[],e=[],w=[];for(const s of[0,1]){const g=s?1:-1,t=ph+s*Math.PI,P=V(g*.115,BB.y+Math.cos(t)*CR+.115,BB.z-Math.sin(t)*CR+.05),H=hip.clone().add(V(g*.082,-.03,0));a.push(P);k.push(ik(H,P,.43,.42,V(g*.12,.4,-1)));f.push(-.18-.14*Math.sin(t));
    const S=sho.clone().add(V(g*.178,0,0)),W=V(g*.265,1.075,-.4);w.push(W);e.push(ik(S,W,.285,.26,V(g*.7,-1,.25)))}
  return{hip,sho,lean:-.62,knee:k,ank:a,foot:f,elb:e,wri:w,grip:-.5,nod:.05}}
export function stand(o={}){const d=o.drop||0,H=.955-d,k=[],a=[],e=[],w=[];for(const g of[-1,1]){const h=V(g*.082+(o.side||0),H-.03,0),A=V(g*.1,.075,0);k.push(ik(h,A,.43,.42,V(g*.1,0,-1)));a.push(A);e.push(V(g*.22+(o.side||0),1.17-d,.02));w.push(V(g*.215+(o.side||0),.93-d,-.05))}
  const p={hip:V(o.side||0,H,0),sho:V((o.side||0)*1.1,1.435-d,0),lean:-.02,knee:k,ank:a,foot:[0,0],elb:e,wri:w,turn:o.look||0,nod:-(o.nod||0)*.4};
  if(o.raise!==undefined)for(const i of[0,1]){const g=i?1:-1,q=o.raise,S=p.sho.clone().add(V(g*.17,0,0));p.elb[i]=S.clone().add(V(g*Math.sin(q)*.285,-Math.cos(q)*.285,-.02));p.wri[i]=p.elb[i].clone().add(V(g*Math.sin(q+.12)*.25,-Math.cos(q+.12)*.25,-.03))}
  if(o.fwd)for(const i of[0,1]){const g=i?1:-1;p.elb[i]=V(g*.2,1.24,-.17);p.wri[i]=V(g*.07,1.47,-.34)}
  return p}
export function wave(p,k,t){const y=p.sho.y;p.elb[1].lerp(V(.36,y+.02,-.1),k);p.wri[1].lerp(V(.34+.07*Math.sin(t*11),y+.27,-.16),k);return p}
export function sit(t=0){const k=[],a=[],e=[],w=[];for(const g of[-1,1]){k.push(V(g*.1,.5,-.42));a.push(V(g*.11,.08,-.4+g*.05));e.push(V(g*.22,.74,-.02));w.push(V(g*.08,.6,-.27))}return{hip:V(0,.53,0),sho:V(0,1.01,.03),lean:.05,knee:k,ank:a,foot:[0,0],elb:e,wri:w,turn:Math.sin(t*.4)*.5}}
export function scoot(){const k=[],a=[],e=[],w=[];for(const g of[-1,1]){k.push(V(g*.15,.74,-.38));a.push(V(g*.13,.37,-.36));e.push(V(g*.27,1.0,-.12));w.push(V(g*.29,1.02,-.38))}return{hip:V(0,.8,.1),sho:V(0,1.28,.02),lean:-.12,knee:k,ank:a,foot:[0,0],elb:e,wri:w,grip:-.6}}
export function tai(t){const p=gait(Math.PI/2*.0,false),s=Math.sin(t),c=Math.cos(t*.5);for(const i of[0,1]){const g=i?1:-1;p.elb[i]=V(g*(.36+.05*s),1.32+.14*s,-.1);p.wri[i]=V(g*(.5-.1*s),1.36+.3*s,-.24)}p.turn=c*.3;return p}

s=open('athlete.js').read()
a=s.index('float torsoTop'); b=s.index('`;\n    s.vertexShader')
s=s[:a]+'''float torsoTop(vec3 r){
  float front=smoothstep(uHeadZ-.07,uHeadZ+.02,r.z), mid=1.-smoothstep(.0,.085,abs(r.x));
  return uKind>.5 ? uSho+.088-.03*front*mid : uSho+.085-front*.07*mid-(1.-front)*.02*mid;}
float isTop(vec3 r,vec4 a){
  if(r.y>torsoTop(r)||r.y<uHip+.075)return 0.;
  float ax=abs(r.x);
  if(uKind>.5) return (ax<.17||r.y<uHip+.2||a.y<.4)?1.:0.;
  float t=clamp((r.y-(uSho-.15))/.17,0.,1.);
  return ax<mix(.2,.128,sqrt(t))?1.:0.;}
float isShort(vec3 r,vec4 a){float low=uKind>.5?uKnee+.085:uHip-.2; return (r.y<uHip+.085&&r.y>low&&abs(r.x)<.3)?1.:0.;}
'''+s[b:]
# hair
a=s.index('float hairline='); b=s.index('if(vA.w>.5){vec2 d')
s=s[:a]+'''float hairline=mix(uE.y-.022,uE.y+.068,smoothstep(uHeadZ-.03,uHeadZ+.055,r.z));
bool ear=ax>.066&&r.y<uE.y+.028&&r.y>uE.y-.055&&r.z>uHeadZ-.05&&r.z<uHeadZ+.02;
if(!ear&&r.y>hairline){c=vec3(.018,.012,.009)*(.6+.9*n);rough=.55;}
'''+s[b:]
s=s.replace('float hair=(1.-aR.w)*step(uE.y-.02,position.y)*(position.z<uHeadZ-.012?1.:step(uE.y+.062,position.y));',
 'float hair=(1.-aR.w)*smoothstep(0.,.012,position.y-mix(uE.y-.022,uE.y+.068,smoothstep(uHeadZ-.03,uHeadZ+.055,position.z)));')
# kit design
a=s.index('   if(uKind>.5){ if(ax>.105'); b=s.index('     vec2 q=vec2((r.x+.095)')
s=s[:a]+'''   if(uKind>.5){ float band=r.y-(uSho-.15)-.0*ax;
     if(band<0.&&band>-.055&&ax<.19)c=vec3(.86); if(band<-.055&&band>-.075&&ax<.19)c=vec3(.02,.025,.05);
     if(vA.y>.34&&ax>.17)c=vec3(.02,.025,.05);
     if(ax<.0035&&r.z>0.&&ax<.19)c*=.35; if(r.y>torsoTop(r)-.016)c=vec3(.02,.025,.05); }
   else{ if(r.y<uSho-.255&&r.y>uSho-.285)c=vec3(.03,.04,.09); if(r.y>torsoTop(r)-.011)c=vec3(.03,.04,.09);
'''+s[b:]
s=s.replace('if(uKind<.5&&ax>.15)c=vec3(.93,.62,.012);','if(uKind<.5&&ax>.166&&ax<.3)c=vec3(.93,.62,.012);')
# glasses
a=s.index('    // wrap-around'); b=s.index('    if(!this.cyc){add(tube(loop')
s=s[:a]+'''    const cz=h.z,rz=E.z+.026-cz,rx=Math.min(eye.x,.076)+.004,pos=[],ind=[],topPts=[];
    for(let i=0;i<=48;i++){const t=-1.2+2.4*i/48,x=rx*Math.sin(t),z=cz+rz*Math.pow(Math.cos(t),.6);
      const nose=Math.exp(-((t/.17)**2)),end=1-Math.pow(Math.abs(t)/1.2,4);const top=E.y+.012-.002*t*t,bot=top-(.026*end+.003)+.014*nose;
      pos.push(x,top,z,x,(top+bot)/2,z+.0015,x,bot,z-.003);if(i%6===0)topPts.push(new V(x,top+.001,z+.001));
      if(i<48){const a=i*3;for(const k of [0,1])ind.push(a+k,a+k+1,a+k+3,a+k+1,a+k+4,a+k+3);}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(ind);g.computeVertexNormals();
    add(g,mat({color:this.cyc?0x2b5a8a:0x3a2418,metalness:.75,roughness:.06,side:2,transparent:true,opacity:.78,envMapIntensity:2.2}));
    const frameM=mat({color:this.cyc?0xf2f2f2:0x111111,roughness:.3});
    const tube=(pts,r)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),48,r,6);
    add(tube(topPts,.0022),frameM);
    for(const s of [-1,1])add(tube([topPts[s<0?0:topPts.length-1],new V(s*(eye.x+.004),E.y+.006,cz+.002),new V(s*(eye.x-.003),E.y-.008,cz-.034)],.0022),frameM);
'''+s[b:]
s=s.replace("if(!this.cyc){add(tube(loop(E.y+.05,.009),.0085),mat({color:0x0b1026,roughness:.9}));return;}","if(!this.cyc)return;")
# helmet with painted vents
a=s.index('    const hg=new THREE.SphereGeometry'); b=s.index("    const strap=mat(")
s=s[:a]+'''    const hg=new THREE.SphereGeometry(1,64,28,0,Math.PI*2,0,Math.PI*.56),a=hg.attributes.position;
    const base=E.y+.045,H=topY-base+.034,W=brow.x+.022,cz2=(brow.f+brow.b)/2-.004,L=(brow.f-brow.b)/2+.022;
    for(let i=0;i<a.count;i++){let x=a.getX(i),y=a.getY(i),z=a.getZ(i);const up=Math.max(0,y);
      const tail=z<0?1+.17*-z*(1-up):1;const ridge=1+.022*Math.cos(x*16)*up;
      a.setXYZ(i,W*x*ridge,base+H*(y>0?Math.pow(y,.85):y*.8)*ridge+(z<0?.022*z:.008*z)*(1-up),cz2+L*z*tail);}
    hg.computeVertexNormals();
    // vents painted in top-view projection
    const c=document.createElement('canvas');c.width=c.height=512;const q=c.getContext('2d');q.fillStyle='#e9eaee';q.fillRect(0,0,512,512);
    q.fillStyle='#b8140e';q.fillRect(236,0,40,512);q.fillStyle='#0c0c0f';
    const slot=(x,y,w,h,r)=>{q.save();q.translate(x,y);q.rotate(r);q.beginPath();q.roundRect(-w/2,-h/2,w,h,w/2);q.fill();q.restore();};
    for(const s of [-1,1]){slot(256+s*55,185,30,130,-s*.12);slot(256+s*62,345,28,115,s*.14);slot(256+s*125,230,30,125,-s*.28);slot(256+s*128,372,24,80,s*.4);slot(256+s*185,300,22,95,-s*.15);}
    const uv=hg.attributes.uv;for(let i=0;i<a.count;i++)uv.setXY(i,.5+(a.getX(i))/(W*2.1),.5-(a.getZ(i)-cz2)/(L*2.3));
    const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=8;
    add(hg,mat({map:tx,roughness:.2,side:2}));
    add(tube(Array.from({length:41},(_,i)=>{const t=i/40*Math.PI*2,y=Math.cos(Math.PI*.56);return new V(W*Math.sin(t),base+H*y*.8+(Math.cos(t)<0?.022:.008)*Math.cos(t),cz2+L*Math.cos(t)*(Math.cos(t)<0?1+.17*-Math.cos(t):1));}),.0055),mat({color:0x16161a,roughness:.5}));
'''+s[b:]
# shoes
s=s.replace("w=((sm(1)-sm(0))/2+.007)*end","w=((sm(1)-sm(0))/2+.0025)*end").replace("sm(2)+.009,u<.45?.098:.098-(u-.45)*.12","sm(2)+.004,u<.45?.092:.092-(u-.45)*.13")
s=s.replace("new THREE.Color(.75,.76,.78):new THREE.Color(.04,.28,.75)","new THREE.Color(.72,.73,.76):new THREE.Color(.015,.06,.3)")
s=s.replace("curl*(f==='thumb'?.3:k===1?.9:1.05)","curl*(f==='thumb'?.55:k===1?.9:1.05)")
open('athlete.js','w').write(s)

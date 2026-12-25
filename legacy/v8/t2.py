import pathlib
HTML=(pathlib.Path(__file__).resolve().parent.parent/'CongVien_CauGiay_demo.html').as_uri()
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=b.new_page(viewport={'width':320,'height':400});e=[];pg.on('pageerror',lambda x:e.append(str(x)))
    pg.goto(HTML+'#test=1&q=1');pg.wait_for_function("document.title==='ready'",timeout=150000)
    def T(n,js): print(n,'|',pg.evaluate("()=>{const A=APP;A.said=[];A.bumps=0;A.flew=0;A.auto(false);for(const k in A.keys)A.keys[k]=false;"+js+"}"))
    head="const hd=(x,z)=>Math.atan2(-(x-A.pos.x),-(z-A.pos.z));"
    for m,v in (('run',3.4),('bike',7)):
        T('lao vào người đứng '+m,head+"const a=A.actors.find(a=>a.k==='talk');A.sim(.03);A.pos.x=a.bx+9;A.pos.z=a.bz+7;A.set({mode:'%s',v:%s,h:hd(a.bx,a.bz)});A.keys.up=true;let mn=9,mv=0;for(let i=0;i<150;i++){A.sim(.033);const d=Math.hypot(a.x-A.pos.x,a.z-A.pos.z);mn=Math.min(mn,d);mv=Math.max(mv,Math.hypot(a.ox,a.oz))}return JSON.stringify({gan_nhat:mn.toFixed(2),ne:mv.toFixed(2),noi:A.said,va:A.bumps,quay_dau:a.look.toFixed(2)})"%(m,v))
    T('va người ngồi ghế/đứng yên không né',head+"const a=A.actors.find(a=>a.k==='tai');A.pos.x=a.bx+1;A.pos.z=a.bz;A.set({mode:'run',v:3.5,h:hd(a.bx,a.bz)});A.keys.up=true;let mn=9,ms=9;for(let i=0;i<30;i++){A.sim(.033);mn=Math.min(mn,Math.hypot(a.x-A.pos.x,a.z-A.pos.z));ms=Math.min(ms,A.speed)}return JSON.stringify({gan_nhat:mn.toFixed(2),toc_do_thap_nhat:ms.toFixed(2),va:A.bumps,noi:A.said})")
    T('chuông',"const a=A.actors.find(a=>a.k==='walk'&&a.p===A.M.paths[0]);A.set({v:0});for(let i=0;i<3;i++)A.sim(.03);const h=a.h;A.set({v:0,h:h});A.pos.x=a.x+Math.sin(h)*9;A.pos.z=a.z+Math.cos(h)*9;A.sim(.03);const d0=a.dl||0;A.ring();for(let i=0;i<50;i++)A.sim(.033);return JSON.stringify({dat:(a.dl-d0).toFixed(2),nhin:a.look.toFixed(2),gio_tay:a.wv.toFixed(2)})")
    T('gặp người chạy ngược',"const a=A.actors.filter(a=>a.k==='run'&&a.p===A.M.paths[0])[1];a.gr=0;const h=a.h+Math.PI;A.set({mode:'run',v:3,h});A.pos.x=a.x+Math.sin(h)*14+Math.cos(h)*1.6;A.pos.z=a.z+Math.cos(h)*14-Math.sin(h)*1.6;A.keys.up=true;let w=0;for(let i=0;i<110;i++){A.sim(.033);w=Math.max(w,a.wv)}return JSON.stringify({vay:w.toFixed(2),noi:A.said})")
    for m,v in (('run',3.5),('bike',7)):
        T('đâm cây '+m,head+"const t=A.trees.find(t=>t.v!==4&&Math.hypot(t.x-A.M.lawn[0][0],t.z-A.M.lawn[0][1])<60);A.pos.x=t.x+4;A.pos.z=t.z;A.set({mode:'%s',v:%s,h:hd(t.x,t.z)});A.keys.up=true;let mn=9,ms=9;for(let i=0;i<90;i++){A.sim(.033);mn=Math.min(mn,Math.hypot(t.x-A.pos.x,t.z-A.pos.z));ms=Math.min(ms,A.speed)}return JSON.stringify({gan_nhat:mn.toFixed(2),cham_nhat:ms.toFixed(2),va:A.bumps})"%(m,v))
    for m in ('run','bike'):
        T('tốc độ cỏ/nhựa '+m,"const L=A.M.lawn;let c=[0,0];L.forEach(p=>{c[0]+=p[0]/L.length;c[1]+=p[1]/L.length});A.set({mode:'%s',v:2,at:c,h:.6});A.keys.up=true;let q=[];for(let i=0;i<160;i++){A.sim(.033);if(A.surf===2)q.push(A.speed)}const co=Math.max(...q.slice(-30));A.set({mode:'%s',v:2,at:A.M.paths[0].pts[20],h:1.2});A.auto(true);for(let i=0;i<300;i++)A.sim(.033);return JSON.stringify({co:(co*3.6).toFixed(1),nhua:(A.speed*3.6).toFixed(1)})"%(m,m))
    T('chim',"A.keys.up=false;const b=A.flock[0];A.set({mode:'run',v:0});A.pos.x=b.hx+20;A.pos.z=b.hz;for(let i=0;i<30;i++)A.sim(.033);const s0=A.flock.filter(b=>b.st).length;A.pos.x=b.x+6;A.pos.z=b.z;A.set({mode:'run',v:3,h:Math.PI/2});A.keys.up=true;for(let i=0;i<60;i++)A.sim(.033);const s1=A.flock.filter(b=>b.st===1).length;A.keys.up=false;A.pos.x+=60;for(let i=0;i<900;i++)A.sim(.033);return JSON.stringify({truoc:s0,bay:s1,ve:A.flock.filter(b=>b.st===0).length+'/'+A.flock.length})")
    for m in ('run','bike'):
        for k in ('sit','drink'):
            T('nghỉ %s %s'%(k,m),"const l="+("A.benches.filter(q=>!A.actors.some(a=>a.b===q))" if k=='sit' else "A.taps")+";const q=l[0];A.set({mode:'%s',v:0,h:0});A.pos.x=q[0]-Math.sin(q[2])*1.9;A.pos.z=q[1]-Math.cos(q[2])*1.9;for(let i=0;i<10;i++)A.sim(.033);const nut=document.getElementById('use').textContent;const p0=[A.pos.x,A.pos.z];A.edge.hr=150;A.useSpot();const ph=new Set();let n=0;for(;n<600;n++){A.sim(.033);if(!A.rest)break;ph.add(A.rest.p);if(n===200&&A.rest.k==='sit')A.keys.up=true}A.keys.up=false;return JSON.stringify({nut,buoc:[...ph].join('>'),giay:(n*.033).toFixed(1),xong:!A.rest,tim:A.edge.hr.toFixed(0),lech:Math.hypot(A.pos.x-p0[0],A.pos.z-p0[1]).toFixed(2)})"%m)
    print('ghế trống, vòi:',pg.evaluate("[APP.benches.length,APP.taps.length]"))
    for m in ('run','bike'):
        T('tự đi 400 giây '+m,"A.set({mode:'%s',v:0,at:A.M.paths[0].pts[20],h:1.2});A.auto(true);const d0=A.dist();let st=0,cur=0,mx=0;for(let i=0;i<8000;i++){A.sim(.05);if(A.speed<.4){cur+=.05;mx=Math.max(mx,cur)}else cur=0}let ov=0;for(const a of A.actors)for(const b of A.actors)if(a!==b&&a.nx!==undefined&&b.nx!==undefined&&Math.hypot(a.x-b.x,a.z-b.z)<.35)ov++;return JSON.stringify({met:(A.dist()-d0).toFixed(0),dung_lau_nhat:mx.toFixed(1),va:A.bumps,noi:A.said.length,chong:ov/2})"%m)
    T('CPU',"const t=performance.now();for(let i=0;i<1500;i++)A.sim(.033);return ((performance.now()-t)/1500).toFixed(2)+' ms/khung'")
    print('lỗi',e);b.close()

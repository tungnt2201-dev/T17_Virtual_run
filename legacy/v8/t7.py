import pathlib
HTML=(pathlib.Path(__file__).resolve().parent.parent/'CongVien_CauGiay_demo.html').as_uri()
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);pg=b.new_page(viewport={'width':320,'height':400});e=[];pg.on('pageerror',lambda x:e.append(str(x)));pg.on('console',lambda m:e.append(m.text[:300]) if m.type=='error' else print(m.text[:300]) if m.text[:2]=='xe' or m.text[:1].isdigit() else None)
    pg.goto(HTML+'#test=1&q=0');pg.wait_for_function("document.title==='ready'",timeout=150000)
    print(pg.evaluate("""async()=>{const A=APP;A.openWd();let bad=0,ms=[];A.wdGo(.03,2);const g0=JSON.stringify([A.scene.children.length]);const mem=[];
     for(let i=0;i<120;i++){A.wdSet('_pre','?');const t=performance.now();await A.dressMe();while(A.scene.children.filter(o=>o===A.me.group).length<1)await 0;ms.push(performance.now()-t);await new Promise(r=>setTimeout(r,0));A.me.style(A.me.gt.g);const w=A.wd;w.g=i%4;for(let k=0;k<3;k++)A.wdGo(.05,1);
      A.me.group.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingSphere();const r=o.geometry.boundingSphere.radius;if(!(r>0&&r<2.2)){bad++;console.log(i,r,JSON.stringify(A.look))}}});for(const b of A.me.bones)if(!isFinite(b.quaternion.x+b.quaternion.w)){bad++}A.sceneN=A.scene.children.length;mem.push(A.info().triangles)}
     let bk=0;for(const b of ['road','mtb','city','fixie','fold'])for(const h of [150,192]){A.wdSet('bike',b);A.look={...A.look,h};await A.dressMe();A.wd.g=3;let mx=0;for(let k=0;k<8;k++){A.me.reach=0;A.myCyc.reach=0;A.wdGo(.1,1);mx=Math.max(mx,A.myCyc.reach)}console.log('xe',b,h,mx.toFixed(3))}
     const cnt=A.scene.children.length;const st=JSON.stringify(A.look);A.closeWd();return JSON.stringify({loi_luoi:bad,ms_tb:(ms.reduce((a,b)=>a+b)/ms.length).toFixed(0),ms_max:Math.max(...ms).toFixed(0),vat_the:[g0,cnt]})}"""))
    print(pg.evaluate("()=>{const r=APP.info();return 'bộ nhớ hình '+JSON.stringify([r.triangles,r.calls])}"));print('lỗi',e[:6]);b.close()

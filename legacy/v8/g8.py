import pathlib
HTML=(pathlib.Path(__file__).resolve().parent.parent/'CongVien_CauGiay_demo.html').as_uri()
from playwright.sync_api import sync_playwright
import base64,cv2,numpy as np
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);pg=b.new_page(viewport={'width':390,'height':760});e=[];pg.on('pageerror',lambda x:e.append(str(x)))
    pg.goto(HTML+'#test=1&q=0');pg.wait_for_function("document.title==='ready'",timeout=150000)
    print(pg.evaluate("""async()=>{const A=APP,c=document.querySelector('canvas'),W=ms=>new Promise(r=>setTimeout(r,ms)),ev=(t,x,y,el=c,id=7)=>el.dispatchEvent(new PointerEvent(t,{pointerId:id,clientX:x,clientY:y,bubbles:true})),sim=n=>{for(let i=0;i<n;i++)A.sim(.033)},o={};
     document.title='x';const at=A.M.paths[0].pts[200],q=A.M.paths[0].pts[203],h=Math.atan2(-(q[0]-at[0]),-(q[1]-at[1])),S=(m,v)=>{A.set({mode:m,v,at,h})};
     for(const m of['run','bike']){S(m,2);ev('pointerdown',200,500);await W(60);ev('pointermove',202,440);ev('pointerup',203,420);o[m+' vuốt nhanh lên -> nhảy']=A.jumping;sim(40);
      S(m,0);ev('pointerdown',200,500);await W(260);ev('pointermove',201,470);sim(60);const v=A.speed;const h0=A.h;ev('pointermove',250,470);sim(20);o[m+' kéo lên']=v.toFixed(1)+' m/s';o[m+' kéo phải đổi hướng']=(A.h-h0).toFixed(2);o[m+' xi nhan tự bật']=A.sig;ev('pointermove',201,560);sim(30);o[m+' kéo xuống phanh']=A.speed.toFixed(1);ev('pointerup',201,560);sim(5);o[m+' nhả']=JSON.stringify(A.keys);sim(40);o[m+' xi nhan tự tắt']=A.sig;
      S(m,3);const d=document.querySelector('[data-k=down]');ev('pointerdown',0,0,d);sim(10);o[m+' nút phanh 0,33s từ 3 m/s']=A.speed.toFixed(2);sim(60);o[m+' giữ tiếp']=A.speed.toFixed(2);ev('pointerup',0,0,d)}
     // chạm = chuông, không nhảy
     S('run',0);ev('pointerdown',200,500);await W(50);ev('pointerup',201,500);o['chạm không nhảy']=A.jumping;
     // bàn xoay
     const b0=[A.pos.x,A.pos.z,A.h],vis=()=>A.scene.children.map(o=>+o.visible).join('');const v0=vis();A.openWd();await W(20);A.wdGo(.033,60);o['tam giác trong studio']=A.info().triangles;o.quay=A.wd.an.toFixed(2);const a0=A.wd.an;ev('pointerdown',100,200);ev('pointermove',200,230);ev('pointerup',200,230);o['kéo 100px']=(A.wd.an-a0).toFixed(2);
     for(const t of ['0','1','2','3']){document.querySelector('#wa [data-w="'+t+'"]').click();A.wdGo(.05,60);o['góc '+t]=A.wd.an.toFixed(2)}
     await A.dressMe();A.wdGo(.03,2);A.closeWd();o['cảnh trả lại đúng']=vis().slice(0,v0.length-3)===v0.slice(0,v0.length-3)&&A.pos.x===b0[0]&&A.h===b0[2];return JSON.stringify(o,null,1)}"""))
    I=[]
    snap=lambda:I.append(cv2.imdecode(np.frombuffer(pg.screenshot(timeout=90000),np.uint8),1))
    pg.evaluate("APP.openWd()")
    for pre,w,tab in [('Dạo phố nữ',0,0),('Cua-rơ',1,0),('Bà đi chợ',2,0),('Mùa đông',3,0),('Chạy đường dài',0,2),('Dạo phố nam',1,9)]:
        pg.evaluate("async([p,w,t])=>{APP.wdSet('_pre',p);await APP.dressMe();document.querySelector('#wt2 [data-t=\"'+t+'\"]').click();document.querySelector('#wa [data-w=\"'+w+'\"]').click();APP.wdGo(.05,80)}",[pre,w,tab]);snap()
    pg.evaluate("document.querySelector('#wh').click();APP.wd.el=.5;APP.wdGo(.05,60)");snap()
    print(e);cv2.imwrite('g8.jpg',cv2.resize(np.hstack(I),None,fx=.75,fy=.75,interpolation=cv2.INTER_AREA));b.close()

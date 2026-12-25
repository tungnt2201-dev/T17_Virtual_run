"""So bản mới với legacy/: cùng hạt ngẫu nhiên, cùng thao tác -> phải cùng vị trí.
Từ giai đoạn 3 không so ảnh nữa: cơ thể, chiều cao người và ki-ốt đã đổi có chủ ý.
Không gồm rẽ bằng tay: độ nhạy lái đã đổi có chủ ý (xem tests/unit/steer.test.js)."""
import pathlib,sys,json,base64
import numpy as np,cv2
from playwright.sync_api import sync_playwright
R=pathlib.Path(__file__).resolve().parents[2]
SEED="(()=>{let s=12345;Math.random=()=>{s=(s*1664525+1013904223)%4294967296;return s/4294967296}})()"
KICH=[('chay',"A.set({mode:'run',v:0});A.keys.up=true",120),('phanh',"A.keys.up=false;A.keys.brake=true",40),
 ('nhay',"A.keys.brake=false;A.set({mode:'run',v:3});A.keys.up=true;JUMP()",12),
 ('xe',"A.keys.brake=false;A.set({mode:'bike',v:0});A.keys.up=true",150),('nut gon phanh roi lui',"A.keys.right=false;A.keys.up=false;A.keys.db=true",130),
 ('tu di',"A.keys.db=false;A.auto(1)",400),('toi',"A.setTod(3)",60)]
def chay(p,f):
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=b.new_page(viewport={'width':390,'height':700});e=[];pg.on('pageerror',lambda x:e.append(str(x)));pg.add_init_script(SEED)
    pg.goto(f.as_uri()+'#test=1&q=0');pg.wait_for_function("document.title==='ready'",timeout=240000)
    o=[]
    for n,js,k in KICH:
        r=pg.evaluate("([js,k])=>{const A=APP;eval(js);A.go(1/30,k);const c=document.querySelector('canvas');A.go(1/30,1);return[[A.pos.x,A.pos.z,A.h,A.speed,A.dist(),A.rest?1:0,A.jumping?1:0],c.toDataURL('image/png')]}",[js,k])
        o.append((n,r[0],cv2.imdecode(np.frombuffer(base64.b64decode(r[1].split(',')[1]),np.uint8),1)))
    b.close();return o,e
with sync_playwright() as p:
    a,ea=chay(p,R/'legacy/CongVien_CauGiay_demo.html');b,eb=chay(p,R/'dist/T17_Virtual_run.html')
sai=0
for(n,x,i),(_,y,j)in zip(a,b):
    d=max(abs(u-v)for u,v in zip(x,y));q=float(np.abs(i.astype(int)-j).mean());ok=d<1e-6 and i.std()>5 and j.std()>5;sai+=not ok
    print(f"{'OK ' if ok else 'SAI'} {n:24s} lệch số {d:.2e}  lệch ảnh {q:.4f}/255  v={y[3]:.2f} d={y[4]:.1f}")
print('lỗi trang:',ea,eb);sys.exit(bool(sai or eb))

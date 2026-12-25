import sys,base64,json,time
from playwright.sync_api import sync_playwright
import cv2,numpy as np
H=1.0
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=b.new_page(viewport={'width':int(sys.argv[1]),'height':int(sys.argv[2])})
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    pg.goto('file:///home/claude/park/NhanVat_Mau.html#test=1');pg.wait_for_function('!!window.SHOT',timeout=60000)
    for a in sys.argv[3:]:
        n,js=a.split('=',1)
        u=pg.evaluate('()=>{const t=window.SHOT(%s);return [t,document.querySelector("canvas").toDataURL("image/jpeg",.92)]}'%js)
        open(n+'.jpg','wb').write(base64.b64decode(u[1].split(',')[1]));print(n,u[0])
    print(errs[:5]);b.close()

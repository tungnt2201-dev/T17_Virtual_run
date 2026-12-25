from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=b.new_page(viewport={'width':390,'height':760},has_touch=True,is_mobile=True)
    e=[];pg.on('pageerror',lambda x:e.append(str(x)));pg.on('console',lambda m:e.append(m.text) if m.type=='error' else None)
    pg.goto('file:///home/claude/park/NhanVat_Mau.html');pg.wait_for_timeout(4000)
    for t in ['Người chạy','Người đạp','Cận mặt đạp','Cả hai']:
        pg.click('text="%s"'%t,timeout=60000);pg.wait_for_timeout(1500)
    pg.screenshot(path='u.png',timeout=90000);print(e);b.close()

"""Giai đoạn 3 qua giao diện thật: màn hình chủ, mua đồ, ki-ốt, giao hàng, điện thoại, chiều cao người, nâng cấp file lưu."""
import pathlib,sys,json
from playwright.sync_api import sync_playwright
U=(pathlib.Path(__file__).resolve().parents[2]/'dist/T17_Virtual_run.html').as_uri();bad=[]
def ok(n,c,x=''):
    print('OK ' if c else 'SAI',n,x);c or bad.append(n)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    c=b.new_context(viewport={'width':412,'height':892},has_touch=True);pg=c.new_page();e=[];pg.on('pageerror',lambda x:e.append(str(x)))
    J=pg.evaluate;G=lambda k:J(f"APP.career.g.{k}")
    def load(car=1):
        pg.goto('about:blank');pg.goto(U+f'#test=1&q=0'+('&career=1' if car else ''));pg.wait_for_function("document.title==='ready'",timeout=240000);J("APP.openMain()")
    def tap(h,box='h'):
        pg.click(f'[data-{box}="{h}"]');pg.wait_for_timeout(50)
    def dress(): pg.wait_for_timeout(1800)
    view=lambda:J("document.querySelector('#hh').textContent")
    load();ok('mở máy vào màn hình chủ',J("document.body.classList.contains('main')"))
    tap('make');tap('start');dress();tap('view:main')
    ok('nhân vật mới ăn mặc sơ sài',J("[APP.look.top,APP.look.shoe,APP.look.bike].join()")=='ao1,run,city')
    tap('view:map');n=J("document.querySelectorAll('.mp').length");ok('bản đồ chọn nơi chạy',n==11,n);tap('view:main')
    # mua
    x=G('xu');tap('shop:food');tap('food:banana');ok('mua chuối trừ 10 xu',G('xu')==x-10 and G('bag.banana')==2)
    J("APP.career.g.xu=1000");tap('shop:gear');tap('try:shoe=tempo');dress();tap_=pg.inner_text('#wx');ok('mặc thử hiện giá',tap_=='Mua 1 món: 900 xu',tap_)
    pg.click('#wx');dress();ok('mua giày',G('xu')==100 and G('eq.shoe')=='tempo');pg.click('#wx');dress();ok('xong thì về cửa hàng','Cửa hàng' in view(),view())
    tap('try:shoe=race');dress();J("APP.closeWd()");dress();ok('không mua thì trả lại đồ',J("APP.look.shoe")=='tempo' and G('eq.shoe')=='tempo')
    tap('shop:bike');tap('serv:tire');ok('sửa lốp',G('wear.tire')==100 and G('xu')==70)
    J("APP.career.g.sore=50;APP.career.g.xu=700");tap('shop:care');tap('care:massage');ok('massage',G('sore')==18);tap('shop:house');tap('once:house=trophy');ok('mua tủ huy chương',G('house').count('trophy')==1 and G('xu')==120)
    ok('nút Quay lại về màn hình chủ',J("APP.back()")=='home' and J("document.body.classList.contains('main')") and J("APP.back()")=='ask')
    # điện thoại
    tap('phone');ok('tin chào đã đọc',G('unread')==0 and pg.locator('#pml .co').count()==1)
    pg.fill('#pin','cho em xin nghỉ hôm nay');pg.press('#pin','Enter');pg.wait_for_timeout(1700);ok('nhắn xin nghỉ',G('quests[0].key')=='stretch' and pg.locator('#pml .co').count()==2,pg.locator('#pml .co').last.inner_text())
    pg.fill('#pin','<img src=x onerror=alert(1)>');pg.press('#pin','Enter');pg.wait_for_timeout(1700);ok('chữ lạ không thành mã',J("document.querySelectorAll('#pml img').length")==0)
    pg.click('[data-p=call]');pg.wait_for_timeout(2300);t=pg.inner_text('#pcl');ok('gọi điện có người nghe',len(t)>20,t);pg.click('[data-p=ask] >> nth=3');pg.wait_for_timeout(100);ok('hỏi trong cuộc gọi',pg.inner_text('#pcl')!=t,pg.inner_text('#pcl'))
    pg.click('[data-p=hang]');pg.click('[data-p=close]');ok('đóng điện thoại',not J("document.querySelector('#ph').classList.contains('open')"))
    # ki-ốt và giao hàng
    tap('go');dress();ok('ra công viên',J("APP.career.out&&!APP.wd"))
    at="i=>{const k=APP.KIOSKS[i];APP.set({at:[k.x+k.fx*2.7,k.z+k.fz*2.7],h:Math.atan2(k.fx,k.fz),mode:'run'});for(let j=0;j<12;j++)APP.sim(1/30)}"
    for i in range(3):
        J(at,i);u=pg.inner_text('#use') or J("document.querySelector('#use').textContent");J("APP.go(1/30,1)");ok(f'ki-ốt {i}',J("APP.spot&&APP.spot.k")=='shop',J("document.querySelector('#use').textContent"))
        d=J("i=>{const k=APP.KIOSKS[i];let m=9;for(let j=0;j<8;j++){const a=j*Math.PI/4;APP.set({at:[k.x+Math.cos(a)*5,k.z+Math.sin(a)*5],h:Math.atan2(Math.cos(a),Math.sin(a)),mode:'run',v:2});APP.keys.up=true;for(let n=0;n<150;n++){APP.sim(1/30);m=Math.min(m,Math.hypot(APP.pos.x-k.x,APP.pos.z-k.z))}APP.keys.up=false}return m}",i);ok(f'không đi xuyên ki-ốt {i}',d>1.6,round(d,2))
    J(at,0);J("APP.go(1/30,1)");J("document.querySelector('#use').click()");ok('bảng quầy mở, game dừng',J("document.body.classList.contains('kio')"));m0=G('min');tap('job');j=G('job');ok('nhận giao hàng',j is not None,j)
    x=G('xu');J(at,j['to']);ok('giao xong nhận tiền',G('job') is None and abs(G('xu')-x-j['pay'])<1,G('xu')-x)
    J("APP.openPhone()");ok('mở điện thoại ngoài công viên',J("document.querySelector('#ph').classList.contains('open')"));J("APP.back()")
    ok('Quay lại ở công viên về màn hình chủ',J("APP.back()")=='main' and J("document.body.classList.contains('main')"))
    # chiều cao người trong công viên (người mẫu 175 cm)
    H=J("APP.actors.map(a=>[a.ty,Math.round(a.sc*175)])");A=lambda f:[h for t,h in H if f(t)]
    ok('nam 163–177',all(158<=h<=177 for h in A(lambda t:t in('rm','cm','om'))),sorted(A(lambda t:t in('rm','cm','om'))));ok('nữ 146–165',all(146<=h<=165 for h in A(lambda t:t in('rf','cf','of'))),sorted(A(lambda t:t in('rf','cf','of'))));ok('trẻ em 110–145',all(110<=h<=145 for h in A(lambda t:t[0]=='k')),A(lambda t:t[0]=='k'))
    # file lưu bản 2
    J("()=>{const d=JSON.parse(localStorage.t17vr);d.v=2;for(const k of['xu','own','eq','wear','part','house','job','off','chat','unread'])delete d.game[k];d.settings.look={...d.settings.look,top:'jersey',shoe:'sneak',bike:'mtb'};d.game.total.runKm=30;window.__d=JSON.stringify(d)}")
    d=J("__d");pg.goto('about:blank');pg.goto(U+'#test=1&q=0');pg.wait_for_function("document.title==='ready'",timeout=240000);J("d=>{Object.defineProperty(document,'hidden',{get:()=>false});localStorage.t17vr=d}",d);load()
    ok('nâng cấp file cũ giữ đồ',G('eq.bike')=='mtb' and G('xu')==360 and J("APP.look.top")=='jersey',G('xu'))
    # tự do
    tap('set');pg.click('[data-a=career]');ok('chuyển sang Tự do','Chơi tự do' in view());tap('wear');J("APP.wdSet('shoe','race');APP.wdUI()");dress();ok('Tự do không tính tiền',pg.inner_text('#wx')=='Xong');pg.click('#wx');tap('go');ok('Tự do ra công viên',not J("!!APP.wd"))
    ok('không lỗi trang',not e,e[:3]);b.close()
sys.exit(bool(bad))

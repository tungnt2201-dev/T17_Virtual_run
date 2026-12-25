"""Chơi trọn 7 ngày qua giao diện thật, tắt mở lại giữa chừng. Lưu ảnh từng màn hình."""
import pathlib,sys
from playwright.sync_api import sync_playwright
U=(pathlib.Path(__file__).resolve().parents[2]/'dist/T17_Virtual_run.html').as_uri();bad=[]
def ok(n,c,x=''):
    print('OK ' if c else 'SAI',n,x);c or bad.append(n)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    c=b.new_context(viewport={'width':412,'height':892},has_touch=True);pg=c.new_page();e=[];pg.on('pageerror',lambda x:e.append(str(x)))
    J=pg.evaluate
    def load():
        pg.goto('about:blank');pg.goto(U+'#test=1&career=1&q=0');pg.wait_for_function("document.title==='ready'",timeout=240000);J("APP.openHome()")
    def shot(n):
        J("APP.wd?APP.wdGo(1/30,45):APP.go(1/30,1)");pg.wait_for_timeout(350);pg.screenshot(path=f'g2_{n}.jpg',type='jpeg',quality=88)
    def tap(h,box='h'):
        pg.click(f'[data-{box}="{h}"]');pg.wait_for_timeout(30)
    K=6;G=lambda k:J(f"APP.career.g.{k}")
    load();shot('tao');tap('goal:10');tap('per:4');tap('start');shot('nha')
    ok('tạo nhân vật',G('level')==1 and G('plan.goal')==10)
    # chạy n mét thật bằng tự đi; fast: bấm giữ chạy nhanh
    RUN="""([m,fast,mode])=>{const A=APP;A.set({mode,v:0});A.auto?.(1);const d=A.dist();let n=0;A.keys.up=!!fast;A.career.fast=!!fast;while(A.dist()-d<m&&n++<90000)A.go2(1/30);A.keys.up=false;A.career.fast=false;return[A.dist()-d,n/30]}"""
    J("()=>{APP.go2=dt=>APP.sim(dt)}")
    J("()=>{const s=APP}")
    for d in range(1,8):
        g=J("({min:APP.career.g.min,q:APP.career.g.quests.map(q=>q.text)})")
        t=J("APP.rules.repair(JSON.parse(JSON.stringify(APP.career.g))).quests[0]")
        tap('act:breakfast')
        if t['key']!='stretch':
            bike=t['key']=='bikeKm'
            tap('out');ok(f'ngày {d} ra ngoài',J("APP.career.out") and not J("!!APP.wd"))
            if d==1:
                J("()=>{APP.set({mode:'run',v:0});APP.keys.up=true}");J("()=>{for(let i=0;i<240;i++)APP.sim(1/30)}");v=J("APP.speed")
                J("()=>{APP.career.fast=true;for(let i=0;i<240;i++)APP.sim(1/30)}");v2=J("APP.speed");J("()=>{APP.keys.up=false;APP.career.fast=false}")
                ok('giữ nút chạy đều, bấm đúp chạy nhanh',2<v<2.7 and v2>v*1.2,f'{v:.2f} / {v2:.2f} m/s')
                shot('chay');pg.click('#stt');shot('bang_nho');pg.click('#stt')
            r=J(RUN,[t['n']*1000/K+15,0,'bike' if bike else 'run'])
            if t.get('fast'):r=J(RUN,[t['fast']*1000/K+15,1,'run'])
            if d==1:
                w=J("[APP.edge.d,APP.career.g.today.runKm]");ok('đồng hồ khớp quãng đường tính điểm',abs(w[0]/1000-w[1])<.12,w)
            J("()=>{for(let i=0;i<5;i++){JUMP();for(let j=0;j<50;j++)APP.sim(1/30)}}")
            if d==3:
                a=J("JSON.stringify([APP.career.g.day,APP.career.g.level,Math.round(APP.career.g.today.runKm*10)])");J("document.dispatchEvent(new Event('visibilitychange'))");J("APP.save.setGame(APP.career.g)")
                load();J("()=>{APP.go2=dt=>APP.sim(dt)}");ok('tắt giữa buổi rồi mở lại vẫn đúng',a==J("JSON.stringify([APP.career.g.day,APP.career.g.level,Math.round(APP.career.g.today.runKm*10)])"),a)
            else:
                pg.click('#stt');tap('home','o')
            ok(f'ngày {d} xong bài',G('quests[0].done'),f"{t['text']}, {r[1]:.0f} giây thật, còn {G('energy'):.0f} năng lượng")
        tap('act:work');tap('act:stretch');tap('act:dinner')
        if d==2:shot('toi')
        tap('sleep')
        if d in(1,7):
            shot(f'bao_cao_{d}')
            if d==7:J("document.querySelector('#hb').scrollTop=9999");shot('bao_cao_7b')
        ok(f'ngày {d} ngủ',G('day')==d+1);tap('wake')
    tap('tab:1');shot('ho_so');tap('tab:2');shot('hlv');tap('tab:0')
    ok('tuần đầu lên vài cấp',3<=G('level')<=8,f"cấp {G('level')}, hạng {G('rank')}, tuần tới {G('plan.weekKm')} km")
    pg.click('[data-h=wear]');shot('thay_do');J("APP.closeWd()");ok('thay đồ xong về Nhà',J("!!APP.wd&&APP.wd.home"))
    # hết năng lượng
    tap('out');J("()=>{APP.set({mode:'run',v:0});APP.career.g.energy=.2;APP.keys.up=true;for(let i=0;i<600;i++)APP.sim(1/30);APP.keys.up=false}")
    ok('hết năng lượng thì chỉ đi bộ',J("APP.speed")<=1.5+1e-6 and G('energy')==0,J("document.querySelector('#tip').textContent"));shot('het_suc')
    J("APP.go(1/30,60)");J("()=>{APP.edge;document.querySelector('[data-a=career]').click()}");tap('go');J("()=>{APP.set({mode:'run',v:0});APP.keys.up=true;for(let i=0;i<300;i++)APP.sim(1/30);APP.keys.up=false}")
    ok('chơi tự do như bản cũ',J("APP.speed")>3.6 and not pg.is_visible('#stt'),J("APP.speed"))
    ok('không lỗi trang',not e,e[:3]);b.close()
sys.exit(bool(bad))

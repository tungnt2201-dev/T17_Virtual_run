"""Nhiều bản đồ: đổi nơi chạy, chạy hết các tuyến không kẹt, xuống bậc, ki-ốt, độ nặng so với Cầu Giấy."""
import pathlib,sys
from playwright.sync_api import sync_playwright
U=(pathlib.Path(__file__).resolve().parents[2]/'dist/T17_Virtual_run.html').as_uri();bad=[]
def ok(n,c,x=''):
    print('OK ' if c else 'SAI',n,x,flush=True);c or bad.append(n)
# đi theo một tuyến như người chơi: luôn hướng tới điểm phía trước
DI="""([k,v])=>{const A=APP,P=k<0?A.M.bank.low:A.M.paths[k],L=P.pts,n=L.length;let i=2,t=0,stuck=0,worst=0,x=L[1][0],z=L[1][1];A.set({at:L[1],h:Math.atan2(-(L[4%n][0]-L[1][0]),-(L[4%n][1]-L[1][1])),mode:'run',v:0});A.pos.y=A.groundY(...L[1]);A.keys.up=true;
 const end=P.closed?n:n-3;while(i<end&&t<18000){let q=L[Math.min(i+4,n-1)];const h=Math.atan2(-(q[0]-A.pos.x),-(q[1]-A.pos.z));A.set({h,mode:'run',v:A.speed});A.sim(1/30);t++;while(i<end&&Math.hypot(L[i][0]-A.pos.x,L[i][1]-A.pos.z)<2.6)i++;
 if(Math.hypot(A.pos.x-x,A.pos.z-z)<.3){stuck++;worst=Math.max(worst,stuck);if(stuck>150)break}else{stuck=0;x=A.pos.x;z=A.pos.z}}
 A.keys.up=false;return[i>=end-1,i,n,+(worst/30).toFixed(1),+A.pos.x.toFixed(1),+A.pos.z.toFixed(1)]}"""
NANG="""()=>{const o=[],I=APP.rd.info;I.autoReset=false;for(const f of[.05,.25,.45,.65,.85]){const L=APP.M.paths[0].pts,i=Math.floor(L.length*f),q=L[i+3];APP.set({at:L[i],h:Math.atan2(-(q[0]-L[i][0]),-(q[1]-L[i][1])),mode:'run',v:2});APP.go(1/30,8);I.reset();for(let k=0;k<5;k++)APP.go(1/30,1);o.push([Math.round(I.render.calls/5),Math.round(I.render.triangles/5000)])}I.autoReset=true;return o}"""
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    c=b.new_context(viewport={'width':412,'height':892},has_touch=True);pg=c.new_page();e=[];pg.on('pageerror',lambda x:e.append(str(x)));J=pg.evaluate
    rd=lambda:pg.wait_for_function("document.title==='ready'",timeout=240000)
    pg.goto(U+'#test=1&career=1&q=1');rd();J("APP.openMain()")
    def tap(h):pg.click(f'[data-h="{h}"]');pg.wait_for_timeout(60)
    ok('mặc định Cầu Giấy',J("APP.M.id")=='caugiay');J("APP.closeWd()");nang={'caugiay':J(NANG)};J("APP.openMain()")
    tap('make');tap('start');pg.wait_for_timeout(1500);tap('view:main');tap('view:map');pg.screenshot(path='g4_map.jpg',type='jpeg')
    pg.click('[data-h="goto:thanhxuan"]');pg.wait_for_timeout(900);rd()
    ok('đổi sang Thanh Xuân',J("APP.M.id")=='thanhxuan');J("APP.openMain()");ok('tới nơi là ra công viên luôn',J("APP.arrive()") and J("APP.career.out&&!APP.wd"));ok('nhân vật giữ nguyên',J("APP.career.g.level")==1)
    J("()=>{APP.career.on=false}")
    nang['thanhxuan']=J(NANG);print('   lệnh vẽ, nghìn tam giác:',nang)
    m=lambda k,i:max(x[i] for x in nang[k]);ok('không nặng hơn Cầu Giấy quá 25%',m('thanhxuan',1)<m('caugiay',1)*1.25 and m('thanhxuan',0)<m('caugiay',0)*1.25)
    n=J("APP.M.paths.length")
    for k in [-1]+list(range(n)):
        r=J(DI,[k,3]);ok(f'tuyến {k}',r[0],r[1:])
    for a in(1,2):
        r=J("a=>{const A=APP;A.set({mode:'run',v:0});for(let i=0;i<3&&A.auto2!==a;i++)document.querySelector('[data-a=auto]').click();const d=A.dist();let w=0,m=0;for(let i=0;i<9000;i++){A.sim(1/30);if(Math.abs(A.speed)<.3){w++;m=Math.max(m,w)}else w=0}const r=[A.dist()-d,m/30];while(A.auto2)document.querySelector('[data-a=auto]').click();return r}",a);ok(f'tự đi 5 phút, tuyến {a}',r[0]>700 and r[1]<2,[round(x,1) for x in r])
    r=J("()=>APP.M.bank.stairs.map(s=>{const A=APP,L=A.M.bank.water;let b=L[0];for(const p of L)if(Math.hypot(p[0]-s[0],p[1]-s[1])<Math.hypot(b[0]-s[0],b[1]-s[1]))b=p;const d=Math.hypot(b[0]-s[0],b[1]-s[1]),u=[(b[0]-s[0])/d,(b[1]-s[1])/d],o=[];for(const w of[0,1]){const h=Math.atan2(-u[0],-u[1])+(w?Math.PI:0);A.set({at:w?[A.pos.x,A.pos.z]:[s[0]-u[0]*3,s[1]-u[1]*3],h,mode:'run',v:0});A.keys.up=true;for(let i=0;i<150;i++)A.sim(1/30);A.keys.up=false;o.push(+A.pos.y.toFixed(1))}return o})")
    ok('6 bậc: xuống và lên được',all(x[0]<-1.3 and x[1]>0 for x in r),r)
    J("()=>{APP.career.on=true;const B=APP.BUS;APP.set({at:[B.x+B.fx*1.4,B.z+B.fz*1.4],h:0,mode:'run',v:0});for(let i=0;i<12;i++)APP.sim(1/30);APP.go(1/30,1)}");ok('bến xe buýt',J("APP.spot&&APP.spot.k")=='bus',J("document.querySelector('#use').textContent"))
    J("document.querySelector('#use').click()");pg.wait_for_timeout(200);ok('bến mở bảng chọn nơi chạy','Chọn nơi chạy' in J("document.querySelector('#hh').textContent"))
    for i in range(3):
        J("i=>{const k=APP.KIOSKS[i];APP.back();APP.closeWd();APP.career.out=true;APP.set({at:[k.x+k.fx*2.7,k.z+k.fz*2.7],h:Math.atan2(k.fx,k.fz),mode:'run'});for(let j=0;j<12;j++)APP.sim(1/30)}",i);ok(f'ki-ốt {i}',J("APP.spot&&APP.spot.k")=='shop',J("APP.KIOSKS.map(k=>[Math.round(k.x),Math.round(k.z)])[%d]"%i))
    ok('không lỗi trang',not e,e[:3]);b.close()
sys.exit(bool(bad))

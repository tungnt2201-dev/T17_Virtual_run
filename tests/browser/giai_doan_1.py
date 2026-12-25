"""Phần mới của giai đoạn 1, chạy trên www/ như trong APK: cảm biến giả lập, nút Quay lại, FPS, lưu lại, giữ dữ liệu cũ."""
import pathlib,threading,functools,http.server,sys
from playwright.sync_api import sync_playwright
R=pathlib.Path(__file__).resolve().parents[2]
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
S=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(R/'www')));threading.Thread(target=S.serve_forever,daemon=True).start()
U=f'http://127.0.0.1:{S.server_port}/index.html';bad=[]
def ok(n,c,x=''):
    print('OK ' if c else 'SAI',n,x);c or bad.append(n)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    c=b.new_context(viewport={'width':390,'height':760},has_touch=True);pg=c.new_page();e=[];net=[]
    pg.on('pageerror',lambda x:e.append(str(x)));pg.on('request',lambda r:net.append(r.url) if r.url.startswith('http') and '127.0.0.1' not in r.url else None)
    wait=lambda:pg.wait_for_function("document.title==='ready'",timeout=240000)
    pg.add_init_script("if(location.host&&!sessionStorage.x){sessionStorage.x=1;localStorage.cvt='2';localStorage.cvw2='0'}")
    pg.goto(U+'#test=1&q=0');wait()
    ok('giữ cài đặt của bản cũ',pg.evaluate("document.querySelector('#tod').textContent")=='Hoàng hôn')
    r=pg.evaluate("()=>{const A=APP;A.set({mode:'run',v:0});const d=A.dist();A.motion.use(new A.SimulatedMotion(t=>t<60?{speed:2.8,heartRate:150}:{}));A.go(1/30,1800);const a=[A.dist()-d,A.speed,A.motion.last.heartRate,A.motion.last.distance];A.go(1/30,150);return[...a,A.speed]}")
    ok('cảm biến giả lập 2,8 m/s trong 60 giây',160<r[0]<=168.5 and abs(r[1]-2.8)<1e-6 and r[2]==150,f'đi {r[0]:.1f} m, nguồn báo {r[3]:.1f} m')
    ok('mất tín hiệu thì dừng',abs(r[4])<.01)
    r=pg.evaluate("()=>{const A=APP;A.set({mode:'bike',v:0});const d=A.dist();A.motion.use(new A.SimulatedMotion(t=>({speed:8.5,power:180})));A.go(1/30,1800);return A.dist()-d}")
    ok('cảm biến giả lập xe 8,5 m/s',480<r<=511,f'đi {r:.1f} m')
    pg.reload();wait()
    pg.evaluate("document.querySelector('[data-a=menu]').click()");pg.wait_for_timeout(200);pg.evaluate("APP.go(1/30,2)");pg.screenshot(path='menu.jpg',type='jpeg',quality=85)
    ok('Quay lại đóng bảng tùy chọn',pg.evaluate("[APP.back(),document.querySelector('#sheet').classList.contains('open')]")==['sheet',False])
    pg.evaluate("APP.openWd()");ok('Quay lại đóng phòng thay đồ',pg.evaluate("[APP.back(),!!APP.wd]")==['wardrobe',False])
    ok('Quay lại: về màn hình chủ, hai lần nữa thì thoát',pg.evaluate("[APP.back(),APP.back(),APP.back()]")==['main','ask','exit']);pg.evaluate("APP.closeWd()")
    pg.evaluate("document.querySelector('[data-a=fps]').click();document.querySelector('[data-a=tod]').click()")
    ok('ẩn FPS',not pg.is_visible('#fps'))
    pg.reload();wait();ok('mở lại vẫn nhớ',pg.evaluate("[document.querySelector('#fps').hidden,document.querySelector('#tod').textContent]")==[True,'Buổi tối'])
    pg.evaluate("(APP.save.set('loading',true),APP.save.set('quality',1))");pg.goto('about:blank');pg.goto(U+'#test=1');wait()
    ok('lần trước dựng dở thì mở mức Nhẹ',pg.evaluate("document.querySelector('#ql').textContent")=='Nhẹ')
    pg.goto(U+'#q=0');pg.reload();pg.wait_for_selector('#load',state='detached',timeout=240000);pg.wait_for_timeout(9000);pg.screenshot(path='choi.jpg',type='jpeg',quality=85)
    ok('dựng xong thì xóa dấu',pg.evaluate("JSON.parse(localStorage.t17vr).settings.loading")==False)
    ok('không gọi mạng ngoài',not net,net[:3]);ok('không lỗi trang',not e,e[:3]);b.close()
sys.exit(bool(bad))

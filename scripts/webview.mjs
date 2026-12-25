// Nối vào WebView của bản thử qua adb forward tcp:9222, theo dõi lúc dựng cảnh, in kết quả cho GitHub Actions.
const list = async () => (await (await fetch('http://127.0.0.1:9222/json')).json()).find((t) => t.type === 'page');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const out = [];
let ws, id = 0;
const wait = new Map();
let paused = null;
const send = (method, params = {}, ms = 8000) =>
  new Promise((res) => {
    const n = ++id;
    wait.set(n, res);
    ws.send(JSON.stringify({ id: n, method, params }));
    setTimeout(() => res({ timeout: true }), ms);
  });
const ev = async (expression, ms) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true }, ms);
  return r.timeout ? 'BẬN' : r.result?.result?.value ?? JSON.stringify(r.result?.exceptionDetails?.text ?? r.error ?? null);
};
const connect = async () => {
  const t = await list();
  ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r, j) => ((ws.onopen = r), (ws.onerror = j)));
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id) wait.get(d.id)?.(d);
    else if (d.method === 'Debugger.paused') paused = d.params.callFrames;
  };
};
await connect();
const probe = `[document.querySelector('#lt')?.textContent??'XONG',Math.round(performance.now()/1000)+'s'].join(' ')`;
const watch = async (name, sec) => {
  const t0 = Date.now();
  let last = '', busy = 0;
  while (Date.now() - t0 < sec * 1000) {
    const v = await ev(probe, 6000);
    const k = String(v).replace(/ \d+s$/, '');
    if (k !== last) out.push(`${name} +${Math.round((Date.now() - t0) / 1000)}s: ${v}`);
    last = k;
    if (k === 'XONG' || /Không dựng/.test(k)) return k;
    if (v === 'BẬN' && ++busy % 6 === 0) {
      paused = null;
      await send('Debugger.enable');
      await send('Debugger.pause');
      await sleep(4000);
      if (paused) out.push('  đang ở ' + paused.slice(0, 5).map((f) => `${f.functionName || '?'}@${f.location.lineNumber + 1}:${f.location.columnNumber}`).join(' < '));
      else out.push('  không dừng được: đang nằm trong lệnh đồ họa');
      await send('Debugger.resume');
      await send('Debugger.disable');
    }
    await sleep(2500);
  }
  return last;
};
out.push('GPU ' + (await ev(`(()=>{const g=document.createElement('canvas').getContext('webgl2');const e=g?.getExtension('WEBGL_debug_renderer_info');return g?g.getParameter(e?e.UNMASKED_RENDERER_WEBGL:g.RENDERER):'không có WebGL2'})()`, 20000)));
let r = await watch('Vừa', +process.argv[2] || 100);
if (r !== 'XONG') {
  // chuyển mức Nhẹ rồi thử lại; đợi tới khi trang nhận lệnh
  await ev(`(()=>{const k='t17vr',d=JSON.parse(localStorage.getItem(k)||'{"v":1,"settings":{}}');d.settings.quality=0;localStorage.setItem(k,JSON.stringify(d));location.reload()})()`, 240000);
  await sleep(4000);
  try { ws.close(); } catch {}
  await connect();
  r = await watch('Nhẹ', +process.argv[3] || 200);
}
console.log('::notice::' + out.join('%0A'));
process.exit(r === 'XONG' ? 0 : 1);

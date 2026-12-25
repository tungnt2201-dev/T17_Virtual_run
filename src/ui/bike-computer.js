import { M } from '../maps/index.js';
// Đồng hồ xe đạp (thiết kế riêng, kiểu máy đo GPS gắn ghi đông)
const W = 300,
  H = 400;
const hms = (t) => {
  t |= 0;
  const h = (t / 3600) | 0,
    m = ((t / 60) | 0) % 60,
    s = t % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0');
};
export class Edge {
  constructor(X) {
    const [c, g] = X.cv(W, H);
    this.canvas = c;
    this.g = g;
    this.tex = X.ctex(c);
    this.page = 0;
    this.clear();
  }
  clear() {
    this.rec = false;
    this.auto = true;
    this.t = 0;
    this.d = 0;
    this.max = 0;
    this.laps = [];
    this.lt = 0;
    this.ld = 0;
    this.hr = 78;
    this.cad = 0;
    this.pw = 0;
    this.hrS = 0;
    this.trail = [];
    this.flash = 0;
  }
  toggle() {
    this.rec = !this.rec;
    this.auto = false;
  }
  clock() {
    return hms(this.t);
  }
  lap() {
    this.laps.push({ t: this.t - this.lt, d: this.d - this.ld });
    this.lt = this.t;
    this.ld = this.d;
    this.flash = 3;
  }
  tick(dt, o) {
    if (this.auto && o.v > 0.8) {
      this.rec = true;
      this.auto = false;
      const b = document.getElementById('rec');
      if (b) b.textContent = 'Dừng';
    }
    const bike = o.mode === 'bike',
      eff = Math.min(1, o.v / o.max) * (o.up ? 1 : 0.55);
    this.hr += ((o.rest ? 68 : o.v < 0.3 ? 76 : 105 + 75 * eff) - this.hr) * Math.min(1, dt / (o.rest ? 7 : 14));
    this.cad =
      o.v < 0.3
        ? 0
        : bike
          ? o.up
            ? Math.round((3.4 + o.v * 0.85 > 9.6 ? 9.6 : 3.4 + o.v * 0.85) * 9.55)
            : 0
          : Math.round(150 + o.v * 8);
    const p = bike
      ? o.up && o.v > 0.3
        ? 0.5 * 1.2 * 0.32 * o.v ** 3 + 75 * 9.81 * 0.005 * o.v + 25
        : 0
      : o.v * 78 * 1.04;
    this.pw += (p - this.pw) * Math.min(1, dt * 2);
    this.v = o.v;
    this.flash = Math.max(0, this.flash - dt);
    if (this.rec) {
      const k = o.k || 1; // giờ trong game trôi nhanh hơn giờ thật
      this.t += o.v > 0.3 ? dt * k : 0;
      this.d += o.d * k;
      this.max = Math.max(this.max, o.v);
      this.hrS += this.hr * (o.v > 0.3 ? dt * k : 0);
      const l = this.trail[this.trail.length - 1];
      if (!l || Math.hypot(o.x - l[0], o.z - l[1]) > 2) {
        this.trail.push([o.x, o.z]);
        if (this.trail.length > 1500) this.trail.shift();
      }
    }
  }
  draw(base, pos, heading, mode, v, sig, blink) {
    const g = this.g,
      bike = mode === 'bike';
    g.textBaseline = 'alphabetic';
    g.fillStyle = '#f4f6f1';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#0d1210';
    g.fillRect(0, 0, W, 34);
    g.fillStyle = '#fff';
    g.font = '700 17px system-ui,sans-serif';
    g.textAlign = 'left';
    const n = new Date();
    g.fillText(String(n.getHours()).padStart(2, '0') + ':' + String(n.getMinutes()).padStart(2, '0'), 10, 23);
    g.textAlign = 'center';
    g.fillStyle = this.rec ? '#54e08a' : '#ffb02e';
    g.fillText(this.rec ? '● GHI' : '■ CHỜ', W / 2, 23);
    g.textAlign = 'right';
    g.fillStyle = '#fff';
    g.fillText('GPS ▂▄▆', W - 10, 23);
    const cell = (x, y, w, h, label, val, unit, size) => {
      g.fillStyle = '#5a655f';
      g.textAlign = 'left';
      g.font = '700 14px system-ui,sans-serif';
      g.fillText(label, x + 9, y + 18);
      if (unit) {
        g.textAlign = 'right';
        g.fillText(unit, x + w - 9, y + 18);
      }
      g.fillStyle = '#0a0f0c';
      g.textAlign = 'center';
      g.font = `800 ${size}px "Roboto Condensed","Arial Narrow",system-ui,sans-serif`;
      g.fillText(val, x + w / 2, y + h - 9, w - 12);
      g.strokeStyle = '#b9c1bb';
      g.lineWidth = 2;
      g.strokeRect(x, y, w, h);
    };
    const pace = (s) =>
      s > 0.5 ? Math.floor(1000 / s / 60) + ':' + String(Math.floor((1000 / s) % 60)).padStart(2, '0') : '--:--';
    const avg = this.t > 1 ? this.d / this.t : 0;
    if (this.page === 0) {
      if (bike) cell(0, 34, W, 150, 'TỐC ĐỘ', (v * 3.6).toFixed(1), 'km/h', 106);
      else cell(0, 34, W, 150, 'PACE', pace(v), '/km', 100);
      cell(0, 184, W / 2, 88, 'QUÃNG ĐƯỜNG', (this.d / 1000).toFixed(2), '', 44);
      cell(W / 2, 184, W / 2, 88, 'THỜI GIAN', hms(this.t), '', 44);
      cell(0, 272, W / 2, 88, bike ? 'TB km/h' : 'PACE TB', bike ? (avg * 3.6).toFixed(1) : pace(avg), '', 44);
      cell(W / 2, 272, W / 2, 88, 'VÒNG ' + (this.laps.length + 1), hms(this.t - this.lt), '', 44);
    } else if (this.page === 1) {
      g.save();
      g.beginPath();
      g.rect(0, 34, W, 326);
      g.clip();
      g.fillStyle = '#e6e2d8';
      g.fillRect(0, 34, W, 326);
      g.translate(W / 2, 230);
      g.rotate(heading);
      g.scale(0.95, 0.95);
      g.translate(-(pos.x * 2.4 + M.HC), -(pos.z * 2.4 + M.HC));
      g.drawImage(base, 0, 0);
      g.strokeStyle = '#d6249f';
      g.lineWidth = 5;
      g.lineJoin = 'round';
      g.beginPath();
      this.trail.forEach(([x, z], i) =>
        i ? g.lineTo(x * 2.4 + M.HC, z * 2.4 + M.HC) : g.moveTo(x * 2.4 + M.HC, z * 2.4 + M.HC),
      );
      g.stroke();
      g.restore();
      g.fillStyle = '#1565d8';
      g.strokeStyle = '#fff';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(150, 210);
      g.lineTo(165, 248);
      g.lineTo(150, 239);
      g.lineTo(135, 248);
      g.closePath();
      g.fill();
      g.stroke();
      g.fillStyle = '#ffffffee';
      g.fillRect(0, 306, W, 54);
      g.fillStyle = '#0a0f0c';
      g.textAlign = 'center';
      g.font = '800 36px system-ui,sans-serif';
      g.fillText((v * 3.6).toFixed(1) + ' km/h  ·  ' + (this.d / 1000).toFixed(2), W / 2, 346, W - 12);
    } else {
      const z = this.hr < 115 ? 1 : this.hr < 135 ? 2 : this.hr < 152 ? 3 : this.hr < 168 ? 4 : 5;
      cell(0, 34, W, 120, 'NHỊP TIM (mô phỏng)', Math.round(this.hr), 'bpm', 82);
      ['#8a9aa8', '#2f86d6', '#34a853', '#f29b1f', '#e0362c'].forEach((c, i) => {
        g.fillStyle = c;
        g.globalAlpha = i < z ? 1 : 0.22;
        g.fillRect(8 + i * 57, 160, 53, 14);
      });
      g.globalAlpha = 1;
      cell(0, 180, W, 90, (bike ? 'GUỒNG CHÂN' : 'NHỊP BƯỚC') + ' (mô phỏng)', this.cad, bike ? 'rpm' : 'spm', 58);
      cell(0, 270, W, 90, 'CÔNG SUẤT (mô phỏng)', Math.round(this.pw), 'W', 58);
    }
    g.fillStyle = '#0d1210';
    g.fillRect(0, 360, W, 40);
    g.textAlign = 'center';
    g.font = '700 16px system-ui,sans-serif';
    for (let i = 0; i < 3; i++) {
      g.fillStyle = i === this.page ? '#fff' : '#56605a';
      g.beginPath();
      g.arc(132 + i * 18, 380, 5, 0, 7);
      g.fill();
    }
    if (sig && blink) {
      g.fillStyle = '#ffa411';
      g.font = '800 30px system-ui,sans-serif';
      g.fillText(sig < 0 ? '◀' : '▶', sig < 0 ? 30 : W - 30, 391);
    }
    if (this.flash > 0 && this.laps.length) {
      const l = this.laps[this.laps.length - 1];
      g.fillStyle = '#0d1210ee';
      g.fillRect(16, 120, W - 32, 130);
      g.fillStyle = '#fff';
      g.font = '700 22px system-ui,sans-serif';
      g.fillText('VÒNG ' + this.laps.length, W / 2, 155);
      g.font = '800 52px system-ui,sans-serif';
      g.fillText(hms(l.t), W / 2, 215);
      g.font = '600 18px system-ui,sans-serif';
      g.fillText((l.d / 1000).toFixed(2) + ' km', W / 2, 240);
    }
    this.tex.needsUpdate = true;
  }
  summary() {
    const avg = this.t > 1 ? this.d / this.t : 0,
      row = (a, b) => `<div><span>${a}</span><b>${b}</b></div>`;
    return (
      row('Quãng đường', (this.d / 1000).toFixed(2) + ' km') +
      row('Thời gian chạy/đạp', hms(this.t)) +
      row('Tốc độ trung bình', (avg * 3.6).toFixed(1) + ' km/h') +
      row('Tốc độ tối đa', (this.max * 3.6).toFixed(1) + ' km/h') +
      row('Nhịp tim TB (mô phỏng)', this.t > 1 ? Math.round(this.hrS / this.t) : '--') +
      this.laps.map((l, i) => row('Vòng ' + (i + 1), hms(l.t) + ' · ' + (l.d / 1000).toFixed(2) + ' km')).join('')
    );
  }
}

import { G as g, SR } from './gen.js';
import V from '../../assets/voices.json';
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  rnd = Math.random;
export class Sound {
  constructor(hq) {
    this.hq = hq;
    this.B = {};
    this.on = false;
    this.t = 0;
    this.next = { bird: 2, horn: 5, kid: 1, chat: 3 };
    this.vol = 0.8;
    this.car = 0.5;
    this.mute = false;
    try {
      const s = JSON.parse(localStorage.getItem('cvs') || '{}');
      this.vol = s.v ?? 0.8;
      this.car = s.c ?? 0.5;
      this.mute = !!s.m;
    } catch {}
  }
  save() {
    try {
      localStorage.setItem('cvs', JSON.stringify({ v: this.vol, m: this.mute, c: this.car }));
    } catch {}
    this.applyVol();
  }
  applyVol() {
    if (this.on) this.master.gain.setTargetAtTime(this.mute ? 0 : this.vol * this.vol * 1.2, this.c.currentTime, 0.05);
  }
  // chuẩn bị dữ liệu trong lúc nạp cảnh để lúc chơi không bị khựng
  build() {
    const r = (this.raw = {});
    for (const k of [
      'cricket',
      'flap',
      'thud',
      'gulp',
      'pour',
      'road',
      'moto',
      'car',
      'horn',
      'lake',
      'fountain',
      'leaves',
      'wind',
      'chain',
      'free',
      'tyre',
      'brake',
    ])
      r[k] = g[k]();
    for (let i = 0; i < 4; i++) r['bird' + i] = g.bird(i);
    for (let i = 0; i < 3; i++) r['step' + i] = g.step(i);
    r.music = g.music();
    r.in = g.breath(0);
    r.out = g.breath(1);
  }
  start() {
    if (this.c) {
      if (this.c.state !== 'running' && !document.hidden) this.c.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = (this.c = new AC({ latencyHint: 'interactive' }));
    c.resume();
    this.master = c.createGain();
    this.master.gain.value = 0;
    const k = (this.comp = c.createDynamicsCompressor());
    k.threshold.value = -16;
    k.ratio.value = 5;
    k.attack.value = 0.004;
    k.release.value = 0.2;
    this.master.connect(k).connect(c.destination);
    for (const n in this.raw) {
      const x = this.raw[n],
        b = c.createBuffer(1, x.length, SR);
      b.copyToChannel(x, 0);
      this.B[n] = b;
    }
    this.raw = null;
    this.on = true;
    this.applyVol();
    this.L = {};
    for (const n of ['leaves', 'wind', 'chain', 'free', 'tyre', 'brake']) this.L[n] = this.loop(n, null);
    const dec = (n) =>
      new Promise((ok, no) => {
        const s = atob(V[n]),
          u = new Uint8Array(s.length);
        for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
        c.decodeAudioData(u.buffer, ok, no);
      });
    Promise.all(
      Object.keys(V).map((n) =>
        dec(n).then((b) => {
          this.B[n] = b;
        }),
      ),
    )
      .then(() => {
        const cn = ['n1', 'n2', 'n3', 'n4'].map((n) => {
          const b = this.B[n],
            x = b.getChannelData(0),
            s = b.sampleRate / SR,
            o = new Float32Array(Math.floor(x.length / s));
          for (let i = 0; i < o.length; i++) o[i] = x[Math.floor(i * s)];
          return o;
        });
        const m = this.B.music.getChannelData(0),
          B = 60 / 112;
        for (const bar of [0, 1, 4, 5])
          cn.forEach((q, i) => {
            const o = Math.round((bar * 4 + i) * B * SR);
            for (let j = 0; j < q.length; j++) m[o + j] += q[j] * 0.75;
          });
        this.ready = true;
      })
      .catch((e) => console.warn('âm thanh', e));
    document.addEventListener('visibilitychange', () => (document.hidden ? c.suspend() : c.resume()));
  }
  pan(x, y, z, ref, roll = 1.2) {
    const p = this.c.createPanner();
    p.panningModel = this.hq ? 'HRTF' : 'equalpower';
    p.distanceModel = 'inverse';
    p.refDistance = ref;
    p.rolloffFactor = roll;
    this.at(p, x, y, z, true);
    return p;
  }
  at(p, x, y, z, now) {
    if (p.positionX) {
      if (now) {
        p.positionX.value = x;
        p.positionY.value = y;
        p.positionZ.value = z;
      } else {
        const t = this.c.currentTime;
        p.positionX.setTargetAtTime(x, t, 0.05);
        p.positionY.setTargetAtTime(y, t, 0.05);
        p.positionZ.setTargetAtTime(z, t, 0.05);
      }
    } else p.setPosition(x, y, z);
  }
  loop(n, pos, ref = 4, roll) {
    const c = this.c,
      s = c.createBufferSource(),
      v = c.createGain();
    s.buffer = this.B[n];
    s.loop = true;
    v.gain.value = 0;
    s.connect(v);
    let p = null;
    if (pos) {
      p = this.pan(...pos, ref, roll);
      v.connect(p).connect(this.master);
    } else v.connect(this.master);
    const off = n === 'music' ? (this.clock || 0) % s.buffer.duration : rnd() * s.buffer.duration;
    s.start(0, off);
    return {
      s,
      v,
      p,
      t0: c.currentTime - off,
      stop() {
        v.gain.setTargetAtTime(0, c.currentTime, 0.12);
        s.stop(c.currentTime + 0.7);
        setTimeout(() => {
          v.disconnect();
          p?.disconnect();
        }, 900);
      },
    };
  }
  set(l, gain, rate, k = 0.18) {
    const t = this.c.currentTime;
    l.v.gain.setTargetAtTime(gain, t, k);
    if (rate) l.s.playbackRate.setTargetAtTime(rate, t, 0.12);
  }
  shot(n, gain, rate = 1, pos, ref = 3, roll = 1.2) {
    if (!this.on || !this.B[n]) return;
    const c = this.c,
      s = c.createBufferSource(),
      v = c.createGain();
    s.buffer = this.B[n];
    s.playbackRate.value = rate;
    v.gain.value = gain;
    s.connect(v);
    let p;
    if (pos) {
      p = this.pan(...pos, ref, roll);
      v.connect(p).connect(this.master);
    } else v.connect(this.master);
    s.start();
    s.onended = () => {
      v.disconnect();
      p?.disconnect();
    };
  }
  // tiếng gắn với một nơi cố định: chỉ chạy khi ở gần, to nhỏ dần
  // nhịp nhạc hiện tại để nhóm tập múa đúng nhịp
  beat() {
    const m = this.on && this.P?.gym;
    return m ? ((this.c.currentTime - m.t0) * 112) / 60 : null;
  }
  place(id, n, x, y, z, ref, max, gain, d) {
    const P = (this.P ??= {});
    let l = P[id];
    if (d > max) {
      if (l) {
        l.stop();
        delete P[id];
      }
      return;
    }
    if (!l) {
      if (!this.B[n]) return;
      l = P[id] = this.loop(n, [x, y, z], ref);
    } else this.at(l.p, x, y, z);
    this.set(l, gain * cl((max - d) / (max * 0.45)), 0, 0.25);
  }
  update(dt, o) {
    this.clock = o.t;
    if (!this.on || this.c.state !== 'running') return;
    this.t = o.t;
    const c = this.c,
      t = c.currentTime,
      D = (x, z) => Math.hypot(x - o.x, z - o.z),
      li = c.listener;
    if (li.positionX) {
      const k = 0.03;
      li.positionX.setTargetAtTime(o.x, t, k);
      li.positionY.setTargetAtTime(1.6, t, k);
      li.positionZ.setTargetAtTime(o.z, t, k);
      li.forwardX.setTargetAtTime(o.fx, t, k);
      li.forwardY.setTargetAtTime(0, t, k);
      li.forwardZ.setTargetAtTime(o.fz, t, k);
    } else {
      li.setPosition(o.x, 1.6, o.z);
      li.setOrientation(o.fx, 0, o.fz, 0, 1, 0);
    }
    // phố
    this.place('road', 'road', o.road.x, 1, o.road.z, 14, 150, 0.34 * this.car, o.road.d);
    this.place('lake', 'lake', o.lake.x, 0, o.lake.z, 4, 34, 0.6, o.lake.d);
    o.fountains.forEach((f, i) => this.place('f' + i, 'fountain', f[0], 1.2, f[1], 5, 60, 0.8, D(...f)));
    this.place('gym', 'music', o.gym[0], 1.6, o.gym[1], 7, 75, 1.0, D(...o.gym));
    for (const l of o.cars) {
      const d = D(l.x, l.z),
        mv = l.moto ? 'moto' : 'car';
      if (d > 95 || Math.hypot(l.x - (l.ox ?? l.x), l.z - (l.oz ?? l.z)) > 12) {
        if (l.snd) {
          l.snd.stop();
          l.snd = null;
        }
        l.ox = l.x;
        l.oz = l.z;
        l.od = d;
        continue;
      }
      if (!l.snd) {
        l.snd = this.loop(mv, [l.x, 0.7, l.z], 5, 1.35);
        l.bk = 0.9 + rnd() * 0.3;
      } else this.at(l.snd.p, l.x, 0.7, l.z);
      const vr = cl((d - (l.od ?? d)) / Math.max(dt, 0.005), -22, 22);
      l.vr = (l.vr ?? 0) + (vr - (l.vr ?? 0)) * 0.3;
      l.ox = l.x;
      l.oz = l.z;
      l.od = d;
      this.set(
        l.snd,
        (l.moto ? 0.42 : 0.4) * this.car * cl((95 - d) / 40),
        l.bk * (l.moto ? 1 + l.v * 0.035 : 0.9 + l.v * 0.02) * (343 / (343 + l.vr)),
      );
    }
    if (this.t > this.next.horn) {
      this.next.horn = this.t + 16 + rnd() * 26;
      const a = o.cars.filter((l) => l.snd && D(l.x, l.z) < 75);
      if (a.length) {
        const l = a[Math.floor(rnd() * a.length)];
        this.shot('horn', 0.24 * this.car, l.moto ? 1.12 : 0.86, [l.x, 1, l.z], 7);
      }
    }
    // cây, gió, chim
    const gust = 0.55 + 0.28 * Math.sin(this.t * 0.29) + 0.17 * Math.sin(this.t * 0.73 + 1.3),
      tr = cl(o.trees / 9);
    this.set(this.L.leaves, (0.1 + 0.75 * tr) * gust * 0.7, 0.92 + 0.16 * gust, 0.5);
    this.place('dế', 'cricket', o.x + 3, 0.3, o.z - 2, 4, 30, o.nt * (0.1 + 0.32 * tr), o.nt ? 1 : 99);
    if (o.nt) this.next.bird = this.t + 2;
    if (this.t > this.next.bird) {
      this.next.bird = this.t + 0.5 + rnd() * (tr > 0.2 ? 2.4 : 6);
      const q = o.tree;
      if (q)
        this.shot(
          'bird' + Math.floor(rnd() * 4),
          0.55 + rnd() * 0.35,
          0.88 + rnd() * 0.26,
          [q.x + rnd() * 3 - 1.5, 5.5, q.z + rnd() * 3 - 1.5],
          6,
        );
    }
    const dk = D(...o.kids);
    if (this.t > this.next.kid) {
      this.next.kid = this.t + 0.7 + rnd() * 2.6;
      if (dk < 60) {
        const q = o.kidsP[Math.floor(rnd() * o.kidsP.length)] || { x: o.kids[0], z: o.kids[1] };
        this.shot(
          ['k1', 'k3', 'k4'][Math.floor(rnd() * 3)],
          0.8 * cl((60 - dk) / 25),
          1.22 + rnd() * 0.3,
          [q.x, 1, q.z],
          5,
        );
      }
    }
    if (this.t > this.next.chat) {
      this.next.chat = this.t + 2.5 + rnd() * 3.5;
      const q = o.chat.filter((a) => a.x !== undefined && D(a.x, a.z) < 16);
      if (q.length) {
        const a = q[Math.floor(rnd() * q.length)];
        if (a.k === 'photo') {
          if (a.shoot) this.shot('c3', 0.7, 1, [a.x, 1.6, a.z], 3);
        } else this.shot(rnd() < 0.5 ? 'c1' : 'c2', 0.6, 0.95 + (a.i % 3) * 0.09, [a.x, 1.6, a.z], 2.6);
      }
    }
    // bản thân
    const v = o.v,
      bk = o.bike;
    this.set(this.L.wind, cl((v - 2.5) / 9) ** 1.6 * 0.75, 0.85 + v * 0.04);
    this.set(this.L.tyre, bk ? cl(v / 9) * [0.42, 0.7, 0.85][o.surf] : 0, 0.65 + v * 0.06);
    this.set(this.L.chain, bk && o.pedal && v > 0.3 ? 0.55 : 0, cl(o.cad / 9, 0.35, 1.3), 0.08);
    this.set(this.L.free, bk && !o.pedal && v > 1 ? 0.5 : 0, cl(v / 6.5, 0.2, 1.6), 0.06);
    this.set(this.L.brake, o.brake && v > 0.5 && bk ? 0.5 * cl(v / 4, 0.3) : 0, 0.85 + v * 0.02, 0.05);
    if (o.steps !== this.ls) {
      if (this.ls !== undefined && !bk && v > 0.3) {
        this.shot('step' + o.surf, 0.35 + 0.5 * cl(v / 4), 0.9 + rnd() * 0.2);
        if (v > 1.8) {
          const q = ((o.steps % 4) + 4) % 4,
            e = cl((o.effort - 0.25) / 0.7);
          if (q === 0) this.shot('in', 0.12 + 0.6 * e, 0.95 + rnd() * 0.1);
          if (q === 2) this.shot('out', 0.15 + 0.75 * e, 0.95 + rnd() * 0.1);
        }
      }
      this.ls = o.steps;
    }
    if (bk && o.effort > 0.55 && (this.br = (this.br ?? 0) + dt) > 1.05) {
      this.br = 0;
      this.bo = !this.bo;
      this.shot(this.bo ? 'in' : 'out', 0.55 * (o.effort - 0.4));
    }
  }
}

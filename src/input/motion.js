// Đầu vào chuyển động chung. Game chỉ hỏi "đang đi nhanh bao nhiêu", không cần biết số đến từ đâu.
//
// Một nguồn (MotionSource) gồm:
//   kind      tên nguồn: 'touch', 'sim', sau này 'ble', 'fit'
//   external  true: tốc độ do người thật tạo ra, game tự lái theo đường
//   start(), stop()    không bắt buộc
//   update(dt, ctx)    trả về một mẫu; trường nào không đo được thì để null
//
// Đơn vị: speed m/s · cadence bước/phút hoặc vòng/phút · heartRate nhịp/phút · power W · distance m · time s
const EMPTY = { speed: null, cadence: null, heartRate: null, power: null, distance: null, time: null };

const num = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : null);

export function sample(part = {}) {
  const s = { ...EMPTY };
  for (const k in EMPTY) s[k] = num(part[k]);
  return s;
}

// Tốc độ khi bấm nút hoặc kéo tay: tăng dần, có trớn, có phanh, có lùi.
export function touchSpeed(v, { bike, max, cruise, up, down, brake }, dt) {
  if (v > max + 0.05) v -= Math.min(v - max, 3.2 * dt);
  if (brake) v += (v > 0 ? -1 : 1) * Math.min(Math.abs(v), (bike ? 6.5 : 5) * dt);
  else if (down) {
    if (v > 0.02) v = Math.max(0, v - (bike ? 2.4 : 2) * dt);
    else v = Math.max(-0.9, v - 1.6 * dt);
  } else if (up) {
    if (v < cruise)
      v = Math.min(cruise, v + (v < 0 ? 3 : (bike ? 2.1 : 1.7) * (1 - (0.6 * Math.max(0, v)) / max)) * dt);
    else v -= Math.min(v - cruise, 1.2 * dt);
  } else v -= Math.sign(v) * Math.min(Math.abs(v), (bike ? 0.45 : 1.6) * dt);
  return v;
}

export class TouchMotion {
  kind = 'touch';
  external = false;
  #s = sample();
  update(dt, ctx) {
    this.#s.speed = touchSpeed(ctx.speed, ctx, dt);
    return this.#s; // dùng lại một đối tượng để không tạo rác mỗi khung hình
  }
}

// Cảm biến giả lập để thử khi không có thiết bị. profile(t) trả về { speed, cadence, heartRate, power }.
export class SimulatedMotion {
  kind = 'sim';
  external = true;
  constructor(profile) {
    this.profile = profile;
    this.start();
  }
  start() {
    this.time = this.distance = 0;
  }
  update(dt) {
    this.time += dt;
    const s = sample(this.profile(this.time));
    this.distance += Math.max(0, s.speed ?? 0) * dt;
    s.distance = this.distance;
    s.time = this.time;
    return s;
  }
}

export const motion = {
  source: new TouchMotion(),
  last: sample(),
  use(source) {
    this.source.stop?.();
    this.source = source;
    source.start?.();
  },
  update(dt, ctx) {
    return (this.last = this.source.update(dt, ctx));
  },
};

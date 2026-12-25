// Lái bằng tay: hàm thuần, đơn vị giây và radian/giây. Tự lái theo đường không đi qua đây.
export const SENS = [0.72, 1, 1.35]; // Êm, Vừa, Nhanh

// Nút trái/phải: chạm nhẹ chỉ lách một chút, giữ lâu mới rẽ hẳn.
export const HOLD = { start: 0.22, full: 0.8 };
export const holdSteer = (dir, held) =>
  dir ? dir * Math.min(1, HOLD.start + ((1 - HOLD.start) * held) / HOLD.full) : 0;

// Kéo ngón tay: có vùng chết, gần tâm thì êm, kéo hết tầm mới rẽ gắt.
export const JOY = { dead: 12, reach: 88, curve: 1.7 };
export function joySteer(dx) {
  const a = Math.min(1, Math.max(0, Math.abs(dx) - JOY.dead) / (JOY.reach - JOY.dead));
  return Math.sign(dx) * a ** JOY.curve;
}

// Tốc độ quay lớn nhất: càng nhanh rẽ càng rộng.
export function yawRate(bike, v, sens = 1) {
  const r = bike
    ? (0.8 * Math.min(1.35, 0.55 + v * 0.3)) / (1 + Math.max(0, v - 5) * 0.12)
    : 1.75 - 0.12 * Math.min(4, v);
  return r * sens;
}

// Vào cua từ từ, thả tay thì thẳng lại nhanh hơn.
export const smoothSteer = (cur, to, dt) =>
  cur + (to - cur) * (1 - Math.exp(-(Math.abs(to) < Math.abs(cur) ? 9 : 5) * dt));

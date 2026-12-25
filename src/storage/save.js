// File lưu: một khóa JSON có số phiên bản. Mỗi lần đổi cấu trúc: tăng VERSION và thêm một bước vào STEPS.
export const KEY = 't17vr';
export const VERSION = 3;

// Khóa rời của bản web v8 trở về trước -> tên mới
const OLD = { cvq: 'quality', cvt: 'tod', cvl: 'look', cvs: 'sound', cvw2: 'watch', cvp: 'pads', cvh: 'tips' };

const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);

// Nhân vật có từ trước khi có cửa hàng: giữ mọi món đang mặc, được thưởng xu theo quãng đường đã đi
const GEAR = ['top', 'bot', 'shoe', 'hat', 'neck', 'glass', 'ear', 'pack', 'watch', 'glove', 'bike'];
const FIRST = {
  top: 'singlet',
  bot: 'shorts',
  shoe: 'run',
  hat: 'none',
  neck: 'none',
  glass: 'sport',
  ear: 'none',
  pack: 'none',
  watch: 1,
  glove: 0,
  bike: 'road',
};
function grant(g, look) {
  const eq = Object.fromEntries(GEAR.map((k) => [k, look?.[k] ?? FIRST[k]]));
  const run = (+g.total?.runKm || 0) * 10 + (+g.total?.bikeKm || 0) * 4;
  return { ...g, eq, own: GEAR.map((k) => k + ':' + eq[k]), xu: Math.round(Math.min(800, 60 + run)) };
}

// STEPS[n] nâng dữ liệu từ phiên bản n lên n+1
const STEPS = [
  (d) => ({ v: 1, settings: isObj(d.settings) ? d.settings : {} }),
  (d) => ({ ...d, v: 2, game: null }), // 2: thêm nhân vật
  (d) => ({ ...d, v: 3, game: isObj(d.game) ? grant(d.game, d.settings?.look) : null }), // 3: thêm xu và đồ sở hữu
];

export function upgrade(data) {
  let d = isObj(data) ? data : {};
  let v = Number.isInteger(d.v) && d.v >= 0 ? d.v : 0;
  if (v > VERSION) throw new Error('File lưu thuộc phiên bản app mới hơn');
  while (v < VERSION) d = STEPS[v++](d);
  return { ...d, v: VERSION, settings: isObj(d.settings) ? d.settings : {} };
}

export function fromLegacy(getItem) {
  const settings = {};
  for (const [k, n] of Object.entries(OLD)) {
    const raw = getItem(k);
    if (raw === null || raw === undefined) continue;
    try {
      settings[n] = JSON.parse(raw);
    } catch {}
  }
  return { v: 0, settings };
}

export function createSave(storage) {
  let data;
  let locked = false; // file của bản app mới hơn: chỉ đọc mặc định, không ghi đè
  const read = (k) => {
    try {
      return storage.getItem(k);
    } catch {
      return null;
    }
  };
  const write = () => {
    if (locked) return false;
    try {
      storage.setItem(KEY, JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
  };
  const raw = read(KEY);
  let parsed = null;
  try {
    parsed = raw === null ? null : JSON.parse(raw);
  } catch {}
  try {
    data = upgrade(parsed ?? fromLegacy(read));
  } catch {
    locked = true;
    data = upgrade({});
  }
  return {
    get: (name, def) => data.settings[name] ?? def,
    set(name, value) {
      data.settings[name] = value;
      return write();
    },
    game: () => data.game,
    setGame(g) {
      data.game = g;
      return write();
    },
    exportText: () => JSON.stringify(data),
    // Kiểm tra xong mới thay, nên file hỏng không làm mất dữ liệu đang có
    importText(text) {
      const d = JSON.parse(text);
      if (!isObj(d) || !Number.isInteger(d.v) || !isObj(d.settings))
        throw new Error('Không phải file lưu của T17 Virtual Run');
      data = upgrade(d);
      locked = false;
      return write();
    },
  };
}

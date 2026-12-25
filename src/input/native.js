// Phần chỉ có trên điện thoại: nút Quay lại, tạm dừng tiếng khi rời app.
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { $, rd } from '../world/core.js';
import { snd } from '../world/ambience.js';
import { wd, closeWd } from '../ui/wardrobe.js';
import { note } from '../ui/menu.js';
import { homeBack, openMain } from '../ui/home.js';
import { phoneOpen, closePhone } from '../ui/phone.js';
import { keys } from '../game/player.js';

const quiet = (off) => {
  for (const k in keys) keys[k] = false;
  if (snd.c) (off ? snd.c.suspend() : snd.c.resume()).catch(() => {});
};
document.addEventListener('visibilitychange', () => quiet(document.hidden));

// Android có thể thu hồi bộ nhớ đồ họa khi app nằm nền lâu: dựng lại cảnh thay vì để màn hình đen
rd.domElement.addEventListener('webglcontextrestored', () => location.reload());

let last = -1e9;
export function back() {
  if (phoneOpen()) return (closePhone(), 'phone');
  if (wd && !wd.home) return (closeWd(), 'wardrobe');
  for (const id of ['sum', 'sheet', 'day'])
    if ($(id).classList.contains('open')) return ($(id).classList.remove('open'), id);
  if (homeBack()) return 'home';
  if (!wd) return (openMain(), 'main');
  const now = performance.now();
  if (now - last < 2500) return 'exit';
  last = now;
  note('Bấm Quay lại lần nữa để thoát', 2400);
  return 'ask';
}
if (Capacitor.isNativePlatform()) App.addListener('backButton', () => back() === 'exit' && App.exitApp());

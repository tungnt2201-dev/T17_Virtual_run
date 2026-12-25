// Đọc to tiếng Việt: trên Android dùng giọng có sẵn của máy, trong trình duyệt dùng speechSynthesis.
import { Capacitor } from '@capacitor/core';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import { snd } from '../world/ambience.js';

const native = Capacitor.isNativePlatform();
let turn = 0;
export function hush() {
  turn++;
  try {
    if (native) TextToSpeech.stop().catch(() => {});
    else window.speechSynthesis?.cancel();
  } catch {}
}
// Trả về true nếu đã đọc được, false nếu máy không có giọng hoặc đang tắt tiếng
export async function speak(raw) {
  hush();
  const text = raw.replace(/▲/g, 'nút tiến');
  const me = turn,
    volume = Math.max(0, Math.min(1, snd.mute ? 0 : 0.3 + snd.vol));
  if (!volume) return false;
  try {
    if (native) {
      await TextToSpeech.speak({ text, lang: 'vi-VN', rate: 1, volume });
      return me === turn;
    }
    const S = window.speechSynthesis;
    if (!S || !S.getVoices().some((v) => /^vi/i.test(v.lang))) return false;
    await new Promise((ok) => {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'vi-VN';
      u.volume = volume;
      u.onend = u.onerror = ok;
      S.speak(u);
      setTimeout(ok, 3000 + text.length * 120);
    });
    return true;
  } catch {
    return false;
  }
}

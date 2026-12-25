import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../../src/game/rules.js';
import * as chat from '../../src/coach/chat.js';
test('hiểu câu có dấu và không dấu', () => {
  for (const [t, k] of [['Hôm nay tập gì?', 'today'], ['hom nay tap gi', 'today'], ['Mai tập gì vậy', 'tomorrow'], ['em mệt quá', 'tired'], ['met qua', 'tired'], ['Cho em xin nghỉ', 'off'], ['bài nặng quá anh ơi', 'easier'],
    ['muốn tập nặng hơn', 'harder'], ['nên mua gì', 'buy'], ['đau gối quá', 'pain'], ['bắt đầu thế nào', 'unknown'], ['đang chạy thì khó thở', 'emergency'], ['Hello', 'hello'], ['cảm ơn cô', 'thanks'], ['qwerty', 'unknown'], ['lốp xe sao rồi', 'bike'], ['', 'unknown']])
    assert.equal(chat.intent(t), k, t);
});
test('mỗi ý định đều có câu trả lời, không sót chỗ điền', () => {
  for (const [k, L] of chat.D.intents) { const g = R.newGame(); const r = chat.reply(g, L[0]); assert.equal(r.k, k, L[0]); assert.ok(r.text.length > 8 && !/[{}]|undefined|NaN/.test(r.text), r.text); }
  for (const q of chat.D.quick) assert.notEqual(chat.intent(q), 'unknown', q);
});
test('xin nghỉ đổi bài hôm nay, mỗi tuần một lần', () => {
  const g = R.newGame(); assert.equal(chat.reply(g, 'xin nghỉ').act, 'plan'); assert.equal(g.quests[0].key, 'stretch');
  R.sleep(g); R.sleep(g); assert.equal(g.day, 3); assert.equal(chat.reply(g, 'xin nghỉ').act, undefined); assert.equal(g.quests[0].key, 'runKm');
});
test('chỉnh giáo án mỗi tuần một lần, không tăng khi chân mỏi', () => {
  const g = R.newGame(), w = g.plan.weekKm; g.sore = 70; chat.reply(g, 'nặng hơn'); assert.equal(g.plan.weekKm, w);
  g.sore = 0; chat.reply(g, 'nặng hơn'); assert.ok(g.plan.weekKm > w && g.plan.weekKm <= w * 1.09); const v = g.plan.weekKm; chat.reply(g, 'nặng quá'); assert.equal(g.plan.weekKm, v);
});
test('hộp thư có hạn, đếm tin chưa đọc; tin sáng nói đúng bài', () => {
  const g = R.newGame(); for (let i = 0; i < 99; i++) chat.push(g, 'x' + i); assert.equal(g.chat.length, chat.D.keep); assert.equal(g.unread, 99);
  g.wear.shoe.run = 500; const m = chat.morning(g); assert.match(m[0], /chạy nhẹ/); assert.ok(m.some((t) => /đế xẹp/.test(t)));
});
test('chuyện nguy hiểm thật: hướng tới người thân, 115', () => {
  const g = R.newGame(); for (const t of ['đau ngực quá', 'mình muốn chết']) assert.match(chat.reply(g, t).text, /115/);
});

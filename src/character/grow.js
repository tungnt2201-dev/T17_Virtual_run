// Người mới tập trông khác vận động viên: vòng eo, bắp chân, sải bước đổi dần theo cấp và quãng chạy dài nhất. Hàm thuần.
import GR from '../../data/grow.json' with { type: 'json' };
export { GR };
// 0: mới tập, 1: vận động viên; làm tròn 0,05 để không phải dựng lại người mỗi ngày
export function grown(g) {
  if (!g) return 1;
  const a = Math.min(1, (g.level - 1) / (GR.level - 1)),
    b = Math.min(1, (g.best?.longest ?? 0) / GR.run);
  return Math.round((GR.share * a + (1 - GR.share) * b) * 20) / 20;
}
const left = (o) => (o.grow === 0 ? 0 : 1 - (o.gr ?? 1));
export const bodyShift = (o, k) => left(o) * (GR.cm[k] ?? 0);
export const gaitK = (o, k) => (k === 'lean' ? left(o) * GR.gait.lean : 1 - left(o) * (1 - GR.gait[k]));

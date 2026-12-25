// Kênh báo tin: phần 3D báo việc vừa xảy ra, phần luật chơi và giao diện tự nghe.
const L = {};
export const on = (name, fn) => void (L[name] ??= []).push(fn);
export const emit = (name, x) => {
  const a = L[name];
  if (a) for (let i = 0; i < a.length; i++) a[i](x);
};

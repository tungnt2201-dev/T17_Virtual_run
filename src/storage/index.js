import { createSave } from './save.js';

let storage = null;
try {
  storage = window.localStorage;
} catch {}
const mem = new Map();
export const save = createSave(
  storage ?? { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => void mem.set(k, v) },
);

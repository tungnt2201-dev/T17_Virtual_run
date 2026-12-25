import * as T from 'three';
import C_cyc from '../../assets/ch_cyc.json';
import C_rm from '../../assets/ch_rm.json';
import C_rf from '../../assets/ch_rf.json';
import C_cm from '../../assets/ch_cm.json';
import C_cf from '../../assets/ch_cf.json';
import C_om from '../../assets/ch_om.json';
import C_of from '../../assets/ch_of.json';
import C_km from '../../assets/ch_km.json';
import C_kf from '../../assets/ch_kf.json';
import { state } from '../state.js';

export const CHR = { cyc: C_cyc, rm: C_rm, rf: C_rf, cm: C_cm, cf: C_cf, om: C_om, of: C_of, km: C_km, kf: C_kf };
export const CT = {};
const PT = {};
export const loadImg = async (b, srgb = true, rep = false) => {
  const im = new Image();
  im.src = 'data:image/webp;base64,' + b;
  await im.decode();
  const t = new T.Texture(im);
  if (srgb) t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = state.quality ? 8 : 2;
  if (rep) t.wrapS = t.wrapT = T.RepeatWrapping;
  t.needsUpdate = true;
  return t;
};

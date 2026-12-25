// Chọn bản đồ lúc mở app. Mỗi bản đồ là một module cùng tên biến; đổi bản đồ thì dựng lại cảnh từ đầu.
import * as cauGiay from './cau-giay.js';
import * as thanhXuan from './thanh-xuan.js';
import { save } from '../storage/index.js';

const ALL = { caugiay: cauGiay, thanhxuan: thanhXuan };
const want = new URLSearchParams(location.hash.slice(1)).get('map') ?? save.get('map', 'caugiay');
export const M = ALL[want] ?? cauGiay;
export const built = Object.keys(ALL);

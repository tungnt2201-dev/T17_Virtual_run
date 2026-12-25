# T17 Virtual Run

Game chạy bộ và đạp xe 3D quanh công viên Cầu Giấy, chạy offline. Hướng tới ứng dụng chạy ảo bằng dữ liệu cảm biến thật.

## Cài lên điện thoại
Vào mục **Releases**, tải `T17_Virtual_run_thu.apk` (Android 8 trở lên) rồi mở để cài. Android sẽ hỏi cho phép cài ứng dụng từ trình duyệt.

Trên máy tính: tải `T17_Virtual_run.html` và mở bằng trình duyệt.

## Build
Cần Node 24.
```
npm ci
npm test
npm run build     # www/ và dist/T17_Virtual_run.html
npm run sync      # build và chép vào android/
```
Mỗi lần đẩy mã, GitHub Actions kiểm tra, build APK, mở thử trên máy Android ảo rồi đưa lên Releases.

## Thư mục
- `src/main.js`: khởi động và vòng lặp; `src/state.js`: biến nhiều module cùng ghi
- `src/world`: cảnh vật; `bank.js` bờ hồ hai tầng, `landmarks.js` công trình riêng từng nơi và bến xe buýt
- `src/maps`: mỗi bản đồ một module cùng tên biến, `index.js` chọn bản đồ lúc mở app; dữ liệu ở `data/maps/`
- `src/character`, `src/npc`: nhân vật, trang phục, người trong công viên
- `src/game`: di chuyển, va chạm, nghỉ, góc nhìn; `rules.js` là luật chơi thuần, `career.js` nối luật với phần 3D
- `src/coach`: huấn luyện viên; `chat.js` hiểu tin nhắn theo từ khóa, chạy trên máy
- `src/shop`: `shop.js` là luật mua bán, độ mòn, đồ trong nhà (hàm thuần); `kiosks.js` là ki-ốt và giao hàng trong công viên
- `data/*.json`: mọi con số và câu chữ của luật chơi (năng lượng, cấp, nhiệm vụ, giáo án, giá đồ, nơi chạy, số đo cơ thể, câu trả lời của huấn luyện viên); sửa ở đây rồi chạy `npm test`
- `src/input`: nút, cử chỉ, `motion.js` (đầu vào chuyển động chung), phần riêng cho điện thoại
- `src/storage`: file lưu có phiên bản
- `src/ui`: màn hình chủ, Nhà, cửa hàng, điện thoại, tùy chọn, đồng hồ, phòng thay đồ
- `tests/unit`: chạy bằng `npm test`; `tests/browser`: cần Python, Playwright, OpenCV, numpy
- `tools/`: mã Python đã dùng để dựng dữ liệu người từ MakeHuman (để tham khảo, đường dẫn theo máy dựng)
- `legacy/`: bản web v8 để đối chiếu; `docs/PROMPT.md`: kế hoạch; `docs/KHOA_KY.md`: tạo khóa ký

Nguồn tài nguyên: `CREDITS.md`.

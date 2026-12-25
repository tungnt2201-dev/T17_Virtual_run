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
- `src/world`, `src/maps`: cảnh vật, bản đồ
- `src/character`, `src/npc`: nhân vật, trang phục, người trong công viên
- `src/game`: di chuyển, va chạm, nghỉ, góc nhìn; `rules.js` là luật chơi thuần, `career.js` nối luật với phần 3D
- `src/coach`: huấn luyện viên
- `data/*.json`: mọi con số và câu chữ của luật chơi (năng lượng, cấp, nhiệm vụ, giáo án); sửa ở đây rồi chạy `npm test`
- `src/input`: nút, cử chỉ, `motion.js` (đầu vào chuyển động chung), phần riêng cho điện thoại
- `src/storage`: file lưu có phiên bản
- `src/ui`: màn hình Nhà, tùy chọn, đồng hồ, phòng thay đồ
- `tests/unit`: chạy bằng `npm test`; `tests/browser`: cần Python, Playwright, OpenCV, numpy
- `legacy/`: bản web v8 để đối chiếu; `docs/PROMPT.md`: kế hoạch; `docs/KHOA_KY.md`: tạo khóa ký

Nguồn tài nguyên: `CREDITS.md`.

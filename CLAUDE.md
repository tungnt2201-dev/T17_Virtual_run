# T17 Virtual Run

## Bối cảnh và quy tắc

Bạn phát triển game **T17 Virtual Run** trong repo https://github.com/tungnt2201-dev/T17_Virtual_run. Trả lời tôi bằng tiếng Việt, ngắn gọn, nêu kết quả trước.

**Điểm xuất phát:** `legacy/` (mã ở `legacy/v8/`) là bản web 3D một file, chạy offline (Three.js, esbuild): công viên Cầu Giấy, chạy bộ và đạp xe, ngày/đêm, nhảy, trèo rào, tương tác người, âm thanh, phòng thay đồ có bàn xoay, điều khiển cử chỉ và 4 nút nhỏ. Không viết lại từ đầu; tách module và giữ nguyên hành vi.

**Sản phẩm:** game Android (.apk) chạy offline, nhân vật từ người mới tập lớn dần thành vận động viên. **Mục tiêu cuối:** ứng dụng chạy ảo, nhận dữ liệu cảm biến thời gian thực hoặc file Garmin .FIT.

**Công nghệ:** Capacitor 9, Node 24, Three.js, Vite hoặc esbuild, Android từ 8.0. GitHub Actions build APK.

**Kiến trúc bắt buộc:**
- `src/world`, `src/maps`, `src/character`, `src/game`, `src/shop`, `src/coach`, `src/race`, `src/npc`, `src/ui`, `src/input`, `src/storage`.
- `data/*.json` cho vật phẩm, giá, nhiệm vụ, cấp độ, giải, giáo án, bản đồ. Đổi số không phải sửa mã.
- Mọi nguồn chuyển động đi qua một giao diện `MotionSource` (tốc độ, nhịp, tim, công suất, quãng đường, thời gian; trường nào thiếu để trống). Ban đầu là cảm ứng; sau thêm BLE và FIT.
- Logic game (XP, năng lượng, kinh tế, coach) là hàm thuần, có unit test, không phụ thuộc đồ họa.
- File lưu có số phiên bản và hàm nâng cấp; xuất/nhập được.

**Ưu tiên khi xung đột:** mượt > âm thanh > tương tác > hình ảnh. Mục tiêu từ 30 FPS trên điện thoại, APK dưới 30 MB.

**Ràng buộc:**
- Chỉ dùng tài nguyên có giấy phép cho phép; ghi nguồn trong `CREDITS.md`. Không dùng logo Garmin hay tên giải, thương hiệu thật. Bản đồ từ OpenStreetMap phải ghi nguồn.
- Repo đang công khai: không commit khóa ký, mật khẩu, token, file .FIT cá nhân, bản ghi âm gốc.
- Khóa ký APK do tôi tạo và đưa vào GitHub Secrets. Chỉ hướng dẫn tôi làm.
- Không nạp tiền thật, không máy chủ, không thu thập dữ liệu.

**Cách làm mỗi giai đoạn:** nêu kế hoạch ngắn → làm trên nhánh riêng → chạy test và build → chụp màn hình → mở pull request. Báo rõ: đã kiểm tra gì, chưa kiểm tra gì, chỗ nào còn xấu. Không báo FPS đo bằng trình giả lập như FPS thật. Cần tôi quyết thì hỏi một lần, kèm đề xuất.

Các giai đoạn: `docs/PROMPT.md`.

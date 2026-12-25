# T17 Virtual Run: prompt phát triển

## Cách dùng
Mã hiện tại đã nằm trong `legacy/`. Mở repo bằng Claude Code; **Phần A** đã được lưu sẵn thành `CLAUDE.md` nên không cần dán. Dán từng giai đoạn ở **Phần B**, xong giai đoạn này mới sang giai đoạn sau.

---

## Phần A. Bối cảnh và quy tắc (dán một lần)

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

---

## Phần B. Các giai đoạn

### Giai đoạn 1: Nền móng và APK
Tách `legacy/` thành module; tạo `MotionSource` cho điều khiển cảm ứng; thêm Capacitor Android; GitHub Actions build APK debug, và APK release khi có khóa ký trong Secrets; hiện FPS tùy chọn.
**Xong khi:** tôi tải APK từ GitHub, cài được, chơi giống bản HTML.

### Giai đoạn 2: Vòng chơi và tăng trưởng
- Ngày trong game: nhà → công viên → cửa hàng → ngủ mới sang ngày.
- Năng lượng tối đa 100, mỗi cấp +2. Chạy nhẹ −8/km, biến tốc −12/km, đạp −3/km; ngủ đủ +70, thức khuya +45; bữa chính +25; chuối/điện giải +10; nghỉ, giãn cơ +5. Hết năng lượng chỉ đi bộ.
- Thanh phụ: no, nước, mỏi cơ, phong độ.
- Cấp 1–30, 5 hạng (Tập sự 1–5, Phong trào 6–11, Nghiệp dư 12–18, Bán chuyên 19–24, Vận động viên 25–30). Lên cấp cần 100 + 40 × (cấp − 1) XP. Chạy 10 XP/km, đạp 4 XP/km, nhiệm vụ 20–100 XP.
- 6 chỉ số 1–100: sức bền, tốc độ, sức chân, kỹ thuật, hồi phục, ý chí.
- Huấn luyện viên bằng luật: nhắc trước và trong buổi tập, nhận xét cuối ngày, tổng kết tuần và mùa; cảnh báo khi khối lượng tuần tăng quá 10%; khoảng 80% quãng đường chạy nhẹ; giảm tải trước giải.
**Xong khi:** chơi trọn 7 ngày, lưu và mở lại đúng; test phủ công thức.

### Giai đoạn 3: Kinh tế và cửa hàng
Xu (chạy 10/km, đạp 4/km, 3 nhiệm vụ ngày × 20, chuỗi 7 ngày 100, giao đồ 30–80) và huy chương. Ki-ốt trong công viên: dinh dưỡng (5–60), đồ chạy (100–2.500), phụ kiện (80–1.500), xe đạp và phụ tùng (100–12.000), sửa xe (20–150), hồi phục (50–200), đồ trong nhà (300–5.000). Thử đồ trên bàn xoay; giày và xe mòn theo km.
Màn hình chủ khi mở app: chọn nơi chạy (`data/maps.json`), vào Nhà, Cửa hàng, Điện thoại, Thay đồ, Hồ sơ, Cài đặt; quay lại được từ mọi nơi. Điện thoại: nhắn tin và gọi huấn luyện viên. Mỗi giai đoạn nâng thêm hình người và cảnh 3D.
**Xong khi:** mua, dùng, hỏng, sửa được; mô phỏng 8 tuần cho thấy giá cân bằng.

### Giai đoạn 4: Trưởng thành, giải đầu tiên, bản đồ đợt 1
Dáng chạy và ngoại hình đổi theo hạng. Giải giao hữu (8–15 người, 2/3/5 km) và giải phường (30–50 người, 5/10 km): đăng ký, BIB, đếm ngược, pacer, trạm nước, thứ hạng, split từng km. Bản đồ: hồ Thanh Xuân, công viên Thống Nhất, hồ Hoàn Kiếm; đường nét lấy từ OpenStreetMap, mỗi bản đồ là một gói dữ liệu; chuyển bản đồ bằng bến xe buýt.
Làm từng bản đồ một, dừng cho tôi kiểm tra rồi mới sang bản đồ kế tiếp. Thứ tự: Thanh Xuân (đã dựng, chờ duyệt), Thống Nhất, Hoàn Kiếm.
**Xong khi:** đi được giữa 4 bản đồ, đua hết một giải, không kẹt đường.

### Giai đoạn 5: Chiều sâu
Bạn chạy/đạp ảo có cấp, tính cách, lịch tập; làm quen, hẹn tập, câu lạc bộ, tiếp sức. Giải thành phố (80–150) và marathon (200+, xa thì vẽ giản lược); chạy đêm, chướng ngại, loại dần, đua xe, hai môn phối hợp. Thời tiết và sự kiện. Bản đồ đợt 2 (Yên Hòa, Trung Hòa – Nhân Chính, hồ Tây tải theo đoạn) và đợt 3 (Nghĩa Đô, Hòa Bình, Yên Sở, Mỹ Đình).
**Xong khi:** chơi nhiều tuần vẫn có mục tiêu; đo FPS thật khi đông người.

### Giai đoạn 6: Chạy ảo bằng dữ liệu thật
- Nhập .FIT bằng `@garmin/fitsdk` (đọc và ghi nhận giấy phép của Garmin): phát lại trên 3D, làm bóng ma, coach nhận xét. Buổi ngoài bản đồ thì chạy theo quãng đường trên cung đường ảo.
- BLE bằng `@capacitor-community/bluetooth-le` 9: Heart Rate (0x180D), Running Speed and Cadence (0x1814), Cycling Speed and Cadence (0x1816), Cycling Power (0x1818). Sau cùng mới xét Fitness Machine (0x1826) cho máy tập.
- Xử lý xin quyền, mất kết nối, tự nối lại, dữ liệu nhiễu; màn hình không tắt khi đang chạy.
- Có nguồn giả lập để test khi không có cảm biến.
- Buổi thật đổi thành xu/XP, ghi riêng; dữ liệu sức khỏe và vị trí chỉ nằm trên máy.
**Xong khi:** tôi chạy với cảm biến thật và nhập một file Garmin thật, số liệu khớp đồng hồ trong sai số đã báo.

## Việc ghi lại để làm sau
- App mới ở repo https://github.com/tungnt2201-dev/t17-beyond-the-wall, phong cách đồ họa như app này. Làm sau khi xong bước bản đồ Thanh Xuân.

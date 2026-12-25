# T17 Virtual Run

Game chạy bộ và đạp xe 3D, công viên Cầu Giấy. Hướng tới APK Android và ứng dụng chạy ảo.

## Chơi thử
Mở `legacy/CongVien_CauGiay_demo.html` bằng trình duyệt (chạy offline).

## Build
```
cd legacy
npm ci
sh v8/build.sh
```

## Thư mục
- `legacy/v8/`: mã nguồn hiện tại và test (`*.py`, cần Python, Playwright; `g8.py` cần thêm OpenCV, numpy)
- `legacy/tools/`: script tạo dữ liệu nhân vật và giọng nói; cần dữ liệu gốc bên ngoài và đường dẫn cũ, chỉ để tham khảo
- `docs/PROMPT.md`: kế hoạch 6 giai đoạn
- `CREDITS.md`: nguồn tài nguyên

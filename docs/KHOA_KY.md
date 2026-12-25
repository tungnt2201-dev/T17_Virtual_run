# Tạo khóa ký cho bản chính thức

Chưa cần làm ngay: bản thử cài được không cần bước này. Làm khi muốn chia sẻ bản chính thức `T17_Virtual_run.apk`.

1. Trên máy tính có Java, chạy (tự đặt mật khẩu khi được hỏi):
   ```
   keytool -genkeypair -v -keystore t17.jks -alias t17 -keyalg RSA -keysize 2048 -validity 10000
   ```
2. Cất `t17.jks` và mật khẩu ở nơi an toàn, có bản sao. Mất khóa thì không cập nhật được app đã cài. Không đưa file này vào repo.
3. Đổi file sang chữ:
   - Windows (PowerShell): `[Convert]::ToBase64String([IO.File]::ReadAllBytes("t17.jks")) | Set-Clipboard`
   - macOS: `base64 -i t17.jks | pbcopy`
4. Trong repo: Settings → Secrets and variables → Actions → New repository secret, tạo 4 mục:
   - `KEYSTORE_BASE64`: nội dung vừa chép
   - `KEYSTORE_PASSWORD`: mật khẩu kho khóa
   - `KEY_ALIAS`: `t17`
   - `KEY_PASSWORD`: mật khẩu khóa (thường giống mật khẩu kho)
5. Vào Actions → APK → Run workflow. Bản chính thức nằm cùng chỗ với bản thử trong Releases.

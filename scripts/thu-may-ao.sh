#!/bin/bash
# Cài APK thử lên máy Android ảo, mở, chụp màn hình, thử nút Quay lại. Chạy trên GitHub Actions (cần KVM).
set -u
APK=$1; OUT=$2; PK=com.t17.virtualrun.thu
SDK=$ANDROID_HOME; B=$SDK/cmdline-tools/latest/bin; IMG="system-images;android-34;google_apis;x86_64"
export PATH=$B:$SDK/platform-tools:$SDK/emulator:$PATH
sudo chmod 666 /dev/kvm
(yes || true) | sdkmanager --install "$IMG" emulator platform-tools >/dev/null
echo no | avdmanager create avd -n t17 -k "$IMG" -d pixel_6 --force >/dev/null
emulator -avd t17 -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect -memory 4096 -cores 4 >/tmp/emu.log 2>&1 &
timeout 300 adb wait-for-device shell 'while [ "$(getprop sys.boot_completed)" != 1 ]; do sleep 2; done' || { tail -20 /tmp/emu.log; echo "::warning::Máy ảo không khởi động"; exit 1; }
sleep 15
fg() { adb shell dumpsys activity activities | grep -E "topResumedActivity|mResumedActivity" | grep -c "$PK"; }
shot() { adb exec-out screencap -p > /tmp/s.png && ffmpeg -v error -y -i /tmp/s.png -vf scale=540:-1 "$OUT/may_ao_$1.jpg" || cp /tmp/s.png "$OUT/may_ao_$1.png"; }
adb install -r "$APK" || { echo "::warning::Không cài được APK"; exit 1; }
adb shell settings put secure immersive_mode_confirmations confirmed
adb logcat -G 8M; adb logcat -c
adb shell am start -W -n $PK/com.t17.virtualrun.MainActivity
sleep 6
adb forward tcp:9222 localabstract:webview_devtools_remote_$(adb shell pidof $PK | tr -d '\r')
node scripts/webview.mjs 300
R=$(adb logcat -d | grep -oE "T17 (sẵn sàng|lỗi).*" | head -1)
sleep 15; shot 1; A=$(fg)
adb shell input swipe 540 1300 540 1290 2500; sleep 3
adb shell input keyevent 4; sleep 2; H=$(fg); shot 2; sleep 6
adb shell input keyevent 4; sleep 1; adb shell input keyevent 4; sleep 8; X=$(fg)
CR=$(adb logcat -d -b crash | grep -c "$PK")
JS=$(adb logcat -d | grep -E "[EW] Capacitor/Console" | cut -c40-260 | sort | uniq -c | head -6 | tr '\n' ' ')
WV=$(adb shell dumpsys package com.google.android.webview | grep -m1 versionName | tr -d ' ')
echo "::notice::Máy ảo Android 14, WebView $WV: [$R] đang mở=$A, bấm Quay lại một lần vẫn mở=$H, bấm hai lần còn mở=$X, số dòng sập=$CR, cảnh báo JS=[$JS]"
adb emu kill >/dev/null 2>&1
[ "$A" -ge 1 ] && [ "$H" -ge 1 ] && [ "$X" -eq 0 ] && [ "$CR" -eq 0 ] && [[ "$R" == *"sẵn sàng"* ]]

#!/bin/sh
# Build bản HTML một file: cd legacy && npm ci && sh v8/build.sh
set -e
cd "$(dirname "$0")"
npx esbuild main.js --bundle --minify --format=iife --charset=utf8 --outfile=b.js --log-level=warning
python3 - <<'PY'
s=open('shell.html',encoding='utf-8').read().replace('/*APP*/',open('b.js',encoding='utf-8').read().replace('</script','<\\/script'))
open('../CongVien_CauGiay_demo.html','w',encoding='utf-8').write(s);print(len(s)//1024,'KB')
PY

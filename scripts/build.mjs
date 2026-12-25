// Tạo www/ (đóng vào APK) và dist/T17_Virtual_run.html (một file, mở bằng trình duyệt).
import { build } from 'esbuild';
import fs from 'node:fs';

fs.rmSync('www', { recursive: true, force: true });
fs.mkdirSync('www', { recursive: true });
fs.mkdirSync('dist', { recursive: true });
await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  minify: true,
  format: 'iife',
  charset: 'utf8',
  target: 'chrome80',
  outfile: 'www/app.js',
  logLevel: 'warning',
});
const html = fs.readFileSync('web/index.html', 'utf8');
const app = fs.readFileSync('www/app.js', 'utf8');
fs.writeFileSync('www/index.html', html);
const one = html.replace(
  '<script src="app.js"></script>',
  () => `<script>${app.replaceAll('</script', '<\\/script')}</script>`,
);
if (one === html) throw new Error('Không thấy thẻ script trong web/index.html');
fs.writeFileSync('dist/T17_Virtual_run.html', one);
console.log(`www/app.js ${(app.length / 1048576).toFixed(1)} MB · dist/T17_Virtual_run.html`);

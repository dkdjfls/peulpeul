// vite build 결과(JS·CSS 파일)를 HTML 한 파일 안에 넣어서 Claude 아티팩트로 올릴 수 있게 만들어요.
// 사용: npm run build:artifact  →  dist-artifact/artifact.html
import fs from 'node:fs';
import path from 'node:path';

const dir = path.resolve('dist-artifact');
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');

const js = [...html.matchAll(/<script[^>]*src="\/?([^"]+\.js)"[^>]*><\/script>/g)].map((m) => m[1]);
const css = [...html.matchAll(/<link[^>]*rel="stylesheet"[^>]*href="\/?(assets\/[^"]+\.css)"[^>]*>/g)].map((m) => m[1]);
const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');

const out = [
  '<title>플플 · 처음 가는 곳</title>',
  '<meta name="theme-color" content="#2B2118">',
  '<link rel="preconnect" href="https://cdn.jsdelivr.net">',
  ...css.map((f) => `<style>\n${read(f)}\n</style>`),
  '<div id="root"></div>',
  ...js.map((f) => `<script type="module">\n${read(f).replace(/<\/script/gi, '<\\/script')}\n</script>`),
].join('\n');

fs.writeFileSync(path.join(dir, 'artifact.html'), out);
console.log(`artifact.html ${(out.length / 1024).toFixed(0)}KB (js ${js.length}, css ${css.length})`);

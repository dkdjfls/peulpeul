import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// 화면(React) 빌드 설정. 명령은 프로젝트 루트에서 npm run dev / build 로 실행해요.
//  - 소스: frontend/  → 빌드 결과: 루트의 dist/ (Cloudflare Pages·Express가 여기서 화면을 보내요)
//  - .env 는 프로젝트 루트에서 읽어요.
// 백엔드 서버와 연결할 때: /api 로 시작하는 요청을 백엔드로 넘겨줍니다.
// 루트 .env 에 VITE_API_PROXY=http://localhost:8080 처럼 적어두면 됩니다.
const here = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(here, '..');

export default defineConfig(({ mode }) => {
  const target = process.env.VITE_API_PROXY;
  return {
    root: here,
    envDir: projectRoot,
    plugins: [react()],
    // server 모드(npm run build)는 같은 주소의 /api 서버를 써요. (예전 .env.server 의 VITE_API_URL=/api)
    define: mode === 'server' ? { 'import.meta.env.VITE_API_URL': JSON.stringify('/api') } : undefined,
    build: {
      outDir: path.join(projectRoot, 'dist'),
      emptyOutDir: true,
      // 아티팩트는 파일이 하나라서 그림과 3D 지도 코드까지 모두 JS 안에 넣어요
      assetsInlineLimit: mode === 'artifact' ? 10_000_000 : 20000,
      ...(mode === 'artifact' && { rolldownOptions: { output: { codeSplitting: false } } }),
    },
    server: {
      host: true, // 같은 와이파이의 휴대폰에서 접속 가능
      proxy: target ? { '/api': { target, changeOrigin: true } } : undefined,
    },
  };
});

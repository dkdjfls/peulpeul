import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// 백엔드 서버와 연결할 때: /api 로 시작하는 요청을 백엔드로 넘겨줍니다.
// .env 파일에 VITE_API_PROXY=http://localhost:8080 처럼 적어두면 됩니다.
export default defineConfig(({ mode }) => {
  const target = process.env.VITE_API_PROXY;
  return {
    plugins: [react()],
    build: { assetsInlineLimit: 20000 }, // 로고 이미지를 JS 안에 넣어요(아티팩트 한 파일용)
    server: {
      host: true, // 같은 와이파이의 휴대폰에서 접속 가능
      proxy: target ? { '/api': { target, changeOrigin: true } } : undefined,
    },
  };
});

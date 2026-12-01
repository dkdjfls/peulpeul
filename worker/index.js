// Cloudflare Worker: /api/* 는 D1 DB로 처리하고, 나머지는 dist/ 정적 파일(React)을 보내요.
import { handleApi } from '../api/handler.js';

export default {
  async fetch(req, env) {
    const { pathname } = new URL(req.url);
    if (pathname.startsWith('/api/')) return handleApi(req, env.DB, env);
    return env.ASSETS.fetch(req);
  },
};

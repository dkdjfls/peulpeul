// Cloudflare Pages Functions: /api/* 요청을 backend/api/handler.js 로 넘겨요 (DB = D1 바인딩 "DB")
// 화면(React)은 Pages가 dist/ 에서 바로 보내고, 없는 주소는 index.html 로 돌려줘요.
import { handleApi } from '../../backend/api/handler.js';

export const onRequest = ({ request, env }) => handleApi(request, env.DB, env);

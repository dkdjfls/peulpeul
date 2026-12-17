// 로컬/일반 Node 서버(Express): 빌드된 React 사이트(dist)와 API(/api)를 함께 제공해요.
// DB는 data/cheotgeoleum.db (SQLite). Cloudflare 배포 때는 functions/api/[[path]].js + D1을 써요.
// 사용: npm run build && npm start   →  http://localhost:3000
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleApi } from '../api/handler.js';
import { openDb } from './sqlite.js';

const backend = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'); // backend/
const root = path.resolve(backend, '..'); // 프로젝트 루트
const dist = path.join(root, 'dist');
const db = openDb(process.env.DB_FILE || path.join(root, 'data', 'cheotgeoleum.db'), backend);
const PORT = process.env.PORT || 3000;

const app = express();

// Express 요청을 표준 Request로 바꿔서 Cloudflare Worker와 같은 API 코드를 실행해요.
app.use('/api', express.raw({ type: '*/*', limit: '100kb' }), async (req, res) => {
  const hasBody = !['GET', 'HEAD'].includes(req.method) && Buffer.isBuffer(req.body) && req.body.length;
  const request = new Request(`http://${req.headers.host}${req.originalUrl}`, {
    method: req.method,
    headers: req.headers,
    body: hasBody ? req.body : undefined,
  });
  const out = await handleApi(request, db, process.env);
  res.status(out.status);
  for (const [k, v] of out.headers) if (k.toLowerCase() !== 'set-cookie') res.set(k, v);
  const cookies = out.headers.getSetCookie?.() || [];
  if (cookies.length) res.set('Set-Cookie', cookies);
  res.send(await out.text());
});

app.use(express.static(dist));
// /app, /guide/... 같은 주소를 새로고침해도 React가 열리게 index.html을 돌려줘요.
app.use((req, res, next) => {
  if (req.method !== 'GET') return next();
  res.sendFile(path.join(dist, 'index.html'));
});

app.listen(PORT, () => console.log(`서버 실행: http://localhost:${PORT}`));

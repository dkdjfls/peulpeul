import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, MemoryRouter } from 'react-router-dom';
import App from './App.jsx';
import './settings.js'; // 글자 크기 등 저장된 설정을 먼저 적용
import './fonts.css';
import './styles.css';
import './surface.css'; // 종이·안내판·버튼 재질
import logo from './assets/logo.png';

// 브라우저 탭 아이콘 (로고 이미지는 JS 안에 들어 있어서 아티팩트에서도 보여요)
const icon = Object.assign(document.createElement('link'), { rel: 'icon', type: 'image/png', href: logo });
document.head.appendChild(icon);

// Claude 아티팩트(npm run build:artifact)에서는 주소창을 쓸 수 없어서 메모리 라우터를 써요.
// 아티팩트는 앱 화면(/app)으로 시작해요.
const isArtifact = import.meta.env.MODE === 'artifact';
const Router = isArtifact ? MemoryRouter : BrowserRouter;
const routerProps = isArtifact ? { initialEntries: ['/app'] } : {};

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Router {...routerProps}>
      <App />
    </Router>
  </React.StrictMode>
);

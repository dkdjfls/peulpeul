import { Fragment, useEffect, useState } from 'react';
import { Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import DeviceFrame from './components/DeviceFrame.jsx';
import BottomNav from './components/BottomNav.jsx';
import AuthSheets from './components/AuthSheets.jsx';
// 앱 화면 (휴대폰 390x844)
import Home from './screens/Home.jsx';
import LearnFuneral from './screens/LearnFuneral.jsx';
import LearnPlan from './screens/LearnPlan.jsx';
import Play from './screens/Play.jsx';
import My from './screens/My.jsx';
import Community from './screens/Community.jsx';
import CommunityPost from './screens/CommunityPost.jsx';
import CommunityWrite from './screens/CommunityWrite.jsx';
import MySettings from './screens/MySettings.jsx';
import MyFaq from './screens/MyFaq.jsx';
import MyInquiry from './screens/MyInquiry.jsx';
import MyDex from './screens/MyDex.jsx';
import MyNotice from './screens/MyNotice.jsx';
import MyAdmin from './screens/MyAdmin.jsx';
import Main from './screens/Main.jsx';
import Guide from './screens/Guide.jsx';

// 페이지 이동 시 맨 위로, #places 같은 해시가 있으면 그 위치로 스크롤
function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const el = document.getElementById(hash.slice(1));
      if (el) { el.scrollIntoView(); return; }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

// 앱 화면 틀: 폰 크기 프레임 + 로그인 창 (화면 전환 슬라이드 없음)
// 주소(경로)가 바뀌거나 하단 탭을 다시 누르면 화면을 새로 그려서 맨 위부터 보여줘요
const AppShell = () => {
  const { pathname } = useLocation();
  const [tap, setTap] = useState(0);
  useEffect(() => {
    const onTab = () => setTap((t) => t + 1);
    window.addEventListener('app:tab', onTab);
    return () => window.removeEventListener('app:tab', onTab);
  }, []);
  return (
    <DeviceFrame>
      <Fragment key={`${pathname}:${tap}`}><Outlet /></Fragment>
      <AuthSheets />
    </DeviceFrame>
  );
};

// 웹 페이지(메인, 장소 안내)를 앱 폰 화면 안에서 스크롤되게 보여주는 틀
const AppWeb = ({ children }) => (
  <div className="screen app-web">
    <div className="scroll" style={{ flexGrow: 1, background: '#F6F5F1', color: '#1B1E23' }}>{children}</div>
    <BottomNav />
  </div>
);

export default function App() {
  return (
    <>
    <ScrollManager />
    <Routes>
      {/* 웹사이트 */}
      <Route path="/" element={<Navigate to="/app" replace />} />

      {/* 앱 */}
      <Route path="/app" element={<AppShell />}>
        <Route index element={<AppWeb><Main /></AppWeb>} />
        <Route path="guide/:place" element={<AppWeb><Guide /></AppWeb>} />
        <Route path="places" element={<Home />} />
        <Route path="learn/funeral" element={<LearnFuneral />} />
        <Route path="learn/:place" element={<LearnPlan />} />
        <Route path="play/:place" element={<Play />} />
        <Route path="community" element={<Community />} />
        <Route path="community/write" element={<CommunityWrite />} />
        <Route path="community/:id" element={<CommunityPost />} />
        <Route path="my" element={<My />} />
        <Route path="my/settings" element={<MySettings />} />
        <Route path="my/faq" element={<MyFaq />} />
        <Route path="my/inquiry" element={<MyInquiry />} />
        <Route path="my/dex" element={<MyDex />} />
        <Route path="my/notice" element={<MyNotice />} />
        <Route path="my/admin" element={<MyAdmin />} />
        <Route path="notes" element={<Navigate to="/app/my?tab=notes" replace />} />
        <Route path="records" element={<Navigate to="/app/my" replace />} />
      </Route>

      <Route path="*" element={<Navigate to="/app" replace />} />
    </Routes>
    </>
  );
}

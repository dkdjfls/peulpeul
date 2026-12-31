import { Fragment } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import DeviceFrame from './components/DeviceFrame.jsx';
import Start from './v2/Start.jsx';
import { Go } from './v2/Go.jsx';
import { Pack, Steps, VisitMap } from './v2/Prepare.jsx';
import { PracticeHome, PracticePlace, PracticeRetry } from './v2/Practice.jsx';
import { Cards, Records, Retry } from './v2/Records.jsx';
import { Faq, Inquiry, News, Settings } from './v2/Settings.jsx';
import Admin from './v2/Admin.jsx';
import VisitHome, { NewVisit } from './v2/VisitHome.jsx';

// 앱 화면 틀: 주소가 바뀌면 화면을 새로 그려서 맨 위부터 보여줘요
const Shell = () => {
  const { pathname } = useLocation();
  return <DeviceFrame><Fragment key={pathname}><Outlet /></Fragment></DeviceFrame>;
};

// 화면 주소: DESIGN.md 1절
export default function App() {
  return (
    <Routes>
      <Route path="/app" element={<Shell />}>
        <Route index element={<VisitHome />} />
        <Route path="start" element={<Start />} />
        <Route path="new" element={<NewVisit />} />
        <Route path="visit/:id" element={<VisitHome />} />
        <Route path="visit/:id/pack" element={<Pack />} />
        <Route path="visit/:id/steps" element={<Steps />} />
        <Route path="visit/:id/map" element={<VisitMap />} />
        <Route path="visit/:id/go" element={<Go />} />
        <Route path="practice" element={<PracticeHome />} />
        <Route path="practice/again" element={<PracticeRetry />} />
        <Route path="practice/:place" element={<PracticePlace />} />
        <Route path="records" element={<Records />} />
        <Route path="records/retry" element={<Retry />} />
        <Route path="records/cards" element={<Cards />} />
        <Route path="settings" element={<Settings />} />
        <Route path="settings/news" element={<News />} />
        <Route path="settings/faq" element={<Faq />} />
        <Route path="settings/inquiry" element={<Inquiry />} />
        <Route path="admin" element={<Admin />} />
        <Route path="my/*" element={<Navigate to="/app/records" replace />} />
        <Route path="places" element={<Navigate to="/app/practice" replace />} />
      </Route>
      <Route path="*" element={<Navigate to="/app" replace />} />
    </Routes>
  );
}

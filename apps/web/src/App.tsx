import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';

// Pages
import LandingPage from './pages/LandingPage';
import AdminDashboard from './pages/admin/Dashboard';
import AdminSpaceEditor from './pages/admin/SpaceEditor';
import ViewerApp from './pages/viewer/ViewerApp';
import ViewerEmbed from './pages/viewer/ViewerEmbed';

function App() {
  useEffect(() => {
    const savedLang = localStorage.getItem('i18nextLng');
    if (savedLang) document.documentElement.lang = savedLang;
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/spaces" element={<AdminDashboard />} />
        <Route path="/admin/spaces/:spaceId" element={<AdminSpaceEditor />} />
        <Route path="/admin/spaces/:spaceId/skin/:skinId" element={<AdminSpaceEditor />} />
        <Route path="/admin/analytics" element={<AdminDashboard />} />
        <Route path="/admin/settings" element={<AdminDashboard />} />
        <Route path="/view/:tenantSlug/:spaceId" element={<ViewerApp />} />
        <Route path="/view/:tenantSlug/:spaceId/:skinId" element={<ViewerApp />} />
        <Route path="/embed/:tenantSlug/:spaceId" element={<ViewerEmbed />} />
        <Route path="/embed/:tenantSlug/:spaceId/:skinId" element={<ViewerEmbed />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

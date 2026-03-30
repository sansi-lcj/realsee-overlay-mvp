import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

// Admin pages
import AdminDashboard from './pages/admin/Dashboard';
import AdminSpaces from './pages/admin/Spaces';
import AdminSpaceEditor from './pages/admin/SpaceEditor';
import AdminSkinEditor from './pages/admin/SkinEditor';
import AdminTags from './pages/admin/Tags';
import AdminMenuEditor from './pages/admin/MenuEditor';
import AdminMediaLibrary from './pages/admin/MediaLibrary';
import AdminAnalytics from './pages/admin/Analytics';
import AdminSettings from './pages/admin/Settings';
import AdminLogin from './pages/admin/Login';

// Viewer pages
import ViewerApp from './pages/viewer/ViewerApp';
import ViewerEmbed from './pages/viewer/ViewerEmbed';

function App() {
  const { i18n } = useTranslation();

  useEffect(() => {
    // Sync i18n with browser/system language
    const savedLang = localStorage.getItem('i18nextLng');
    if (savedLang) {
      document.documentElement.lang = savedLang;
    }
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        {/* Admin routes */}
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin/spaces" element={<AdminSpaces />} />
        <Route path="/admin/spaces/:spaceId" element={<AdminSpaceEditor />} />
        <Route path="/admin/spaces/:spaceId/skin/:skinId" element={<AdminSkinEditor />} />
        <Route path="/admin/spaces/:spaceId/tags" element={<AdminTags />} />
        <Route path="/admin/spaces/:spaceId/menu" element={<AdminMenuEditor />} />
        <Route path="/admin/spaces/:spaceId/media" element={<AdminMediaLibrary />} />
        <Route path="/admin/analytics" element={<AdminAnalytics />} />
        <Route path="/admin/settings" element={<AdminSettings />} />

        {/* Viewer routes */}
        <Route path="/view/:spaceId" element={<ViewerApp />} />
        <Route path="/view/:spaceId/:skinId" element={<ViewerApp />} />
        <Route path="/embed/:spaceId" element={<ViewerEmbed />} />
        <Route path="/embed/:spaceId/:skinId" element={<ViewerEmbed />} />

        {/* Default redirect */}
        <Route path="/" element={<Navigate to="/admin" replace />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Dashboard from './pages/admin/Dashboard';
import SpaceEditor from './pages/admin/SpaceEditor';
import DomainSettings from './pages/admin/DomainSettings';
import ViewerApp from './pages/viewer/ViewerApp';
import ViewerEmbed from './pages/viewer/ViewerEmbed';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/admin" replace />} />
        <Route path="/admin" element={<Dashboard />} />
        <Route path="/admin/spaces" element={<Dashboard />} />
        <Route path="/admin/spaces/:spaceId" element={<SpaceEditor />} />
        <Route path="/admin/settings" element={<Dashboard />} />
        <Route path="/admin/domain" element={<DomainSettings />} />
        <Route path="/view/:tenantSlug/:spaceId" element={<ViewerApp />} />
        <Route path="/view/:tenantSlug/:spaceId/:skinId" element={<ViewerApp />} />
        <Route path="/embed/:tenantSlug/:spaceId" element={<ViewerEmbed />} />
        <Route path="/embed/:tenantSlug/:spaceId/:skinId" element={<ViewerEmbed />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

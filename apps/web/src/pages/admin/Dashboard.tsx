import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { spacesApi, authApi } from '../../lib/api';
import type { Space } from '../../types';
import styles from './Dashboard.module.css';

export default function AdminDashboard() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [spaces, setSpaces] = useState<Space[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewModal, setShowNewModal] = useState(false);
  const [newSpaceForm, setNewSpaceForm] = useState({ title: '', realsee_space_id: '' });
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    loadSpaces();
  }, []);

  const loadSpaces = async () => {
    try {
      const res = await spacesApi.list({ pageSize: 50 });
      if (res.success && res.data) {
        setSpaces(res.data.items);
      }
    } catch {
      // Redirect to login if auth fails
      navigate('/admin/login');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSpace = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await spacesApi.create(newSpaceForm);
      if (res.success && res.data) {
        setSpaces((prev) => [res.data!, ...prev]);
        setShowNewModal(false);
        setNewSpaceForm({ title: '', realsee_space_id: '' });
        navigate(`/admin/spaces/${res.data.id}`);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCreating(false);
    }
  };

  const handleLogout = async () => {
    await authApi.logout();
    localStorage.removeItem('auth_token');
    navigate('/admin/login');
  };

  return (
    <div className={styles.layout}>
      {/* Sidebar */}
      <aside className={styles.sidebar}>
        <div className={styles.sidebarHeader}>
          <span className={styles.logoIcon}>🦞</span>
          <span className={styles.logoText}>Overlay</span>
        </div>

        <nav className={styles.nav}>
          <Link to="/admin" className={`${styles.navItem} ${styles.active}`}>
            <span>📊</span> {t('admin.dashboard')}
          </Link>
          <Link to="/admin/spaces" className={styles.navItem}>
            <span>🗄</span> {t('admin.spaces')}
          </Link>
          <Link to="/admin/analytics" className={styles.navItem}>
            <span>📈</span> {t('admin.analytics')}
          </Link>
          <Link to="/admin/settings" className={styles.navItem}>
            <span>⚙️</span> {t('admin.settings')}
          </Link>
        </nav>

        <div className={styles.sidebarFooter}>
          <button onClick={handleLogout} className={styles.logoutBtn}>
            {t('admin.logout')}
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className={styles.main}>
        <header className={styles.header}>
          <h1>{t('admin.dashboard')}</h1>
          <button className={styles.primaryBtn} onClick={() => setShowNewModal(true)}>
            + {t('admin.createSpace')}
          </button>
        </header>

        {loading ? (
          <div className={styles.loading}>{t('common.loading')}</div>
        ) : spaces.length === 0 ? (
          <div className={styles.empty}>
            <p>{t('admin.noSpaces')}</p>
            <button className={styles.primaryBtn} onClick={() => setShowNewModal(true)}>
              + {t('admin.createSpace')}
            </button>
          </div>
        ) : (
          <div className={styles.grid}>
            {spaces.map((space) => (
              <Link key={space.id} to={`/admin/spaces/${space.id}`} className={styles.spaceCard}>
                <div
                  className={styles.spaceCover}
                  style={{ backgroundImage: space.cover_image_url ? `url(${space.cover_image_url})` : undefined }}
                >
                  {!space.cover_image_url && <span className={styles.placeholderIcon}>🏠</span>}
                </div>
                <div className={styles.spaceInfo}>
                  <h3>{space.title}</h3>
                  <p className={styles.spaceId}>ID: {space.realsee_space_id}</p>
                  <p className={styles.spaceDate}>
                    {t('admin.lastUpdated')}: {new Date(space.updated_at).toLocaleDateString()}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>

      {/* New Space Modal */}
      {showNewModal && (
        <div className={styles.modalBackdrop} onClick={() => setShowNewModal(false)}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <h2>{t('admin.createSpace')}</h2>
            <form onSubmit={handleCreateSpace}>
              <div className={styles.formField}>
                <label>{t('admin.spaceTitle')}</label>
                <input
                  type="text"
                  value={newSpaceForm.title}
                  onChange={(e) => setNewSpaceForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="My Property Tour"
                  required
                />
              </div>
              <div className={styles.formField}>
                <label>{t('admin.realseeSpaceId')}</label>
                <input
                  type="text"
                  value={newSpaceForm.realsee_space_id}
                  onChange={(e) => setNewSpaceForm((p) => ({ ...p, realsee_space_id: e.target.value }))}
                  placeholder="abc123xyz"
                  required
                />
              </div>
              <div className={styles.modalActions}>
                <button type="button" className={styles.cancelBtn} onClick={() => setShowNewModal(false)}>
                  {t('common.cancel')}
                </button>
                <button type="submit" className={styles.primaryBtn} disabled={creating}>
                  {creating ? t('common.loading') : t('common.create')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

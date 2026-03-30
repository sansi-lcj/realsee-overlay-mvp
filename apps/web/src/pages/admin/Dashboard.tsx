import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './Dashboard.module.css';

function LoginForm({ onSuccess }: { onSuccess: () => void }) {
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [form, setForm] = useState({ email: '', password: '', name: '', companyName: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handle = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`/tenant/${tab}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tab === 'register'
          ? { companyName: form.companyName, email: form.email, password: form.password, name: form.name }
          : { email: form.email, password: form.password }
        ),
      });
      const data = await res.json();
      if (data.success && data.data?.token) {
        localStorage.setItem('tenant_token', data.data.token);
        onSuccess();
      } else {
        setError(data.error || 'Failed');
      }
    } catch { setError('Network error'); }
    finally { setLoading(false); }
  };

  return (
    <div className={styles.loginPage}>
      <div className={styles.loginCard}>
        <div className={styles.loginLogo}>🦞</div>
        <h1 className={styles.loginTitle}>Realsee Overlay</h1>

        <div className={styles.tabs}>
          <button className={`${styles.tab} ${tab === 'login' ? styles.active : ''}`} onClick={() => setTab('login')}>Login</button>
          <button className={`${styles.tab} ${tab === 'register' ? styles.active : ''}`} onClick={() => setTab('register')}>Sign Up</button>
        </div>

        {error && <div className={styles.error}>{error}</div>}

        <form onSubmit={handle} className={styles.form}>
          {tab === 'register' && (
            <>
              <div className={styles.field}>
                <label>Company Name</label>
                <input type="text" value={form.companyName} onChange={e => setForm(p => ({ ...p, companyName: e.target.value }))} placeholder="Acme Inc." required />
              </div>
              <div className={styles.field}>
                <label>Your Name</label>
                <input type="text" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="John" required />
              </div>
            </>
          )}
          <div className={styles.field}>
            <label>Email</label>
            <input type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} placeholder="you@company.com" required />
          </div>
          <div className={styles.field}>
            <label>Password</label>
            <input type="password" value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} placeholder="••••••••" required minLength={8} />
          </div>
          <button type="submit" className={styles.submitBtn} disabled={loading}>
            {loading ? 'Loading...' : tab === 'register' ? 'Create Account' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [token, setToken] = useState<string | null>(localStorage.getItem('tenant_token'));
  const [spaces, setSpaces] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [newForm, setNewForm] = useState({ title: '', realsee_space_id: '' });
  const [creating, setCreating] = useState(false);
  const [tab, setTab] = useState<'overview' | 'spaces'>('overview');

  const api = (path: string, opts: RequestInit = {}) =>
    fetch(path, {
      ...opts,
      headers: { 'Content-Type': 'application/json', 'X-Tenant-Token': token || '' },
    }).then(r => r.json());

  useEffect(() => {
    if (!token) return;
    Promise.all([
      api('/api/spaces?pageSize=50'),
      api('/api/analytics/overview'),
    ]).then(([spacesRes, statsRes]) => {
      if (spacesRes.success) setSpaces(spacesRes.data?.items || []);
      if (statsRes.success) setStats(statsRes.data);
    }).catch(() => {});
  }, [token]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await api('/api/spaces', {
        method: 'POST',
        body: JSON.stringify(newForm),
      });
      if (res.success && res.data) {
        setSpaces(prev => [res.data, ...prev]);
        setShowNew(false);
        setNewForm({ title: '', realsee_space_id: '' });
        navigate(`/admin/spaces/${res.data.id}`);
      }
    } finally { setCreating(false); }
  };

  if (!token) return <LoginForm onSuccess={() => setToken(localStorage.getItem('tenant_token'))} />;

  return (
    <div className={styles.layout}>
      {/* Sidebar */}
      <aside className={styles.sidebar}>
        <div className={styles.sidebarLogo}>🦞 Overlay</div>
        <nav className={styles.nav}>
          <button className={`${styles.navItem} ${tab === 'overview' ? styles.active : ''}`} onClick={() => setTab('overview')}>
            📊 Overview
          </button>
          <button className={`${styles.navItem} ${tab === 'spaces' ? styles.active : ''}`} onClick={() => setTab('spaces')}>
            🏠 Spaces
          </button>
        </nav>
        <div className={styles.sidebarFooter}>
          <button className={styles.logoutBtn} onClick={() => { localStorage.removeItem('tenant_token'); setToken(null); }}>
            Logout
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className={styles.main}>
        {tab === 'overview' && (
          <>
            <div className={styles.header}>
              <h1>Dashboard</h1>
              <button className={styles.primaryBtn} onClick={() => setShowNew(true)}>+ New Space</button>
            </div>

            {/* Stats */}
            {stats && (
              <div className={styles.statsGrid}>
                <div className={styles.statCard}>
                  <span className={styles.statValue}>{stats.total_spaces || 0}</span>
                  <span className={styles.statLabel}>Spaces</span>
                </div>
                <div className={styles.statCard}>
                  <span className={styles.statValue}>{stats.total_views || 0}</span>
                  <span className={styles.statLabel}>Total Views</span>
                </div>
                <div className={styles.statCard}>
                  <span className={styles.statValue}>{stats.total_visits || 0}</span>
                  <span className={styles.statLabel}>Visits</span>
                </div>
              </div>
            )}

            {/* Spaces table */}
            <div className={styles.section}>
              <div className={styles.sectionHeader}>
                <h2>Recent Spaces</h2>
                <button className={styles.secondaryBtn} onClick={() => setTab('spaces')}>View All</button>
              </div>
              <div className={styles.spacesList}>
                {spaces.slice(0, 5).map(space => (
                  <div key={space.id} className={styles.spaceRow} onClick={() => navigate(`/admin/spaces/${space.id}`)}>
                    <div className={styles.spaceCover} style={{ background: space.cover_image_url ? `url(${space.cover_image_url}) center/cover` : '#334155' }} />
                    <div className={styles.spaceInfo}>
                      <span className={styles.spaceName}>{space.title}</span>
                      <span className={styles.spaceId}>ID: {space.realsee_space_id}</span>
                    </div>
                    <div className={styles.spaceStats}>
                      <span>{space.views_count || 0} views</span>
                    </div>
                    <div className={styles.spaceActions}>
                      <a href={`/view/demo/${space.id}`} target="_blank" className={styles.iconLink} onClick={e => e.stopPropagation()}>👁</a>
                    </div>
                  </div>
                ))}
                {spaces.length === 0 && (
                  <div className={styles.empty}>
                    <p>No spaces yet. Create your first space to get started.</p>
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {tab === 'spaces' && (
          <>
            <div className={styles.header}>
              <h1>Spaces</h1>
              <button className={styles.primaryBtn} onClick={() => setShowNew(true)}>+ New Space</button>
            </div>
            <div className={styles.spacesList}>
              {spaces.map(space => (
                <div key={space.id} className={styles.spaceRow} onClick={() => navigate(`/admin/spaces/${space.id}`)}>
                  <div className={styles.spaceCover} style={{ background: space.cover_image_url ? `url(${space.cover_image_url}) center/cover` : '#334155' }} />
                  <div className={styles.spaceInfo}>
                    <span className={styles.spaceName}>{space.title}</span>
                    <span className={styles.spaceId}>ID: {space.realsee_space_id}</span>
                  </div>
                  <div className={styles.spaceStats}>
                    <span>{space.views_count || 0} views</span>
                  </div>
                  <div className={styles.spaceActions}>
                    <a href={`/view/demo/${space.id}`} target="_blank" className={styles.iconLink} onClick={e => e.stopPropagation()}>👁</a>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </main>

      {/* New Space Modal */}
      {showNew && (
        <div className={styles.modalBackdrop} onClick={() => setShowNew(false)}>
          <div className={styles.modal} onClick={e => e.stopPropagation()}>
            <h2>Add New Space</h2>
            <form onSubmit={handleCreate}>
              <div className={styles.field}>
                <label>Space Title</label>
                <input type="text" value={newForm.title} onChange={e => setNewForm(p => ({ ...p, title: e.target.value }))} placeholder="My Property Tour" required />
              </div>
              <div className={styles.field}>
                <label>Realsee Space ID</label>
                <input type="text" value={newForm.realsee_space_id} onChange={e => setNewForm(p => ({ ...p, realsee_space_id: e.target.value }))} placeholder="abc123xyz" required />
              </div>
              <div className={styles.modalActions}>
                <button type="button" className={styles.cancelBtn} onClick={() => setShowNew(false)}>Cancel</button>
                <button type="submit" className={styles.primaryBtn} disabled={creating}>
                  {creating ? 'Creating...' : 'Create Space'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

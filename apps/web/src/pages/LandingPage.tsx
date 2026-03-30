import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './LandingPage.module.css';

export default function LandingPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [form, setForm] = useState({ email: '', password: '', name: '', companyName: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const API = '/api';
      const endpoint = tab === 'register' ? '/tenant/register' : '/tenant/login';
      const res = await fetch(`${API}${endpoint}`, {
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
        navigate('/admin');
      } else {
        setError(data.error || 'Failed');
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <nav className={styles.nav}>
          <span className={styles.logo}>🦞 Realsee Overlay</span>
          <div className={styles.navLinks}>
            <button className={styles.navLogin} onClick={() => setTab('login')}>Login</button>
          </div>
        </nav>
        <div className={styles.heroContent}>
          <h1>Turn Realsee Spaces Into<br />Powerful Marketing Tools</h1>
          <p>Add menus, tags, multilingual support, branding and analytics to your Realsee digital twins in minutes.</p>
          <div className={styles.heroCta}>
            <button className={styles.primaryBtn} onClick={() => setTab('register')}>Get Started Free</button>
          </div>
        </div>
      </header>

      <section className={styles.features}>
        <h2>Everything You Need</h2>
        <div className={styles.featureGrid}>
          {[
            { icon: '🏷️', title: 'Smart Tags', desc: 'Interactive hotspots with info, videos, audio, PDFs and custom HTML.' },
            { icon: '🌐', title: 'Multilingual', desc: 'Reach global audiences with 8+ language support.' },
            { icon: '🎨', title: 'White-Label', desc: 'Custom logos, colors, fonts and domain to match your brand.' },
            { icon: '📊', title: 'Analytics', desc: 'Track visits, heatmaps and visitor demographics.' },
            { icon: '🗺️', title: 'Minimap', desc: 'Floor plan navigation with real-time position tracking.' },
            { icon: '🔒', title: 'Password Protection', desc: 'Secure spaces with passwords and access limits.' },
          ].map((f, i) => (
            <div key={i} className={styles.featureCard}>
              <span className={styles.featureIcon}>{f.icon}</span>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className={styles.authSection}>
        <div className={styles.authCard}>
          <div className={styles.authTabs}>
            <button className={`${styles.tab} ${tab === 'login' ? styles.active : ''}`} onClick={() => setTab('login')}>Login</button>
            <button className={`${styles.tab} ${tab === 'register' ? styles.active : ''}`} onClick={() => setTab('register')}>Sign Up</button>
          </div>
          {error && <div className={styles.error}>{error}</div>}
          <form onSubmit={handleSubmit} className={styles.form}>
            {tab === 'register' && (
              <>
                <div className={styles.field}>
                  <label>Company Name</label>
                  <input type="text" value={form.companyName} onChange={(e) => setForm((p) => ({ ...p, companyName: e.target.value }))} placeholder="Acme Inc." required />
                </div>
                <div className={styles.field}>
                  <label>Your Name</label>
                  <input type="text" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="John Doe" required />
                </div>
              </>
            )}
            <div className={styles.field}>
              <label>Email</label>
              <input type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} placeholder="you@company.com" required />
            </div>
            <div className={styles.field}>
              <label>Password</label>
              <input type="password" value={form.password} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} placeholder="••••••••" required minLength={8} />
            </div>
            <button type="submit" className={styles.submitBtn} disabled={loading}>
              {loading ? 'Loading...' : tab === 'register' ? 'Create Free Account' : 'Sign In'}
            </button>
          </form>
        </div>
      </section>

      <footer className={styles.footer}>
        <p>© 2026 Realsee Overlay. All rights reserved.</p>
      </footer>
    </div>
  );
}

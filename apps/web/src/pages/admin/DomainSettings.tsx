import { useState, useEffect } from 'react';
import styles from './DomainSettings.module.css';

const api = (path: string, opts: RequestInit = {}) =>
  fetch(path, {
    ...opts,
    headers: { 'Content-Type': 'application/json', 'X-Tenant-Token': localStorage.getItem('tenant_token') || '' },
  }).then(r => r.json());

export default function DomainSettings() {
  const [domainData, setDomainData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [setting, setSetting] = useState(false);
  const [domain, setDomain] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api('/api/domains').then(d => {
      if (d.success) setDomainData(d.data);
      setLoading(false);
    });
  }, []);

  const handleSetDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    setSetting(true);
    setError('');
    const res = await api('/api/domains', {
      method: 'POST',
      body: JSON.stringify({ domain }),
    });
    if (res.success) {
      setDomainData(res.data);
      setDomain('');
    } else {
      setError(res.error);
    }
    setSetting(false);
  };

  const handleRemove = async () => {
    if (!confirm('Remove custom domain?')) return;
    setSetting(true);
    await api('/api/domains', { method: 'DELETE' });
    setDomainData(null);
    setSetting(false);
  };

  const handleVerify = async () => {
    setSetting(true);
    const res = await api('/api/domains/verify', { method: 'POST' });
    if (res.success) setDomainData((prev: any) => ({ ...prev, ...res.data }));
    setSetting(false);
  };

  if (loading) return <div className={styles.loading}>Loading...</div>;

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1>Custom Domain</h1>
      </div>

      {/* Status card */}
      {domainData?.current?.domain && (
        <div className={`${styles.card} ${domainData.current.verified ? styles.verified : styles.pending}`}>
          <div className={styles.cardHeader}>
            <span className={styles.domain}>{domainData.current.domain}</span>
            <span className={`${styles.badge} ${domainData.current.verified ? styles.badgeGreen : styles.badgeYellow}`}>
              {domainData.current.verified ? '✓ Verified' : 'Pending'}
            </span>
          </div>
          {domainData.current.cname_target && (
            <p className={styles.target}>CNAME: {domainData.current.cname_target}</p>
          )}
          <div className={styles.cardActions}>
            {!domainData.current.verified && (
              <button className={styles.primaryBtn} onClick={handleVerify} disabled={setting}>
                {setting ? 'Checking...' : 'Verify Domain'}
              </button>
            )}
            <button className={styles.dangerBtn} onClick={handleRemove}>Remove</button>
          </div>
        </div>
      )}

      {/* Available check */}
      {!domainData?.available && (
        <div className={styles.upgradeCard}>
          <span>Custom domains require Pro or Enterprise plan.</span>
        </div>
      )}

      {/* Set new domain */}
      {domainData?.available && !domainData?.current?.domain && (
        <div className={styles.card}>
          <h2>Connect Your Domain</h2>
          <p className={styles.desc}>
            Point your domain to start serving your spaces on your own domain.
          </p>
          {error && <div className={styles.error}>{error}</div>}
          <form onSubmit={handleSetDomain} className={styles.form}>
            <div className={styles.field}>
              <label>Your Domain</label>
              <input
                type="text"
                value={domain}
                onChange={e => setDomain(e.target.value)}
                placeholder="tours.yourcompany.com"
                className={styles.input}
                required
              />
            </div>
            <button type="submit" className={styles.primaryBtn} disabled={setting || !domain}>
              {setting ? 'Setting up...' : 'Set Domain'}
            </button>
          </form>
        </div>
      )}

      {/* Instructions */}
      {domainData?.instructions && (
        <div className={styles.card}>
          <h3>DNS Setup Instructions</h3>
          <ol className={styles.steps}>
            <li>
              <strong>CNAME Record</strong>
              <div className={styles.code}>
                {domainData.instructions.cname}
              </div>
            </li>
            {domainData.instructions.txt && (
              <li>
                <strong>TXT Record (optional verification)</strong>
                <div className={styles.code}>
                  {domainData.instructions.txt}
                </div>
              </li>
            )}
          </ol>
          <p className={styles.note}>
            💡 DNS changes may take up to 24 hours to propagate, though usually just a few minutes.
            After setup, click "Verify Domain" to confirm.
          </p>
        </div>
      )}

      {/* Simulation notice */}
      {domainData?.simulated && (
        <div className={styles.notice}>
          ⚠️ Cloudflare API not configured. Domain verification is simulated.
          Set CLOUDFLARE_API_TOKEN and CLOUDFLARE_ZONE_ID env vars for automatic verification.
        </div>
      )}
    </div>
  );
}

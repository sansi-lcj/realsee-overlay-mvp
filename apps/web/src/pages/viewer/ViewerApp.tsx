import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { createFiveProvider, FiveCanvas } from '@realsee/five/react';
import type { Five } from '@realsee/five';
import styles from './ViewerApp.module.css';

const FiveProvider = createFiveProvider();

export default function ViewerApp() {
  const { tenantSlug, spaceId, skinId } = useParams();
  const fiveRef = useRef<{ five: Five; loadWork: (w: any) => Promise<void> }>(null);
  const [loading, setLoading] = useState(true);
  const [spaceData, setSpaceData] = useState<any>(null);
  const [error, setError] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!tenantSlug || !spaceId) return;
    const url = `/api/tenant/${tenantSlug}/spaces/${spaceId}${skinId ? `?skinId=${skinId}` : ''}`;
    fetch(url)
      .then(r => r.json())
      .then(data => {
        if (data.success) {
          setSpaceData(data.data);
        } else {
          setError(data.error || 'Failed to load');
        }
      })
      .catch(() => setError('Network error'))
      .finally(() => setLoading(false));
  }, [tenantSlug, spaceId, skinId]);

  // After mount, load work data
  useEffect(() => {
    if (!spaceData?.space?.realsee_space_id || !fiveRef.current) return;
    const workCode = spaceData.space.realsee_space_id;
    fetch(`https://data.realsee.com/three/works/${workCode}/work.json`)
      .then(r => r.json())
      .then(work => {
        if (fiveRef.current) {
          fiveRef.current.loadWork(work).catch(() => {});
        }
      })
      .catch(() => {});
  }, [spaceData]);

  if (loading) return (
    <div className={styles.center}>
      <div className={styles.spinner} />
      <p>Loading...</p>
    </div>
  );

  if (error) return <div className={styles.center}><p className={styles.error}>{error}</p></div>;
  if (!spaceData) return null;

  const { skin, space } = spaceData;
  const cfg = skin?.config || {};

  return (
    <FiveProvider ref={fiveRef as any}>
      <FiveCanvas width={window.innerWidth} height={window.innerHeight} />
      <div className={styles.topBar}>
        {cfg.logo?.url && <img src={cfg.logo.url} alt="logo" className={styles.logo} style={{ width: cfg.logo.width || 120 }} />}
        <div className={styles.topActions}>
          <button className={styles.iconBtn} onClick={() => setMenuOpen(true)}>☰</button>
        </div>
      </div>
      <div className={styles.bottomBar}>
        <span>{space.title}</span>
        {cfg.branding?.companyName && <span className={styles.brand}>{cfg.branding.showPoweredBy !== false ? 'Powered by ' : ''}{cfg.branding.companyName}</span>}
      </div>
      {menuOpen && (
        <div className={styles.menuOverlay} onClick={() => setMenuOpen(false)}>
          <div className={styles.menuPanel} onClick={e => e.stopPropagation()}>
            <div className={styles.menuHeader}>
              <h3>{cfg.branding?.companyName || 'Menu'}</h3>
              <button onClick={() => setMenuOpen(false)}>✕</button>
            </div>
            <div className={styles.menuContent}>
              <p className={styles.menuHint}>Tags and menu items coming soon</p>
            </div>
          </div>
        </div>
      )}
    </FiveProvider>
  );
}

import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { createFiveProvider, FiveCanvas, useFiveCurrentState } from '@realsee/five/react';
import type { Work } from '@realsee/five';
import styles from './ViewerApp.module.css';

const FiveProvider = createFiveProvider();

function ViewerContent({ data }: { data: any }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { skin, space, tags = [], categories = [], menu = [], popup } = data;
  const cfg = skin?.config || {};
  const fiveState = useFiveCurrentState();

  return (
    <>
      {/* Top bar */}
      <div className={styles.topBar}>
        {cfg.logo?.url && <img src={cfg.logo.url} alt="logo" className={styles.logo} style={{ width: cfg.logo.width || 120 }} />}
        <div className={styles.topActions}>
          <button className={styles.iconBtn} onClick={() => setMenuOpen(true)} title="Menu">☰</button>
        </div>
      </div>

      {/* Bottom bar */}
      <div className={styles.bottomBar}>
        <span className={styles.spaceTitle}>{space?.title}</span>
        {cfg.branding?.companyName && (
          <span className={styles.brand}>
            {cfg.branding.showPoweredBy !== false ? 'Powered by ' : ''}{cfg.branding.companyName}
          </span>
        )}
      </div>

      {/* Menu overlay */}
      {menuOpen && (
        <div className={styles.menuOverlay} onClick={() => setMenuOpen(false)}>
          <div className={styles.menuPanel} onClick={e => e.stopPropagation()}>
            <div className={styles.menuHeader}>
              <h3>{cfg.branding?.companyName || space?.title || 'Menu'}</h3>
              <button className={styles.closeBtn} onClick={() => setMenuOpen(false)}>✕</button>
            </div>
            <div className={styles.menuContent}>
              {/* Categories */}
              {categories.length > 0 && (
                <div className={styles.categories}>
                  {categories.map((cat: any) => (
                    <button key={cat.id} className={styles.catChip} style={{ '--cat-color': cat.color } as React.CSSProperties}>
                      {cat.name}
                    </button>
                  ))}
                </div>
              )}
              {/* Tags */}
              {tags.length > 0 && (
                <div className={styles.tagsGrid}>
                  {tags.map((tag: any) => (
                    <button key={tag.id} className={styles.tagBtn} data-tag-id={tag.id}>
                      <span className={styles.tagDot} style={{ background: categories.find((c: any) => c.id === tag.category_id)?.color || cfg.colors?.primary || '#3B82F6' }} />
                      {tag.title}
                    </button>
                  ))}
                </div>
              )}
              {tags.length === 0 && (
                <p className={styles.emptyHint}>No tags yet. Add tags in the admin panel.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default function ViewerApp() {
  const { tenantSlug, spaceId, skinId } = useParams();
  const fiveRef = useRef<any>(null);
  const [loading, setLoading] = useState(true);
  const [spaceData, setSpaceData] = useState<any>(null);
  const [error, setError] = useState('');
  const [workLoaded, setWorkLoaded] = useState(false);

  useEffect(() => {
    if (!tenantSlug || !spaceId) return;
    const url = `/api/tenant/${tenantSlug}/spaces/${spaceId}${skinId ? `?skinId=${skinId}` : ''}`;
    fetch(url)
      .then(r => r.json())
      .then(data => {
        if (data.success) setSpaceData(data.data);
        else setError(data.error || 'Failed to load space');
      })
      .catch(() => setError('Network error'))
      .finally(() => setLoading(false));
  }, [tenantSlug, spaceId, skinId]);

  // Load Five.js work after space data is ready
  useEffect(() => {
    if (!spaceData?.space?.realsee_space_id || !fiveRef.current) return;
    const code = spaceData.space.realsee_space_id;
    fetch(`https://data.realsee.com/three/works/${code}/work.json`)
      .then(r => {
        if (!r.ok) throw new Error('Work not found');
        return r.json();
      })
      .then(work => {
        if (fiveRef.current) {
          fiveRef.current.loadWork(work).then(() => setWorkLoaded(true)).catch(() => {});
        }
      })
      .catch(() => {});
  }, [spaceData]);

  if (loading) return (
    <div className={styles.center}>
      <div className={styles.spinner} />
      <p>Loading space...</p>
    </div>
  );

  if (error) return (
    <div className={styles.center}>
      <div className={styles.errorCard}>
        <p className={styles.errorText}>{error}</p>
      </div>
    </div>
  );

  if (!spaceData) return null;

  return (
    <FiveProvider ref={fiveRef}>
      <FiveCanvas width={window.innerWidth} height={window.innerHeight} />
      {workLoaded && <ViewerContent data={spaceData} />}
      {!workLoaded && (
        <div className={styles.center}>
          <div className={styles.spinner} />
          <p>Loading 3D model...</p>
        </div>
      )}
    </FiveProvider>
  );
}

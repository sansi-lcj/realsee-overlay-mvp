import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { spacesApi, skinsApi } from '../../lib/api';
import type { Space, Skin } from '../../types';
import styles from './SpaceEditor.module.css';

export default function AdminSpaceEditor() {
  const { spaceId } = useParams<{ spaceId: string }>();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [space, setSpace] = useState<Space | null>(null);
  const [skins, setSkins] = useState<Skin[]>([]);
  const [activeTab, setActiveTab] = useState<'overview' | 'skin' | 'tags' | 'menu' | 'popup' | 'minimap' | 'multilingual'>('overview');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!spaceId) return;
    loadData();
  }, [spaceId]);

  const loadData = async () => {
    if (!spaceId) return;
    try {
      const [spaceRes, skinsRes] = await Promise.all([
        spacesApi.get(spaceId),
        skinsApi.list(spaceId),
      ]);
      if (spaceRes.success) setSpace(spaceRes.data);
      if (skinsRes.success) setSkins(skinsRes.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSync = async () => {
    if (!spaceId) return;
    try {
      await spacesApi.syncFromRealsee(spaceId);
      alert('Synced successfully!');
      loadData();
    } catch {
      alert('Sync failed');
    }
  };

  if (loading) return <div className={styles.loading}>{t('common.loading')}</div>;
  if (!space) return <div className={styles.error}>{t('common.error')}</div>;

  const activeSkin = skins.find((s) => s.is_active) || skins[0];

  return (
    <div className={styles.layout}>
      {/* Sidebar */}
      <aside className={styles.sidebar}>
        <div className={styles.sidebarHeader}>
          <Link to="/admin" className={styles.backLink}>← {t('admin.spaces')}</Link>
          <h2 className={styles.spaceTitle}>{space.title}</h2>
          <p className={styles.spaceId}>ID: {space.realsee_space_id}</p>
        </div>

        <nav className={styles.nav}>
          {[
            { key: 'overview', label: t('common.overview'), icon: '📋' },
            { key: 'skin', label: t('admin.skins'), icon: '🎨' },
            { key: 'tags', label: t('tags.title'), icon: '🏷️' },
            { key: 'menu', label: t('menu.title'), icon: '☰' },
            { key: 'popup', label: t('popup.title'), icon: '📫' },
            { key: 'minimap', label: t('minimap.title'), icon: '🗺️' },
            { key: 'multilingual', label: t('multilingual.title'), icon: '🌐' },
          ].map((item) => (
            <button
              key={item.key}
              className={`${styles.navItem} ${activeTab === item.key ? styles.active : ''}`}
              onClick={() => setActiveTab(item.key as any)}
            >
              <span>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className={styles.sidebarFooter}>
          <a
            href={`/view/${space.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.previewBtn}
          >
            👁 {t('admin.preview')}
          </a>
          <button onClick={handleSync} className={styles.syncBtn}>
            🔄 {t('admin.syncSpace')}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className={styles.main}>
        {activeTab === 'overview' && (
          <div className={styles.section}>
            <h1>{t('common.overview')}</h1>
            <div className={styles.card}>
              <div className={styles.field}>
                <label>{t('admin.spaceTitle')}</label>
                <input defaultValue={space.title} className={styles.input} />
              </div>
              <div className={styles.field}>
                <label>{t('admin.spaceDescription')}</label>
                <textarea defaultValue={space.description || ''} className={styles.textarea} rows={3} />
              </div>
              <div className={styles.field}>
                <label>{t('admin.realseeSpaceId')}</label>
                <input value={space.realsee_space_id} className={styles.input} disabled />
              </div>
              <button className={styles.saveBtn}>{t('common.save')}</button>
            </div>
          </div>
        )}

        {activeTab === 'skin' && activeSkin && (
          <div className={styles.section}>
            <div className={styles.sectionHeader}>
              <h1>{t('admin.skins')}</h1>
              <button className={styles.createBtn}>+ {t('admin.createSkin')}</button>
            </div>
            <SkinEditorPanel skin={activeSkin} spaceId={spaceId!} />
          </div>
        )}

        {activeTab === 'tags' && activeSkin && (
          <div className={styles.section}>
            <TagsPanel skinId={activeSkin.id} />
          </div>
        )}

        {activeTab === 'menu' && activeSkin && (
          <div className={styles.section}>
            <MenuEditorPanel skinId={activeSkin.id} />
          </div>
        )}

        {activeTab === 'popup' && activeSkin && (
          <div className={styles.section}>
            <EntryPopupPanel skinId={activeSkin.id} />
          </div>
        )}

        {activeTab === 'minimap' && (
          <div className={styles.section}>
            <h1>{t('minimap.title')}</h1>
            <p className={styles.hint}>Minimap is auto-enabled when floorplan data is available from Realsee.</p>
          </div>
        )}

        {activeTab === 'multilingual' && activeSkin && (
          <div className={styles.section}>
            <MultilingualPanel skinId={activeSkin.id} />
          </div>
        )}
      </main>
    </div>
  );
}

// Placeholder panels - will be expanded
function SkinEditorPanel({ skin, spaceId }: { skin: Skin; spaceId: string }) {
  const { t } = useTranslation();
  const [config, setConfig] = useState(skin.config || {});

  return (
    <div className={styles.card}>
      <h2>{t('skin.branding')}</h2>
      <div className={styles.colorGrid}>
        <div className={styles.field}>
          <label>{t('skin.primaryColor')}</label>
          <input
            type="color"
            value={config.colors?.primary || '#3B82F6'}
            onChange={(e) => setConfig((c: any) => ({ ...c, colors: { ...c.colors, primary: e.target.value } }))}
            className={styles.colorInput}
          />
        </div>
        <div className={styles.field}>
          <label>{t('skin.secondaryColor')}</label>
          <input
            type="color"
            value={config.colors?.secondary || '#6366F1'}
            onChange={(e) => setConfig((c: any) => ({ ...c, colors: { ...c.colors, secondary: e.target.value } }))}
            className={styles.colorInput}
          />
        </div>
      </div>

      <h2 style={{ marginTop: 24 }}>{t('skin.logo')}</h2>
      <div className={styles.field}>
        <label>{t('skin.logoUrl')}</label>
        <input
          type="url"
          value={config.logo?.url || ''}
          onChange={(e) => setConfig((c: any) => ({ ...c, logo: { ...c.logo, url: e.target.value } }))}
          className={styles.input}
          placeholder="https://..."
        />
      </div>

      <button className={styles.saveBtn}>{t('common.save')}</button>
    </div>
  );
}

function TagsPanel({ skinId }: { skinId: string }) {
  const { t } = useTranslation();
  const [tags, setTags] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    import('../../lib/api').then(({ tagsApi }) => {
      tagsApi.list(skinId).then((res) => {
        if (res.success) setTags(res.data || []);
      }).finally(() => setLoading(false));
    });
  }, [skinId]);

  if (loading) return <div>{t('common.loading')}</div>;

  return (
    <div>
      <div className={styles.sectionHeader}>
        <h1>{t('tags.title')}</h1>
        <div className={styles.actions}>
          <button className={styles.createBtn}>+ {t('tags.create')}</button>
          <button className={styles.secondaryBtn}>{t('tags.import')}</button>
          <button className={styles.secondaryBtn}>{t('tags.export')}</button>
        </div>
      </div>
      {tags.length === 0 ? (
        <div className={styles.empty}>{t('tags.noTags')}</div>
      ) : (
        <div className={styles.tagsList}>
          {tags.map((tag) => (
            <div key={tag.id} className={styles.tagRow}>
              <span className={`${styles.tagType} ${styles[tag.type]}`}>{tag.type}</span>
              <span className={styles.tagTitle}>{tag.title}</span>
              <span className={styles.tagContent}>{tag.content.substring(0, 50)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function MenuEditorPanel({ skinId }: { skinId: string }) {
  const { t } = useTranslation();
  return (
    <div>
      <div className={styles.sectionHeader}>
        <h1>{t('menu.title')}</h1>
        <button className={styles.createBtn}>+ {t('menu.addItem')}</button>
      </div>
      <p className={styles.hint}>Menu editor - drag and drop to reorder items.</p>
    </div>
  );
}

function EntryPopupPanel({ skinId }: { skinId: string }) {
  const { t } = useTranslation();
  return (
    <div>
      <h1>{t('popup.title')}</h1>
      <p className={styles.hint}>Entry popup configuration.</p>
    </div>
  );
}

function MultilingualPanel({ skinId }: { skinId: string }) {
  const { t } = useTranslation();
  return (
    <div>
      <h1>{t('multilingual.title')}</h1>
      <p className={styles.hint}>Multilingual text configuration.</p>
    </div>
  );
}

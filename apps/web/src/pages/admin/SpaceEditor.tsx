import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import styles from './SpaceEditor.module.css';

const api = (path: string, opts: RequestInit = {}) =>
  fetch(path, {
    ...opts,
    headers: { 'Content-Type': 'application/json', 'X-Tenant-Token': localStorage.getItem('tenant_token') || '' },
  }).then(r => r.json());

export default function SpaceEditor() {
  const { spaceId } = useParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'overview' | 'tags' | 'menu' | 'skin' | 'popup'>('overview');
  const [space, setSpace] = useState<any>(null);
  const [skins, setSkins] = useState<any[]>([]);
  const [tags, setTags] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [menu, setMenu] = useState<any[]>([]);
  const [activeSkin, setActiveSkin] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [tabSaving, setTabSaving] = useState('');

  // Skin form
  const [skinForm, setSkinForm] = useState({ name: '', colors: { primary: '#3B82F6', secondary: '#6366F1', accent: '#8B5CF6', background: '#0F172A', text: '#F8FAFC', menuBg: '#1E293B', menuText: '#F8FAFC' }, branding: { companyName: '', companyUrl: '', showPoweredBy: true }, logo: { url: '', width: 120 } });
  // Tag form
  const [tagForm, setTagForm] = useState({ title: '', content: '', type: 'info', category_id: '' });
  const [showTagForm, setShowTagForm] = useState(false);
  // Menu form
  const [menuItems, setMenuItems] = useState<any[]>([]);

  useEffect(() => {
    if (!spaceId) return;
    Promise.all([
      api(`/api/spaces/${spaceId}`),
      api(`/api/skins/${spaceId}`).catch(() => ({ success: false })),
    ]).then(([spaceRes, skinsRes]) => {
      if (spaceRes.success) setSpace(spaceRes.data);
      const skinList = skinsRes.success ? (Array.isArray(skinsRes.data) ? skinsRes.data : [skinsRes.data]).filter(Boolean) : [];
      setSkins(skinList);
      if (skinList.length > 0) {
        setActiveSkin(skinList[0]);
        setSkinForm(prev => ({ ...prev, ...(skinList[0].config || {}) }));
      }
    }).finally(() => setLoading(false));
  }, [spaceId]);

  useEffect(() => {
    if (!activeSkin?.id) return;
    Promise.all([
      api(`/api/tags/${activeSkin.id}`),
      api(`/api/menu/${activeSkin.id}`),
    ]).then(([tagsRes, menuRes]) => {
      if (tagsRes.success) setTags(tagsRes.data || []);
      if (menuRes.success) setMenuItems(menuRes.data || []);
    });
  }, [activeSkin?.id]);

  const handleSaveSpace = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api(`/api/spaces/${spaceId}`, { method: 'PUT', body: JSON.stringify(space) });
    } finally { setSaving(false); }
  };

  const handleSaveSkin = async () => {
    if (!activeSkin) return;
    setTabSaving('skin');
    try {
      await api(`/api/skins/${activeSkin.id}`, {
        method: 'PUT',
        body: JSON.stringify({ ...activeSkin, config: skinForm }),
      });
    } finally { setTabSaving(''); }
  };

  const handleCreateTag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSkin) return;
    setTabSaving('tags');
    try {
      const res = await api(`/api/tags/${activeSkin.id}`, {
        method: 'POST',
        body: JSON.stringify({ ...tagForm, position_data: {} }),
      });
      if (res.success) setTags(prev => [...prev, res.data]);
      setTagForm({ title: '', content: '', type: 'info', category_id: '' });
      setShowTagForm(false);
    } finally { setTabSaving(''); }
  };

  const handleDeleteTag = async (tagId: string) => {
    if (!activeSkin) return;
    await api(`/api/tags/${activeSkin.id}/${tagId}`, { method: 'DELETE' });
    setTags(prev => prev.filter(t => t.id !== tagId));
  };

  const handleSaveMenu = async () => {
    if (!activeSkin) return;
    setTabSaving('menu');
    try {
      await api(`/api/menu/${activeSkin.id}`, {
        method: 'PUT',
        body: JSON.stringify({ items: menuItems }),
      });
    } finally { setTabSaving(''); }
  };

  if (loading) return <div className={styles.loading}>Loading...</div>;
  if (!space) return <div className={styles.error}>Space not found</div>;

  return (
    <div className={styles.layout}>
      {/* Sidebar */}
      <aside className={styles.sidebar}>
        <div className={styles.sidebarHeader}>
          <Link to="/admin" className={styles.backLink}>← Spaces</Link>
          <h2 className={styles.spaceName}>{space.title}</h2>
          <p className={styles.spaceId}>ID: {space.realsee_space_id}</p>
        </div>
        <nav className={styles.nav}>
          {['overview', 'tags', 'menu', 'skin', 'popup'].map(t => (
            <button key={t} className={`${styles.navItem} ${tab === t ? styles.active : ''}`} onClick={() => setTab(t as any)}>
              {{ overview: '📋 Overview', tags: '🏷️ Tags', menu: '☰ Menu', skin: '🎨 Skin', popup: '📫 Popup' }[t]}
            </button>
          ))}
        </nav>
        <div className={styles.sidebarFooter}>
          <a href={`/view/demo/${space.id}`} target="_blank" className={styles.previewBtn}>👁 Preview</a>
        </div>
      </aside>

      {/* Main */}
      <main className={styles.main}>
        {/* Overview */}
        {tab === 'overview' && (
          <div className={styles.section}>
            <h1>Space Overview</h1>
            <form onSubmit={handleSaveSpace} className={styles.card}>
              <div className={styles.field}>
                <label>Title</label>
                <input value={space.title || ''} onChange={e => setSpace({ ...space, title: e.target.value })} className={styles.input} />
              </div>
              <div className={styles.field}>
                <label>Description</label>
                <textarea value={space.description || ''} onChange={e => setSpace({ ...space, description: e.target.value })} className={styles.input} rows={3} />
              </div>
              <div className={styles.field}>
                <label>Realsee Space ID</label>
                <input value={space.realsee_space_id || ''} className={styles.input} disabled />
              </div>
              <div className={styles.field}>
                <label>Cover Image URL</label>
                <input value={space.cover_image_url || ''} onChange={e => setSpace({ ...space, cover_image_url: e.target.value })} className={styles.input} placeholder="https://..." />
              </div>
              <button type="submit" className={styles.saveBtn} disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button>
            </form>
          </div>
        )}

        {/* Tags */}
        {tab === 'tags' && (
          <div className={styles.section}>
            <div className={styles.sectionHeader}>
              <h1>Tags ({tags.length})</h1>
              <button className={styles.primaryBtn} onClick={() => setShowTagForm(true)}>+ Add Tag</button>
            </div>
            {showTagForm && (
              <form onSubmit={handleCreateTag} className={styles.card} style={{ marginBottom: 16 }}>
                <div className={styles.field}>
                  <label>Title</label>
                  <input value={tagForm.title} onChange={e => setTagForm(p => ({ ...p, title: e.target.value }))} className={styles.input} required />
                </div>
                <div className={styles.field}>
                  <label>Content</label>
                  <textarea value={tagForm.content} onChange={e => setTagForm(p => ({ ...p, content: e.target.value }))} className={styles.input} rows={3} />
                </div>
                <div className={styles.field}>
                  <label>Type</label>
                  <select value={tagForm.type} onChange={e => setTagForm(p => ({ ...p, type: e.target.value }))} className={styles.input}>
                    <option value="info">Info</option>
                    <option value="popup">Popup</option>
                    <option value="video">Video</option>
                    <option value="audio">Audio</option>
                    <option value="link">Link</option>
                    <option value="html">HTML</option>
                  </select>
                </div>
                <div className={styles.formActions}>
                  <button type="button" className={styles.cancelBtn} onClick={() => setShowTagForm(false)}>Cancel</button>
                  <button type="submit" className={styles.saveBtn} disabled={!!tabSaving}>Create Tag</button>
                </div>
              </form>
            )}
            <div className={styles.list}>
              {tags.map(tag => (
                <div key={tag.id} className={styles.listItem}>
                  <span className={`${styles.tagType} ${styles[tag.type]}`}>{tag.type}</span>
                  <span className={styles.tagTitle}>{tag.title}</span>
                  <span className={styles.tagContent}>{tag.content?.substring(0, 50)}</span>
                  <button className={styles.deleteBtn} onClick={() => handleDeleteTag(tag.id)}>🗑</button>
                </div>
              ))}
              {tags.length === 0 && <div className={styles.empty}>No tags yet. Add your first tag above.</div>}
            </div>
          </div>
        )}

        {/* Menu */}
        {tab === 'menu' && (
          <div className={styles.section}>
            <div className={styles.sectionHeader}>
              <h1>Menu</h1>
              <button className={styles.saveBtn} onClick={handleSaveMenu} disabled={!!tabSaving}>
                {tabSaving === 'menu' ? 'Saving...' : 'Save Menu'}
              </button>
            </div>
            <div className={styles.card}>
              <p className={styles.hint}>Menu items control the navigation panel shown to visitors.</p>
              <div className={styles.list}>
                {menuItems.map((item, i) => (
                  <div key={item.id || i} className={styles.listItem}>
                    <span className={styles.tagType}>{item.type}</span>
                    <span>{item.label}</span>
                    <button className={styles.deleteBtn} onClick={() => setMenuItems(prev => prev.filter((_, idx) => idx !== i))}>✕</button>
                  </div>
                ))}
              </div>
              <div className={styles.addMenuRow}>
                <input
                  placeholder="Menu label"
                  className={styles.input}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && e.currentTarget.value) {
                      setMenuItems(prev => [...prev, { id: `new-${Date.now()}`, type: 'link', label: e.currentTarget.value, url: '#', sort_order: prev.length }]);
                      e.currentTarget.value = '';
                    }
                  }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Skin */}
        {tab === 'skin' && (
          <div className={styles.section}>
            <div className={styles.sectionHeader}>
              <h1>Skin & Branding</h1>
              <button className={styles.saveBtn} onClick={handleSaveSkin} disabled={!!tabSaving}>
                {tabSaving === 'skin' ? 'Saving...' : 'Save Skin'}
              </button>
            </div>
            <div className={styles.card}>
              <h3>Colors</h3>
              <div className={styles.colorGrid}>
                {Object.entries(skinForm.colors).map(([key, val]) => (
                  <div key={key} className={styles.field}>
                    <label>{key}</label>
                    <div className={styles.colorInput}>
                      <input type="color" value={val} onChange={e => setSkinForm(f => ({ ...f, colors: { ...f.colors, [key]: e.target.value } }))} />
                      <span>{val}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className={styles.card} style={{ marginTop: 16 }}>
              <h3>Branding</h3>
              <div className={styles.field}>
                <label>Company Name</label>
                <input value={skinForm.branding.companyName} onChange={e => setSkinForm(f => ({ ...f, branding: { ...f.branding, companyName: e.target.value } }))} className={styles.input} />
              </div>
              <div className={styles.field}>
                <label>Logo URL</label>
                <input value={skinForm.logo.url} onChange={e => setSkinForm(f => ({ ...f, logo: { ...f.logo, url: e.target.value } }))} className={styles.input} placeholder="https://..." />
              </div>
              <div className={styles.field}>
                <label>Logo Width</label>
                <input type="number" value={skinForm.logo.width} onChange={e => setSkinForm(f => ({ ...f, logo: { ...f.logo, width: parseInt(e.target.value) } }))} className={styles.input} />
              </div>
            </div>
          </div>
        )}

        {/* Popup */}
        {tab === 'popup' && (
          <div className={styles.section}>
            <h1>Entry Popup</h1>
            <div className={styles.card}>
              <p className={styles.hint}>Configure a welcome popup that appears when visitors first enter the space.</p>
              <div className={styles.field}>
                <label>Popup Title</label>
                <input className={styles.input} placeholder="Welcome!" />
              </div>
              <div className={styles.field}>
                <label>Content</label>
                <textarea className={styles.input} rows={3} placeholder="Enter your message..." />
              </div>
              <div className={styles.field}>
                <label>Media URL (image/video)</label>
                <input className={styles.input} placeholder="https://..." />
              </div>
              <div className={styles.field}>
                <label>CTA Button Text</label>
                <input className={styles.input} placeholder="Learn More" />
              </div>
              <div className={styles.field}>
                <label>CTA URL</label>
                <input className={styles.input} placeholder="https://..." />
              </div>
              <button className={styles.saveBtn}>Save Popup</button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

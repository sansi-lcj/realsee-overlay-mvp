import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { MenuItem, Tag, TagCategory, SkinConfig } from '../../types';
import styles from './MenuPanel.module.css';

interface Props {
  menu: MenuItem[];
  categories: TagCategory[];
  tags: Tag[];
  skinConfig: SkinConfig;
  onClose: () => void;
  onAction: (item: { id: string; type: string; label: string }) => void;
}

export default function MenuPanel({ menu, categories, tags, skinConfig, onClose, onAction }: Props) {
  const { t, i18n } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const bgColor = skinConfig.colors?.menuBg || 'var(--color-bg-secondary)';
  const textColor = skinConfig.colors?.menuText || 'var(--color-text)';
  const accentColor = skinConfig.colors?.primary || 'var(--color-primary)';

  const filteredTags = tags.filter((tag) => {
    const matchesSearch = tag.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = activeCategory ? tag.category_id === activeCategory : true;
    return matchesSearch && matchesCategory && tag.visible;
  });

  const rootItems = menu.filter((item) => !item.parent_id).sort((a, b) => a.sort_order - b.sort_order);

  const getItemIcon = (type: MenuItem['type']) => {
    switch (type) {
      case 'link': return '🔗';
      case 'tag': return '🏷️';
      case 'category': return '📁';
      case 'search': return '🔍';
      case 'media': return '🖼️';
      case 'external': return '🌐';
      default: return '•';
    }
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div
        className={styles.panel}
        style={{ background: bgColor, color: textColor }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className={styles.header}>
          <h2 className={styles.title} style={{ color: textColor }}>
            {skinConfig.branding?.companyName || 'Menu'}
          </h2>
          <button className={styles.closeBtn} onClick={onClose}>✕</button>
        </div>

        {/* Search */}
        <div className={styles.searchWrapper}>
          <input
            type="text"
            placeholder={t('common.search')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={styles.searchInput}
            style={{ background: 'rgba(255,255,255,0.1)', color: textColor, borderColor: 'rgba(255,255,255,0.2)' }}
          />
        </div>

        {/* Categories */}
        {categories.length > 0 && (
          <div className={styles.categories}>
            <button
              className={`${styles.catBtn} ${!activeCategory ? styles.active : ''}`}
              onClick={() => setActiveCategory(null)}
              style={{ '--accent': accentColor } as React.CSSProperties}
            >
              {t('common.all') || 'All'}
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                className={`${styles.catBtn} ${activeCategory === cat.id ? styles.active : ''}`}
                onClick={() => setActiveCategory(cat.id)}
                style={{ '--accent': accentColor, '--cat-color': cat.color } as React.CSSProperties}
              >
                {cat.name}
              </button>
            ))}
          </div>
        )}

        {/* Menu Items */}
        <nav className={styles.menu}>
          {rootItems.map((item) => (
            <button
              key={item.id}
              className={styles.menuItem}
              onClick={() => onAction(item)}
            >
              <span className={styles.menuIcon}>{getItemIcon(item.type)}</span>
              <span className={styles.menuLabel}>{item.label}</span>
            </button>
          ))}
        </nav>

        {/* Tags Grid */}
        {filteredTags.length > 0 && (
          <div className={styles.tagsSection}>
            <h3 className={styles.sectionTitle}>{t('viewer.tags')}</h3>
            <div className={styles.tagsGrid}>
              {filteredTags.map((tag) => (
                <button
                  key={tag.id}
                  className={styles.tagChip}
                  onClick={() => onAction({ id: tag.id, type: 'tag', label: tag.title })}
                  style={{ '--tag-color': categories.find((c) => c.id === tag.category_id)?.color || accentColor } as React.CSSProperties}
                >
                  {tag.title}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className={styles.footer}>
          <select
            value={i18n.language}
            onChange={(e) => i18n.changeLanguage(e.target.value)}
            className={styles.langSelect}
            style={{ background: 'rgba(255,255,255,0.1)', color: textColor }}
          >
            <option value="en">English</option>
            <option value="zh">中文</option>
            <option value="ja">日本語</option>
            <option value="ko">한국어</option>
            <option value="es">Español</option>
            <option value="de">Deutsch</option>
            <option value="fr">Français</option>
          </select>
        </div>
      </div>
    </div>
  );
}

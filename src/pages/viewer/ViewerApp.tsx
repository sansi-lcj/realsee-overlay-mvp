import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  createFiveProvider,
  useFiveState,
  useFiveAction,
  useFiveCurrentState,
} from '@realsee/five/react';
import type { Five } from '@realsee/five';
import { viewerApi } from '../../lib/api';
import type { Space, Skin, Tag, TagCategory, MenuItem, EntryPopup, RealseeWork } from '../../types';
import MenuPanel from '../../components/menu/MenuPanel';
import TagPopup from '../../components/tags/TagPopup';
import Minimap from '../../components/minimap/Minimap';
import styles from './ViewerApp.module.css';

// Create Five provider with initial work
const FiveProvider = createFiveProvider({
  plugins: [],
});

export default function ViewerApp() {
  const { spaceId, skinId } = useParams<{ spaceId: string; skinId?: string }>();
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [passwordRequired, setPasswordRequired] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [spaceData, setSpaceData] = useState<{
    space: Space;
    skin: Skin;
    tags: Tag[];
    categories: TagCategory[];
    menu: MenuItem[];
    popup: EntryPopup | null;
  } | null>(null);
  const [workData, setWorkData] = useState<RealseeWork | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeTag, setActiveTag] = useState<Tag | null>(null);
  const [popupDismissed, setPopupDismissed] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const fiveRef = useRef<Five | null>(null);

  // Load space data
  const loadSpace = useCallback(async (pw?: string) => {
    setLoading(true);
    setError('');
    try {
      const res = await viewerApi.getPublicSpace(spaceId!, skinId, pw);
      if (res.success && res.data) {
        setSpaceData({
          space: res.data.space,
          skin: res.data.skin,
          tags: res.data.tags,
          categories: res.data.categories,
          menu: res.data.menu,
          popup: res.data.popup,
        });

        // Load Work data from Realsee
        if (res.data.space.realsee_space_id) {
          try {
            const workRes = await fetch(
              `https://data.realsee.com/three/works/${res.data.space.realsee_space_id}/work.json`
            );
            if (workRes.ok) {
              const work = await workRes.json();
              setWorkData(work);
            }
          } catch {
            // Work data load failed, Five.js will use workCode instead
          }
        }
      } else {
        setError(res.error || 'Failed to load space');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load space');
    } finally {
      setLoading(false);
    }
  }, [spaceId, skinId]);

  useEffect(() => {
    loadSpace();
  }, [loadSpace]);

  // Check if popup was shown
  useEffect(() => {
    if (spaceData?.popup) {
      const dismissed = sessionStorage.getItem(`popup_shown_${spaceId}`);
      if (dismissed) setPopupDismissed(true);
    }
  }, [spaceData, spaceId]);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await loadSpace(passwordInput);
    if (!error) {
      setPasswordRequired(false);
    }
  };

  const handleDismissPopup = () => {
    setPopupDismissed(true);
    sessionStorage.setItem(`popup_shown_${spaceId}`, '1');
  };

  const handleTagClick = (tag: Tag) => {
    setActiveTag(tag);
    // Navigate to tag position if we have position data and Five instance
    if (tag.position_data && fiveRef.current) {
      const { panoramaIndex, x, y, z } = tag.position_data;
      try {
        fiveRef.current.moveToPanoIndex(panoramaIndex, { target: { x, y, z } });
      } catch {
        // Navigation failed silently
      }
    }
  };

  const handleMenuAction = (item: MenuItem) => {
    setMenuOpen(false);
    if (item.type === 'tag' && item.tag_id) {
      const tag = spaceData?.tags.find((t) => t.id === item.tag_id);
      if (tag) handleTagClick(tag);
    }
  };

  if (loading) {
    return (
      <div className={styles.centerState}>
        <div className={styles.spinner} />
        <p>{t('viewer.loading')}</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.centerState}>
        <p className={styles.errorText}>{error}</p>
      </div>
    );
  }

  if (passwordRequired) {
    return (
      <div className={styles.centerState}>
        <div className={styles.passwordCard}>
          <h2>{t('viewer.enterPassword')}</h2>
          <form onSubmit={handlePasswordSubmit}>
            <input
              type="password"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder={t('viewer.passwordPlaceholder')}
              className={styles.passwordInput}
              autoFocus
            />
            <button type="submit" className={styles.submitBtn}>
              {t('viewer.submit')}
            </button>
          </form>
          {error && <p className={styles.errorText}>{t('viewer.invalidPassword')}</p>}
        </div>
      </div>
    );
  }

  if (!spaceData) return null;

  const { skin } = spaceData;
  const skinConfig = skin.config || {};

  // Custom CSS variables from skin config
  const cssVars = {
    '--viewer-primary': skinConfig.colors?.primary || '#3B82F6',
    '--viewer-secondary': skinConfig.colors?.secondary || '#6366F1',
    '--viewer-accent': skinConfig.colors?.accent || '#8B5CF6',
    '--viewer-bg': skinConfig.colors?.background || '#0F172A',
    '--viewer-text': skinConfig.colors?.text || '#F8FAFC',
    '--viewer-menu-bg': skinConfig.colors?.menuBg || '#1E293B',
    '--viewer-menu-text': skinConfig.colors?.menuText || '#F8FAFC',
  } as React.CSSProperties;

  return (
    <FiveProvider
      ref={(five) => {
        if (five) fiveRef.current = five;
      }}
      initialWork={workData}
    >
      <ViewerContent
        spaceData={spaceData}
        skinConfig={skinConfig}
        cssVars={cssVars}
        menuOpen={menuOpen}
        setMenuOpen={setMenuOpen}
        activeTag={activeTag}
        setActiveTag={setActiveTag}
        popupDismissed={popupDismissed}
        onDismissPopup={handleDismissPopup}
        isMuted={isMuted}
        setIsMuted={setIsMuted}
        onTagClick={handleTagClick}
        onMenuAction={handleMenuAction}
        onCloseMenu={() => setMenuOpen(false)}
        spaceId={spaceId!}
      />
    </FiveProvider>
  );
}

// Inner component that uses Five hooks
function ViewerContent({
  spaceData,
  skinConfig,
  cssVars,
  menuOpen,
  setMenuOpen,
  activeTag,
  setActiveTag,
  popupDismissed,
  onDismissPopup,
  isMuted,
  setIsMuted,
  onTagClick,
  onMenuAction,
  onCloseMenu,
  spaceId,
}: {
  spaceData: any;
  skinConfig: any;
  cssVars: React.CSSProperties;
  menuOpen: boolean;
  setMenuOpen: (open: boolean) => void;
  activeTag: Tag | null;
  setActiveTag: (tag: Tag | null) => void;
  popupDismissed: boolean;
  onDismissPopup: () => void;
  isMuted: boolean;
  setIsMuted: (m: boolean) => void;
  onTagClick: (tag: Tag) => void;
  onMenuAction: (item: MenuItem) => void;
  onCloseMenu: () => void;
  spaceId: string;
}) {
  const { t } = useTranslation();
  const fiveState = useFiveState();
  const fiveAction = useFiveAction();

  const { popup } = spaceData;

  return (
    <div className={styles.viewer} style={cssVars}>
      {/* Entry Popup */}
      {popup && !popupDismissed && (
        <div className={styles.entryPopup}>
          <div className={styles.popupBackdrop} onClick={onDismissPopup} />
          <div className={styles.popupContent}>
            {popup.media_url && popup.media_type === 'image' && (
              <img src={popup.media_url} alt="" className={styles.popupImage} />
            )}
            {popup.title && <h2 className={styles.popupTitle}>{popup.title}</h2>}
            {popup.content && <p className={styles.popupText}>{popup.content}</p>}
            {popup.cta_text && popup.cta_url && (
              <a href={popup.cta_url} target={popup.cta_target} className={styles.popupCta}>
                {popup.cta_text}
              </a>
            )}
            <button className={styles.popupClose} onClick={onDismissPopup}>
              {t('viewer.close')}
            </button>
          </div>
        </div>
      )}

      {/* Five.js Canvas - rendered by FiveProvider */}
      {/* Use workCode as fallback when initialWork is not available */}
      {spaceData.space.realsee_space_id && !spaceData._workLoaded && (
        <div
          data-work-code={spaceData.space.realsee_space_id}
          className={styles.fiveCanvas}
          style={{ position: 'absolute', inset: 0, zIndex: 1 }}
        />
      )}

      {/* Top Bar */}
      <header className={styles.topBar}>
        {skinConfig.logo?.url && (
          <img
            src={skinConfig.logo.url}
            alt="logo"
            className={styles.logo}
            style={{ width: skinConfig.logo.width || 120 }}
          />
        )}
        <div className={styles.topBarActions}>
          <button
            className={styles.iconBtn}
            onClick={() => setMenuOpen(true)}
            title={t('viewer.menu')}
          >
            ☰
          </button>
          <button
            className={styles.iconBtn}
            onClick={() => setIsMuted(!isMuted)}
            title={isMuted ? t('viewer.unmute') : t('viewer.mute')}
          >
            {isMuted ? '🔇' : '🔊'}
          </button>
        </div>
      </header>

      {/* Menu Panel */}
      {menuOpen && (
        <MenuPanel
          menu={spaceData.menu}
          categories={spaceData.categories}
          tags={spaceData.tags}
          skinConfig={skinConfig}
          onClose={onCloseMenu}
          onAction={onMenuAction}
        />
      )}

      {/* Active Tag Popup */}
      {activeTag && <TagPopup tag={activeTag} onClose={() => setActiveTag(null)} />}

      {/* Minimap */}
      <Minimap
        workData={null}
        skinConfig={skinConfig}
        onPositionChange={(panoIndex) => {
          try {
            fiveAction.moveToPanoIndex(panoIndex);
          } catch {
            // Navigation failed silently
          }
        }}
      />

      {/* Bottom Info Bar */}
      <div className={styles.bottomBar}>
        <span className={styles.spaceTitle}>{spaceData.space.title}</span>
        {skinConfig.branding?.companyName && (
          <span className={styles.branding}>
            {skinConfig.branding.showPowerdBy !== false && 'Powered by '}
            {skinConfig.branding.companyName}
          </span>
        )}
      </div>
    </div>
  );
}

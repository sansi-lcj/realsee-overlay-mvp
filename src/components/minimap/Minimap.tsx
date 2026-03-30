import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { RealseeWork, SkinConfig } from '../../types';
import styles from './Minimap.module.css';

interface Props {
  workData: RealseeWork | null;
  skinConfig: SkinConfig;
  onPositionChange: (panoIndex: number) => void;
}

export default function Minimap({ workData, skinConfig, onPositionChange }: Props) {
  const { t } = useTranslation();
  const [collapsed, setCollapsed] = useState(false);

  if (!workData?.floorplanServerData) return null;

  const { floorplanServerData, data } = workData;
  const { image, scale, origin, width, height } = floorplanServerData;

  const currentPanoIndex = 0; // Would come from Five.js state

  return (
    <div className={`${styles.minimap} ${collapsed ? styles.collapsed : ''}`}>
      <button
        className={styles.toggleBtn}
        onClick={() => setCollapsed(!collapsed)}
        title={collapsed ? 'Expand' : 'Collapse'}
      >
        {collapsed ? '⊡' : '✕'}
      </button>

      {!collapsed && (
        <>
          <div className={styles.header}>
            <span className={styles.title}>{t('minimap.title')}</span>
          </div>

          <div className={styles.mapContainer}>
            <img
              src={image}
              alt="Floorplan"
              className={styles.floorplan}
              style={{ width: '100%', height: 'auto' }}
            />

            {/* Current position indicator */}
            <div
              className={styles.positionDot}
              style={{
                left: `${50}%`,
                top: `${50}%`,
              }}
            />

            {/* Scan point indicators */}
            {data?.panoramas?.map((pano, idx) => {
              // Convert world coordinates to minimap position
              const x = ((pano.pose?.x || 0) - origin.x) * scale + width / 2;
              const y = ((pano.pose?.z || 0) - origin.y) * scale + height / 2;

              return (
                <button
                  key={pano.id || idx}
                  className={`${styles.scanPoint} ${idx === currentPanoIndex ? styles.active : ''}`}
                  style={{ left: `${x}px`, top: `${y}px` }}
                  onClick={() => onPositionChange(idx)}
                  title={pano.id}
                />
              );
            })}
          </div>

          {/* Floor selector */}
          {data?.floors && data.floors.length > 1 && (
            <div className={styles.floors}>
              {data.floors.map((floor) => (
                <button key={floor.id} className={styles.floorBtn}>
                  {floor.name || `Floor ${floor.index}`}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

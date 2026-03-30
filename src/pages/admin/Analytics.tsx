import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './Analytics.module.css';

export default function AdminAnalytics() {
  const { t } = useTranslation();
  const [dateRange, setDateRange] = useState('last30days');

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1>{t('analytics.title')}</h1>
        <select
          value={dateRange}
          onChange={(e) => setDateRange(e.target.value)}
          className={styles.select}
        >
          <option value="last7days">{t('analytics.last7days')}</option>
          <option value="last30days">{t('analytics.last30days')}</option>
          <option value="last90days">{t('analytics.last90days')}</option>
        </select>
      </header>

      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <span className={styles.statValue}>0</span>
          <span className={styles.statLabel}>{t('analytics.totalVisits')}</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statValue}>0</span>
          <span className={styles.statLabel}>{t('analytics.uniqueVisitors')}</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statValue}>0:00</span>
          <span className={styles.statLabel}>{t('analytics.avgDuration')}</span>
        </div>
      </div>

      <div className={styles.placeholder}>
        <p>{t('common.noData')}</p>
      </div>
    </div>
  );
}

import { useTranslation } from 'react-i18next';
import styles from './Settings.module.css';

export default function AdminSettings() {
  const { t } = useTranslation();

  return (
    <div className={styles.page}>
      <h1>{t('admin.settings')}</h1>

      <div className={styles.section}>
        <h2>Realsee API</h2>
        <div className={styles.field}>
          <label>Access Key (AK)</label>
          <input type="text" className={styles.input} placeholder="sk_xxx" />
        </div>
        <div className={styles.field}>
          <label>Secret Key (SK)</label>
          <input type="password" className={styles.input} placeholder="••••••••" />
        </div>
        <p className={styles.hint}>
          Get your API credentials from{' '}
          <a href="https://open-platform.realsee.com" target="_blank" rel="noopener noreferrer">
            Realsee Open Platform
          </a>
        </p>
      </div>

      <div className={styles.section}>
        <h2>Cloudflare</h2>
        <div className={styles.field}>
          <label>D1 Database</label>
          <input type="text" className={styles.input} placeholder="Database ID" />
        </div>
        <div className={styles.field}>
          <label>R2 Bucket</label>
          <input type="text" className={styles.input} placeholder="Bucket name" />
        </div>
        <div className={styles.field}>
          <label>KV Namespace</label>
          <input type="text" className={styles.input} placeholder="Namespace ID" />
        </div>
      </div>

      <button className={styles.saveBtn}>{t('common.save')}</button>
    </div>
  );
}

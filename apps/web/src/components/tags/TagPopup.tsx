import { useTranslation } from 'react-i18next';
import type { Tag } from '../../types';
import styles from './TagPopup.module.css';

interface Props {
  tag: Tag;
  onClose: () => void;
}

export default function TagPopup({ tag, onClose }: Props) {
  const { t } = useTranslation();

  const renderContent = () => {
    switch (tag.type) {
      case 'video':
        return (
          <div className={styles.videoWrapper}>
            <video src={tag.content} controls autoPlay className={styles.video} />
          </div>
        );

      case 'audio':
        return (
          <div className={styles.audioWrapper}>
            <audio src={tag.content} controls autoPlay className={styles.audio} />
          </div>
        );

      case 'link':
        return (
          <a href={tag.content} target="_blank" rel="noopener noreferrer" className={styles.link}>
            {tag.content}
          </a>
        );

      case 'html':
        return <div className={styles.htmlContent} dangerouslySetInnerHTML={{ __html: tag.content }} />;

      case 'popup':
      case 'info':
      default:
        return <p className={styles.textContent}>{tag.content}</p>;
    }
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.popup} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <h3 className={styles.title}>{tag.title}</h3>
          <button className={styles.closeBtn} onClick={onClose}>✕</button>
        </div>
        <div className={styles.body}>{renderContent()}</div>
      </div>
    </div>
  );
}

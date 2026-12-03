import styles from './Avatar.module.css';

export function AvatarView({ photo, size = 32, ring = false }: { photo: string | null; size?: number; ring?: boolean }) {
  return (
    <span className={`${styles.avatar} ${ring ? styles.ring : ''}`} style={{ width: size, height: size, fontSize: size * 0.42 }}>
      {photo ? <img src={photo} alt="" width={size} height={size} /> : <span aria-hidden>JE</span>}
    </span>
  );
}

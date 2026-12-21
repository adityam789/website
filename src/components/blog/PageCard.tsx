import Link from 'next/link';
import type { PageMeta } from '@/lib/blog';
import styles from './PageCard.module.css';

/** A link card to a companion page. `label` names the relationship ("companion page", "next", "back to the post"). */
export default function PageCard({
  href,
  title,
  excerpt,
  meta,
  label = 'companion page',
  id,
  direction = 'forward',
}: {
  href: string;
  title: string;
  excerpt?: string;
  meta?: string;
  label?: string;
  id?: string;
  direction?: 'forward' | 'back';
}) {
  return (
    <Link href={href} id={id} data-card="" className={`${styles.card} ${direction === 'back' ? styles.back : ''}`}>
      <span className={styles.label}>{label}</span>
      <span className={styles.title}>{title}</span>
      {excerpt && <span className={styles.excerpt}>{excerpt}</span>}
      <span className={styles.meta}>
        {direction === 'back' && <span aria-hidden>← </span>}
        {meta}
        {direction === 'forward' && <span aria-hidden className={styles.arrow}>→</span>}
      </span>
    </Link>
  );
}

export function pageMeta(p: PageMeta) {
  return `${p.readMinutes} min read`;
}

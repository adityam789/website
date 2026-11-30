import type { Metadata } from 'next';
import { Fraunces, Hanken_Grotesk, Space_Mono } from 'next/font/google';
import { RQ_URL } from '../../data/rq';
import styles from './rq.module.css';

const fraunces = Fraunces({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  axes: ['opsz'],
  variable: '--rq-fraunces',
  display: 'swap',
});
const hanken = Hanken_Grotesk({ subsets: ['latin'], weight: ['400', '500'], variable: '--rq-hanken', display: 'swap' });
const spaceMono = Space_Mono({ subsets: ['latin'], weight: ['400'], variable: '--rq-space-mono', display: 'swap' });

const description = '12 scenes. Pick yours, see mine. Plot twists welcome.';

export const metadata: Metadata = {
  title: { absolute: 'Meet-cute.exe — a quiz by Aditya' },
  description,
  robots: { index: false, follow: false },
  openGraph: { title: 'Meet-cute.exe', description, url: RQ_URL, type: 'website' },
  twitter: { card: 'summary_large_image', title: 'Meet-cute.exe', description },
};

/** Hidden page like /dmp: own fonts and tokens, excluded from nav, sitemap and search. */
export default function RqLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${styles.root} ${fraunces.variable} ${hanken.variable} ${spaceMono.variable}`}>
      {children}
    </div>
  );
}

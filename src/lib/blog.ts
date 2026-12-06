import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import GithubSlugger from 'github-slugger';
import { countWords, splitLayers, WPM } from './layers';
import { TOPICS, type Topic } from './topics';

export type { Topic } from './topics';

const BLOG_DIR = path.join(process.cwd(), 'src', 'content', 'blog');

/**
 * Reads `tags: [SWE, AI/ML]` (preferred) or a legacy single `tag:`. The old catch-all "Tech" maps to SWE;
 * unknown values are dropped, and a post with none falls back to SWE.
 */
function parseTopics(data: Record<string, unknown>): Topic[] {
  const raw = Array.isArray(data.tags) ? data.tags : data.tag !== undefined ? [data.tag] : [];
  const out = raw
    .map(v => (v === 'Tech' ? 'SWE' : v))
    .filter((v): v is Topic => (TOPICS as readonly unknown[]).includes(v));
  return out.length ? [...new Set(out)] : ['SWE'];
}

export interface PostMeta {
  slug: string;
  title: string;
  excerpt: string;
  date: string; // ISO yyyy-mm-dd
  /** One or more topics; the first is the primary one. */
  tags: Topic[];
  cover?: string;
  coverAlt?: string;
  draft: boolean;
  readMinutes: number;
  /** Extra minutes inside collapsed "go deeper" blocks (0 for ordinary posts). */
  deepMinutes: number;
}

export interface TocItem {
  id: string;
  text: string;
  depth: 2 | 3;
  /** A collapsed "go deeper" block rather than a heading. */
  deep?: boolean;
}

export interface Post extends PostMeta {
  content: string;
  toc: TocItem[];
}

function stripInline(s: string) {
  return s.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, '').trim();
}

/** Extract h2/h3 headings (outside code fences) with ids matching rehype-slug, plus "go deeper" blocks. */
function buildToc(content: string): TocItem[] {
  const slugger = new GithubSlugger();
  const toc: TocItem[] = [];
  for (const seg of splitLayers(content)) {
    if (seg.kind === 'deep') {
      toc.push({ id: seg.id, text: seg.title, depth: 3, deep: true });
      continue;
    }
    let inFence = false;
    for (const line of seg.md.split('\n')) {
      if (line.startsWith('```')) inFence = !inFence;
      if (inFence) continue;
      const m = /^(#{2,3})\s+(.*)$/.exec(line);
      if (!m) continue;
      const text = stripInline(m[2]);
      toc.push({ id: slugger.slug(text), text, depth: m[1].length as 2 | 3 });
    }
  }
  return toc;
}

function parse(slug: string): Post {
  const raw = fs.readFileSync(path.join(BLOG_DIR, `${slug}.md`), 'utf8');
  const { data, content } = matter(raw);
  const segs = splitLayers(content);
  const words = segs.filter(s => s.kind === 'main').reduce((n, s) => n + countWords(s.md), 0);
  const deepWords = segs.filter(s => s.kind === 'deep').reduce((n, s) => n + countWords(s.md), 0);
  return {
    slug,
    title: data.title,
    excerpt: data.excerpt ?? '',
    date: typeof data.date === 'string' ? data.date : new Date(data.date).toISOString().slice(0, 10),
    tags: parseTopics(data),
    cover: data.cover,
    coverAlt: data.coverAlt,
    draft: Boolean(data.draft),
    readMinutes: Math.max(1, Math.round(words / WPM)),
    deepMinutes: Math.round(deepWords / WPM),
    content,
    toc: buildToc(content),
  };
}

export function getAllPosts(): PostMeta[] {
  if (!fs.existsSync(BLOG_DIR)) return [];
  return fs
    .readdirSync(BLOG_DIR)
    .filter(f => f.endsWith('.md'))
    .map(f => parse(f.replace(/\.md$/, '')))
    .filter(p => !p.draft)
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .map(p => ({
      slug: p.slug, title: p.title, excerpt: p.excerpt, date: p.date,
      tags: p.tags, cover: p.cover, coverAlt: p.coverAlt, draft: p.draft, readMinutes: p.readMinutes,
      deepMinutes: p.deepMinutes,
    }));
}

export function getPost(slug: string): Post | null {
  const file = path.join(BLOG_DIR, `${slug}.md`);
  if (!fs.existsSync(file)) return null;
  const post = parse(slug);
  return post.draft ? null : post;
}

export function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

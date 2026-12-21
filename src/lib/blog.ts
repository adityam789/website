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
  /** Companion pages nested under this post (see getPages). */
  pageCount: number;
}

/**
 * A companion page: a long appendix that belongs to one post (a full script, a dataset walkthrough, a deeper branch).
 * Lives at src/content/blog/<post>/<page>.md, is served at /blog/<post>/<page>, and is not listed on /blog by itself.
 * Frontmatter: title, optional excerpt, optional order (lower first; ties sort by title).
 */
export interface PageMeta {
  parent: string;
  slug: string;
  title: string;
  excerpt: string;
  order: number;
  readMinutes: number;
  href: string;
}

export interface Page extends PageMeta {
  content: string;
  toc: TocItem[];
}

export interface TocItem {
  id: string;
  text: string;
  depth: 2 | 3;
  /** A collapsed "go deeper" block rather than a heading. */
  deep?: boolean;
  /** A link card to a companion page rather than a heading. */
  page?: boolean;
}

export interface Post extends PostMeta {
  content: string;
  toc: TocItem[];
}

function stripInline(s: string) {
  return s.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, '').trim();
}

/** Extract h2/h3 headings (outside code fences) with ids matching rehype-slug, plus "go deeper" blocks. */
function buildToc(content: string, pageTitles: Record<string, string> = {}): TocItem[] {
  const slugger = new GithubSlugger();
  const toc: TocItem[] = [];
  for (const seg of splitLayers(content)) {
    if (seg.kind === 'deep') {
      toc.push({ id: seg.id, text: seg.title, depth: 3, deep: true });
      continue;
    }
    if (seg.kind === 'page') {
      toc.push({ id: seg.id, text: pageTitles[seg.slug] ?? seg.slug, depth: 3, page: true });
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
  const pages = getPages(slug);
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
    pageCount: pages.length,
    content,
    toc: buildToc(content, Object.fromEntries(pages.map(p => [p.slug, p.title]))),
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
      deepMinutes: p.deepMinutes, pageCount: p.pageCount,
    }));
}

export function getPost(slug: string): Post | null {
  const file = path.join(BLOG_DIR, `${slug}.md`);
  if (!fs.existsSync(file)) return null;
  const post = parse(slug);
  return post.draft ? null : post;
}

function parsePage(parent: string, slug: string): Page {
  const raw = fs.readFileSync(path.join(BLOG_DIR, parent, `${slug}.md`), 'utf8');
  const { data, content } = matter(raw);
  return {
    parent,
    slug,
    title: data.title ?? slug,
    excerpt: data.excerpt ?? '',
    order: typeof data.order === 'number' ? data.order : 0,
    readMinutes: Math.max(1, Math.round(countWords(content) / WPM)),
    href: `/blog/${parent}/${slug}`,
    content,
    toc: buildToc(content),
  };
}

/** Companion pages of a post, in reading order. */
export function getPages(parent: string): PageMeta[] {
  const dir = path.join(BLOG_DIR, parent);
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) return [];
  return fs
    .readdirSync(dir)
    .filter(f => f.endsWith('.md'))
    .map(f => parsePage(parent, f.replace(/\.md$/, '')))
    .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title))
    .map(p => ({
      parent: p.parent, slug: p.slug, title: p.title, excerpt: p.excerpt,
      order: p.order, readMinutes: p.readMinutes, href: p.href,
    }));
}

/** Every companion page of every published post (for static params, the sitemap and search). */
export function getAllPages(): PageMeta[] {
  return getAllPosts().flatMap(p => getPages(p.slug));
}

/** One companion page, or null if it or its post doesn't exist (or the post is a draft). */
export function getPage(parent: string, slug: string): Page | null {
  if (!getPost(parent)) return null;
  const file = path.join(BLOG_DIR, parent, `${slug}.md`);
  if (!fs.existsSync(file)) return null;
  return parsePage(parent, slug);
}

export function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

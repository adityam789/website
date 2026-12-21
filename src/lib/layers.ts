import GithubSlugger from 'github-slugger';

/**
 * Layered posts: a post's markdown can hold optional "go deeper" blocks, written as
 *
 *   :::deep Spanner: stored columns, JSON and vectors
 *   ...markdown (no h2/h3 inside)...
 *   :::
 *
 * They render collapsed (a <details> card) and are counted apart from the main read time.
 *
 * A line `:::page <slug>` places a link card to a companion page (src/content/blog/<post>/<slug>.md).
 * Pure module (no fs) so both lib/blog.ts and PostBody can use it.
 */
export type Segment =
  | { kind: 'main'; md: string }
  | { kind: 'deep'; md: string; title: string; id: string; minutes: number }
  | { kind: 'page'; slug: string; id: string };

export const WPM = 220;

export function countWords(md: string) {
  return md.replace(/```[\s\S]*?```/g, '').split(/\s+/).filter(Boolean).length;
}

export function splitLayers(content: string): Segment[] {
  const slugger = new GithubSlugger();
  const out: Segment[] = [];
  let buf: string[] = [];
  let deep: { title: string } | null = null;
  let inFence = false;

  const flush = () => {
    const md = buf.join('\n');
    buf = [];
    if (deep) {
      out.push({
        kind: 'deep',
        md,
        title: deep.title,
        id: `deeper-${slugger.slug(deep.title)}`,
        minutes: Math.max(1, Math.round(countWords(md) / WPM)),
      });
    } else if (md.trim()) {
      out.push({ kind: 'main', md });
    }
  };

  for (const line of content.split('\n')) {
    if (line.startsWith('```')) inFence = !inFence;
    if (!inFence) {
      const page = /^:::page\s+([a-z0-9-]+)\s*$/.exec(line);
      if (page && !deep) {
        flush();
        out.push({ kind: 'page', slug: page[1], id: `page-${page[1]}` });
        continue;
      }
      const open = /^:::deep\s+(.+)$/.exec(line);
      if (open && !deep) {
        flush();
        deep = { title: open[1].trim() };
        continue;
      }
      if (line.trim() === ':::' && deep) {
        flush();
        deep = null;
        continue;
      }
    }
    buf.push(line);
  }
  flush();
  return out;
}

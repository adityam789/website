import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import PostBody from '../../../../components/blog/PostBody';
import TableOfContents from '../../../../components/blog/TableOfContents';
import PageCard, { pageMeta } from '../../../../components/blog/PageCard';
import TopicTags from '../../../../components/blog/TopicTags';
import Reveal from '../../../../components/Reveal';
import { getAllPages, getPage, getPages, getPost } from '../../../../lib/blog';
import styles from '../post.module.css';

/** A companion page: an appendix nested under one post (see getPages in lib/blog.ts). */
type Props = { params: Promise<{ slug: string; page: string }> };

export function generateStaticParams() {
  return getAllPages().map(p => ({ slug: p.parent, page: p.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, page: pageSlug } = await params;
  const post = getPost(slug);
  const page = getPage(slug, pageSlug);
  if (!post || !page) return {};
  const title = `${page.title} · ${post.title.split(': ')[0]}`;
  const description = page.excerpt || post.excerpt;
  return {
    title: `${title} — Aditya Maheshwari`,
    description,
    alternates: { canonical: `https://mahicodes.com${page.href}` },
    openGraph: {
      title,
      description,
      type: 'article',
      publishedTime: post.date,
      url: `https://mahicodes.com${page.href}`,
      images: post.cover ? [{ url: post.cover, width: 1672, height: 941 }] : undefined,
    },
    twitter: { card: 'summary_large_image', title, description, images: post.cover ? [post.cover] : undefined },
  };
}

export default async function CompanionPage({ params }: Props) {
  const { slug, page: pageSlug } = await params;
  const post = getPost(slug);
  const page = getPage(slug, pageSlug);
  if (!post || !page) notFound();

  const siblings = getPages(slug);
  const i = siblings.findIndex(p => p.slug === page.slug);
  const prev = siblings[i - 1];
  const next = siblings[i + 1];
  const postTitle = post.title.split(': ')[0];
  const backToPost = { href: `/blog/${post.slug}`, title: post.title, meta: `${post.readMinutes} min read` };

  return (
    <article className="section">
      <div className="container-wide">
        <Reveal>
          <header className={styles.header}>
            <nav className={styles.crumbs} aria-label="Breadcrumb">
              <Link href="/blog" className={styles.back}>← writing</Link>
              <span aria-hidden>/</span>
              <Link href={`/blog/${post.slug}`}>{postTitle}</Link>
            </nav>
            <div className={styles.meta}>
              <TopicTags tags={post.tags} />
              <span>
                companion page{siblings.length > 1 ? ` ${i + 1} of ${siblings.length}` : ''}
              </span>
              <span aria-hidden>·</span>
              <span>{page.readMinutes} min read</span>
            </div>
            <h1 className={`display ${styles.pageTitle}`}>{page.title}</h1>
            {page.excerpt && <p className={styles.dek}>{page.excerpt}</p>}
          </header>
        </Reveal>

        <div className={styles.layout}>
          <TableOfContents items={page.toc} />
          <div className={styles.column}>
            <PostBody content={page.content} />

            <nav className={styles.pager} aria-label="More from this post">
              {prev ? (
                <PageCard href={prev.href} title={prev.title} meta={pageMeta(prev)} label="previous page" direction="back" />
              ) : (
                <PageCard {...backToPost} label="back to the post" direction="back" />
              )}
              {next ? (
                <PageCard href={next.href} title={next.title} meta={pageMeta(next)} label="next page" />
              ) : (
                prev && <PageCard {...backToPost} label="back to the post" direction="back" />
              )}
            </nav>
          </div>
        </div>
      </div>
    </article>
  );
}

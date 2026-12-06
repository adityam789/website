import type { Topic } from '../../lib/topics';

/** One pill per topic. Life keeps its green tint; the rest use the default tag style. */
export default function TopicTags({ tags }: { tags: Topic[] }) {
  return (
    <>
      {tags.map(t => (
        <span key={t} className={`tag ${t === 'Life' ? 'tag-life' : ''}`}>{t}</span>
      ))}
    </>
  );
}

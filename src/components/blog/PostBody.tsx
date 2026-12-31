import Image from 'next/image';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSlug from 'rehype-slug';
import Ladder from './Ladder';
import EgmFlow from './diagrams/EgmFlow';
import Blueprint from './diagrams/Blueprint';
import Convergence from './diagrams/Convergence';
import WritePath from './diagrams/WritePath';
import FanoutRace from './diagrams/FanoutRace';
import OwnerRegion from './diagrams/OwnerRegion';
import AvailabilityGap from './diagrams/AvailabilityGap';
import DecisionHead from './diagrams/DecisionHead';
import SingleStream from './diagrams/SingleStream';
import JudgeCost from './charts/JudgeCost';
import MissionTime from './charts/MissionTime';
import DecisionFit from './charts/DecisionFit';
import DenoiseLatency from './charts/DenoiseLatency';
import AveragingTrap from './animations/AveragingTrap';
import ScoreValleys from './animations/ScoreValleys';
import AnchorDenoise from './animations/AnchorDenoise';
import WhichPathNoised from './animations/WhichPathNoised';
import ZigZag from './animations/ZigZag';
import GroupRanking from './animations/GroupRanking';
import Checkability from './animations/Checkability';
import PixelsVsLatents from './animations/PixelsVsLatents';
import RepresentationCollapse from './animations/RepresentationCollapse';
import IndexScan from './animations/IndexScan';
import IndexFanout from './animations/IndexFanout';
import PartitionPruning from './animations/PartitionPruning';
import Hotspot from './animations/Hotspot';
import RingVsRanges from './animations/RingVsRanges';
import ColocatedJoin from './animations/ColocatedJoin';
import MingPipeline from './animations/MingPipeline';
import NetworkVsTree from './animations/NetworkVsTree';
import TreeVsForest from './animations/TreeVsForest';
import FlowPath from './animations/FlowPath';
import PeHistory from './animations/PeHistory';
import EpsVsCash from './animations/EpsVsCash';
import HorizonScorecard from './animations/HorizonScorecard';
import DcfLab from './animations/DcfLab';
import FourBoards from './animations/FourBoards';
import Reweight from './animations/Reweight';
import RerunLuck from './animations/RerunLuck';
import WhoGrades from './animations/WhoGrades';
import FairBaseline from './animations/FairBaseline';
import MetricScale from './charts/MetricScale';
import { splitLayers } from '@/lib/layers';
import type { PageMeta } from '@/lib/blog';
import PageCard, { pageMeta } from './PageCard';
import styles from './PostBody.module.css';

/** Known image sizes (px) so next/image can reserve space without layout shift. */
const IMAGE_SIZES: Record<string, [number, number]> = {
  'verifiability.png': [1920, 819],
  'discernment-loop.png': [1024, 1536],
  'cover.png': [1672, 941],
  'patterns-map.png': [1672, 941],
  'swarm-vs-hierarchy.png': [1672, 941],
  'checklist.png': [1254, 1254],
  'decision-card.png': [1254, 1254],
  'same-facts-two-orders.png': [1672, 941],
  'montage-pipeline.png': [1672, 941],
  'landscape-map.png': [1672, 941],
};

const PILLS: Record<string, string> = {
  solid: 'good',
  maturing: 'good',
  improving: 'mid',
  early: 'low',
  high: 'good',
  medium: 'mid',
  low: 'low',
};

function textOf(node: React.ReactNode): string {
  if (typeof node === 'string') return node;
  if (Array.isArray(node)) return node.map(textOf).join('');
  return '';
}

const components: Components = {
  // A paragraph that only holds an image becomes a <figure>; unwrap it to keep the HTML valid.
  p: ({ node, children }) => {
    const only = node?.children.length === 1 ? node.children[0] : null;
    if (only && only.type === 'element' && only.tagName === 'img') return <>{children}</>;
    return <p>{children}</p>;
  },
  h2: ({ children, id }) => (
    <h2 id={id} className={styles.h2}>
      <a href={`#${id}`} className={styles.anchor} aria-label="Link to this section">#</a>
      {children}
    </h2>
  ),
  h3: ({ children, id }) => (
    <h3 id={id} className={styles.h3}>
      <a href={`#${id}`} className={styles.anchor} aria-label="Link to this section">#</a>
      {children}
    </h3>
  ),
  // Only used inside "go deeper" cards (h2/h3 aren't allowed there), e.g. the sections of a script.
  h4: ({ children, id }) => (
    <h4 id={id} className={styles.h4}>
      {children}
    </h4>
  ),
  a: ({ href = '', children }) => {
    const external = href.startsWith('http');
    return (
      <a
        href={href}
        {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      >
        {children}
      </a>
    );
  },
  blockquote: ({ children }) => <blockquote className={styles.pull}>{children}</blockquote>,
  table: ({ children }) => (
    <div className={styles.tableWrap}>
      <table>{children}</table>
    </div>
  ),
  // Turn status words (Solid / Improving / High / Medium …) into colored pills.
  td: ({ children }) => {
    const raw = textOf(children).trim();
    const first = raw.split(/[ ,]/)[0].toLowerCase();
    const kind = PILLS[first];
    // Only pill short, label-like cells ("Solid", "Improving (building …)", "Medium to low")
    if (kind && raw.length < 60 && /^(solid|maturing|improving|early|high|medium|low)\b/i.test(raw)) {
      return (
        <td>
          <span className={`${styles.pill} ${styles[`pill_${kind}`]}`}>{children}</span>
        </td>
      );
    }
    return <td>{children}</td>;
  },
  img: ({ src, alt }) => {
    if (typeof src !== 'string') return null;
    const [w, h] = IMAGE_SIZES[src.split('/').pop() ?? ''] ?? [1200, 700];
    const tall = h >= w;
    return (
      <figure className={`${styles.figure} ${tall ? styles.figureTall : ''}`}>
        <Image src={src} alt={alt ?? ''} width={w} height={h} sizes="(max-width: 900px) 100vw, 760px" />
        {alt && <figcaption>{alt.split(':')[0]}</figcaption>}
      </figure>
    );
  },
  // ```ladder → custom component; any other fence → normal code block
  pre: ({ children }) => <>{children}</>,
  code: ({ className, children }) => {
    if (className === 'language-ladder') return <Ladder />;
    if (className === 'language-diagram-egm') return <EgmFlow />;
    if (className === 'language-diagram-blueprint') return <Blueprint />;
    if (className === 'language-diagram-convergence') return <Convergence />;
    if (className === 'language-diagram-write-path') return <WritePath />;
    if (className === 'language-diagram-fanout-race') return <FanoutRace />;
    if (className === 'language-diagram-owner-region') return <OwnerRegion />;
    if (className === 'language-diagram-availability-gap') return <AvailabilityGap />;
    if (className === 'language-diagram-decision-head') return <DecisionHead />;
    if (className === 'language-diagram-single-stream') return <SingleStream />;
    if (className === 'language-chart-judge-cost') return <JudgeCost />;
    if (className === 'language-chart-mission-time') return <MissionTime />;
    if (className === 'language-chart-decision-fit') return <DecisionFit />;
    if (className === 'language-chart-denoise-latency') return <DenoiseLatency />;
    // animated figures (client components built on motion/useClock)
    if (className === 'language-motion-averaging') return <AveragingTrap />;
    if (className === 'language-motion-score-valleys') return <ScoreValleys />;
    if (className === 'language-motion-anchor-denoise') return <AnchorDenoise />;
    if (className === 'language-motion-which-path-noised') return <WhichPathNoised />;
    if (className === 'language-motion-zigzag') return <ZigZag />;
    if (className === 'language-motion-group-ranking') return <GroupRanking />;
    if (className === 'language-motion-checkability') return <Checkability />;
    if (className === 'language-motion-pixels-vs-latents') return <PixelsVsLatents />;
    if (className === 'language-motion-representation-collapse') return <RepresentationCollapse />;
    if (className === 'language-motion-index-scan') return <IndexScan />;
    if (className === 'language-motion-index-fanout') return <IndexFanout />;
    if (className === 'language-motion-partition-pruning') return <PartitionPruning />;
    if (className === 'language-motion-hotspot') return <Hotspot />;
    if (className === 'language-motion-ring-vs-ranges') return <RingVsRanges />;
    if (className === 'language-motion-colocated-join') return <ColocatedJoin />;
    if (className === 'language-motion-ming-pipeline') return <MingPipeline />;
    if (className === 'language-motion-flow-path') return <FlowPath />;
    if (className === 'language-motion-pe-history') return <PeHistory />;
    if (className === 'language-motion-eps-vs-cash') return <EpsVsCash />;
    if (className === 'language-motion-horizon-scorecard') return <HorizonScorecard />;
    if (className === 'language-motion-dcf-lab') return <DcfLab />;
    if (className === 'language-motion-four-boards') return <FourBoards />;
    if (className === 'language-motion-reweight') return <Reweight />;
    if (className === 'language-motion-rerun-luck') return <RerunLuck />;
    if (className === 'language-motion-who-grades') return <WhoGrades />;
    if (className === 'language-motion-fair-baseline') return <FairBaseline />;
    if (className?.startsWith('language-chart-scale-')) {
      const m = className.slice('language-chart-scale-'.length);
      if (['quality', 'pe', 'growth', 'peg', 'dcf'].includes(m)) return <MetricScale metric={m as 'quality'} />;
    }
    if (className === 'language-motion-network-vs-tree') return <NetworkVsTree />;
    if (className === 'language-motion-tree-vs-forest') return <TreeVsForest />;
    if (className) {
      return (
        <pre className={styles.codeBlock}>
          <code>{children}</code>
        </pre>
      );
    }
    return <code className={styles.inlineCode}>{children}</code>;
  },
};

function Md({ md }: { md: string }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSlug]} components={components}>
      {md}
    </ReactMarkdown>
  );
}

export default function PostBody({ content, pages = [] }: { content: string; pages?: PageMeta[] }) {
  return (
    <div className={styles.body}>
      {splitLayers(content).map((seg, i) => {
        if (seg.kind === 'main') return <Md key={i} md={seg.md} />;
        if (seg.kind === 'page') {
          // `:::page <slug>`: a link card to a companion page; an unknown slug renders nothing.
          const p = pages.find(x => x.slug === seg.slug);
          return p ? (
            <PageCard key={i} id={seg.id} href={p.href} title={p.title} excerpt={p.excerpt} meta={pageMeta(p)} />
          ) : null;
        }
        return (
          // Layered posts: optional depth, collapsed by default; works without JS.
          <details key={i} id={seg.id} className={styles.deep}>
            <summary className={styles.deepSummary}>
              <span className={styles.deepLabel}>go deeper</span>
              <span className={styles.deepTitle}>{seg.title}</span>
              <span className={styles.deepMeta}>{seg.minutes} min</span>
            </summary>
            <div className={`${styles.body} ${styles.deepBody}`}>
              <Md md={seg.md} />
            </div>
          </details>
        );
      })}
    </div>
  );
}

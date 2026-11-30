import styles from './Diagram.module.css';
import { Box } from './Box';

/** Dual-stream MMDiT keeps separate weights per modality; single-stream S3-DiT shares one set over one sequence. */
export default function SingleStream() {
  return (
    <figure className={styles.figure}>
      <svg viewBox="0 0 760 340" className={styles.svg} role="img" aria-labelledby="ss-t ss-d">
        <title id="ss-t">Dual-stream versus single-stream diffusion transformer blocks</title>
        <desc id="ss-d">
          Left, a dual-stream block as in FLUX and Qwen-Image: text tokens and image tokens each pass through their own
          weights and meet only inside a joint attention step, so every block holds two parameter sets. Right, a
          single-stream block as in Z-Image and Ming: text and image tokens are concatenated into one sequence and one
          shared block of attention and MLP weights processes all of it.
        </desc>
        <defs>
          <marker id="ss-a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0 0 L10 5 L0 10 z" className={styles.arrowHead} />
          </marker>
        </defs>

        <text x={190} y={24} textAnchor="middle" className={styles.tag}>dual-stream (FLUX, Qwen-Image)</text>
        <text x={580} y={24} textAnchor="middle" className={styles.tag}>single-stream (Z-Image, Ming)</text>

        {['M100 106 V138', 'M280 106 V138', 'M100 204 V238', 'M280 204 V238'].map(d => (
          <path key={d} d={d} className={styles.edge} markerEnd="url(#ss-a)" />
        ))}
        <Box x={20} y={50} w={160} h={56} kind="plain" title="Text tokens" />
        <Box x={200} y={50} w={160} h={56} kind="plain" title="Image tokens" />
        <Box x={20} y={140} w={160} h={64} kind="amber" title="Text weights" />
        <Box x={200} y={140} w={160} h={64} kind="teal" title="Image weights" />
        <Box x={20} y={240} w={340} h={56} kind="ink" title="Joint attention" />
        <text x={190} y={326} textAnchor="middle" className={styles.label}>two parameter sets per block</text>

        {/* Text and image rows are concatenated into one sequence, so both feed the same block. */}
        {['M465 106 V138', 'M637 106 V138'].map(d => (
          <path key={d} d={d} className={styles.edge} markerEnd="url(#ss-a)" />
        ))}
        <Box x={410} y={50} w={110} h={56} kind="plain" title="Text" />
        <Box x={524} y={50} w={226} h={56} kind="plain" title="Image tokens" />
        <Box x={410} y={140} w={340} h={156} kind="ink" title="One shared block"
          sub={['attention + MLP over the whole sequence', 'timestep enters via adaLN']} />
        <text x={580} y={326} textAnchor="middle" className={styles.label}>one parameter set, ×30 blocks</text>
      </svg>
      <figcaption className={styles.caption}>
        Simplified: both designs also carry timestep modulation and normalization in every block.
      </figcaption>
    </figure>
  );
}

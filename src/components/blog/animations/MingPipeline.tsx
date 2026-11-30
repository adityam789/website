'use client';

import MotionFigure from '../motion/MotionFigure';
import { useClock } from '../motion/useClock';
import { clamp } from '../motion/math';
import styles from '../motion/Motion.module.css';

type Node = { x: number; y: number; w: number; h: number; title: string; sub: string[]; phase: number };
type Label = { x: number; y: number; anchor: 'start' | 'middle' | 'end'; lines: string[] };
type Edge = { d: string; phase: number; label: Label };

const NODES: Node[] = [
  { x: 0, y: 60, w: 110, h: 56, title: 'Prompt', sub: ['L tokens'], phase: 0 },
  { x: 0, y: 150, w: 110, h: 56, title: 'Queries', sub: ['256 learned'], phase: 0 },
  { x: 200, y: 60, w: 140, h: 146, title: 'Ling-mini-2.0', sub: ['MoE LLM', '16B total', '1.4B active', 'width 2048'], phase: 0 },
  { x: 470, y: 30, w: 150, h: 56, title: 'Path A', sub: ['1.5B connector'], phase: 1 },
  { x: 470, y: 180, w: 150, h: 56, title: 'Path B', sub: ['layers 5 · 12 · 20'], phase: 1 },
  { x: 470, y: 300, w: 150, h: 56, title: 'Context refiner', sub: ['2 layers, text only'], phase: 2 },
  { x: 0, y: 300, w: 150, h: 56, title: 'Noise refiner', sub: ['patchify + timestep'], phase: 2 },
  {
    x: 200, y: 410, w: 420, h: 80, title: 'S3-DiT, the "6B"',
    sub: ['30 single-stream blocks, width 3840', 'one sequence: [256+L+4096, 3840]'], phase: 3,
  },
  { x: 200, y: 530, w: 200, h: 56, title: 'Sampler', sub: ['Euler, CFG 1.0'], phase: 3 },
  { x: 470, y: 530, w: 150, h: 56, title: 'RGBA VAE', sub: ['decoder, 8× up'], phase: 4 },
  { x: 660, y: 530, w: 118, h: 56, title: 'PNG', sub: ['with alpha'], phase: 4 },
];

const EDGES: Edge[] = [
  { d: 'M110 88 H198', phase: 0, label: { x: 154, y: 80, anchor: 'middle', lines: ['[L]'] } },
  { d: 'M110 178 H198', phase: 0, label: { x: 154, y: 170, anchor: 'middle', lines: ['[256, 2048]'] } },
  { d: 'M340 100 L468 60', phase: 1, label: { x: 350, y: 44, anchor: 'start', lines: ['query states', '[256, 2048]'] } },
  { d: 'M340 170 L468 206', phase: 1, label: { x: 350, y: 216, anchor: 'start', lines: ['layer states', '3 × [L, 2048]'] } },
  { d: 'M620 58 H690 V328 H622', phase: 2, label: { x: 696, y: 196, anchor: 'start', lines: ['[256, 3840]'] } },
  { d: 'M545 236 V298', phase: 2, label: { x: 553, y: 272, anchor: 'start', lines: ['[L, 3840]'] } },
  { d: 'M545 356 V408', phase: 3, label: { x: 553, y: 388, anchor: 'start', lines: ['[256+L, 3840]'] } },
  { d: 'M75 356 V450 H198', phase: 3, label: { x: 83, y: 404, anchor: 'start', lines: ['[4096, 3840]'] } },
  { d: 'M300 490 V528', phase: 3, label: { x: 308, y: 513, anchor: 'start', lines: ['velocity v  [16, 128, 128]'] } },
  { d: 'M200 558 H30 V358', phase: 3, label: { x: 115, y: 576, anchor: 'middle', lines: ['×12, next z_t', '[16, 128, 128]'] } },
  { d: 'M400 558 H468', phase: 4, label: { x: 434, y: 550, anchor: 'middle', lines: ['z₀'] } },
  { d: 'M620 558 H658', phase: 4, label: { x: 719, y: 604, anchor: 'middle', lines: ['[4, 1024, 1024]'] } },
];

const PHASES = [
  { label: 'Read the prompt', at: 0.14, from: 0 },
  { label: 'Two paths', at: 0.3, from: 0.2 },
  { label: 'Refine', at: 0.46, from: 0.38 },
  { label: 'Denoise ×12', at: 0.84, from: 0.54 },
  { label: 'Decode', at: 0.98, from: 0.88 },
];
const LOOP_FROM = 0.54;
const LOOP_TO = 0.86;

/** Ming-Image-0.2-Design end to end, with the tensor shape on every edge (one 1024² image, batch dropped). */
export default function MingPipeline() {
  const clock = useClock({ duration: 11000 });
  const { t } = clock;
  const active = PHASES.reduce((acc, p, i) => (t >= p.from ? i : acc), 0);
  const step = active < 3 ? 0 : active > 3 ? 12 : clamp(Math.floor(((t - LOOP_FROM) / (LOOP_TO - LOOP_FROM)) * 12) + 1, 1, 12);

  return (
    <MotionFigure
      clock={clock}
      heading="From prompt to PNG, one tensor at a time"
      caption="Shapes for one 1024² image with the batch dimension dropped; L is the prompt length in tokens. Joining Path A and Path B along the token axis (256+L rows) is my reading of the code, not documented. The vision encoder used for image editing is left out."
      phases={PHASES}
    >
      <svg viewBox="0 0 780 612" className={styles.svg} role="img" aria-labelledby="mp-t mp-d">
        <title id="mp-t">Ming-Image-0.2-Design pipeline with tensor shapes</title>
        <desc id="mp-d">
          The prompt and 256 learned query tokens go into the Ling-mini-2.0 language model, width 2048. Its output splits
          into two paths: the 256 query states go through a 1.5 billion parameter connector, and the prompt tokens&apos; states
          from layers 5, 12 and 20 go through a direct projection. Both arrive at width 3840 and pass through a two-layer
          context refiner. A noise refiner turns the noisy latent into 4096 patch tokens. The 30-block single-stream DiT
          processes text and image tokens as one sequence and predicts a velocity. The sampler takes an Euler step and
          loops back twelve times, then the RGBA VAE decodes the clean latent into a 1024 by 1024 PNG with an alpha channel.
        </desc>
        <defs>
          <marker id="mp-a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0 0 L10 5 L0 10 z" style={{ fill: 'var(--text-tertiary)' }} />
          </marker>
          <marker id="mp-on" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0 0 L10 5 L0 10 z" style={{ fill: 'var(--m-teal)' }} />
          </marker>
        </defs>

        {EDGES.map(e => {
          const on = e.phase === active;
          return (
            <g key={e.d}>
              <path d={e.d} className={on ? styles.trailTeal : styles.trailMuted} markerEnd={`url(#${on ? 'mp-on' : 'mp-a'})`} />
              <text x={e.label.x} y={e.label.y} textAnchor={e.label.anchor} className={on ? styles.labelTeal : styles.label}>
                {e.label.lines.map((l, i) => (
                  <tspan key={l} x={e.label.x} dy={i ? 13 : 0}>{l}</tspan>
                ))}
              </text>
            </g>
          );
        })}

        {NODES.map(n => {
          const on = n.phase === active;
          const ty = n.y + n.h / 2 - (n.sub.length - 1) * 7.5 - 2;
          return (
            <g key={n.title}>
              <rect x={n.x} y={n.y} width={n.w} height={n.h} rx={10} className={on ? styles.panelOn : styles.panel} />
              <text x={n.x + n.w / 2} y={ty} textAnchor="middle" className={styles.sub}
                style={{ fill: 'var(--text-primary)', fontWeight: 600, fontSize: 13.5 }}>
                {n.title}
              </text>
              {n.sub.map((s, i) => (
                <text key={s} x={n.x + n.w / 2} y={ty + 17 + i * 15} textAnchor="middle" className={styles.label}>{s}</text>
              ))}
            </g>
          );
        })}

        <text x={75} y={292} textAnchor="middle" className={styles.label}>start: pure noise</text>
        {active >= 3 && (
          <text x={300} y={604} textAnchor="middle" className={styles.labelAmber}>step {step} / 12</text>
        )}
      </svg>
    </MotionFigure>
  );
}

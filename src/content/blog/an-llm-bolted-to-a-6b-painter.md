---
title: "An LLM Bolted to a 6B Painter: Taking Apart Ming-Image-0.2-Design One Question at a Time"
excerpt: "An open design model topped the open-weight image leaderboard, so before playing with it I asked an AI to walk me through its insides, down to the tensor shapes. This post follows those questions: what the parts are, what crosses each arrow, what a latent and a velocity really are, and how the model was put together."
date: "2026-11-29"
tags: ["AI/ML"]
cover: "/blog/an-llm-bolted-to-a-6b-painter/cover.png"
coverAlt: "A tall stack of dark glass layers on the left is bolted by a teal connector plate with four amber bolts to a canvas of small squares on the right, which resolve from scattered noise into a clean teal gradient."
---

Ant Group's inclusionAI open-sourced [Ming-Image-0.2-Design](https://huggingface.co/inclusionAI/Ming-Image-0.2-Design) on November 25, 2026: a "6B" text-to-image model for UI drafts, posters and e-commerce images, MIT licensed, with transparent-background output. Two days later it was the top open-weight model on Artificial Analysis's text-to-image board.

I wanted to play with it. But I didn't want to treat it as a black box that turns prompts into PNGs, so I did what I did with [diffusion planning](/blog/left-right-or-straight-into-the-wall): I opened a chat with an AI and kept asking until the picture was clear. Some questions were good. One of my guesses was half-wrong in a useful way. Once, the AI's wording was sloppy, and pushing on it taught me the most.

This post follows those questions in the order I asked them. My mental model for everything here is linear algebra: matrices of shape `[tokens, width]`, where every row is one token's vector. If that's yours too, the shapes will carry you.

## "What kind of model is this, actually?"

It's not one model. It's a pipeline of four, and the "6B" names only one of them.

- A language model reads your prompt. Ling-mini-2.0, Ant's own mixture-of-experts LLM: 16B parameters in total, but each token is routed to 8 of 256 experts plus a shared one, so only about 1.4B do work per token.
- A connector translates. A whole Qwen2.5-1.5B, run as a bidirectional encoder, plus a second, direct path out of the LLM.
- A diffusion transformer paints. A 6.15B single-stream DiT, fine-tuned from Alibaba's [Z-Image](https://arxiv.org/abs/2511.22699). This is the "6B".
- A VAE decodes. A 4-channel decoder borrowed from [Qwen-Image-Layered](https://arxiv.org/abs/2512.15603), which is where transparency comes from.

So it's an LLM-conditioned latent diffusion model, the same family as Qwen-Image or Z-Image. It is not a "unified" model like BAGEL or Janus-Pro, where one transformer both reads and draws. Here, understanding and drawing stay separate stages.

Press play and follow one image through. Every arrow carries its tensor shape.

```motion-ming-pipeline
```

The part that surprised me: the whole thing is about 25B parameters and 52.9 GB on disk, and the 34 GB language model is the heavy part to *load*. But it runs once per prompt with few active parameters. The DiT runs all 6.15B parameters over every image token at every one of 12 steps. By compute, it's well over 99% of the work.

:::deep Every edge as a matrix
One 1024² image, batch dimension dropped, L = prompt tokens.

| Edge | Shape | The linear algebra |
|---|---|---|
| Prompt → LLM | `[L]` → `[L, 2048]` | Embedding lookup: each token id picks one row of a vocab × 2048 table |
| Queries → LLM | `[256, 2048]` | Appended after the prompt, so the LLM processes `[L+256, 2048]` |
| LLM → Path A | `[256, 2048]` | Final-layer rows at the 256 query positions only |
| Path A | `[256, 2048]` → `[256, 1536]` → `[256, 2560]` → `[256, 3840]` | Project in, run the bidirectional 1.5B transformer, project out, then the DiT's caption embedder |
| LLM → Path B | 3 × `[L, 2048]` | The prompt rows read out at layers 5, 12 and 20 |
| Path B | `[L, 6144]` → `[L, 3840]` | Concatenate along features, normalise, multiply by a 6144 × 3840 matrix |
| Into context refiner | `[256+L, 3840]` | Text rows only |
| Latent → noise refiner | `[16, 128, 128]` → `[4096, 64]` → `[4096, 3840]` | Cut into 2×2 patches of 16 channels (64 numbers each), then a 64 × 3840 linear layer |
| Into the DiT | `[256+L+4096, 3840]` | Text and image rows concatenated into one sequence |
| DiT → sampler | `[4096, 64]` → `[16, 128, 128]` | Drop the text rows, project back to 64, un-patchify |
| Sampler loop | `[16, 128, 128]` | Elementwise Euler step |
| VAE → PNG | `[4, 1024, 1024]` | Convolutional decoder, 8× up per side |

Two things here are inferred, not documented: that Path A and Path B are joined along the token axis, and the exact token count the vision encoder adds when you pass a reference image for editing. Everything else comes from the published configs and [vLLM-Omni's recipe](https://github.com/vllm-project/vllm-omni/blob/main/recipes/inclusionAI/Ming-Image.md).
:::

## "What do 'query states' and 'layer states' mean?"

Both come out of the same LLM run. They're read from different places.

The LLM's input is your prompt, `[L, 2048]`, plus 256 extra learned vectors appended at the end, `[256, 2048]`. Those 256 rows don't stand for any word. They're trainable slots.

- Query states are the last layer's output at those 256 slot positions: `[256, 2048]`. Through attention, each slot has pulled in information from the whole prompt. The result is a fixed-size summary, always 256 rows whether your prompt is 10 tokens or 8,000. This idea comes from [MetaQueries](https://arxiv.org/abs/2504.06256) (Meta and NYU, 2025).
- Layer states are the prompt's own rows, read at three depths: layers 5, 12 and 20. Early layers stay close to the literal tokens; later ones get more abstract. They're stacked side by side into `[L, 6144]`.

> Query states say what to draw. Layer states say exactly what was written.

That second path is why the model can render "Flow" on a landing page instead of "Fl0w". A 256-row summary is great for "a calm productivity app hero with a gradient". It's lossy for exact strings.

## "Why 2048 and 3840?"

Ming didn't choose either. It inherited both.

2048 is Ling-mini-2.0's hidden width. In a mixture-of-experts model, most parameters live in the experts, not the width, so the width can stay modest while the total reaches 16B. Powers of two also map cleanly onto GPU matrix hardware.

3840 is Z-Image's DiT width, and it's really 30 attention heads × 128 dimensions per head. 128 is the head size that fast attention kernels like [FlashAttention](https://arxiv.org/abs/2205.14135) are tuned for. Even the 3-axis RoPE split in the config, `[32, 48, 48]`, adds up to 128: each head's 128 dimensions are divided between the sequence axis, image height and image width.

The head and block counts then fall out of a parameter budget. One transformer block holds about 12·d² weights, so 12 × 3840² ≈ 177M. Thirty blocks is about 5.3B, plus timestep layers and embedders, giving 6.15B. That's why the connector has to exist at all: the two models speak different widths, and those projection matrices translate.

## "What does 'latent' even mean here, and why [16, 128, 128]?"

A latent is a compressed version of the image, produced by the VAE. The VAE is trained so that encode-then-decode returns nearly the same picture. So the latent keeps structure, colour, shapes and text, and drops pixel-level redundancy.

The numbers:

- 128 = 1024 / 8. The VAE downsamples 8× per side, three stride-2 stages.
- 16 is the channel count, a design choice in the Qwen-Image VAE family. Older Stable Diffusion VAEs used 4. More channels keep more fine detail, which matters for sharp lettering, at the cost of a harder distribution to model.
- The compression: an 8×8 block of RGBA pixels is 256 numbers; its latent position is 16 numbers. 16× smaller overall: 4.2M numbers become 262,144.

Diffusing in this space instead of pixels is the whole trick behind [latent diffusion](https://arxiv.org/abs/2112.10752). For text-to-image, only the decoder runs. The encoder matters in training, where real images become the latents the model learns from.

Then the DiT cuts the latent into 2×2 patches: 64 × 64 = 4,096 tokens of 64 numbers each. At 2048², it's 16,384 tokens. That's 4× the tokens, but attention cost grows with the square, so the attention part of every step is roughly 16× the work. That's why 2048² feels so much slower than a 1024² draft.

## "How does the context refiner work? And wait, where did 'denoising' come from?"

The context refiner is two ordinary transformer layers, self-attention then an MLP, running over the text rows only: `[256+L, 3840]`. Its job is adaptation. Those vectors came out of a different model, through a few projections, and the DiT was originally trained on Qwen3-4B features. The refiner reshapes them into the DiT's own space before text and image mix. Its twin, the noise refiner, does the same for the image patches, and it also gets the timestep.

The AI then said the refiner's output "is the same at every denoising step, so it only needs computing once per image." I pushed back: this thing takes text and does attention plus an MLP. Where did denoising and an image come in?

Fair catch. The wording blurred two levels:

1. The refiner itself never sees an image or a timestep.
2. But it lives inside the DiT's forward pass, and that whole pass runs once per denoising step, 12 times per generated image.
3. Its inputs are identical on all 12 calls (same prompt, no timestep), so its output is too. You could compute it once and reuse it 11 times.

The text rows inside the 30 main blocks *do* change every step, because there they attend to image tokens and get modulated by the timestep. Only the refiner's output is reusable. I haven't checked whether the reference code actually caches it.

## "Velocity v: is that gradient descent pushing the image along?"

That was my guess, and it's half right. The update does look like gradient descent, `z ← z − Δt·v`. But **no gradients are computed when you generate an image.** The weights are frozen, and nothing is being optimised. v is an output of the DiT: its prediction of which way to move.

Ming is trained with [flow matching](https://arxiv.org/abs/2210.02747), close cousin of [rectified flow](https://arxiv.org/abs/2209.03003). Training looks like this:

1. Take a real image's latent x₀ and random noise ε.
2. Pick a time t between 0 and 1, and blend them on a straight line: `z_t = (1 − t)·x₀ + t·ε`.
3. The derivative of that line with respect to t is `ε − x₀`. That's the velocity.
4. Train the DiT to predict `ε − x₀` from `z_t`, t and the text, with a plain mean-squared-error loss.

Gradient descent happens there, on the weights, never on the image. Generation runs the line backwards: start at t = 1 with pure noise, ask for v, take a step, repeat 12 times until t = 0. Mathematically, that's Euler's method solving `dz/dt = v(z, t)`.

```motion-flow-path
```

My "gradient" instinct isn't crazy, though. In diffusion theory, this velocity is tightly linked to the score, the gradient of the log-probability of the data ([Song et al.](https://arxiv.org/abs/2011.13456)). So v does point toward "more like a real image". It's a learned estimate of that direction, produced in one forward pass, not something computed by backprop. I think of it as GPS headings, not a measured slope.

## "And the sampler: why only 12 steps, with CFG 1.0?"

Two settings do most of the work.

- Shift 3.16. The 12 timesteps start evenly spaced, then get pushed toward the noisy end. More of the small steps land early, where the overall layout is decided, and fewer at the end, where it's polishing detail. You can see it in the animation above: tiny steps first, big ones last.
- CFG 1.0 means no classifier-free guidance. Many diffusion models run the DiT twice per step, with and without the prompt, and push the result away from the version without. Ming runs it once per step. That halves the work, and it's why negative prompts aren't supported.

Why a model fine-tuned from Z-Image's undistilled base can get away with 12 steps and no guidance isn't documented. Guidance distillation would explain it, but that's my guess, not a published fact.

## "How is it different from FLUX, Qwen-Image and the rest?"

The biggest architectural difference is how text and image share the transformer. FLUX and Qwen-Image use dual-stream blocks: text and image tokens each keep their own weights and meet only inside attention. Z-Image's S3-DiT, which Ming inherits, concatenates both into one sequence and runs every weight over all of it.

```diagram-single-stream
```

Sharing one parameter set across both modalities is how a 6B model competes with 12–20B ones.

| Model | Design | DiT size | What's different from Ming |
|---|---|---|---|
| Z-Image | Same S3-DiT, dense Qwen3-4B text encoder | 6B | Ming's parent. Ming swaps in an MoE encoder, two conditioning paths and an RGBA VAE, then tunes for design |
| Qwen-Image | Dual-stream MMDiT | 20B | Strong at text too, at over 3× the DiT size |
| FLUX.1 / FLUX.2 [dev] | Dual-stream DiT | 12B / 32B-class | Non-commercial weight licences; Ming is MIT |
| HunyuanImage 3.0 | Large unified model | 80B-class | Far larger, and behind Ming 0.1 on the UI/UX board |
| BAGEL, Janus-Pro | One autoregressive model that reads and draws | varies | A different paradigm, not aimed at layouts |

On Artificial Analysis's text-to-image board (read November 27, 2026), Ming 0.2 scored 1,095 Elo, first among open-weight models, with the next at 1,066. The 95% interval was 1,083–1,107 from under 5,000 votes, so treat the lead as provisional.

## "How was it trained differently?"

Short answer: there's no technical report and no training-data disclosure. What's known comes from the checkpoints and from independent audits, mainly [one detailed teardown of 0.1](https://ai.thesatyajit.com/articles/ming-image-0-1-design) and a file-by-file diff of 0.1 and 0.2 on [this GGUF model card](https://huggingface.co/voltaire321/Ming-Image-0.2-Design-GGUF).

The pattern is assembly, not training from scratch:

| Part | Came from | What happened to it |
|---|---|---|
| Text encoder | Ling-mini-2.0 (Ant) | Reused; identical in 0.1 and 0.2 |
| Connector | Qwen2.5-1.5B (Alibaba) | Trained as the glue; retrained in 0.2 |
| 256 queries + projections | New | Trained; retrained in 0.2 |
| Diffusion transformer | Z-Image base (Tongyi-MAI) | Fine-tuned on design work; retrained in 0.2 |
| RGBA VAE | Qwen-Image-Layered | Reused byte-for-byte |

A few choices make the recipe unusual: an MoE chat model as text encoder where most models use a dense one, two conditioning paths instead of one, a whole 1.5B LLM as the connector instead of a small MLP, and alpha living in the latent from the start. The model is tuned on structured, Figma-style JSON prompts of up to 8K tokens, which is how inclusionAI's own prompt rewriter formats them.

The design fine-tune shows up in numbers. On Artificial Analysis's UI/UX category, Z-Image Base sits at 840 Elo and Ming 0.1 at about 1,083. Version 0.2 kept the same architecture and retrained only the DiT, the connector and the query projections. Which is also a practical warning: always pair the 0.2 text-encoder files with the 0.2 DiT, because the connector moved.

## What I'd take away as an engineer

- Read the parameter count twice. "6B" was a quarter of the weights on disk and over 99% of the compute. Load cost and run cost live in different components, and you plan memory and latency around different numbers.
- Composition beats training from scratch. A frozen LLM, a borrowed painter, a borrowed decoder, and a small trained adapter in the middle. Most of the new work is glue plus a targeted fine-tune.
- Keep a lossy path and an exact path. The 256-query summary and the multi-layer direct path are the same pattern as a summary cache plus the source of truth. You want both when exact strings matter.
- Hoist what doesn't change out of the loop. The context refiner is loop-invariant code inside a 12-iteration loop. Same instinct as caching a prepared statement.
- Ask about the wording, not just the idea. The biggest jump in my understanding came from pushing back on one sentence that didn't add up.

Next, I'm actually playing with it: ComfyUI on a consumer GPU, Figma-style prompts, and a hard look at how often it renders exactly the copy you asked for.

## Further reading

- inclusionAI, [Ming-Image-0.2-Design model card](https://huggingface.co/inclusionAI/Ming-Image-0.2-Design) and [code](https://github.com/inclusionAI/Ming-Image)
- Z-Image Team, [Z-Image: An Efficient Image Generation Foundation Model with Single-Stream Diffusion Transformer](https://arxiv.org/abs/2511.22699), 2025
- [Qwen-Image-Layered](https://arxiv.org/abs/2512.15603), source of the RGBA VAE
- Pan et al., [Transfer between Modalities with MetaQueries](https://arxiv.org/abs/2504.06256), 2025
- Lipman et al., [Flow Matching for Generative Modeling](https://arxiv.org/abs/2210.02747), ICLR 2023
- Liu et al., [Flow Straight and Fast: Rectified Flow](https://arxiv.org/abs/2209.03003), ICLR 2023
- Song et al., [Score-Based Generative Modeling through Stochastic Differential Equations](https://arxiv.org/abs/2011.13456), ICLR 2021
- Rombach et al., [High-Resolution Image Synthesis with Latent Diffusion Models](https://arxiv.org/abs/2112.10752), CVPR 2022
- vLLM-Omni, [Ming-Image serving recipe](https://github.com/vllm-project/vllm-omni/blob/main/recipes/inclusionAI/Ming-Image.md)
- Satyajit Ghana, [Ming-Image-0.1-Design teardown](https://ai.thesatyajit.com/articles/ming-image-0-1-design)

---
title: "Amazon Ergo, Explained: Cheap, Fast, and Not Quite Frontier"
excerpt: "Amazon's first open-weights model uses 1.1 trillion parameters but only 55 billion per token, and mixes local and global attention to stay cheap over a million tokens. It's fast and inexpensive, and still well behind the frontier on long, hard tasks. Part 1 of a series on post-training and model architecture."
date: "2026-12-11"
tags: ["AI/ML"]
cover: "/blog/amazon-ergo-explained/cover.png"
coverAlt: "A token on the left routed into a 16-by-16 grid of small expert cells, where eight cells glow amber and one shared cell glows teal; on the right, a stack of attention layers where every fourth layer spans the full width."
---

On December 1, 2026, at re:Invent, Amazon released Ergo, its first open-weights foundation model. It came out of Amazon Frontier Model Research and is built for one job: writing and fixing code and working through long, multi-step agent tasks with little supervision.

I spent an evening digging into how it works and where it falls short. Here's what I learned.

## The size trick: mixture of experts

Ergo has **1.1 trillion parameters**, but it doesn't use all of them for every token. Each layer holds 256 small specialist networks (experts) plus one shared expert, and a router sends each token to only 8 of them.

That works out to about **55 billion active parameters per token**, roughly 5% of the model. You get the knowledge of a huge model at the running cost of a mid-sized one.

The router is a sigmoid router that picks the top 8 of 256 experts, and each expert uses a ReLU² activation and RMSNorm.

## The clever part: hybrid attention

Normal attention lets every token look at every other token, so cost grows with the square of the context length. At a million tokens, that's brutal.

Ergo splits the work:

- Three out of every four layers are local. They use a sliding window and only look at the last 512 tokens, so their cost stays flat no matter how long the input gets.
- Every fourth layer is global. It sees the whole context. These are the layers that link a function definition at the top of a codebase to a bug a million tokens later.

### RoPE locally, NoPE globally

This is the detail I found most interesting. The local layers use RoPE (rotary position embedding). The global layers use no position encoding at all, called NoPE.

RoPE rotates each token's query and key vectors by an angle that depends on position. When two tokens are compared, the result depends on how far apart they are. That's great up close, where order matters: which variable came right before an equals sign, or whether "not" sits right before a word.

So why not use RoPE everywhere? My first instinct was that RoPE would just have no effect at long range: no benefit, but no harm either. That's wrong. RoPE actively hurts at long distances, for two reasons:

1. It decays. RoPE's built-in tendency is to shrink attention scores as tokens get further apart. Locally that's nice. In a global layer it's the opposite of what you want. If a bug at token 900,000 depends on a definition at token 10, RoPE is nudging the model to pay *less* attention to it.
2. It produces angles the model has never seen. RoPE mixes fast and slow rotations, and the slow ones may never complete a full cycle within the training length. Go past that and the model meets angles it has literally never seen, and attention gets muddled. That's why fixes like YaRN exist to stretch RoPE to longer contexts.

So RoPE at long range isn't neutral. It's a mild handicap that gets worse the further you go.

With no position signal, global attention just asks "what's relevant to me?" based on content, wherever it sits. The model still has a rough sense of order because it's causal: each token only sees what came before it.

The hybrid gives each job to the encoding that suits it. Local layers only ever look 512 tokens back, so RoPE never sees a distance it doesn't know. Global layers use NoPE, so they can connect things a million tokens apart without position getting in the way.

> RoPE is better for precise local structure. NoPE is better for long-range, content-based recall.

## Keeping memory small: fewer KV heads

Ergo has 64 query heads but only 8 key-value heads. That shrinks the KV cache, the working memory the model keeps for each conversation. With a million-token context window, that saving matters a lot.

## Speed: a draft model and custom chips

For speculative decoding, Ergo ships with a small 3.24B-parameter draft model called DSpark that guesses tokens ahead so the big model can generate faster. It runs on Trainium3 plus the new Trainium3SR, an SRAM-based chip built for decoding. Bezos cited 2,200 output tokens per second.

Honestly, most of these pieces were borrowed from earlier models. What's new is the combination, and pairing it with Amazon's own silicon.

## How it stacks up

One correction to my own framing: Ergo isn't really a general-purpose model. It's built for coding and agent tasks, and the evaluations are set up around that.

### What Amazon did well

- On Bedrock it costs $1 per million input tokens and $3 per million output tokens, at over 400 tokens per second.
- On Amazon's own software task, Ergo took 14.3 minutes and $1.41. Opus 5.5 took 49.9 minutes and $14.12.
- On DeepSWE, which measures real code changes, it slightly beats Opus 5.5 and GPT-6 Astra.
- Amazon says it built the infrastructure behind Ergo from scratch in 11 months.

### Where it falls short

- It isn't the best open model. Kimi K3.1 Pro beats it on 8 of the 12 benchmarks Amazon reports.
- It's hard to verify. Most wins are on Amazon's own held-out tests, and there's no technical report yet.
- On Amazon's ultra-long-horizon test it scores 20.5, versus 60.1 for Opus 5.5 and 72.6 for Fable 5.2.
- It scores 21.3 on Terminal-Bench Science.
- Reviewers found a 23% hallucination rate and a lot of wordiness, which eats into the per-token savings.
- It's text-only, so it can't read images or screenshots.
- The license bans modifying the model to disable its safety mechanisms, which some developers pushed back on.

## Why do closed models win on long tasks?

If everyone is using mixture of experts and some form of sparse attention, why do Opus and GPT-6 Astra crush Ergo on long-horizon work?

The honest answer: nobody outside those labs knows, because the architectures aren't published. But architecture probably isn't the main difference. The more likely factors are:

- Post-training, especially reinforcement learning on long agentic tasks, where models learn to plan, check their work, and recover from mistakes over hundreds of steps.
- Data quality.
- Scale, possibly with more active parameters per token than Ergo's 55B.

Ergo's 23% hallucination rate hints at the same story: errors compound. A model that makes small mistakes falls apart by step two hundred.

## The big picture

Amazon went after **efficiency rather than raw intelligence**. The architecture is engineered to be cheap and fast over huge contexts, which makes sense for agent loops that call the model again and again. On the hardest reasoning, though, it's still well behind the frontier.

The secret ingredient for long tasks seems to be less about clever layers and more about training recipes. That's what the next post is about.

*Next in the series: [Post-Training After RLVR: What Labs Are Doing in 2026](/blog/post-training-after-rlvr)*

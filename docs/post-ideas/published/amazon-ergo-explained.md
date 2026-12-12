---
title: "Amazon Ergo, Explained: Cheap, Fast, and Not Quite Frontier"
date: 2026-12-11
tags: [llm-architecture, mixture-of-experts, attention, amazon-ergo]
series: "Post-training & model architecture"
part: 1
---

# Amazon Ergo, Explained: Cheap, Fast, and Not Quite Frontier

On December 1, 2026, at re:Invent, Amazon released **Ergo**, its first open-weights foundation model. It came out of Amazon Frontier Model Research and is built for one job: writing and fixing code and working through long, multi-step agent tasks with little supervision.

I spent an evening digging into how it works and where it falls short. Here's what I learned.

## The size trick: mixture of experts

Ergo has **1.1 trillion parameters**, but it doesn't use all of them for every token. Each layer holds **256 small specialist networks** (experts) plus **one shared expert**, and a router sends each token to only **8** of them.

That works out to about **55 billion active parameters per token**, roughly 5% of the model. You get the knowledge of a huge model at the running cost of a mid-sized one.

A few details:

- The router is a **sigmoid router** that picks the top 8 of 256 experts.
- Each expert uses a **ReLU²** activation and **RMSNorm**.

## The clever part: hybrid attention

Normal attention lets every token look at every other token, so cost grows with the **square** of the context length. At a million tokens, that's brutal.

Ergo splits the work:

- **3 out of every 4 layers are local.** They use a sliding window and only look at the last **512 tokens**, so their cost stays flat no matter how long the input gets.
- **Every 4th layer is global.** It sees the whole context. These are the layers that link a function definition at the top of a codebase to a bug a million tokens later.

### RoPE locally, NoPE globally

This is the detail I found most interesting. The local layers use **RoPE** (rotary position embedding). The global layers use **no position encoding at all**, called **NoPE**.

**How RoPE works:** it rotates each token's query and key vectors by an angle that depends on position. When two tokens are compared, the result depends on how far apart they are. That's great up close, where order matters: which variable came right before an equals sign, or whether "not" sits right before a word.

**Why not RoPE everywhere?** My first instinct was that RoPE would just have *no effect* at long range: no benefit, but no harm either. That's wrong. RoPE actively hurts at long distances, for two reasons:

1. **Decay.** RoPE's built-in tendency is to shrink attention scores as tokens get further apart. Locally that's nice. In a global layer it's the opposite of what you want. If a bug at token 900,000 depends on a definition at token 10, RoPE is nudging the model to pay *less* attention to it.
2. **Unseen angles.** RoPE mixes fast and slow rotations. The slow ones may never complete a full cycle within the training length. Go past that and the model meets angles it has literally never seen, and attention gets muddled. That's why fixes like **YaRN** exist to stretch RoPE to longer contexts.

So RoPE at long range isn't neutral. It's a mild handicap that gets worse the further you go.

**How NoPE helps:** with no position signal, global attention just asks "what's relevant to me?" based on content, wherever it sits. The model still has a rough sense of order because it's causal: each token only sees what came before it.

The hybrid gives each job to the encoding that suits it. Local layers only ever look 512 tokens back, so RoPE never sees a distance it doesn't know. Global layers use NoPE, so they can connect things a million tokens apart without position getting in the way.

> **RoPE is better for precise local structure. NoPE is better for long-range, content-based recall.**

## Keeping memory small: fewer KV heads

Ergo has **64 query heads but only 8 key-value heads**. That shrinks the **KV cache**, the working memory the model keeps for each conversation. With a million-token context window, that saving matters a lot.

## Speed: draft model and custom chips

- **Speculative decoding:** Ergo ships with a small **3.24B-parameter draft model called DSpark** that guesses tokens ahead so the big model can generate faster.
- **Custom hardware:** it runs on **Trainium3** plus the new **Trainium3SR**, an SRAM-based chip built for decoding. Bezos cited **2,200 output tokens per second**.

Honestly, most of these pieces were borrowed from earlier models. What's new is the combination, and pairing it with Amazon's own silicon.

## How it stacks up

One correction to my own framing: Ergo isn't really a general-purpose model. It's built for coding and agent tasks, and the evaluations are set up around that.

### What Amazon did well

- **Price and speed.** On Bedrock it costs **$1 per million input tokens and $3 per million output tokens**, at over 400 tokens per second.
- **Cost on real work.** On Amazon's own software task, Ergo took **14.3 minutes and $1.41**. Opus 5.5 took **49.9 minutes and $14.12**.
- **Real code changes.** On **DeepSWE** it slightly beats Opus 5.5 and GPT-6 Astra.
- **Execution.** Amazon says it built the infrastructure behind Ergo from scratch in **11 months**.

### Where it falls short

- **Not the best open model.** Kimi K3.1 Pro beats it on **8 of the 12** benchmarks Amazon reports.
- **Hard to verify.** Most wins are on Amazon's own held-out tests, and there's **no technical report** yet.
- **Long, hard tasks.** On Amazon's ultra-long-horizon test it scores **20.5**, versus **60.1** for Opus 5.5 and **72.6** for Fable 5.2.
- **Science.** It scores **21.3** on Terminal-Bench Science.
- **Verbose and error-prone.** Reviewers found a **23% hallucination rate** and a lot of wordiness, which eats into the per-token savings.
- **Text-only.** It can't read images or screenshots.
- **License strings.** It bans modifying the model to disable its safety mechanisms, which some developers pushed back on.

## Why do closed models win on long tasks?

If everyone is using mixture of experts and some form of sparse attention, why do Opus and GPT-6 Astra crush Ergo on long-horizon work?

The honest answer: nobody outside those labs knows, because the architectures aren't published. But architecture probably isn't the main difference. The more likely factors are:

- **Post-training**, especially reinforcement learning on long agentic tasks, where models learn to plan, check their work, and recover from mistakes over hundreds of steps.
- **Data quality.**
- **Scale**, possibly with more active parameters per token than Ergo's 55B.

Ergo's 23% hallucination rate hints at the same story: errors compound. A model that makes small mistakes falls apart by step two hundred.

## The big picture

Amazon went after **efficiency rather than raw intelligence**. The architecture is engineered to be cheap and fast over huge contexts, which makes sense for agent loops that call the model again and again. On the hardest reasoning, though, it's still well behind the frontier.

The secret ingredient for long tasks seems to be less about clever layers and more about training recipes. That's what the next post is about.

---

*Next in the series: [Post-Training After RLVR: What Labs Are Doing in 2026](./post-training-after-rlvr.md)*

<!-- Personal note: add your own take or a line on why this caught your eye as a PayPal engineer. -->

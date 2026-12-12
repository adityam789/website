---
title: "How On-Policy Distillation Actually Works"
date: 2026-12-11
tags: [post-training, distillation, transformers, jepa]
series: "Post-training & model architecture"
part: 3
---

# How On-Policy Distillation Actually Works

In the [last post](./post-training-after-rlvr.md) I covered **MOPD**, multi-teacher on-policy distillation, as the big post-training shift of 2026. Here I want to go a layer deeper: what actually happens mechanically, how it handles chain-of-thought, why grading 1,000 tokens is cheap, and how it differs from the teacher-student setup in JEPA.

First, a clarification I needed myself: **MOPD is a training recipe, not an architecture.** The model's layers stay the same. What changes is how it learns.

## The recipe in three stages

1. **Branch into specialists.** Take a shared base model and post-train several copies separately: math with verifiable rewards, code against test suites, tool use in agent environments. Each run optimizes one thing, so they don't fight. (In a single mixed run, getting better at code often makes math worse.)
2. **The student writes its own answers.** A fresh copy of the base model tackles prompts from every domain. That's the *on-policy* part: it learns from its own attempts, not by copying the teacher's polished answers.
3. **The matching teacher grades every token.** Math prompts go to the math teacher, code prompts to the code teacher. The *multi-teacher* bit is just routing.

The cost: you have to train and serve several teachers. The payoff: dense feedback on every token and much less interference between skills.

## What the teacher actually hands back

The teacher doesn't really return a loss. It returns **its own probability distribution over the vocabulary at every position**.

Here's the flow:

1. The student generates a sequence.
2. That exact sequence (prompt plus every student token) goes through the **frozen** teacher.
3. Thanks to **teacher forcing**, at each position the teacher gives its view of what should come next, given everything the student wrote so far.
4. The loss at each token is the **reverse KL divergence** between student and teacher distributions. In the simplest version, it's the student's log-probability of the token it picked minus the teacher's log-probability of that same token.

If the teacher thinks the student's token was unlikely, that position gets a big penalty.

## How the student updates

Ordinary gradient descent. Two equivalent ways to think about it:

- Treat the per-token log-ratio as a **reward** that's negative wherever the student strayed, and take a **policy-gradient** step.
- Or simply **backpropagate the KL** through the student's logits.

Either way, sum or average over positions, backprop through the student, and step with Adam. **The teacher gets no gradient at all.**

## What about chain-of-thought?

My first thought: if both models are reasoning models, the intermediate "thinking" tokens shouldn't matter, only the final answer should. That would be true for a reward on the final answer, like RLVR.

But that's exactly the point here. **Reasoning tokens are tokens like any others, so they get graded too.** If the student's reasoning takes a wrong turn at step five, the teacher assigns low probability *right there*, and that exact spot gets corrected. That's why it's so much denser than RLVR for reasoning.

One catch: the teacher is grading whether **it** would have written that token, not whether the token is actually *correct*. So the student learns to reason like the teacher, which usually helps, but it also inherits the teacher's style and blind spots.

## "Every position" and the single forward pass

"Every position" means every token in the sequence. If the student writes *"the answer is 42"*, that's about four tokens, so four positions:

- At position 1, the teacher sees only the prompt and gives a distribution over the next word.
- At position 2, it sees the prompt plus "the" and does it again.
- And so on to the end.

So a 1,000-token chain of thought gets **1,000 separate teacher opinions**, and a transformer produces all of them in a **single forward pass**.

### Wait, isn't a transformer autoregressive?

This tripped me up. The key distinction:

> **Generating is autoregressive. Scoring isn't.**

When the student *writes*, it goes one token at a time, because it can't know token 2 until it picks token 1. But by the time the teacher sees the sequence, it already exists. Nothing has to be chosen, only judged.

So all 1,000 tokens go in together. The **causal attention mask** makes sure position 50 can only see positions 1–49, exactly as during generation. Every position computes its next-token prediction in parallel. It's the same trick pretraining uses to train on whole documents at once.

### Is that just 1,000 passes in a batch?

Close, but it's better than that. Picture the input as a **1,000 × d matrix**, one row per token. Each layer is a few big matrix multiplications over all rows at once. Attention builds a **1,000 × 1,000** score matrix, and the mask blanks out the upper triangle so no row sees the future.

Compare that with literally running 1,000 separate sequences of length 1, 2, 3 … 1,000. That's about **half a million rows**, mostly recomputing the same prefixes. In the single pass, each token's hidden state is computed **once** per layer and reused. It's mathematically equivalent to 1,000 separate passes, with all the shared work done once. Same reason a **KV cache** speeds up generation.

So: many rows, parallel across positions, but **one pass**.

## How this differs from JEPA's teacher-student

JEPA (and BYOL and DINO before it) also has a "teacher" and a "student," so I wondered how it compares. They're very different beasts.

| | **JEPA / BYOL / DINO** | **On-policy distillation** |
| --- | --- | --- |
| Who is the teacher? | A slowly lagging copy of the student | A separate, already stronger model |
| How does the teacher update? | Exponential moving average (EMA) of the student's weights | It doesn't. It's frozen |
| What's being matched? | Representations of a masked or augmented view, in latent space | Next-token probability distributions, in output token space |
| Where does the data come from? | Augmented or masked inputs | The student's own generated samples |
| Main risk | **Collapse**: both output the same constant vector, which trivially "matches" | Inheriting the teacher's style and blind spots |
| How the risk is handled | Stop-gradient, EMA lag, predictor asymmetry, regularizers that keep embeddings spread out | Not needed; the target is fixed and meaningful |
| Goal | Self-supervised representation learning | Transferring skill from an expert into a student |

In JEPA, knowledge flows only through the gradient into the student, and the teacher just drifts along behind it. In on-policy distillation, the teacher is a fixed target, so collapse isn't a risk.

## The takeaway

On-policy distillation works because it combines two good ideas: the student learns from **its own mistakes** (on-policy), and it gets a **dense, per-token signal** from an expert instead of one pass/fail score. Transformers make that grading cheap, because scoring a finished sequence is one parallel pass.

That's why it's being called the successor to RLVR, and why recipes like MOPD are spreading across open models.

---

*Previous in the series: [Post-Training After RLVR](./post-training-after-rlvr.md) · [Amazon Ergo, Explained](./amazon-ergo-explained.md)*

<!-- Personal note: maybe add a diagram of the student → frozen teacher → per-token KL loop. -->

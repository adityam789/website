---
title: "Post-Training After RLVR: What Labs Are Doing in 2026"
excerpt: "RLVR is the default now. What comes after it: rubric rewards, per-token self-distillation, RL without labels, merging specialist models, and Nathan Lambert's six open problems. Part 2 of a series on post-training and model architecture."
date: "2026-12-11"
tags: ["AI/ML"]
cover: "/blog/post-training-after-rlvr/cover.png"
coverAlt: "A timeline with four stops labelled RLHF 2022, RLVR 2024, distill 2026 and on the job 2027; three teal teacher boxes feed curved lines into the glowing amber 2026 stop, and a dotted line runs on to an open circle for 2027."
---

In the [last post](/blog/amazon-ergo-explained) I landed on a conclusion: what separates frontier models on long, hard tasks probably isn't clever layers, it's post-training. So what does post-training look like now?

RLVR (reinforcement learning with verifiable rewards) is the obvious starting point. Quick history: the name comes from the Tülu 3 work in late 2024, and DeepSeek-R1 made it famous in 2025. The idea is to train on tasks where success can be checked automatically, like passing tests or getting a math answer right, instead of relying only on human preference ratings.

By 2026, RLVR is the default. The interesting question is what comes after it.

## Rewards for tasks with no single right answer: rubrics

This is the biggest shift. Instead of a checker that says right or wrong, an **AI judge scores answers against a weighted rubric**. Each rubric breaks "a good answer" into explicit criteria, a model judges each one, and the scores roll up into a single reward. That lets RL work in areas with no single correct answer.

The 2026 versions add a few twists. *Rubric-ARM* trains a rubric generator and a judge together with RL, treating rubric-writing as something the system learns. The judge also doesn't need to be great: one paper, *A Cheap Verifier is Good Enough*, found post-training holds up even when some rewards are wrong.

The catch is cost and gaming. Every rollout needs several judge calls, and the model being trained learns to exploit the judge's blind spots. That's reward hacking.

## Denser signals: self-distillation

Plain RLVR gives one score for a whole answer, so every token gets the same credit. On-policy self-distillation gives feedback on *every token*.

The same model plays teacher and student. The teacher copy sees the answer; the student copy sees only the problem. Training shrinks the gap between them token by token.

The common 2026 recipe uses both: self-distillation for detailed per-token guidance, then rubric-scored GRPO for the final outcome.

## RL without labels

Unsupervised RLVR tries to scale RL without human-provided answers, for example by treating the model's own majority vote as the "correct" answer.

The catch, from an ICLR 2026 paper: this mostly **amplifies what the model already believes** instead of correcting it. It's safe at small scale but tends to collapse at large scale.

## Understanding what RL actually does

There's a live debate: does RL teach new skills, or just strengthen ones the base model already had? The emerging answer is *it depends on what the base model can already do*. That's pushing attention back to mid-training, getting the model into a state where RL works well.

A neat efficiency finding: weights move almost linearly during RL, so you can predict a later checkpoint from early ones. One method, AlphaRL, gets about 96% of the gains at 40% of the training.

## What Nathan Lambert says comes next

Nathan Lambert, the person behind Tülu 3 and now running the post-training non-profit Trillium Labs, gave a talk at Cornell's CS AI seminar on November 20: *"Pushing Frontiers in Open Language Model Post-Training"* (on YouTube as *"Today's Most Impactful Post-Training Research Directions"*). A few ideas stood out.

### The recipe keeps changing

- 2022–23: the InstructGPT three-step of supervised fine-tuning, a reward model, then RL.
- 2024: more stages, plus RLVR.
- 2025: DeepSeek-R1 makes large-scale RL the centerpiece.
- 2026: the recipe splits into many specialist models that get merged back into one.

He sees a major new technique roughly every two years: RLHF and DPO (2022–23), RLVR and tool use (2024–25), and on-policy distillation (2026–27).

### RL now eats the compute

Per SemiAnalysis estimates he cited, pretraining's share of compute at OpenAI and Anthropic combined fell from **67% to 7%**, while post-training and RL rose from **5% to 55%**.

### MOPD: merging specialists

The 2026 merging step is MOPD, multi-teacher on-policy distillation. Instead of one RL run trying to make a single model good at everything:

1. Branch a shared base model into specialist teachers: one RL'd on math, one on code, one on agent tasks. Trained separately, they don't interfere.
2. A student model writes its own answers to prompts from every domain.
3. The matching teacher grades each answer token by token, and the student is pulled toward the teacher's distribution.

This avoids the usual seesaw, where pushing RL on code makes math worse. Xiaomi's MiMo-V2-Flash introduced it, and DeepSeek V4 and Nemotron 3 Ultra have since adopted it. The mechanics deserve their own post, which is part 3.

### "Post-post-training"

Getting a model's core reasoning right now costs on the order of $50M+ a year. So more teams start from an already post-trained model and adapt it to a domain, harness, or efficiency target. For example, Harvey post-trained Kimi K3 for legal work.

### His six open problems

From least to most compute-hungry:

1. Harness design: how models manage their own context and memory for a task.
2. Character training: how models get values and personality, and how that carries into agent actions.
3. Open RL environments: post-training has no shared public data pool like pretraining did.
4. Reasoning efficiency: his *Never Give Up* paper keeps sampling when every attempt is wrong, spending compute on the hardest problems instead of the easy ones.
5. Scaling laws for RL: predicting a big run from small ones.
6. Multi-agent scaling laws: the science of teams of models and sub-agents.

He also touched on recursive self-improvement, citing Anthropic data that the share of its R&D tasks led by Claude rose from under 1% to 26% in 2026. His take: LLMs speed up output but barely speed up understanding. The valuable part of research is still the small insight that actually matters.

## Looking at 2027: continual learning

The frontier going forward is models that **keep improving from their own experience after deployment**. It's still unsolved:

- A June 2026 benchmark, CL-Bench, found that simply putting past experience in context beats dedicated memory systems, and that frontier models tend to cling to wrong early beliefs even after feedback.
- Naively updating weights tends to damage existing capabilities, which is why frontier systems haven't adopted it widely.
- A hopeful sign: an ICLR paper (*Reward Is Enough: LLMs Are In-Context RL Learners*) showed models can already do a kind of RL inside the context window, improving from reward signals alone with no weight updates.

## In one line

> 2025 was about verifiable rewards. 2026 is about rubrics, denser signals, and merging specialists. 2027 is shaping up to be about models that learn on the job.

## Further reading

- [A Cheap Verifier is Good Enough: LLM Post-training is Robust to Erroneous Rewards](https://arxiv.org/abs/2609.33467)
- [Alternating Reinforcement Learning for Rubric-Based Reward Modeling](https://arxiv.org/abs/2602.01511) (Rubric-ARM)
- [How Far Can Unsupervised RLVR Scale LLM Training?](https://arxiv.org/abs/2603.08660) (ICLR 2026)
- [On Predictability of Reinforcement Learning Dynamics for Large Language Models](https://arxiv.org/abs/2510.00553) (AlphaRL, ICLR 2026)
- [Continual Learning Bench](https://arxiv.org/abs/2606.05661)
- [Reward Is Enough: LLMs Are In-Context Reinforcement Learners](https://arxiv.org/abs/2506.06303) (ICLR 2026)
- Nathan Lambert, [Pushing Frontiers in Open Language Model Post-Training](https://natolambert.com/slides/2026/cornell-post-training/talk) (slides) and [his Interconnects write-up](https://www.interconnects.ai/p/my-recent-talks-on-the-state-of-post)

*Next in the series: how on-policy distillation actually works (coming soon).*

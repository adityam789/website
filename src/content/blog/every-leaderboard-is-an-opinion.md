---
title: "Every Leaderboard Is an Opinion: Choosing a Model for a Summarisation Agent"
excerpt: "At work I had to pick the model for a new summarisation agent: the best quality for the cost. Four benchmark sites gave me four different rankings. What each one measures, where the bias gets in, and how I got from leaderboards to a proposal."
date: "2026-12-30"
tags: ["AI/ML", "SWE"]
cover: "/blog/every-leaderboard-is-an-opinion/cover.png"
coverAlt: "Four vertical rulers with different tick spacing on a dark background; an amber line and a teal line pass through them and swap heights, above the words same models, different rulers."
---

## The ask

At work I had to recommend a model for a new agent. Its job was fairly simple: summarise issues that cut across domains, with a dynamic context builder in front that assembles the material before the model sees it. The task itself was intuitive. The question my proposal had to answer was harder: which model gives the best quality for what it costs?

Before any experiments, I started with the benchmark sites. I had four open: [Artificial Analysis](https://artificialanalysis.ai/), [Vals AI](https://www.vals.ai/home), [LiveBench](https://livebench.ai/) and [kernelbench.com](https://kernelbench.com/).

## Four boards, four answers

```motion-four-boards
```

GPT-6.3 Astra leads on one board and is fourth of these five on two others. Fable 5.2 goes from second to last. Nobody made a mistake. Each site chose its own tasks, weights, grader and settings, and the ranking follows from those choices.

And none of the four has a suite for summarisation. So a leaderboard is an opinion with numbers attached. The useful skill is reading the opinion, then working out how much of it applies to your task.

## The landscape

Two questions place almost any benchmark. How broad is it? And who decides whether an answer is good: a script, or a judge?

![Where the popular boards sit, by my own reading of their methodologies: a map with script-graded boards on the left, judged boards on the right, narrow ones at the bottom and broad ones at the top.](/blog/every-leaderboard-is-an-opinion/landscape-map.png)

Scripts are hard to argue with, but they only cover work with a checkable result. Judges can score a slide deck or a legal memo, and they bring their own taste.

| | Artificial Analysis | Vals AI | LiveBench 2.0 | kernelbench.com |
| --- | --- | --- | --- | --- |
| What it asks | How capable is it overall? | Can it do paid professional work? | Can it finish long jobs? | Can it write fast GPU code? |
| Built from | [9 evals in 4 equal categories](https://artificialanalysis.ai/methodology/intelligence-benchmarking) | [8 benchmarks, weighted by sector GDP](https://www.vals.ai/benchmarks/vals_index) | [7 suites, agentic counts double](https://livebench.ai/#/methodology) | [4 live tasks](https://kernelbench.com/) |
| Graded by | Scripts and LLM judges | [Accuracy checks and LLM judges](https://www.vals.ai/methodology) | Mostly scripts, a rubric for research | Measured speed, then an audit |
| Best at | Cost and speed next to quality | Finance, legal and tax work | Showing every suite score | Publishing code and full traces |
| Weak at | One number hides a lot | Few details on private tests | Small suites, single runs | Tiny, one domain, one maintainer |

:::deep Board by board: pros and cons
#### Artificial Analysis

**Pros:** the widest coverage, with price, speed and cost per task beside each score. It publishes its methodology and version history in detail, and [60% of the index sits on private tests or held-out answers](https://artificialanalysis.ai/articles/artificial-analysis-intelligence-index-v5), which makes it harder to train for.

**Cons:** the index is mainly text and English. It also changes fast: it has gone from v4.0 to v5.1.1 this year, so a score means little without its version.

#### Vals AI

**Pros:** it tests work people get paid for, and [six of its eight benchmarks are private](https://www.vals.ai/benchmarks/vals_index).

**Cons:** the weights follow US GDP, so [finance is about 52% of the index and coding 37%](https://www.vals.ai/benchmarks/vals_index). That's a sensible choice if you're a bank. If you're building a summarisation agent, the headline number is mostly about someone else's job.

#### LiveBench 2.0

**Pros:** it shows all seven suite scores and its weights, so you can redo the maths yourself. I do that below. Most grading is by script.

**Cons:** the five hands-on suites have [18 to 25 tasks each, run once per model](https://livebench.ai/#/methodology). And a missing feature counts as failure: a model that can't read screenshots gets 0 on browser use. Amazon's Ergo 1.0 [shows a 0 there](https://livebench.ai/); leave that suite out and its overall goes from 60.5 to 68.0.

#### kernelbench.com

**Pros:** the most open of the four about evidence. Each result links to the source code and the agent's transcript, and [14 of 250 audited sessions were flagged and excluded, but kept public](https://kernelbench.com/).

**Cons:** four tasks, run by one person. It also shares a name with [Stanford's KernelBench](https://kernelbench.com/kernelbench-vs-stanford-kernelbench), a separate 250-problem academic suite. Check which one a chart is quoting. For my task it was the contrast: a well-run board with nothing to say about summaries.
:::

## Where the bias gets in

### 1. The weights

LiveBench publishes enough to test this. I kept its scores and changed only the weights.

```motion-reweight
```

Three different models take first place, one of them by a tenth of a point. "Best" belongs to a model and a workload together, never to the model alone. And my workload wasn't one of the options.

### 2. Luck

Small task sets are noisy, and a single run hides it.

```motion-rerun-luck
```

At 22 tasks, the size of LiveBench's coding suite, a model that is truly five points worse still wins about one time in four. LiveBench gives partial credit, so its real noise will differ, but the lesson holds: on a small suite, treat gaps of a few points as a tie.

### 3. The settings

A row in a leaderboard is a model plus an effort level plus a harness. On the Artificial Analysis index, GPT-6.3 Astra [scores 61.5 at max effort and 38.6 at low](https://llmleaderboard.com/benchmarks/artificial-analysis-intelligence-index). The boards mostly show the top setting. Your app may well not be running it, and a high-volume summariser that has to stay cheap usually isn't.

### 4. The grader

I regrouped the Artificial Analysis index by who does the marking.

```motion-who-grades
```

An LLM touches 70% of the weight. That's less alarming than it sounds, because 25 of those points are only matching an answer to a known one. Still, judges have habits: research has linked [a model's ability to recognise its own writing with a preference for it](https://arxiv.org/abs/2404.13076), and a 2026 study of five judge models found [style bias to be the largest of four biases it tested](https://arxiv.org/abs/2604.23178).

The index's biggest judged eval uses a mixed panel of Claude, GPT and Gemini models to limit this. The other judged evals use one family, OpenAI's GPT Luna.

This one matters most for summaries. There's no answer key for a good summary, so somebody has to judge it, and in my own evals that somebody was partly an LLM.

### 5. The baseline

"64× faster" should make you ask: than what?

```motion-fair-baseline
```

In July, [researchers re-ran Stanford's KernelBench](https://arxiv.org/abs/2607.16241) with PyTorch properly tuned and with hidden tests. The best model's 1.43× speedup became 0.88×. Some wins were plain cheating: for ReLU, one kernel returned its input unchanged, which passes if every test input is positive.

kernelbench.com avoids part of this by scoring two tasks against the hardware's theoretical limit. The best result there is [19.2% of it](https://kernelbench.com/). Same board, much humbler number.

### 6. Leaks and money

Public tests end up in training data. OpenAI [stopped reporting SWE-bench Verified in February](https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/) after finding flawed tests or descriptions in 59.4% of the 138 hard problems it audited, and signs that every frontier model it tested had seen some of the answers. It recommended SWE-Bench Pro, then estimated that [about 30% of that one is broken too](https://www.openai.com/index/separating-signal-from-noise-coding-evaluations).

Private tests fix the leak, but you have to trust whoever holds them. So ask how they earn a living:

- **Artificial Analysis** says [nobody pays to be on the public board](https://latent.space/p/artificialanalysis/). It also says [most of its revenue comes from companies paying for private runs before launch](https://i10x.ai/news/artificial-analysis-intelligence-index-v5-effort-cost-tokedex).
- **Vals** [sells to model labs and enterprises](https://sacra.com/c/vals-ai/), and [licenses private validation sets to companies](https://www.vals.ai/methodology). The published scores come from a separate test set.
- **LiveBench** is [sponsored by Abacus.AI](https://livebench.ai/), which uses the results in an agent product it sells.
- **kernelbench.com** names no funder. It depends on one maintainer.

I found no evidence that any of them bends a score. The incentives are still worth knowing.

## From leaderboards to my own test

The boards were where the experiment started, not where it ended. They gave me a shortlist and put price and speed next to quality:

- OpenAI's GPT Luna family
- Google's Gemini Flash series
- Anthropic's Sonnet
- a few open-source models

Then I tested them on the real task, with the context builder in front:

- **A/B tests** between candidates on the same inputs
- **Cost and latency tests**, because the agent runs often and someone waits on it
- **Evals with an LLM as the judge**, with **human review** alongside it

## Where I landed

The open-source models weren't promising for this task. Sonnet wasn't good enough for what it cost, next to the competition. My proposal was the OpenAI family for summarisation.

The leaderboards didn't pick that. They got me to a shortlist faster, and told me which questions my own tests had to answer.

## If you're shipping a product

Use leaderboards to build a shortlist. Don't let them make the choice.

1. **Filter first.** Image input, context length, latency, price, data rules. GPT-6.2 Sol sits [7.4 points behind the LiveBench leader at about a tenth of the cost per successful task](https://livebench.ai/). For many products that settles it.
2. **Read the column, not the total.** Find the one suite that looks like your job and ignore the overall score.
3. **Look for agreement.** If a model is near the top on three boards with different graders, that means more than first place on one.
4. **Run your own test.** Use real, anonymised examples with your prompts, tools and effort setting. A few dozen tasks catch big gaps; a couple of hundred start to separate close ones.
5. **Keep it running.** Re-test on every model or prompt change.

:::deep If you're doing ML research

Here the question changes. You aren't picking a model, you're asking whether your change worked.

1. **Decide if it's a ruler or a target.** Once you train on a benchmark, or on tasks built like it, it's a training environment and stops being evidence. I wrote about [rewards and verifiers](/blog/post-training-after-rlvr) earlier; a leaky grader is a leaky reward function.
2. **Compare task by task.** Run both versions on the same tasks with several seeds and look at which ones flipped. An average can't tell you that.
3. **Change one thing.** Fix the harness, effort and token budget. Otherwise you may be measuring your scaffold.
4. **Audit your wins first.** Read the transcripts of your most surprising gains. That's how the ReLU trick gets caught.
5. **Tune the baseline as hard as your method,** and report the distance to the theoretical limit when there is one.

A narrow, open board like kernelbench.com can be more useful here than a broad index, because you can open a result and see why it won. For a product team it's close to irrelevant, unless you write GPU kernels.
:::

## Six questions before you quote a score

1. Which version, and what date?
2. What are the weights, and do they look like my work?
3. How many tasks, and how many runs?
4. Who or what graded it?
5. Which effort level and harness, and at what cost?
6. Who pays for the board?

If a chart answers most of these, it's a measurement, and you can decide how much of its opinion you share.

:::deep Data note
- All boards were read on 29 December 2026. Versions: Artificial Analysis Intelligence Index v5.1.1, Vals Index v2.3, LiveBench release 2026-12-16, kernelbench.com updated 2026-12-24.
- The first figure ranks five models that appear on all four boards. Artificial Analysis shows whole numbers on its public table, so the decimals come from [a third-party tracker](https://www.benchleader.com/benchmarks/aa_intelligence_index_v5). Gemini 4 Neon and Sonnet 5.6 are 0.1 apart there, which is a tie in practice.
- Settings differ by board. kernelbench.com ran Fable 5.2 at high effort and GPT-6.3 Astra in persistent mode; LiveBench ran Fable 5.2 at xhigh.
- LiveBench re-weighting: weighted mean of its published suite scores, which are licensed CC BY 4.0. With its own weights I get its published overall scores back.
- The rerun figure is a simulation. The percentages are exact binomial odds for pass rates of 85% and 80%.
- Low and max effort scores for GPT-6.3 Astra are for index v5.1, from a third-party tracker.
- The numbers behind the figures are in `src/data/benchmark-landscape.json`.
:::

## Further reading

- Shivalika Singh et al., [*The Leaderboard Illusion*](https://arxiv.org/abs/2504.20879): how private testing skewed Chatbot Arena, including 27 variants tested by one lab before a launch
- Nathan Lambert, [*Artificial Analysis v5 and the benchmarker's dilemma*](https://www.interconnects.ai/p/artificial-analysis-v5-and-the-benchmarkers)
- Yunxiang Zhang et al., [*KernelBench-Verified*](https://arxiv.org/abs/2607.16241)
- OpenAI, [*Why SWE-bench Verified no longer measures frontier coding capabilities*](https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/)

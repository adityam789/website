---
title: "Dreaming Is RL With a Good Memory"
excerpt: "Dream-RSI lets an AI agent improve by replaying its own past searches. Reading it, I kept asking: isn't this just RL with a cache? Mostly yes, and that's exactly why it's clever. What it buys is speed, not smarts, and that distinction matters."
date: "2026-12-16"
tags: ["AI/ML"]
cover: "/blog/dreaming-is-rl-with-a-good-memory/cover.png"
coverAlt: "TODO: cover image not made yet."
---

<!--
Draft for Claude Code. Before publishing:
- [?] "maths gains in the fourth decimal place": check the paper's maths tables.
- [?] "some held-out Lasso datasets got slower": check the paper.
- [?] Confirm the 3,587.1 → 2,931.0 ms / 550 → 317 calls result is the Lasso task (VentureBeat says "six datasets", Gemini-3.1-Pro).
- [?] Confirm the harness run skipped the fixed-policy baseline over cost (> $100k).
- Sources: arXiv 2609.14858 (https://arxiv.org/pdf/2609.14858), project repo (https://github.com/zhengkid/Dream-RSI), VentureBeat coverage (https://venturebeat.com/ai/googles-dream-rsi-cuts-discovery-agent-calls-up-to-162x-by-replaying-searches-it-already-ran).
-->

## An agent that dreams

A team from Google, Google DeepMind, the University of Maryland and the University of Virginia put out a paper in September called *Dream-RSI: Recursive Self-Improvement through Evolving Worlds*. The pitch on the repo is one of the best opening lines I've read this year:

> An agent must dream to recursively self-improve. History is the world it dreams in.

I loved that. Then, about two pages in, the engineer in me started arguing back. Learn from past experience, score yourself on a reward, try a better strategy next time. Hasn't reinforcement learning been doing this for decades? What exactly is new here?

This post is me working through that question. Spoiler: my skepticism was half right, and the half where it was wrong is the interesting part.

## What Dream-RSI actually does

RSI stands for **recursive self-improvement**: a system that improves itself in a loop, where each round's output feeds the next round.

The first thing that surprised me is *what* gets improved. It's not the model. The coding agent underneath, the thing that actually writes GPU kernels or solvers, stays completely frozen. What improves is the **exploration policy** sitting on top of it: a lightweight layer that decides which branches of the search to expand, how many attempts to run in parallel, and when to give up on a line of attack.

The loop has three moves:

1. **Explore online.** The current policy drives the agent for real. Every attempt becomes a node in a *discovery tree*, with its real, evaluated result attached.
2. **Dream offline.** That tree becomes a *replay world*. Candidate policies are tested against it: "if I had searched this way instead, how would I have done?" No new agent calls, no new evaluations.
3. **Redeploy.** The best policy goes back online, explores for real, and its new tree joins the pool for the next round of dreaming.

And the policy update isn't gradient descent. A separate agent reads the replay results, spots which decisions worked and which kept failing, and **rewrites the policy's code**. An LLM editing a program, scored against history. That part felt genuinely 2026 to me.

## Challenge 1: isn't the score just a cumulative return?

The paper scores a policy on two things at once: how good a solution it reached, and how many agent calls it spent getting there. They sweep five budget settings, from "search a little" to "search a lot", and measure the area under the resulting quality-versus-cost curve. There's also a penalty that favors running attempts in parallel.

My first reaction: that's a return. That's what my RL class drilled into me. You walk a grid, collect points at each square, pay for each move, and the goal is the highest total after X moves.

And I think that instinct holds up. Here's the trick that convinced me. Define each step's reward as the *improvement over your best score so far*, and zero if you didn't beat it. Add those up across the episode, and the sum is exactly the best score you reached. Subtract a small cost for every agent call, and you're back to the grid-world return.

So what's actually different? Two refinements, not a new idea:

- **The max, not the sum.** Think of a treasure hunt. You dig holes looking for gold, and only the biggest nugget counts. An empty hole doesn't subtract gold. It just cost you digging time. For discovery, that's the right shape: a hundred dead ends are fine if the hundred-and-first is a breakthrough.
- **A frontier instead of one number.** Replaying the hunt at five different time limits and asking "how much gold for how little digging?" stops a policy from looking good only at one lucky budget.

I appreciate the care here. It's a better-shaped objective for discovery. But a whole new kind of objective? I'd say no.

## Challenge 2: isn't the replay just a cache?

This was my second question. Instead of rerunning every step from the start, the system goes back to stored results and only does new work from there. Isn't that caching?

Mostly, yes, and the authors are upfront that the analogy comes from model-based RL and world models. But two details changed how I see it.

**First, the simulator is exact, not learned.** World-model agents like Dreamer learn an *approximate* model of the environment and imagine inside it, and that model can be wrong. Dream-RSI learns nothing. Every node in the tree was really executed once, so replaying it returns the true result. The authors put it nicely: "A simulator is anything that can answer 'what would have happened if …' without running the world."

**Second, the cache is used for something new: counterfactual evaluation.** A normal cache answers "what did I get last time?" This one answers "what *would* I have gotten if I'd searched differently over things I already ran?"

The analogy that clicked for me is a chess player reviewing old games. After a tournament, you have every game recorded. You think up a new opening strategy and check it against those records: would it have steered you toward the games you won? It costs nothing, because you don't play anyone new. But you also can't learn how an opponent would answer a move that was never played.

That's the honest limit. **A dream can only score branches someone actually ran.** The replay world is only as rich as past exploration, which is why the loop has to keep going back online. Dream on the known map, act on the unknown one, and the map grows.

(There's a second, more literal caching trick online too: each new attempt resumes from its parent's saved workspace instead of rebuilding everything from scratch. Classic engineering, and it adds up.)

So yes, it's a cache. Turning a search's own history into a free test bench for *other* strategies is the new part, and I think it's a really good idea.

## So what did it actually improve?

This is where I give the authors a lot of credit for the experiment design. The key baseline, which they call *Recursive Fixed Exploration*, uses the same agents, the same evaluators, the same budgets and the same starting policy. The only difference is that its policy never changes after round one. That isolates the effect of dreaming itself, instead of mixing it up with a better model or more compute.

Where it clearly won:

- **Fewer calls for the same quality.** The headline is up to **162× fewer discovery-agent calls** than SimpleTES, an existing discovery system. On GPU kernels, it matched the baseline on VGG16 and LayerNorm with **2.43× and 1.79× fewer generations**. On one algorithm-engineering task with Gemini-3.1-Pro, average runtime across six datasets dropped from about **3,587 ms to 2,931 ms**, while agent calls fell from **550 to 317**.
- **Some real quality gains.** The ConvDiv kernel and the agent-harness score on Terminal-Bench were genuine improvements, not just savings.

Where I'd read the fine print:

- **The 162× compares different model backbones**, so part of that gap isn't the dreaming.
- **The maths gains were tiny**, in the fourth decimal place, and on the Lasso solver some held-out datasets actually got slower.
- **The expensive harness experiment skipped the fixed-policy baseline**, because one more full search was estimated to cost over $100,000. Completely understandable, but it means the cleanest comparison is missing for that result.

And then the ceiling, which no search policy can get past: **the frozen model still produces every idea.** The policy only decides where to look. If the model can't come up with a faster kernel, no clever search over its attempts will find one.

## Speed isn't smarts

Reading the results, I realized "self-improvement" was blurring three different things together:

1. **Searching more cheaply:** reaching the same answer with fewer calls.
2. **Searching better:** reaching answers the old strategy would have missed.
3. **Becoming a better thinker:** the model itself getting smarter.

Dream-RSI clearly does the first, does some of the second, and doesn't claim the third. To be fair, the paper never says otherwise. But the phrase "recursive self-improvement" carries a lot of sci-fi weight, and I think it's worth being precise about which kind we mean.

That said, I don't want to undersell the first kind. In agent loops that call a model thousands of times, cost and speed are what decide whether a piece of work happens at all. A search that's 5× cheaper is a search you can run 5× more often. Efficiency compounds.

One finding stuck with me, though. When the system was given strong hints from past runs, it sometimes did *worse*. The memory narrowed the search. That feels very human: experience makes you efficient, and it can also make you stop looking in places you've written off.

## Dreaming is RL with a good memory

Where I landed: the ingredients aren't new. A return-like score, a replay of past experience, off-policy evaluation. All of that has been in RL for years, and the authors say as much. What's new is the recipe. They keep the model frozen and improve the search policy. The replay is exact instead of imagined. An LLM rewrites the policy as code. And a discovery run's own history becomes a reusable, free test bench.

That's real engineering taste, and I came out of the paper admiring it more than when I went in, even after arguing with it the whole way.

It does leave me with the question I can't shake. If dreaming can only replay ground already covered, **what makes a system take a genuinely bold move into territory no one has explored?** That's what I want to dig into next: models that get paid for being different, and agents driven by curiosity.

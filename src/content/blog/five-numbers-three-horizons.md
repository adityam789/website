---
title: "Five Numbers, Three Horizons: Reading Alphabet, Tesla and NVIDIA Over 1, 3 and 10 Years"
excerpt: "My dad taught me to start with five numbers: EPS, P/E, growth, PEG and DCF. Each one can be fooled by a single year. Read over 1, 3 and 10 years, they become a strong first filter."
date: "2026-12-06"
tags: ["Finance"]
cover: "/blog/five-numbers-three-horizons/cover.png"
coverAlt: "Three glowing charts on a dark grid: a steadily rising blue bar chart, a jagged amber line that drops and climbs again, and teal bars that stay flat for years and then shoot up."
---

My dad taught me to read a company through five numbers: **EPS, P/E, growth, PEG and DCF**. He reads far more than that before putting money anywhere, and so do I now. But his view has always been that these five, on their own, are a very strong start and a very good filter.

The part I want to add is **time**. Most people quote these as snapshots: "P/E of 29", "EPS up 34%". So I lined up the same five numbers across 1, 3 and 10 years for three very different companies:

- Alphabet, the steady compounder.
- Tesla, the volatile one.
- NVIDIA, the boom after a bust.

For each metric: what it is, why it's useful, where it works and where it falls short. Then the rule-of-thumb scale most investors use, with all three companies placed on it. The scales are conventions with exceptions; the useful part is seeing *which* exception you're looking at.

*Not investment advice; I'm not recommending any of these stocks.*

:::deep Formulas and how I computed them
- EPS (diluted) = net income ÷ diluted shares, as reported in each 10-K, put on today's share basis (Alphabet split 20-for-1 in 2022; Tesla 5-for-1 in 2020 and 3-for-1 in 2022; NVIDIA 4-for-1 in 2021 and 10-for-1 in 2024).
- Trailing P/E = price at fiscal year end ÷ that year's EPS. Left blank when EPS is negative.
- Growth = compound annual EPS growth to the latest fiscal year over 1, 3 and "10" years. Ten fiscal years means nine years of growth.
- PEG = latest P/E ÷ growth rate in percent. [Mario Farina introduced it in 1969 and Peter Lynch popularised it](https://www.schwab.com/learn/story/what-is-peg-ratio-basics-formula-and-risks); Lynch's rule of thumb is that PEG ≈ 1 is fair.
- DCF = present value of future free cash flows, plus a terminal value `FCF(n+1) ÷ (r − g)` for everything after the forecast.
- NVIDIA's fiscal year ends in late January. Its FY2026 (ended January 2026) is lined up with the others' 2025.
:::

## EPS: check what's inside it

EPS is profit ÷ number of shares: your slice of the earnings. Every other number here is built on it, and its trend shows whether your slice is growing. It works best for comparing a profitable, stable company with its own past. It's useless across companies (share counts differ), gets moved by buybacks and one-offs, says nothing about cash, and means nothing in loss years.

Alphabet's EPS went from about $1.39 in 2016 to $10.81 in 2025, roughly 7.8×. But EPS is a fraction, and both halves move.

```motion-eps-vs-cash
```

Buybacks lift EPS above profit. Net income grew about 6.8×. The gap is Alphabet having about 13% fewer shares than in 2016. Real value, but [not the business growing faster](https://www.mckinsey.com/capabilities/strategy-and-corporate-finance/our-insights/how-share-repurchases-boost-earnings-without-improving-returns).

One year can be mostly not the business. In 2025 net income rose 32% but operating income only about 15%. A big piece came from "other income", mostly investment gains, which don't repeat the way ad revenue does.

Earnings and cash can split. 2025 free cash flow barely moved (+0.7%) because capital spending nearly doubled to [$91.4B](https://www.alpha-sense.com/earnings/goog/) for AI data centers. Both are true; only the longer view shows both.

So what's a good EPS? There isn't one. Alphabet's $10.81 and NVIDIA's $4.90 say nothing about which business is better, because EPS depends on how many shares exist. NVIDIA's fiscal 2017 EPS of $2.57 becomes about $0.06 after two splits. What you *can* score is how fast EPS grows (the growth scale below) and whether it's backed by cash:

```chart-scale-quality
```

A ratio near 1 means [every dollar of profit turned into cash](https://www.americanexpress.com/us/merchant/business-class-for-merchants/articles/how-the-cash-flow-conversion-ratio-can-boost-business-liquidity.html), and analysts treat [around 80% conversion as healthy](https://corporatefinanceinstitute.com/resources/valuation/free-cash-flow-conversion/). NVIDIA sits there. Alphabet's 0.55 is the data-center spending again. Tesla scores "strong", which is the anomaly worth reading: its profit fell so far that cash now beats it.

## P/E: one year is a mood, ten years is a personality

P/E is share price ÷ EPS: the dollars paid for one dollar of yearly earnings. It's the quickest read on how much optimism is already in the price, and it works best when comparing similar companies, or a company with its own history. It breaks when earnings are negative or temporarily tiny, it can't tell "cheap" from "in trouble", and cyclical companies look most expensive at their bottoms.

```motion-pe-history
```

Alphabet sits between about 19 and 30 almost every year. The one spike, 58 in 2017, came from a one-off tax charge that shrank that year's earnings, not from the market getting excited.

Tesla has no P/E for four years because it lost money, then swings from about 1,120 to 34 to 416. Pick a year and you can tell almost any story.

NVIDIA surprised me. Its *highest* P/E, about 112, came in fiscal 2023, when [net income fell by more than half](https://www.nasdaq.com/articles/how-nvidia-stock-finally-paid-long-time-shareholders) after the crypto and gaming slump. Then net income grew about 27× in three years, to $120B, and the P/E *fell* to 39 while the stock soared.

So a high P/E can mean "expensive", or it can mean "earnings are at a low point". One year can't tell you which.

```chart-scale-pe
```

The usual yardstick is the market itself: the S&P 500's P/E has [averaged about 16 since 1871, but about 24 over the last ten years](https://www.upmyinterest.com/sp500-pe/). Above 40, the price assumes growth well beyond the market's. It's a spectrum, not good-to-bad. The fix is old: Benjamin Graham and David Dodd suggested valuing on average earnings over [several years, ideally seven to ten](https://rpc.cfainstitute.org/blogs/enterprising-investor/2012/asness-shiller-pe-is-signaling-risk-of-another-lost-decade-for-u-s-stocks/), the idea Robert Shiller later built into the [CAPE ratio](https://en.wikipedia.org/wiki/Cyclically_adjusted_price-to-earnings_ratio).

## Growth and PEG: same formula, three answers

Growth is how fast EPS rises per year, and it's what justifies a higher P/E. It's reliable over several years from a normal starting year, and misleading across losses or off a low base.

PEG is P/E ÷ growth: price and growth in one number. It works for steady, profitable growers (Lynch's home ground), breaks for shrinking companies, and is only as honest as the growth rate you pick.

```motion-horizon-scorecard
```

```chart-scale-growth
```

Many valuation models assume [about 7% a year for S&P 500 earnings](https://www.investing.com/analysis/sp-500-earnings-what-are-longterm-trends-saying-about-future-returns-200658400); actual decades ranged from 2–3% (the 2000s) to 18% (the '80s and '90s). Above 25% is rare and rarely lasts.

Alphabet's horizons agree: PEG of 0.84, 0.87 and 1.13. That's what you want to see.

Tesla's EPS is shrinking, so PEG doesn't exist. That is itself information.

NVIDIA looks absurdly cheap at 0.59, 0.19 and 0.63, but its three-year rate (+204% a year) starts from the fiscal 2023 trough. PEG assumes the growth continues, and [it's only as good as the growth rate you feed it](https://www.schwab.com/learn/story/what-is-peg-ratio-basics-formula-and-risks). The most flattering horizon usually starts at a low point.

```chart-scale-peg
```

## DCF: the one that admits it's a guess

A DCF adds up all the cash a company should produce in the future, discounted back to today's dollars. It's the only one of the five that values the business directly instead of comparing ratios, and you type the assumptions in yourself. It works best for mature companies with steady, predictable cash. Small changes in the assumptions swing the answer, most of the value sits in the far future, and it's hardest for young or cyclical companies.

```motion-dcf-lab
```

Most of the value comes after year ten. With the defaults (9% discount rate, 12% growth fading to 3%), over 60% of each company's value is terminal value. Aswath Damodaran argues that's normal for long-lived businesses, and that [the real danger is a terminal growth rate above the economy's](https://aswathdamodaran.blogspot.com/2016/11/myth-55-terminal-value-ate-my-dcf.html).

The useful output is the growth the price assumes. At a 9% discount rate and 3% terminal growth, Alphabet's price implies about 23% free-cash-flow growth a year for five years; NVIDIA's about 22%. Alphabet's cash flow was flat last year while it builds data centers. NVIDIA's rose about 59%, because it's the one selling the chips. Same required growth, very different starting points. The DCF doesn't say who's right; it tells you exactly what you'd have to believe.

```chart-scale-dcf
```

The classic scale here is Benjamin Graham's **margin of safety**: buy only when the price is well below your estimate of value, [ideally by half and at least by a third](https://catalogimages.wiley.com/images/db/pdf/9781119847663.excerpt.pdf). On my default assumptions both stocks sit far on the other side. That isn't a sell signal either; it means the market's assumptions are bolder than mine, and the sliders show by how much.

## Putting the horizons together

| | 1 year says | 3 years says | 10 years says |
|---|---|---|---|
| Alphabet | Booming, partly on investment gains | Strong recovery from a weak 2022 | Steady compounder, with buybacks on top |
| Tesla | Earnings falling, price rising | Earnings down a third a year | Losses to profits, priced on the future |
| NVIDIA | Still growing fast | Explosive, from a trough | Fast for a decade, through a bust |

This is where the filter earns its keep:

- When the horizons agree (Alphabet), the numbers describe the business. Lean on them more.
- When they disagree (Tesla), the price is a bet on a future that doesn't look like the past. That calls for a different strategy: smaller positions, more patience, a hard look at the story.
- When the short view is far better than the long one (NVIDIA's three-year rate), ask whether you're looking at a cycle. The P/E chart showed what this industry's down years look like.

None of this says what to buy. It says which questions to answer before going deeper.

## What the five don't show

Debt and cash on the balance sheet, competitive position, management, dilution from stock pay, and how concentrated the customers are. That's the reading my dad and I both do next. The five numbers get you in the door.

:::deep Data note
- EPS, net income, operating cash flow, capital spending: 10-K filings via SEC EDGAR's XBRL data (Alphabet CIK 1652044, Tesla 1318605, NVIDIA 1045810), latest filing for each year, split-adjusted. Alphabet's 2024–25 operating and other income come from its Q4 2025 earnings release.
- Prices: GOOGL year-end closes from StatMuse, TSLA from Macrotrends, NVDA end-of-January closes from Digrin, all split-adjusted.
- Free cash flow = operating cash flow − purchases of property and equipment.
- The script `scripts/build-valuation-data.py` computes everything into `src/data/valuation-horizons.json`.
:::

## Further reading

- Peter Lynch, *One Up on Wall Street* (1989)
- Benjamin Graham and David Dodd, *Security Analysis* (1934)
- Aswath Damodaran, [Terminal Value Ate My DCF](https://aswathdamodaran.blogspot.com/2016/11/myth-55-terminal-value-ate-my-dcf.html)

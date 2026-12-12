# Post idea: EPS, P/E, growth, PEG and DCF, read across 1, 3 and 10 years

Status: DRAFTED 2026-12-06 as `src/content/blog/five-numbers-three-horizons.md` (Alphabet, Tesla, NVIDIA; Anthropic dropped 2026-12-06; four figures plus five rule-of-thumb scales; data from `scripts/build-valuation-data.py`). Not yet published.

Tags: [A] Aditya's idea or claim. [R] researched, source linked. [+] angle I'm suggesting, not yet Aditya's. [?] verify before publishing. [!] correction.

## Title and thesis

Working title: Five numbers, three horizons: reading a company before you value it
Alternates:
- One year lies, ten years talks: EPS, P/E, PEG and DCF over time
- The same company at 1, 3 and 10 years

Thesis [A]: EPS, P/E, growth, PEG and DCF are a strong starting kit for analysing any company (you need much more, but these get you in). Their real power shows when you look across horizons (1, 3 and 10 years), not one snapshot. The multi-horizon view tells you about the company and its sector, and that shapes whether to invest and which strategy fits.

[+] Sharper version: each metric answers a different question (what did it earn, what am I paying, how fast is it growing, am I paying fairly for that growth, what is it worth on its own terms), and each one can be fooled by a single year. Horizons are the lie detector.

## Heads-up before drafting

- [!] Wording: these are **fundamental analysis** metrics, not technical analysis. Technical analysis reads price and volume charts. Worth getting right; finance readers will notice.
- [!] Educational framing only: no buy/sell calls on a named stock. Add a one-line "not investment advice" note. Use real companies as worked examples of reading the numbers, not as recommendations.
- Examples chosen by Aditya (2026-12-06): **Anthropic (ANT)**, **Alphabet (GOOGL)**, and a volatile stock, for which **Tesla (TSLA)** is the suggested pick. Pull numbers from SEC filings (EDGAR) and compute in code, not by hand. See "The three companies" below.
- [!] Disclosure: Anthropic makes Claude, which helped research and build this blog. Say so in the post in one line, keep the Anthropic section to what the S-1 and filings say, and make no call on the stock either way.

## The three companies (one per horizon story) [A] + [R] + [+]

| | Role in the post | Horizon reality | What breaks |
|---|---|---|---|
| Alphabet (GOOGL) | The steady compounder: the baseline where all five metrics behave | 20+ years of public filings, so 1y / 3y / 10y all exist | Little; buybacks are worth checking (EPS vs. net income) |
| Tesla (TSLA) | The volatile one: same metrics, wild swings | 10+ years of filings; years of losses before profits | P/E jumps to extremes or goes undefined when EPS is near zero or negative; PEG flips with the growth window; one-year reads mislead |
| Anthropic (ANT) | The metrics-break case: no 10-year view exists | IPO'd Nov 19, 2026; S-1 gives 2023–2025 + H1 2026 only | Negative GAAP EPS, so P/E and PEG are meaningless; DCF is nearly all terminal value |

Anthropic facts [R]:
- Began trading on Nasdaq Nov 19, 2026 under ANT; opened at $111.50 vs. $83 IPO price. https://www.foxbusiness.com/markets/anthropic-begins-trading-nasdaq-record-breaking-ipo.amp ; https://www.techrepublic.com/de/article/news-anthropic-ipo-nasdaq-trading-debut/
- Revenue: $41M (2023), $386M (2024), $4,585M (2025); $16.3B in H1 2026. https://hackernoon.com/anthropics-s-1-shows-%24163b-in-half-year-revenue-a-900percent-nrr-and-an-%24807b-loss-that-mostly-isnt [?] confirm every figure against the S-1 on EDGAR, not secondary coverage.
- 2025 net loss ~$42B, of which ~$34B was a non-cash charge tied to financing that could convert into shares; operating loss $8.06B vs. $2.98B in 2024. https://www.thestar.com.my/tech/tech-news/2026/09/29/exclusive-anthropic039s-ipo-prospectus-shows-sweeping-ai-vision-surging-costs ; https://digg.com/tech/e89wq25q
- ~$518B in future cloud/compute commitments; nearly a quarter of 2025 revenue from two customers. https://thenextweb.com/news/anthropic-ipo-prospectus-42bn-loss-518bn-compute
- [+] This is the best EPS lesson in the post: GAAP EPS says "huge loss", but most of it isn't operating. Neither GAAP nor "adjusted" alone tells the story; show both.

Tesla facts [R]:
- Among the most volatile S&P 500 names: beta about 1.8 on a ~$1.67T market value (Kiplinger's 3-year beta screen). https://www.inkl.com/news/the-riskiest-s-p-500-stocks-right-now
- [?] Alternatives if Aditya prefers a different "volatile" story: Carnival (beta ~2.3, a cyclical) or Nvidia (beta ~2.4, a fast grower). Tesla fits best because it has both loss years and profit years in the 10-year window.

What each company teaches across horizons [+]:
- 1 year: GOOGL looks normal, TSLA looks either cheap or absurd depending on the year, ANT shows a loss.
- 3 years: GOOGL is steady, TSLA's growth window changes PEG, ANT has revenue growth but no earnings.
- 10 years: GOOGL compounds, TSLA shows the whole loss-to-profit arc, ANT doesn't exist yet. The missing data is the lesson.

## The five metrics, what each answers, how each lies [R]

### 1. EPS: what did it earn per share?
- Basic EPS = (net income − preferred dividends) / weighted average shares. GAAP requires it on the face of the income statement. https://openstax.org/books/principles-financial-accounting/pages/14-5-discuss-the-applicability-of-earnings-per-share-as-a-method-to-measure-performance
- How it lies (a): buybacks. Fewer shares raise EPS even if net income is flat. https://core.ac.uk/download/217141289.pdf ; Motley Fool example where EPS grew 29% but net income only 13.5% and sales 5.6%. https://www.fool.com/investing/general/2004/10/15/dont-be-fooled-by-earnings-growth.aspx
- How it lies (b): adjusted vs. GAAP. Adjusted EPS strips "one-time" items and definitions vary by company. https://www.supermoney.com/encyclopedia/earnings-per-share [?] the often-quoted "non-GAAP runs 25–30% above GAAP" figure needs a primary source (FactSet or an academic paper) before use.
- How it lies (c): growth off a tiny base. $0.01 → $0.10 is +900%.
- Horizon fix [+]: chart net income vs. EPS vs. share count over 10 years; the gap is the buyback effect.

### 2. P/E: what am I paying per dollar of earnings?
- Trailing vs. forward P/E.
- How it lies: one cyclical year. Peak earnings make a stock look cheap; trough earnings make it look expensive.
- Horizon fix [R]: Graham and Dodd suggested averaging earnings over "not less than five years, preferably seven or ten years"; Shiller's CAPE is price over 10-year average inflation-adjusted earnings. https://rpc.cfainstitute.org/blogs/enterprising-investor/2012/asness-shiller-pe-is-signaling-risk-of-another-lost-decade-for-u-s-stocks/ ; https://www.wikipedia.com/wiki/Shiller_P/E
- [R] CAPE is for long horizons: weak year-to-year, more predictive over 10–20 years. https://kitces.com/?p=4404 ; it's mainly a market-level tool, not a timing signal. https://www.advisorperspectives.com/commentaries/2018/01/05/cape-fear-why-cape-naysayers-are-wrong [+] Apply the idea (P/E on 10-year average EPS) to a single company and say clearly that's an adaptation.

### 3. Growth: how fast is it growing?
- Which growth? EPS, net income, revenue, free cash flow. 1-year vs. 3-year vs. 10-year CAGR.
- [+] Use CAGR over windows, plus the spread across windows: a company with 1y = 40%, 10y = 6% is a different story from 1y = 6%, 10y = 6%.

### 4. PEG: am I paying fairly for the growth?
- PEG = P/E ÷ growth rate. Developed by Mario Farina in 1969, popularised by Peter Lynch. https://www.schwab.com/learn/story/what-is-peg-ratio-basics-formula-and-risks
- Lynch's rule of thumb: a fairly priced company's P/E equals its growth rate (PEG ≈ 1). https://www.heygotrade.com/en/learn/peg-ratio-definition-formula-and-risks/ [?] get the line from *One Up on Wall Street* directly.
- How it lies: it's only as good as the growth input, and forward estimates can be too optimistic. Match inputs: trailing P/E with historical growth, forward P/E with projected growth. (Schwab, above)
- Assumes P/E and growth move linearly, which they don't. https://www.benzinga.com/money/understanding-peg-ratio
- Weak for slow growers (utilities, staples). https://en.bulios.com/terms/peg
- Horizon fix [+]: compute PEG with 1y, 3y and 10y growth side by side; if they disagree wildly, the "cheap" PEG is probably a one-year blip.

### 5. DCF: what is it worth on its own terms?
- Value = present value of expected cash flows over the asset's life, discounted at a risk-adjusted rate; terminal value usually = FCF(n+1) / (r − g). https://pages.stern.nyu.edu/~adamodar/pdfiles/country/valallday2017.pdf
- [R] Damodaran: a large terminal-value share is normal for a long-lived going concern; in fact be wary when it isn't the bulk. https://aswathdamodaran.blogspot.com/2016/11/myth-55-terminal-value-ate-my-dcf.html
- [R] The terminal growth rate has to last forever, so it's constrained; ignore that and the valuation becomes unbounded. https://pages.stern.nyu.edu/~adamodar/pdfiles/country/TerminalValue.pdf
- [R] "Simpler valuation models do much better than complex ones." (Damodaran, advanced valuation slides) https://pages.stern.nyu.edu/~adamodar/pdfiles/execs/val3day17.pdf
- Horizon fix [+]: the DCF's forecast window *is* a horizon choice. Show how value moves with a 5-year vs. 10-year explicit window, and with r and g.

## Outline (talking points, add your voice)

1. **Hook [A]:** these numbers get quoted as single snapshots. One year can make a good company look bad, or a bad one look cheap.
2. **The kit in one table [R]:** metric / question it answers / formula / how it lies / horizon fix.
3. **Three horizons, one company each [+]:** small multiples, 1y / 3y / 10y for each metric, per example company.
4. **How they fit together [A] + [+]:** EPS → P/E (price on earnings) → growth → PEG (price on earnings on growth) → DCF (cash, not earnings, over many years). Each one corrects a blind spot of the one before.
5. **Reading the patterns [A]:** what multi-horizon shapes say about the company and its sector (cyclical, compounder, story stock).
6. **From reading to strategy [A]:** how the picture changes what kind of investment fits (long-term hold, wait for a better price, avoid), framed as how to think, not what to buy.
7. **What these five don't tell you [A]:** balance sheet, debt, moat, management, cash conversion. "You have to do a lot more."

## Visuals plan (motion kit)
- **Multi-horizon small multiples:** one row per metric, three columns (1y, 3y, 10y), per company. Static chart, built from real data in code.
- **EPS vs. net income vs. share count:** animated 10-year lines; buyback gap fills in between them.
- **PEG sensitivity:** slider for the growth rate; PEG and the "fair" verdict swing.
- **DCF waterfall:** explicit-period cash flows plus terminal value; sliders for r and g show how much of value lives in the terminal value, and how fast it explodes as g approaches r.
- **CAPE-style smoothing:** one cyclical company's P/E on single-year EPS vs. 10-year average EPS.

## Data plan [+]
- Source: 10-K filings via SEC EDGAR (XBRL "company facts" API) for net income, diluted EPS, shares, operating cash flow, capex. Prices from a free historical source. [?] confirm EDGAR API fields and rate limits.
- Compute everything in a script, save a JSON per company into `src/data/`, and have the charts read it (same pattern as `decision-models-results.json`).

## Reading list
Graham and Dodd, *Security Analysis* (earnings averaging); Peter Lynch, *One Up on Wall Street* (PEG); Damodaran's valuation slides and "Terminal Value Ate My DCF" post; Shiller CAPE data and the Campbell–Shiller (1988) paper; McKinsey on buybacks and EPS. https://www.mckinsey.com/capabilities/strategy-and-corporate-finance/our-insights/how-share-repurchases-boost-earnings-without-improving-returns

"""Build src/data/valuation-horizons.json for the 'five numbers, three horizons' post.

Inputs are typed in from primary sources (see SOURCES) because the SEC API isn't reachable from the
build machine. Re-check them against EDGAR before updating. Everything derived is computed here, not by hand.
"""
import json, math, pathlib

YEARS = list(range(2016, 2026))  # ten fiscal years, FY2016..FY2025

# Diluted EPS from 10-K XBRL (EarningsPerShareDiluted), latest filing per year, then put on today's share basis.
# Alphabet: 20-for-1 split (July 2022); filings before 2022 report pre-split EPS.
GOOGL_EPS_RAW = {2016: 27.85, 2017: 18.00, 2018: 43.70, 2019: 49.16, 2020: 2.93, 2021: 5.61, 2022: 4.56, 2023: 5.80, 2024: 8.04, 2025: 10.81}
GOOGL_SPLIT = {y: (20 if y <= 2019 else 1) for y in YEARS}
# Tesla: 5-for-1 (Aug 2020) and 3-for-1 (Aug 2022). Latest-filed values: 2016-17 pre-both (/15), 2018-19 already /5 (/3 more), 2020+ fully adjusted.
TSLA_EPS_RAW = {2016: -4.68, 2017: -11.83, 2018: -1.14, 2019: -0.98, 2020: 0.21, 2021: 1.63, 2022: 3.62, 2023: 4.30, 2024: 2.04, 2025: 1.08}
TSLA_SPLIT = {2016: 15, 2017: 15, 2018: 3, 2019: 3, **{y: 1 for y in range(2020, 2026)}}

# Net income (USD millions), 10-K XBRL NetIncomeLoss
GOOGL_NI = {2016: 19478, 2017: 12662, 2018: 30736, 2019: 34343, 2020: 40269, 2021: 76033, 2022: 59972, 2023: 73795, 2024: 100118, 2025: 132170}
TSLA_NI = {2016: -675, 2017: -1962, 2018: -976, 2019: -862, 2020: 721, 2021: 5519, 2022: 12556, 2023: 14997, 2024: 7091, 2025: 3794}
# Alphabet operating cash flow and capex (USD millions)
GOOGL_OCF = {2016: 36036, 2017: 37091, 2018: 47971, 2019: 54520, 2020: 65124, 2021: 91652, 2022: 91495, 2023: 101746, 2024: 125299, 2025: 164713}
GOOGL_CAPEX = {2016: 10212, 2017: 13184, 2018: 25139, 2019: 23548, 2020: 22281, 2021: 24640, 2022: 31485, 2023: 32251, 2024: 52535, 2025: 91447}
# Alphabet operating income and other income, FY2024/FY2025 (Q4 2025 earnings release)
GOOGL_OPINC = {2024: 112390, 2025: 129039}
GOOGL_OTHER = {2024: 7425, 2025: 29787}

# Tesla FY2025 operating cash flow and capex (USD millions)
TSLA_OCF_2025, TSLA_CAPEX_2025 = 14747, 8527

# Year-end close, split-adjusted (USD). GOOGL: StatMuse; TSLA: Macrotrends.
GOOGL_PX = {2016: 39.25, 2017: 52.17, 2018: 51.76, 2019: 66.34, 2020: 86.81, 2021: 143.49, 2022: 87.40, 2023: 138.37, 2024: 188.20, 2025: 312.39}
TSLA_PX = {2016: 14.246, 2017: 20.7567, 2018: 22.1867, 2019: 27.8887, 2020: 235.223, 2021: 352.26, 2022: 123.18, 2023: 248.48, 2024: 403.84, 2025: 449.72}

# NVIDIA: fiscal year ends late January, so FY2017 (ended Jan 29, 2017) sits under 2016, ..., FY2026 (ended Jan 25, 2026) under 2025.
# Diluted EPS, latest filing per year: FY2017-19 pre-both splits (/40: 4-for-1 Jul 2021, 10-for-1 Jun 2024);
# FY2020-22 after the 4-for-1 (/10); FY2023 as originally reported after the 4-for-1 ($1.74, /10; the latest filing rounds it to 0.17);
# FY2024+ fully adjusted.
NVDA_EPS_RAW = {2016: 2.57, 2017: 4.82, 2018: 6.63, 2019: 1.13, 2020: 1.73, 2021: 3.85, 2022: 1.74, 2023: 1.19, 2024: 2.94, 2025: 4.90}
NVDA_SPLIT = {2016: 40, 2017: 40, 2018: 40, 2019: 10, 2020: 10, 2021: 10, 2022: 10, 2023: 1, 2024: 1, 2025: 1}
NVDA_NI = {2016: 1666, 2017: 3047, 2018: 4141, 2019: 2796, 2020: 4332, 2021: 9752, 2022: 4368, 2023: 29760, 2024: 72880, 2025: 120067}
NVDA_OCF = {2024: 64089, 2025: 102718}
NVDA_CAPEX = {2024: 3236, 2025: 6042}  # PaymentsToAcquireProductiveAssets
# Close at the end of January (the fiscal year-end month), split-adjusted from Digrin's unadjusted "real" prices.
NVDA_PX = {2016: 109.18 / 40, 2017: 245.80 / 40, 2018: 143.75 / 40, 2019: 236.43 / 40, 2020: 519.59 / 40,
           2021: 244.86 / 10, 2022: 195.37 / 10, 2023: 615.27 / 10, 2024: 120.07, 2025: 191.13}

def r(x, n=2):
    return None if x is None else round(x, n)

def cagr(a, b, years):
    if a is None or b is None or a <= 0 or b <= 0:
        return None  # undefined across a loss: the post's point
    return (b / a) ** (1 / years) - 1

def company(eps_raw, split, ni, px):
    eps = {y: eps_raw[y] / split[y] for y in YEARS}
    pe = {y: (px[y] / eps[y] if eps[y] > 0 else None) for y in YEARS}
    shares = {y: (ni[y] / eps[y] if eps[y] != 0 else None) for y in YEARS}  # implied diluted shares, millions
    g = {
        '1y': cagr(eps[2024], eps[2025], 1),
        '3y': cagr(eps[2022], eps[2025], 3),
        '10y': cagr(eps[2016], eps[2025], 9),
    }
    pe_now = pe[2025]
    peg = {k: (pe_now / (v * 100) if (pe_now and v and v > 0) else None) for k, v in g.items()}
    return {
        'eps': {y: r(eps[y], 3) for y in YEARS},
        'pe': {y: r(pe[y], 1) for y in YEARS},
        'price': px,
        'netIncome': ni,
        'impliedShares': {y: r(shares[y], 0) for y in YEARS},
        'epsGrowth': {k: r(v * 100 if v is not None else None, 1) for k, v in g.items()},
        'pe2025': r(pe_now, 1),
        'peg2025': {k: r(v, 2) for k, v in peg.items()},
    }

out = {
    'asOf': 'Fiscal years ending in calendar 2016-2025 (NVIDIA: FY2017-FY2026, ending late January)',
    'years': YEARS,
    'googl': company(GOOGL_EPS_RAW, GOOGL_SPLIT, GOOGL_NI, GOOGL_PX),
    'tsla': company(TSLA_EPS_RAW, TSLA_SPLIT, TSLA_NI, TSLA_PX),
}
g = out['googl']
g['ocf'] = GOOGL_OCF
g['capex'] = GOOGL_CAPEX
g['fcf'] = {y: GOOGL_OCF[y] - GOOGL_CAPEX[y] for y in YEARS}
g['operatingIncome'] = GOOGL_OPINC
g['otherIncome'] = GOOGL_OTHER
ni_g = cagr(GOOGL_NI[2016], GOOGL_NI[2025], 9)
g['netIncomeGrowth10y'] = r(ni_g * 100, 1)
g['shareChange10y'] = r((g['impliedShares'][2025] / g['impliedShares'][2016] - 1) * 100, 1)
g['opIncGrowth1y'] = r((GOOGL_OPINC[2025] / GOOGL_OPINC[2024] - 1) * 100, 1)
g['niGrowth1y'] = r((GOOGL_NI[2025] / GOOGL_NI[2024] - 1) * 100, 1)
g['fcfGrowth1y'] = r((g['fcf'][2025] / g['fcf'][2024] - 1) * 100, 1)
g['marketCap2025B'] = r(GOOGL_PX[2025] * g['impliedShares'][2025] / 1000, 0)
g['pFcf2025'] = r(g['marketCap2025B'] * 1000 / g['fcf'][2025], 1)

t = out['tsla']
t['shareChange5y'] = r((t['impliedShares'][2025] / t['impliedShares'][2021] - 1) * 100, 1)

n = out['nvda'] = company(NVDA_EPS_RAW, NVDA_SPLIT, NVDA_NI, {y: r(v, 3) for y, v in NVDA_PX.items()})
n['fcf'] = {y: NVDA_OCF[y] - NVDA_CAPEX[y] for y in (2024, 2025)}
n['niGrowth3y'] = r((NVDA_NI[2025] / NVDA_NI[2022]), 1)  # multiple, not %
n['marketCap2025B'] = r(NVDA_PX[2025] * n['impliedShares'][2025] / 1000, 0)

# Earnings quality: latest-year free cash flow / net income
g['fcfToNi'] = r(g['fcf'][2025] / GOOGL_NI[2025], 2)
n['fcfToNi'] = r(n['fcf'][2025] / NVDA_NI[2025], 2)
t['fcf2025'] = TSLA_OCF_2025 - TSLA_CAPEX_2025
t['fcfToNi'] = r(t['fcf2025'] / TSLA_NI[2025], 2)

# The post's default DCF (9% discount, 12% growth yrs 1-5 fading to 3% by yr 10, 3% terminal), and how far
# the price sits above or below it. Must match DcfLab.tsx.
def dcf_per_share(fcf0_m, shares_m, g1=0.12, rr=0.09, gT=0.03):
    f, pv = fcf0_m, 0.0
    for y in range(1, 11):
        gy = g1 if y <= 5 else g1 + (gT - g1) * (y - 5) / 5
        f *= 1 + gy
        pv += f / (1 + rr) ** y
    pv += f * (1 + gT) / (rr - gT) / (1 + rr) ** 10
    return pv / shares_m
for d, fcf0, px in ((g, g['fcf'][2025], GOOGL_PX[2025]), (n, n['fcf'][2025], NVDA_PX[2025])):
    v = dcf_per_share(fcf0, d['impliedShares'][2025])
    d['dcfDefault'] = r(v, 0)
    d['priceVsDcfPct'] = r((px / v - 1) * 100, 0)

path = pathlib.Path(__file__).resolve().parent.parent / 'src' / 'data' / 'valuation-horizons.json'
path.write_text(json.dumps(out, indent=2) + '\n')
for c in ('googl', 'tsla', 'nvda'):
    d = out[c]
    print(c, 'eps', d['eps'], '\n pe', d['pe'], '\n growth', d['epsGrowth'], 'pe25', d['pe2025'], 'peg', d['peg2025'])
print('googl extra', {k: g[k] for k in ('netIncomeGrowth10y', 'shareChange10y', 'opIncGrowth1y', 'niGrowth1y', 'fcfGrowth1y', 'marketCap2025B', 'pFcf2025')}, 'fcf', g['fcf'])
print("nvda", {k: n[k] for k in ("fcf", "niGrowth3y", "marketCap2025B")}, n["impliedShares"])
print('quality', g['fcfToNi'], n['fcfToNi'], t['fcfToNi'], 'dcf', g['dcfDefault'], g['priceVsDcfPct'], n['dcfDefault'], n['priceVsDcfPct'])
print('tsla shares', t['impliedShares'], t['shareChange5y'])

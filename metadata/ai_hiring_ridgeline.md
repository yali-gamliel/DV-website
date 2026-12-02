# The Changing Landscape of AI Hiring

Economy & Workplace Impact · intermediate submission · reviewed 2 December 2026.

## What, why, how

**Question:** How did the distribution of relative AI hiring across the selected countries change in 2018–2025?

The source unit is country–month; the visual unit is a country’s arithmetic mean
of the available monthly index values in a calendar year. Country is nominal,
year ordered temporal, and the index quantitative. Each country has equal weight.
The chart supports comparison of annual location, spread, shape and sign, plus
the position of an individual country within those distributions.

Eight SVG ridges share the same x domain, Gaussian bandwidth and density-to-height
scale. Height indicates estimated density, not hiring volume. Medians use dark
lines/dots; zero uses a dashed reference. Positive shares count the observed
annual country values strictly above zero, rather than area under the KDE.
Markers are drawn above all fills so overlapping ridges cannot obscure them.
There is no interpolation across years and no per-ridge height normalization.

## Source definition and verification limits

- [Stanford AI Index 2026, Economy chapter](https://hai.stanford.edu/assets/files/ai_index_report_2026_chapter_4_economy.pdf#page=43),
  printed p. 213, Figure 4.4.16: country series of AI hiring relative to overall
  hiring, attributed to LinkedIn (2025), with a year-over-year ratio axis.
- [LinkedIn methodology on OECD.AI](https://oecd.ai/en/linkedin):
  AI talent means members with at least two AI engineering skills and/or present
  or past employment in an AI occupation. General hiring is new-employer starts
  recorded on LinkedIn, normalized by membership in the location; the AI rate
  applies the corresponding method to AI talent. The note describes year-over-year
  change in the AI/overall hiring ratio and a three-month moving average.
- [OECD Employment Outlook 2026](https://www.oecd.org/content/dam/oecd/en/publications/reports/2026/07/oecd-employment-outlook-2026_a41e8b9f/7e710f54-en.pdf#page=58)
  describes a related series as the difference between AI and overall year-over-year
  hiring growth, with a twelve-month moving average.

These related formulations are not algebraically interchangeable. The CSV has no
embedded formula or smoothing metadata, and the exact transformation/version
could not be established. The linked LinkedIn technical-note short URL was not
retrievable during verification. Accordingly the chart retains **Relative AI
Hiring Index**, original decimal units and neutral sign wording; it does not
assert a particular formula or smoothing window for this file.

In the related methods, positive/negative signals describe stronger/weaker AI
talent hiring relative to overall hiring, and zero denotes no relative difference
or change under the respective definition. These are human workers, not AI agents.
No absolute hiring, layoff, job displacement or causal AI conclusion follows.
LinkedIn membership and self-reporting limit representativeness.

The annual arithmetic mean is a defensible **descriptive summary of the supplied
monthly indicator**, with a consistent balanced panel and equal month weights.
It is a project aggregation, not a source-published annual rate. If the monthly
series is smoothed, windows overlap; the average does not reconstruct annual
hires, compound growth, or independent monthly measurements. Countries are not
weighted by workforce size, and these 45 countries do not represent the world.

## Reproducible preparation

The script adapts the approved Python notebook's cleaning, balanced-panel,
summary and Gaussian KDE logic. It parses dates as `%m/%d/%y`, normalizes country
whitespace/Unicode, coerces index values to finite numbers, removes invalid and
exact-duplicate records, and rejects conflicting country–month keys.
It preserves the original CSV bytes.

| Check | Result |
|---|---:|
| Raw dimensions | 4,415 × 3 |
| Source countries / monthly periods | 46 / 96 |
| Period | January 2018–December 2025 |
| Missing index values / exact duplicates | 3 / 0 |
| Absent country–month | Iceland, July 2020 |
| Valid monthly rows | 4,412 |
| Country–years before filtering | 368 |
| Balanced panel | 45 countries, 360 country–years |
| Retained monthly coverage | 12 months in every country–year |

Eligibility requires at least 11 valid months in **every** year. Iceland is
excluded by that rule: 2018 has 10 months (2020 and 2021 have 11). The code derives
the exclusion rather than naming a country to drop.

Source SHA-256:
`56ec2281924f146a50b777eefedb468fd3ef4e4d66f4e40463fbd2826c843088`.

The common bandwidth is the pooled sample SD of the 360 annual means times
`45 ** (-1/5)`: **0.0387377143**. The common 500-point evaluation grid extends
three bandwidths beyond the observed annual minimum/maximum, as requested.
The notebook used 600 points and four bandwidths; this changes grid resolution
and tail padding, not the sample, estimator, bandwidth or statistics.
Sample SD uses ddof=1; quartiles use linear interpolation.

## Validation and findings

All supplied rounded checkpoints matched independently recomputed values.

| Year | Mean | Median | Sample SD | Above zero |
|---|---:|---:|---:|---:|
| 2018 | 0.065570 | 0.044940 | 0.079049 | 40/45 (88.89%) |
| 2019 | 0.038899 | 0.029583 | 0.058704 | 33/45 (73.33%) |
| 2020 | 0.047314 | 0.042264 | 0.072697 | 35/45 (77.78%) |
| 2021 | -0.010823 | -0.013139 | 0.069320 | 18/45 (40.00%) |
| 2022 | -0.069069 | -0.059312 | 0.052930 | 2/45 (4.44%) |
| 2023 | -0.051171 | -0.046685 | 0.043349 | 5/45 (11.11%) |
| 2024 | 0.087396 | 0.082775 | 0.055873 | 43/45 (95.56%) |
| 2025 | 0.084435 | 0.079639 | 0.047628 | 44/45 (97.78%) |

The selected countries shift from mostly positive annual indices in 2018–2020
to mostly negative indices in 2022–2023, then mostly positive in 2024–2025.
2021 is a transition with 40% positive. These describe distributions of relative
indicators, not changes in total employment.

**Sensitivity:** including all 46 countries, using their available months, changes
the annual mean by at most 0.006581, median by at most 0.005289, and positive share
by at most 2.126 percentage points. The signs of annual means/medians and the
majority-positive/negative pattern remain unchanged. Bandwidth multipliers
0.75, 1 and 1.25 preserve the side of zero of every annual dominant density peak;
they alter smoothness and shape. Country statistics and shares are independent
of bandwidth. This is a lightweight robustness check, not uncertainty estimation.
Detailed results are included in the processed JSON.

## Interactions and accessibility

- Hover/focus a ridge for year, n, mean, median, sample SD, quartiles and positive
  count/share. Tap/Enter/Space selects a year; up/down arrows move focus.
- The native **Explore year** select provides the same statistics in a persistent
  text panel, including on narrow screens where floating tooltips are suppressed.
- **Find a country** adds orange diamond positions and stems to all eight ridges.
  The original cross-country KDE remains fixed. A labeled table shows annual
  values to six decimals and monthly coverage; full numeric precision is in JSON.
- **Reset country** removes the country overlay/table. Median dots and selected
  country diamonds differ in shape as well as color.
- ResizeObserver recalculates geometry; small layouts stack year/share labels.
  Styling is scoped in style.css; no new browser dependencies or inline styles.

## Run and review

```bash
git fetch origin
git switch --track origin/feature/ai-hiring-ridgeline
python -m venv .venv
# Activate .venv using the command appropriate to your shell.
python -m pip install -r data/processed-notebooks/requirements-ai-hiring.txt
python data/processed-notebooks/ai_hiring_ridgeline.py --check
python -m http.server 8765 --bind 127.0.0.1
```

Open [the local chart](http://127.0.0.1:8765/#ai-hiring-ridgeline).
Run the preparation script without `--check` to regenerate the JSON.
The website only needs a static HTTP server; Python analysis packages are needed
only to reproduce the data. D3 7.9.0 and fonts use the site's existing CDN links.

## QA status and integration

Passed: reproducible data execution and JSON comparison; raw-file checksum
preservation; balanced coverage and rounded checkpoint comparisons; finite
numeric data, ordered/common grids and KDE integrals within 0.001 of one;
JavaScript syntax; local asset references, unique HTML IDs, and targeted
source-diff checks. The browser also validates panel structure on load.

**Not yet verified in a browser:** rendered geometry, mouse/keyboard/touch
interactions, responsive layouts, browser console/network errors and runtime
regressions in existing charts. An HTTP server was attempted locally, but the
execution environment denied socket access (Windows error 10013); the in-app
browser timed out. No screenshot is presented as proof of a successful render.
These checks remain necessary before approving a merge.

Suggested browser checks: count eight chronological ridges and median dots;
compare labels to the table above; hover/focus 2022; select Argentina and Sweden,
check all eight values then reset; test Enter/Space and arrow keys; resize to
1440, 768 and 375 pixels; confirm no clipped controls or horizontal page overflow;
check console/network and exercise each existing chart's controls.

The module is appended as its own article within Visualizations, separate from
teammates' open PRs (#3 and #5). Existing chart files and data are unchanged.
Only one script include, one article and scoped CSS are added to shared files.
The feature branch is for review only: no merge, auto-merge or production deployment.

# Employment growth before and after 2022 — exploratory draft

**Status: parked for review.** This draft is not linked from the research site or included in its navigation.

## Files
- `employment_before_after_2022_preview.html`: self-contained interactive preview, including the existing Compare Occupations chart and the new experiment. Open locally in a browser.
- `before_after.js`: new chart logic.
- `new_section.html`: HTML markup for the experimental section.
- `new_style.css`: styles for the experimental section.
- `test.js`: standalone Node.js checks; run `node test.js` in this folder.

## Method
Compare 2016–2022 (six annual intervals) and 2022–2025 (three annual intervals) using compound annual growth (CAGR) or a log-linear fit converted into an annual rate. Clicking a category reveals annual employment and year-on-year changes. Period rates require complete positive annual observations. The preview embeds the processed Eurostat and BLS occupational time series used by Compare Occupations. Countries are analysed separately.

## Findings and caveats
In the EU-27, 13 of 21 selected series have both positive and negative annual changes before 2022, and 6 after 2022; these categories overlap hierarchically and are not independent. All 21 selected EU-27 series have a Eurostat break-in-series flag in 2021. CAGR can hide fluctuations, a fitted slope need not represent a stable trend, and the post-2022 interval is short. No causal inference about AI is supported. Consider a year-on-year change chart instead before deciding whether to integrate.

JavaScript calculations and interaction logic were tested with Node.js. Browser rendering has not yet been visually verified.

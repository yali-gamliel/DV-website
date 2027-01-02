# Part 3 — Future of work

The research page's third chapter uses the approved standalone Future of Work preview (v20), integrated into the existing chapter navigation. Its styles are scoped to `#research-future-content`.

## Data

All charts use the 206 detailed U.S. occupations in 14 occupational families classified as **very high relative AI exposure** by BLS. Family totals are totals of this selected subset, not entire occupational families. Exposure is not a prediction of displacement.

- `data/processed/future_work/very-high-occupations.json`: selected occupations, BLS 2025–2035 employment projections, wage, education and experience.
- `historical-occupation-data.json`: occupation-level historical OEWS observations for the historical scenario comparison; missing observations are not imputed.
- `industry-matrix-data.json`: BLS occupation-by-industry matrix and its industry hierarchy.
- `drivers-data.json`: available BLS occupational utilization explanations (119 of the selected occupations); no explanation does not mean no driver.
- `openings-data.json`: BLS annual-average openings, exits, occupational transfers and net change.

Historical scenarios are extrapolations from selected historical years anchored to 2025 projected-base employment, not estimates of a world without AI. BLS projections are conditional estimates and not causal effects of AI. Opening and separation values are annual averages; they are not decade totals.

## Sources
- [BLS Employment Projections](https://www.bls.gov/emp/)
- [BLS AI exposure categories](https://www.bls.gov/emp/publications/ai-exposure-categories.htm)
- [Occupational projections and characteristics](https://www.bls.gov/emp/tables/occupational-projections-and-characteristics.htm)
- [Industry-occupation matrix by occupation](https://www.bls.gov/emp/tables/industry-occupation-matrix-occupation.htm)
- [Factors affecting occupational utilization](https://www.bls.gov/emp/tables/factors-affecting-occupational-utilization.htm)
- [Occupational separations and openings](https://www.bls.gov/emp/tables/occupational-separations-and-openings.htm)
- [Historical OEWS tables](https://www.bls.gov/oes/tables.htm)

## Website files

`research.html` contains the narrative and chart containers. `research_future.css` provides chapter-specific styling. `js/research_future.js` loads the processed JSON and initializes the seven charts in `js/future/`. Serve the repository over HTTP (e.g. VS Code Live Server); opening the local HTML as a file does not reliably support module imports and data fetches.

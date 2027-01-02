# How people use Claude for work activities

The Anthropic Economic Index release of June 26, 2026 covers global Claude Chat
and Cowork usage on Free, Pro and Max plans for this analysis. We use May 1
through May 31, 2026. See [dataset metadata](anthropic_claude_ai_2026_06_metadata.md).

The overall data includes personal and coursework interactions. The published
work use-case share is 43.36% (`use_case_work_pct`). An O*NET activity describes
the type of task and does not establish that it occurred in paid employment.
These percentages cannot measure job displacement or the share of a job automated.

## Reproduction

From the repository root, run `python -B data/processed-notebooks/prepare_anthropic_usage.py`
with Python 3.10 or later. The script uses the standard library. It reads
`data/raw/anthropic/aei_claude_ai_2026-06-26.csv` and checks family IDs, names,
prevalence and rates against `data/processed/anthropic_activity_hierarchy.json`.
Download the CSV using the [raw data instructions](../data/raw/anthropic/README.md).
The script creates `anthropic_usage_summary.json` and `anthropic_activity_patterns.json`
in `data/processed/`. It verifies existing files and requires `--update` to replace
changed outputs. Missing required pattern metrics cause an error.

## Overall interactions

Use GLOBAL, global, overall level 0. All output shares are percentages.
`overall.rates` contains the published classified split of 48.62% automation
and 51.38% augmentation. The unclassified 2.61% is reported separately.
For each pattern, multiply its raw percentage by the published group rate
and divide by the sum of raw percentages in that group.

| Group | Pattern | Raw (%) | Classified (%) |
|---|---|---:|---:|
| Automation | Directive | 31.38 | 32.22 |
| Automation | Feedback loop | 15.97 | 16.40 |
| Augmentation | Task iteration | 30.41 | 31.22 |
| Augmentation | Learning | 16.55 | 16.99 |
| Augmentation | Validation | 3.08 | 3.16 |

Use full precision from `overall.patterns` for chart widths. Rounded labels
sum to 99.99%. The original percentages are in `overall.rawPatterns`.

## Patterns by activity

For global O*NET levels 3, 2 and 1, use the same within-group normalization
as above with each node's own published rates and raw pattern weights.
The detail file maps each O*NET ID to percentages of all classified interactions
within that node. Sorting by a pattern uses this percentage. The default nine
families are selected by usage before sorting. The boxplot retains usage order
when the activity chart is sorted by a pattern.

All five raw patterns are present for 35 families, 207 activities and 722 tasks.
Five tasks lack published group rates. Their detail entries are null and sort
last. Twelve tasks have zero augmentation with all three component weights
zero. These components remain zero. For two tasks published rates total
100.01% after rounding. Only plotted widths are rescaled to fit the bar.

## Estimated shares by activity family

Use GLOBAL, global, onet level 3. Join the 35 families by O*NET ID.
For usage, each weight is the reported prevalence (`pct`). For automation
and augmentation, multiply prevalence by the sum of the family's raw pattern
percentages in the corresponding group divided by 100. Unclassified interactions
contribute to neither group. Using classified rates here would change the weights.

For each mode divide each weight by the sum of weights across all families
and multiply by 100. Reported prevalence totals 98.78%. The resulting shares
estimate the distribution within these families and do not give complete counts
of interactions. Keep Performing General Physical Activities (reported 0.00%)
in the table only. A rounded zero does not establish absence of activity.

`topThreeShares` sums the three largest unrounded shares independently in each
view. The table follows the active ranking. The treemap retains the same input
order for layout and marks the selected family separately.

| Mode | Leading families in descending order | Combined |
|---|---|---:|
| Automation | Consultation, Getting Information, Computer Work | 51.73% |
| All usage | Consultation, Getting Information, Creative Thinking | 49.12% |
| Augmentation | Consultation, Creative Thinking, Documentation | 51.77% |

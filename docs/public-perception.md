# Public Perception

From the repository root, run `python -m http.server 8000` and open [research.html](http://localhost:8000/research.html). The preview in Perception-2035-v7.html remains independent. The shared page uses the existing hero image and chapter navigation. The story, motion preferences and replay are handled by js/research_perception.js. Styles are in research_perception.css.

## Change vs. Replacement

Use [Stanford AI Index 2026, chapter 9, figure 9.1.7](https://hai.stanford.edu/assets/files/ai_index_report_2026_chapter_9_public_opinion.pdf#page=9) and [Ipsos AI Monitor 2025, pp. 46–47](https://www.ipsos.com/sites/default/files/ct/publication/documents/2025-06/Ipsos-AI-Monitor-2025.pdf#page=46).

In fig_9.1.7.csv the columns are Category, Year, Response. Keep the two eight-row blocks separate before filtering to 2025. The question is implicit in the source order. The first block corresponds to changing how people do their job, the second to replacement. Verify the panel order against Stanford if the export changes. Within each block sum Very likely and Somewhat likely, then multiply by 100.

- Change = 22.3 + 39.0 = 61.3%
- Replacement = 11.3 + 25.9 = 37.2%
- Gap = 24.1 percentage points

The #survey chart in research.html positions its endpoints at the precise values and rounds the labels to whole numbers. Separate survey questions do not identify how many people expected only one outcome.

## Global Public Perception

Use [Stanford AI Index 2026, figure 9.1.6](https://hai.stanford.edu/assets/files/ai_index_report_2026_chapter_9_public_opinion.pdf#page=8), based on Ipsos 2025. Read fig_9.1.6.csv by column position because the header Response occurs twice. Trim whitespace in column 1, use column 2 as the location and multiply the fraction in column 3 by 100. Pivot into the following order for each location in the outlook object in js/research_perception_map.js.

1. My job
2. The job market
3. The economy in my country

The 31 geographic entries have 93 values. Retain the published Global row (40%, 33%, 36%) separately. The shared sequential scale uses cut points at 20, 30, 40, 50 and 60 percent. Gray marks missing observations. A low share expecting improvement does not imply that everyone else expects harm.

The inline SVG in research.html uses the countries layer of the QGIS world_map.gpkg dataset, simplified to 0.09 degrees and projected with Equal Earth. The map uses survey labels, excludes Northern Ireland from the Great Britain highlight and adds a marker for Singapore. The centers object controls framing. Select a country, switch layers, drag and reset to check the interaction. The preview and integrated view embed the derived data and require no live survey API.

The 2035 job listing is a fictional illustration. Source links for the two quoted perspectives are next to their quotations.

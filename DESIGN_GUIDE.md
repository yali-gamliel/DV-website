# Research website — design & visualization guide

**Project:** *Is AI Really Replacing Us? Exploring the Gap Between Public Perception, AI Capabilities, and Real-World Impact*  
**Audience:** Yali, Mishelle and Boaz — contributors to the three research chapters.  
**Design reference:** the approved research website on [Mishelle's feature branch](https://github.com/yali-gamliel/DV-website/tree/mishelle---feature/research-website), as of commit `849d608`.

> This guide documents the approved design. It does not merge the feature branch into `main`. Until the team integrates the branches, the new CSS, navigation and illustrations are available on the feature branch, not necessarily on `main`. Use the reference files below rather than the older blue design.

## 1. Visual direction

The website should read like an illustrated editorial research story, not a dashboard or a collection of separate chart cards.

- **Hand-drawn web design:** minimalist black-ink illustrations, warm cream paper, occasional soft pastel accents.
- **Editorial typography:** Georgia everywhere, generous headings, clear text hierarchy, readable charts.
- **One continuous visual language:** all three chapters use the same cream background, font, margins, controls and interaction patterns. Do not assign a different visual theme to each chapter.
- **Intentional contrast:** a very dark green background is reserved for an important narrative transition (especially the move from today's evidence to the future). Ordinary content stays on cream.
- **Story first:** include illustrations and charts because they clarify the research question, not simply as decoration.

## 2. Chapter structure and navigation

The three chapters of our agreed FLOW are:

| Chapter | Navigation label | Research section |
|---|---|---|
| 01 | Public Perception | What do people expect? |
| 02 | The Current Reality | What is actually happening? |
| 03 | The Future | What lies ahead? |

The opening hero uses the project title in oversized serif type, the second line in italic muted green, a short subtitle, project/team credits, a vertical green rule and a relevant hand-drawn illustration. The hero belongs to the first reading view.

The top navigation is sticky, has one link per chapter, and highlights the active chapter with dark green. At the end of each chapter, use the shared **Next chapter** control: a short horizontal separator, the next chapter's name and a round outline arrow. Chapter 03 ends with a return-to-introduction control.

**Interaction:** scrolling is continuous within a chapter, but never carries a reader into the next chapter automatically. Readers must click the top navigation or the next-chapter control. Keep the existing section IDs (`part-1-perception`, `part-2-reality`, `part-3-future`) and shared navigation. Do not make independent pages or add extra navigation bars for individual sections. Deep links and Back/Forward should keep working.

## 3. Colour system

These are the current shared colours. Use them as the default rather than introducing a separate palette.

| Role | HEX | Use |
|---|---|---|
| Paper | `#FDFAF4` | Page, plot areas, panels and filter backgrounds |
| Ink | `#262923` | Main titles and text |
| Accent | `#356B60` | Links, emphasis, navigation accents and interactive outlines |
| Muted text | `#626960` | Secondary labels, credits and explanatory text |
| Rule | `#E4D8C5` | Short chapter/subsection dividers and subtle borders |
| Dark green | `#203D39` | Active chapter navigation, special narrative transition |
| Light on dark | `#F5FBF7` | Text and inverted illustrations on dark green |
| Hover | `#E9EEE4` | Subtle control/ navigation hover background |
| Source text | `#666C65` | Small, consistent source lines |

Illustration and chart accents may use soft mint, sage, dusty blue, muted lilac and pale peach. Examples already used in the approved charts include `#A4D5C3` (mint), `#D6E0E7` (blue-grey), and `#EFBB9B` (peach). Prefer a small number of colours at a time; don't use neon colours, glossy gradients, saturated blue page backgrounds, or heavy shadows.

### Data colours

Colours must also serve the meaning of the data. Use this existing categorical line-chart palette when it suits the metric:

`#66A5A8` · `#687CAF` · `#AA82A6` · `#C58D55` · `#6D9670` · `#C5757D` · `#6D909E` · `#9B8954` · `#7D75A6` · `#578B75` · `#A16B61` · `#4C7A9C`

- Two-period comparisons can use dusty blue `#94B4C9` and teal `#3C897E` (2024 and 2025 in the existing adoption chart).
- For signed change, the employment map uses a diverging red–neutral–green scale: `#A51F32`, `#E49A9A`, `#FAF8F3`, `#99C8A8`, `#216B40`; missing data is grey `#B5B5B5`. Keep zero, missing data and actual change distinct.
- Preserve the meaning of observation flags and semantic colours in existing charts. Use direct labels, legends, tooltips, symbols and/or line patterns rather than colour alone.
- Do not interpret green/red as good/bad unless that distinction is truly supported by the research.

## 4. Typography

**Every text family uses `Georgia, "Times New Roman", serif`.** This includes all body text, headings, buttons, inputs, dropdowns, tooltip text, legends, axis labels, and SVG `text` and `tspan` elements. Do not add Arial, Fira Sans, Roboto Slab, handwritten fonts or a separate font for chart labels. The hand-drawn character comes from the illustrations, not illegible typography.

The following sizes match the approved shell and labor-market design. The `clamp(min, preferred, max)` values are intentionally responsive. Use the same roles for your own content.

| Text role | Size (CSS pixels) | Style |
|---|---|---|
| Main research title | `clamp(47px, 6.6vw, 98px)` | Bold, line-height 0.99; second line italic green |
| Project subtitle | `clamp(20px, 2.2vw, 28px)` | Regular, line-height 1.45 |
| Project/team credits | 13px | Muted, regular |
| Navigation brand / small subtitle | 23px / 12px | Bold brand, regular subtitle |
| Top navigation links | 14px desktop, 12px tablet, 11px narrow mobile | Compact |
| Main chapter title | `clamp(36px, 5vw, 66px)` | Bold, centered, line-height 1.08 |
| Chapter number | 16px | Italic, green |
| Large subsection introduction / hero | `clamp(44px, 6vw, 82px)` | Bold, line-height 1.06 |
| Story subsection heading | `clamp(34px, 4.2vw, 50px)` | Bold, line-height 1.14 |
| Narrative transition sentence | `clamp(23px, 3vw, 34px)` | Italic, centered, line-height 1.45 |
| Lead question / emphasized paragraph | `clamp(22px, 2.4vw, 27px)` | Larger, italic when appropriate; highlight important phrases |
| Body text | 17px desktop / 16px mobile | Regular, line-height approximately 1.8 |
| Chart introduction | 15px | Line-height 1.6 |
| Chart heading | `clamp(23px, 2.45vw, 30px)` | Clearly distinguished from body text |
| Chart subtitle / internal chart title | 19px | Semibold |
| Selects, controls, legends, tooltip and chart labels | 13px | Consistent serif, readable |
| Axis/tick labels | 13px desktop / 12px mobile | Regular |
| Map legend labels / filter label headings | 12px | Compact; headings semibold |
| Important numeric chart values | 17px | Bold |
| Chart methodology / notes | 12px | Generally collapsed by default |
| Sources / figure captions | 11px | Muted, line-height 1.55 |
| Next chapter label / name | 13px / `clamp(19px, 2.3vw, 26px)` | Italic small label; bold chapter name |
| Footer | 12px | Muted |

Use **bold** selectively to emphasize a study's key finding or a critical contrast, not an entire paragraph. Reserve italic display text for lead questions and transitions. Keep underlines for links, not decorative heading rules.

## 5. Layout and spacing

- Shared content shell: maximum width **1200px**; side gutters `clamp(22px, 5vw, 82px)`. The labor-market story uses a similar full-width treatment with inner content up to about 1240px.
- Center headings, explanatory text blocks and the visualizations where practical. Aim for prose widths around 650–780px, not a paragraph spanning the whole desktop screen. Charts can be wider when detail requires it.
- Large illustrated passages may use a two-column layout: one side for text and one side for art. Alternate sides only when it supports the story. At smaller widths, stack them naturally.
- Story sections generally have about 50–60px of vertical spacing on desktop; reduce on mobile. Let content determine height — avoid oversized empty gaps and excessive padding.
- Separate a new topic with a short, centered cream-brown rule (current rule: 4px high, `clamp(100px, 24vw, 260px)` wide), followed by an italic connecting sentence. No dark background is needed for routine transitions.
- Ordinary section and chart backgrounds must blend into the paper. Do not use blue panel backgrounds, thick card borders, stacked containers, or floating card shadows.
- The opening hero is an intentional exception with generous spacing. The final dark green transition is another exception.

## 6. Illustration style

Use original or appropriately licensed **minimalist hand-drawn editorial illustrations**.

- Simple, black ink/outline drawings, occasional solid black shapes for hair or clothing.
- Few lines and minimal facial detail; no photographic shading, 3D rendering, complex backgrounds, cartoon robots everywhere, or realistic textures.
- Mostly black and white, with a limited splash of pastel colour. It is fine for soft colour to extend slightly outside the outline.
- Illustrate the actual question or message: a worker carrying a box for the job displacement question; different professionals sitting at a shared counter for occupational exposure; a pale globe behind the geography text; colleagues with a laptop for the research hero.
- Keep figures' poses natural and varied, with different directions of gaze and actions.
- Use transparent backgrounds where possible. If the drawing has a white background, `mix-blend-mode: multiply` on cream can integrate it. Pale background illustrations must not reduce text legibility; the globe uses roughly 18% opacity.
- On a dark transition use white lines/white silhouettes with suitable contrast.
- Save images in a clearly named assets folder, use appropriate dimensions and add concise `alt` text. Decorative images must not be announced by screen readers.

**Approved visual references (feature branch):** [main hero illustration](https://github.com/yali-gamliel/DV-website/blob/mishelle---feature/research-website/assets/labor_market/research_hero.png) · [occupations illustration](https://github.com/yali-gamliel/DV-website/blob/mishelle---feature/research-website/assets/labor_market/occupations.png) · [other narrative illustrations](https://github.com/yali-gamliel/DV-website/blob/mishelle---feature/research-website/assets/labor_market/additional.png) · [globe](https://github.com/yali-gamliel/DV-website/blob/mishelle---feature/research-website/assets/labor_market/globe.webp).

Example prompt for a new illustration:

> Create one simple black-and-white hand-drawn editorial illustration for an academic scrollytelling website about AI and work. Show [the specific research idea] using friendly adult humans, minimal expressive black lines and solid black details, with a small soft mint or pale peach accent. Transparent background, airy composition, no words, borders, 3D effects or intricate details. The illustration should be readable at small size and blend into a cream page.

## 7. Data visualization and controls

The charts are part of the narrative, not detached dashboard widgets.

- Use the page's paper colour as the plot background (transparent SVG where possible), with subtle grid lines and thin axes. Avoid white boxes inside coloured boxes.
- Use Georgia for all chart text, including SVG labels and dynamically generated D3 tooltips. Check the rendered result; D3 axis generators may introduce default sans-serif styles.
- Keep filtering compact. Prefer short dropdowns or collapsible selector panels in the chart toolbar. Use internally scrollable lists for long country/occupation lists; keep the chart visible. If an occupation tree is needed beside a chart, give the plot the larger share of width.
- Default to a readable number of groups/series; show top-level categories first where suitable and let readers expand to details. Avoid overlapping labels and legends.
- Put a map's colour scale compactly beside the map, not as a large separate block. On a narrow device, move legends where they remain readable without clipping.
- Label what is measured and its unit (people, percentage, percentage points, index, etc.). Label axes and time periods. Avoid visualizations that repeat the exact previous statement without adding value.
- Use tooltips for detail on hover and keyboard focus; make them work on touch. Keep keyboard navigation and visible focus states. When a selection changes, redraw without breaking the chart.
- Show a concise source beneath the chart in the consistent 11px font. Put lengthy methodology, caveats and observation flag explanations inside a collapsed `<details>` element with a descriptive `<summary>`. Critical qualifications needed to understand the chart must remain visible.
- Prefer real data visualizations or clearly attributed redraws rather than a screenshot of a chart that clashes with the site's design. If values are digitized/approximate, disclose this in the notes. Never invent data, remove meaningful gaps or imply causation from a descriptive trend.

## 8. Narrative flow and motion

Each subsection should logically lead into the next: transition → heading → relevant text/illustration → source(s) → a question leading to the next visualization → chart. A short connecting question belongs **after** the paragraph's sources so the sources do not interrupt the connection between question and chart.

- Keep text concise; use findings from research rather than narrating every value in the figure.
- Highlight important phrases in bold. Cite the claims with links to the original studies, using the same source style across chapters.
- Use small inline visualizations when comparing proportions or numeric study findings is easier graphically than in prose.
- Charts should reveal/build when scrolled into view. Bar/line/map/ridge animations may differ according to the chart type, but remain gentle (approximately 0.6–1.2 seconds). Do not animate every ordinary paragraph; use one subtle reveal for a new subsection if desired and separate chart entrance animations.
- Use `IntersectionObserver` rather than scroll handlers that repeatedly redraw charts. Trigger chart redraw/resize after a previously hidden chapter becomes visible. Maintain fully readable content with reduced motion, and if JavaScript-based animation is unavailable.
- The approved dark green concluding passage in chapter 02 is a deliberate change in tone towards chapter 03; do not make every routine topic transition dark.

## 9. Implementation reference

The approved version uses HTML, CSS, JavaScript and D3 v7. Keep chart data, chart logic and styles separated.

| Reference file on the feature branch | Purpose |
|---|---|
| [research.html](https://github.com/yali-gamliel/DV-website/blob/mishelle---feature/research-website/research.html) | Shared hero, chapter placeholders, navigation, approved story layout |
| [research_shell.css](https://github.com/yali-gamliel/DV-website/blob/mishelle---feature/research-website/research_shell.css) | Shared site shell, colour tokens, Georgia, chapter heading/next controls |
| [js/research_shell.js](https://github.com/yali-gamliel/DV-website/blob/mishelle---feature/research-website/js/research_shell.js) | Explicit chapter navigation, deep links, resizing |
| [research_labor_market.css](https://github.com/yali-gamliel/DV-website/blob/mishelle---feature/research-website/research_labor_market.css) | Exact reference for story and chart typography, illustrations, controls and motion |
| [js/research_labor_market.js](https://github.com/yali-gamliel/DV-website/blob/mishelle---feature/research-website/js/research_labor_market.js) | Examples of chart animations, mini charts and filter controls |

**Scope carefully:** the labor-market styles are intentionally scoped to the `.labor-market` element, so they will not automatically style your part. Use the values above in chapter-specific classes under your own chapter ID, or agree on shared reusable classes in a separate common stylesheet. Do not copy the labor-market wrapper/IDs wholesale, since its chart scripts expect particular elements. Do not globally override other team members' chart CSS. Keep new content inside its designated chapter and preserve the existing shell, links, IDs, data files and scripts.

Example structure for a new subsection (replace the sample text, ID and source with your own):

```html
<div class="your-story">
    <div class="your-transition">
        <p>Connect the previous finding to the next research question.</p>
    </div>
    <div class="your-copy">
        <h3>What does this evidence tell us?</h3>
        <p>Introduce the study. <strong>Highlight its key finding.</strong></p>
        <p class="your-sources">Source: <a href="SOURCE_URL">Study title</a>.</p>
    </div>
    <figure class="your-chart">
        <h4>Chart title</h4>
        <div id="your-unique-chart-id"></div>
        <figcaption class="your-sources">Source: <a href="DATA_URL">Dataset</a>.</figcaption>
        <details class="your-chart-notes">
            <summary>Chart notes and methodology</summary>
            <p>Definitions, missing data and interpretation.</p>
        </details>
    </figure>
</div>
```

A starting CSS example (replace `#part-1-perception` with your own chapter ID; these are example class names, not existing global classes):

```css
#part-1-perception .your-story {
    --paper: #fdfaf4;
    --ink: #262923;
    --rule: #e4d8c5;
    color: var(--ink);
    background: var(--paper);
    font-family: Georgia, "Times New Roman", serif;
    padding: 55px clamp(22px, 5vw, 82px);
}
#part-1-perception .your-copy {
    max-width: 760px;
    margin: 0 auto;
    font-size: 17px;
    line-height: 1.8;
    text-align: center;
}
#part-1-perception .your-copy h3 {
    font-size: clamp(34px, 4.2vw, 50px);
    line-height: 1.14;
    color: var(--ink);
}
#part-1-perception .your-transition {
    max-width: 865px;
    margin: 0 auto 34px;
    text-align: center;
    font-size: clamp(23px, 3vw, 34px);
    line-height: 1.45;
    font-style: italic;
}
#part-1-perception .your-transition::before {
    content: "";
    display: block;
    width: clamp(100px, 24vw, 260px);
    height: 4px;
    margin: 0 auto 26px;
    border-radius: 4px;
    background: var(--rule);
}
#part-1-perception .your-chart {
    max-width: 1200px;
    margin: 30px auto;
    background: transparent;
}
#part-1-perception .your-chart h4 {
    font-size: clamp(23px, 2.45vw, 30px);
}
#part-1-perception .your-chart svg {
    display: block;
    width: 100%;
    max-width: 100%;
}
#part-1-perception .your-chart :is(svg text, svg tspan, select, button, label) {
    font-family: Georgia, "Times New Roman", serif;
    font-size: 13px;
}
#part-1-perception .your-sources { font-size: 11px; color: #666c65; line-height: 1.55; }
#part-1-perception .your-chart-notes { font-size: 12px; color: #626960; }
#part-1-perception .your-chart-notes summary { cursor: pointer; }
@media (max-width: 850px) {
    #part-1-perception .your-copy { font-size: 16px; }
    #part-1-perception .your-chart :is(svg text, svg tspan) { font-size: 12px; }
}
```

## 10. Checklist before asking for review

- [ ] Content is in its assigned chapter, and unrelated parts of the site are unchanged.
- [ ] Georgia is used everywhere (including chart text, legends, filters and tooltips).
- [ ] Cream background and muted editorial palette are consistent; dark backgrounds are intentional.
- [ ] Headings, ordinary copy, transition sentences, sources and notes use the intended size hierarchy.
- [ ] Illustrations support the message, use the agreed minimalist style, and have a suitable background and alt text.
- [ ] The data visualization blends into the page, has readable axes, a compact legend and small controls.
- [ ] The visualization includes accurate units, source and required qualifications; missing data is treated correctly.
- [ ] Scroll animation works and does not hide content from readers; reduced motion is supported.
- [ ] Both desktop and mobile layouts are checked, including long labels, selection menus, keyboard focus and chart resizing after a chapter opens.
- [ ] Chapter navigation and the Next chapter button work; scroll does not cross into another chapter.
- [ ] No changes to another team member's work or `main` were made by accident.

**When uncertain, compare your result to the approved labor-market story on the feature branch before introducing a new visual pattern.**

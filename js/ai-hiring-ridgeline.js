/* Annual distributions of a balanced country panel. KDE is prepared in Python.
 * All geometry uses SVG attributes; presentation lives in style.css.
 */
(() => {
  "use strict";
  const root = document.getElementById("ai-hiring-ridgeline");
  if (!root) return;
  const chart = root.querySelector(".ai-hiring-chart");
  const countrySelect = root.querySelector("#ai-hiring-country");
  const yearSelect = root.querySelector("#ai-hiring-year");
  const reset = root.querySelector("#ai-hiring-reset");
  const status = root.querySelector("#ai-hiring-status");
  const details = root.querySelector("#ai-hiring-year-detail");
  const countryDetail = root.querySelector("#ai-hiring-country-detail");
  const countryBody = root.querySelector("#ai-hiring-country-values");
  if (typeof d3 === "undefined") {
    chart.textContent = "The chart library could not be loaded. Please reload the page.";
    return;
  }
  const number = d3.format("+.4f");
  const plain = d3.format(".4f");
  const percent = d3.format(".1%");
  let selectedCountry = "";
  let activeYear = null;
  let hoveredYear = null;
  let data, svg, groups, medians, markers, tooltip, xScale, heightScale;
  let chartWidth, chartHeight, rowStep, top, left, right;

  function validate(d) {
    if (d.schema_version !== 1 || d.countries.length !== 45 ||
        new Set(d.countries).size !== 45 || d.years.length !== 8 ||
        d.country_values.length !== 360) throw new Error("Unexpected panel dimensions");
    const domain = d.metadata.domain;
    if (!domain.every(Number.isFinite) || domain[0] >= 0 || domain[1] <= 0 ||
        !(d.metadata.bandwidth > 0) || !(d.metadata.max_density > 0)) {
      throw new Error("Invalid common scales");
    }
    const keys = new Set();
    d.country_values.forEach(v => {
      const key = v.country + "|" + v.year;
      if (!d.countries.includes(v.country) || v.year < 2018 || v.year > 2025 ||
          !Number.isFinite(v.value) || v.months_available < 11 || keys.has(key)) {
        throw new Error("Invalid country-year value");
      }
      keys.add(key);
    });
    d.years.forEach((y, i) => {
      if (y.year !== 2018 + i || y.stats.n !== d.countries.length ||
          y.density.length !== d.metadata.grid_points ||
          !Object.values(y.stats).every(Number.isFinite)) throw new Error("Invalid annual summary");
      y.density.forEach((p, j) => {
        if (!p.every(Number.isFinite) || p[1] < 0 ||
            (j && p[0] <= y.density[j - 1][0]) ||
            p[0] !== d.years[0].density[j][0]) throw new Error("Invalid common density grid");
      });
    });
  }

  const rowY = year => top + (year - data.years[0].year) * rowStep;
  function densityAt(row, value) {
    // Interpolate within the precomputed x grid, never between years.
    const points = row.density;
    const i = Math.max(1, Math.min(points.length - 1,
      d3.bisector(p => p[0]).left(points, value)));
    const [a, b] = [points[i - 1], points[i]];
    return a[1] + (b[1] - a[1]) * (value - a[0]) / (b[0] - a[0]);
  }

  function detailLines(row) {
    const s = row.stats;
    return [
      row.year + " · " + s.n + " countries",
      "Mean " + number(s.mean) + "   Median " + number(s.median),
      "SD " + plain(s.std),
      "Q1 " + number(s.q1) + "   Q3 " + number(s.q3),
      "Above zero: " + s.positive_count + "/" + s.n + " (" + percent(s.positive_share) + ")"
    ];
  }

  function updateActive(year) {
    activeYear = year;
    yearSelect.value = String(year);
    const row = data.years.find(d => d.year === year);
    details.textContent = detailLines(row).join(" · ");
    const active = d => d.year === year;
    groups.classed("ai-hiring-active", active);
    medians.classed("ai-hiring-active", active);
  }

  function hideTooltip() {
    hoveredYear = null;
    if (tooltip) tooltip.classed("ai-hiring-hidden", true);
  }

  function showTooltip(event, row) {
    updateActive(row.year);
    hoveredYear = row.year;
    // Suppress a floating overlay on narrow screens; the same values appear in
    // the persistent detail panel and the native year selector remains usable.
    if (chartWidth < 520) return;
    const [px, py] = event.type === "focus" ?
      [xScale(row.stats.median), rowY(row.year)] : d3.pointer(event, svg.node());
    const w = 298, h = selectedCountry ? 154 : 132;
    const tx = Math.max(4, Math.min(chartWidth - w - 4, px + 18));
    const ty = Math.max(4, Math.min(chartHeight - h - 4, py - h - 12));
    const lines = detailLines(row);
    if (selectedCountry) {
      const v = data.country_values.find(v => v.country === selectedCountry && v.year === row.year);
      lines.push(selectedCountry + ": " + number(v.value));
    }
    tooltip.attr("transform", "translate(" + tx + "," + ty + ")")
      .classed("ai-hiring-hidden", false);
    tooltip.select("rect").attr("width", w).attr("height", h);
    tooltip.selectAll("text").data(lines).join("text")
      .attr("x", 12).attr("y", (_, i) => 24 + i * 22)
      .attr("class", (_, i) => i === 0 ? "ai-hiring-tooltip-title" : "ai-hiring-tooltip-text")
      .text(d => d);
  }

  function updateCountry() {
    selectedCountry = countrySelect.value;
    reset.disabled = !selectedCountry;
    const values = data.country_values.filter(v => v.country === selectedCountry);
    markers.selectAll("g").data(values, d => d.year).join(
      enter => {
        const g = enter.append("g").attr("class", "ai-hiring-country-mark");
        g.append("line");
        g.append("path").attr("d", d3.symbol().type(d3.symbolDiamond).size(70)());
        g.append("title");
        return g;
      }
    ).each(function(v) {
      const row = data.years.find(y => y.year === v.year);
      const y = rowY(v.year);
      const peak = y - heightScale(densityAt(row, v.value));
      const g = d3.select(this);
      g.select("line").attr("x1", xScale(v.value)).attr("x2", xScale(v.value))
        .attr("y1", y).attr("y2", peak);
      g.select("path").attr("transform", "translate(" + xScale(v.value) + "," + y + ")");
      g.select("title").text(v.country + ", " + v.year + ": " + number(v.value));
    });
    countryDetail.hidden = !selectedCountry;
    root.querySelector("#ai-hiring-country-caption").textContent =
      selectedCountry + " — annual mean of monthly index values (six decimals)";
    const rows = d3.select(countryBody).selectAll("tr").data(values).join("tr");
    rows.selectAll("td").data(v => [v.year, d3.format("+.6f")(v.value), v.months_available])
      .join("td").text(d => d);
    status.textContent = selectedCountry ?
      selectedCountry + " highlighted in all eight years. Cross-country distributions are unchanged." :
      "Showing the same 45 countries in every year.";
    hideTooltip();
  }

  function render() {
    hideTooltip();
    chartWidth = Math.max(220, Math.round(chart.getBoundingClientRect().width));
    const narrow = chartWidth < 520;
    left = narrow ? 78 : 150;
    right = narrow ? 10 : 18;
    rowStep = narrow ? 64 : 66;
    top = 88;
    chartHeight = top + rowStep * 7 + 68;
    xScale = d3.scaleLinear().domain(data.metadata.domain).range([left, chartWidth - right]);
    // One density scale for every ridge; modest overlap is intentional.
    heightScale = d3.scaleLinear().domain([0, data.metadata.max_density]).range([0, rowStep * 1.12]);
    chart.replaceChildren();
    svg = d3.select(chart).append("svg").attr("viewBox", [0, 0, chartWidth, chartHeight])
      .attr("class", "ai-hiring-svg").attr("role", "group")
      .attr("aria-labelledby", "ai-hiring-svg-title ai-hiring-svg-desc");
    svg.append("title").attr("id", "ai-hiring-svg-title").text(data.metadata.title);
    svg.append("desc").attr("id", "ai-hiring-svg-desc")
      .text("Eight distributions of annual mean relative AI hiring indices across 45 equally weighted countries, 2018 to 2025. All ridges share the same horizontal and density scales. Focus or tap a year for statistics, or use Explore year.");
    const area = d3.area().x(p => xScale(p[0])).y0(0).y1(p => -heightScale(p[1]))
      .curve(d3.curveMonotoneX);
    groups = svg.append("g").selectAll("g").data(data.years).join("g")
      .attr("class", "ai-hiring-ridge").attr("data-year", d => d.year)
      .attr("transform", d => "translate(0," + rowY(d.year) + ")")
      .attr("tabindex", 0).attr("role", "button")
      .attr("aria-label", d => detailLines(d).join(". "))
      .on("pointerenter", showTooltip).on("pointermove", showTooltip)
      .on("pointerleave", hideTooltip).on("focus", showTooltip).on("blur", hideTooltip)
      .on("click", (event, d) => { updateActive(d.year); hideTooltip(); })
      .on("keydown", (event, d) => {
        if (event.key === "Escape") hideTooltip();
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault(); updateActive(d.year); hideTooltip();
        }
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault();
          const next = Math.max(0, Math.min(7, d.year - 2018 + (event.key === "ArrowDown" ? 1 : -1)));
          groups.nodes()[next].focus();
        }
      });
    groups.append("path").attr("class", "ai-hiring-density").attr("d", d => area(d.density));
    groups.append("line").attr("class", "ai-hiring-baseline")
      .attr("x1", left).attr("x2", chartWidth - right).attr("y1", 0).attr("y2", 0);
    groups.append("text").attr("class", "ai-hiring-year-label")
      .attr("x", 0).attr("y", narrow ? -10 : 4).text(d => d.year);
    groups.append("text").attr("class", "ai-hiring-share-label")
      .attr("x", narrow ? 0 : 51).attr("y", narrow ? 8 : 4)
      .text(d => d3.format(".0%")(d.stats.positive_share) + " positive");
    // Markers are in separate upper layers, so adjacent fills cannot hide them.
    svg.append("line").attr("class", "ai-hiring-zero")
      .attr("x1", xScale(0)).attr("x2", xScale(0))
      .attr("y1", 9).attr("y2", rowY(2025) + 18);
    medians = svg.append("g").selectAll("g").data(data.years).join("g")
      .attr("class", "ai-hiring-median").attr("pointer-events", "none");
    medians.append("line").attr("x1", d => xScale(d.stats.median)).attr("x2", d => xScale(d.stats.median))
      .attr("y1", d => rowY(d.year))
      .attr("y2", d => rowY(d.year) - heightScale(densityAt(d, d.stats.median)));
    medians.append("circle").attr("cx", d => xScale(d.stats.median))
      .attr("cy", d => rowY(d.year)).attr("r", 3.5);
    markers = svg.append("g").attr("class", "ai-hiring-country-marks").attr("pointer-events", "none");
    svg.append("g").attr("class", "ai-hiring-axis")
      .attr("transform", "translate(0," + (rowY(2025) + 19) + ")")
      .call(d3.axisBottom(xScale).ticks(narrow ? 3 : 7).tickFormat(d3.format(".1f")).tickSizeOuter(0));
    svg.append("text").attr("class", "ai-hiring-axis-label")
      .attr("x", (left + chartWidth - right) / 2).attr("y", chartHeight - 7)
      .attr("text-anchor", "middle").text("Relative AI hiring index");
    tooltip = svg.append("g").attr("class", "ai-hiring-tooltip ai-hiring-hidden")
      .attr("aria-hidden", "true").attr("pointer-events", "none");
    tooltip.append("rect").attr("rx", 6);
    updateActive(activeYear ?? 2025);
    updateCountry();
  }

  d3.json("data/processed/ai_hiring_ridgeline.json").then(d => {
    validate(d);
    data = d;
    d3.select(countrySelect).selectAll("option.ai-hiring-option").data(d.countries)
      .join("option").attr("class", "ai-hiring-option").attr("value", d => d).text(d => d);
    d3.select(yearSelect).selectAll("option").data(d.years).join("option")
      .attr("value", d => d.year).text(d => d.year);
    countrySelect.disabled = false;
    yearSelect.disabled = false;
    countrySelect.addEventListener("change", updateCountry);
    reset.addEventListener("click", () => { countrySelect.value = ""; updateCountry(); });
    yearSelect.addEventListener("change", () => { hideTooltip(); updateActive(+yearSelect.value); });
    root.addEventListener("keydown", e => { if (e.key === "Escape") hideTooltip(); });
    render();
    let lastWidth = chartWidth, scheduled;
    new ResizeObserver(entries => {
      const width = Math.round(entries[0].contentRect.width);
      if (width > 0 && width !== lastWidth) {
        lastWidth = width;
        cancelAnimationFrame(scheduled);
        scheduled = requestAnimationFrame(render);
      }
    }).observe(chart);
  }).catch(error => {
    console.error("AI hiring ridgeline:", error);
    chart.textContent = "Unable to load AI hiring data. Please reload the page.";
    status.textContent = "Chart unavailable.";
  });
})();

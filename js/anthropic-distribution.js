
(async function () {
    "use strict";

    const container = d3.select("#anthropic-distribution-chart");
    if (container.empty()) return;

    const DATA_URL = "data/processed/anthropic_activity_hierarchy.json";
    const format = d3.format(".1f");

    // Each IWA has equal statistical weight.
    let families;

    try {
        const response = await fetch(DATA_URL);

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const hierarchy = await response.json();

        families = [...hierarchy]
            .sort((a, b) => (b.prevalence ?? 0) - (a.prevalence ?? 0))
            .slice(0, 9)
            .map(family => {
                const activities = family.children.filter(
                    d => Number.isFinite(d.automation)
                );

                const values = activities
                    .map(d => d.automation)
                    .sort(d3.ascending);

                if (!values.length) return null;

                const q1 = d3.quantileSorted(values, 0.25);
                const median = d3.quantileSorted(values, 0.5);
                const q3 = d3.quantileSorted(values, 0.75);
                const iqr = q3 - q1;

                const lowerFence = q1 - 1.5 * iqr;
                const upperFence = q3 + 1.5 * iqr;

                const nonOutliers = values.filter(
                    v => v >= lowerFence && v <= upperFence
                );

                const outliers = activities.filter(
                    d =>
                        d.automation < lowerFence ||
                        d.automation > upperFence
                );

                return {
                    id: family.id,
                    name: family.name,
                    n: values.length,
                    stats: {
                        min: d3.min(values),
                        max: d3.max(values),
                        q1,
                        median,
                        q3,
                        iqr,
                        lower: d3.min(nonOutliers),
                        upper: d3.max(nonOutliers),
                        outliers
                    }
                };
            })
            .filter(Boolean);

    } catch (error) {
        console.error("Distribution data error:", error);
        container.text("Unable to load automation distribution data.");
        return;
    }

    // --------------------------------------------------
    // Chart structure
    // --------------------------------------------------

    container.selectAll("*").remove();

    const wrapper = container.append("div")
        .attr("class", "distribution-wrapper");

    // Legend styling is defined in style.css.
    const legend = wrapper.append("div")
        .attr("class", "distribution-legend");

    [
        ["box", "Middle 50% (Q1–Q3)"],
        ["median", "Median"],
        ["whisker", "Whiskers"],
        ["outlier", "Outlier"]
    ].forEach(([type, label]) => {
        const item = legend.append("span")
            .attr("class", "distribution-legend-item");

        item.append("span")
            .attr(
                "class",
                `distribution-legend-swatch distribution-swatch-${type}`
            )
            .attr("aria-hidden", "true");

        item.append("span").text(label);
    });

    // --------------------------------------------------
    // Tooltip
    // --------------------------------------------------

    const tooltip = wrapper.append("div")
        .attr("class", "distribution-tooltip")
        .attr("role", "status")
        .attr("aria-live", "polite")
        .attr("hidden", true);

    function showTooltip(family, activity = null) {
        tooltip.selectAll("*").remove();

        tooltip.append("strong").text(family.name);

        tooltip.append("div")
            .attr("class", "distribution-tooltip-subtitle")
            .text(`${family.n} underlying activities (IWA)`);

        tooltip.append("hr");

        if (activity) {
            tooltip.append("strong").text(activity.name);

            tooltip.append("div")
                .text(`Automation: ${format(activity.automation)}%`);

            tooltip.append("div")
                .text(
                    `Usage: ${
                        activity.prevalence == null
                            ? "N/A"
                            : format(activity.prevalence) + "%"
                    }`
                );
        } else {
            const s = family.stats;

            [
                ["Median", s.median],
                ["Q1", s.q1],
                ["Q3", s.q3],
                ["IQR", s.iqr],
                ["Minimum", s.min],
                ["Maximum", s.max]
            ].forEach(([label, value]) => {
                tooltip.append("div")
                    .text(`${label}: ${format(value)}%`);
            });
        }

        tooltip.attr("hidden", null);
    }

    function hideTooltip() {
        tooltip.attr("hidden", true);
    }

    const svg = wrapper.append("svg")
        .attr("class", "distribution-svg")
        .attr("role", "img")
        .attr(
            "aria-label",
            "Boxplots showing automation-rate distributions " +
            "within nine occupational activity families"
        );

    // --------------------------------------------------
    // Wrap long family labels
    // --------------------------------------------------

    function addWrappedLabel(group, text, x, y, maxWidth) {
        const label = group.append("text")
            .attr("class", "distribution-family-label")
            .attr("x", x)
            .attr("y", y);

        const words = text.split(/\s+/);
        const lines = [];
        let line = [];

        words.forEach(word => {
            line.push(word);

            const probe = label.append("tspan")
                .text(line.join(" "));

            const tooWide =
                probe.node().getComputedTextLength() > maxWidth;

            probe.remove();

            if (tooWide && line.length > 1) {
                line.pop();
                lines.push(line.join(" "));
                line = [word];
            }
        });

        if (line.length) {
            lines.push(line.join(" "));
        }

        const lineHeight = 17;
        const firstY =
            y - ((lines.length - 1) * lineHeight) / 2;

        lines.forEach((value, i) => {
            label.append("tspan")
                .attr("x", x)
                .attr("y", firstY + i * lineHeight)
                .text(value);
        });
    }

    // --------------------------------------------------
    // Responsive chart
    // --------------------------------------------------

    function renderChart() {
        hideTooltip();
        svg.selectAll("*").remove();

        const width = Math.max(
            280,
            Math.floor(
                container.node().getBoundingClientRect().width
            )
        );

        const compact = width < 720;

        const margin = compact
            ? {
                top: 20,
                right: 16,
                bottom: 62,
                left: 18
            }
            : {
                top: 25,
                right: 25,
                bottom: 65,
                left: Math.min(325, width * 0.34)
            };

        const rowHeight = compact ? 105 : 76;

        const height =
            margin.top +
            margin.bottom +
            families.length * rowHeight;

        svg
            .attr("width", width)
            .attr("height", height)
            .attr("viewBox", `0 0 ${width} ${height}`)
            .classed("distribution-compact", compact);

        const plotLeft = margin.left;
        const plotRight = width - margin.right;
        const plotWidth = plotRight - plotLeft;

        const x = d3.scaleLinear()
            .domain([0, 100])
            .range([plotLeft, plotRight]);

        const y = d3.scaleBand()
            .domain(families.map(d => d.id))
            .range([margin.top, height - margin.bottom])
            .paddingInner(0);

        const ticks = compact
            ? [0, 25, 50, 75, 100]
            : [0, 20, 40, 60, 80, 100];

        // Grid
        svg.append("g")
            .selectAll("line")
            .data(ticks)
            .join("line")
            .attr("class", "distribution-grid-line")
            .attr("x1", d => x(d))
            .attr("x2", d => x(d))
            .attr("y1", margin.top)
            .attr("y2", height - margin.bottom);

        // 50% reference line
        svg.append("line")
            .attr("class", "distribution-reference-line")
            .attr("x1", x(50))
            .attr("x2", x(50))
            .attr("y1", margin.top)
            .attr("y2", height - margin.bottom);

        // Horizontal axis
        svg.append("g")
            .attr("class", "distribution-axis")
            .attr(
                "transform",
                `translate(0, ${height - margin.bottom})`
            )
            .call(
                d3.axisBottom(x)
                    .tickValues(ticks)
                    .tickFormat(d => `${d}%`)
                    .tickSize(5)
            );

        svg.append("text")
            .attr("class", "distribution-axis-title")
            .attr("x", (plotLeft + plotRight) / 2)
            .attr("y", height - 14)
            .text("Automation share (%)");

        // --------------------------------------------------
        // Families and boxplots
        // --------------------------------------------------

        const rows = svg.append("g")
            .selectAll(".distribution-row")
            .data(families)
            .join("g")
            .attr("class", "distribution-row");

        rows.each(function (family) {
            const row = d3.select(this);

            const bandTop = y(family.id);
            const bandHeight = y.bandwidth();

            const centerY = compact
                ? bandTop + 72
                : bandTop + bandHeight / 2;

            const s = family.stats;
            const boxHalfHeight = compact ? 12 : 15;

            // Hover background
            row.append("rect")
                .attr("class", "distribution-row-background")
                .attr("x", 0)
                .attr("y", bandTop)
                .attr("width", width)
                .attr("height", bandHeight);

            // Family labels
            if (compact) {
                const label = row.append("text")
                    .attr(
                        "class",
                        "distribution-family-label distribution-family-label-compact"
                    )
                    .attr("x", plotLeft)
                    .attr("y", bandTop + 22)
                    .text(family.name);

                if (
                    label.node().getComputedTextLength() > plotWidth
                ) {
                    let name = family.name;

                    while (
                        name.length > 3 &&
                        label.node().getComputedTextLength() > plotWidth
                    ) {
                        name = name.slice(0, -1);
                        label.text(name + "…");
                    }
                }

                row.append("text")
                    .attr(
                        "class",
                        "distribution-family-count distribution-family-count-compact"
                    )
                    .attr("x", plotLeft)
                    .attr("y", bandTop + 43)
                    .text(`n = ${family.n} activities`);

            } else {
                addWrappedLabel(
                    row,
                    family.name,
                    margin.left - 15,
                    centerY - 7,
                    margin.left - 38
                );

                row.append("text")
                    .attr("class", "distribution-family-count")
                    .attr("x", margin.left - 15)
                    .attr("y", centerY + 22)
                    .text(`n = ${family.n} activities`);
            }

            // Whisker line
            row.append("line")
                .attr("class", "distribution-whisker")
                .attr("x1", x(s.lower))
                .attr("x2", x(s.upper))
                .attr("y1", centerY)
                .attr("y2", centerY);

            // Whisker caps
            [s.lower, s.upper].forEach(value => {
                row.append("line")
                    .attr("class", "distribution-whisker")
                    .attr("x1", x(value))
                    .attr("x2", x(value))
                    .attr("y1", centerY - 9)
                    .attr("y2", centerY + 9);
            });

            // Box: Q1–Q3
            row.append("rect")
                .attr("class", "distribution-box")
                .attr("x", x(s.q1))
                .attr("y", centerY - boxHalfHeight)
                .attr(
                    "width",
                    Math.max(1, x(s.q3) - x(s.q1))
                )
                .attr("height", boxHalfHeight * 2);

            // Median
            row.append("line")
                .attr("class", "distribution-median")
                .attr("x1", x(s.median))
                .attr("x2", x(s.median))
                .attr("y1", centerY - boxHalfHeight)
                .attr("y2", centerY + boxHalfHeight);

            // Interaction area
            row.append("rect")
                .attr("class", "distribution-hit-area")
                .attr("x", 0)
                .attr("y", bandTop)
                .attr("width", width)
                .attr("height", bandHeight)
                .attr("tabindex", 0)
                .attr("role", "group")
                .attr(
                    "aria-label",
                    `${family.name}: median ${format(s.median)}%, ` +
                    `IQR ${format(s.iqr)} percentage points`
                )
                .on("mouseenter", () => {
                    row.classed("distribution-row-active", true);
                    showTooltip(family);
                })
                .on("mouseleave", () => {
                    row.classed("distribution-row-active", false);
                    hideTooltip();
                })
                .on("focus", () => {
                    row.classed("distribution-row-active", true);
                    showTooltip(family);
                })
                .on("blur", () => {
                    row.classed("distribution-row-active", false);
                    hideTooltip();
                });

            // Statistical outliers
            row.selectAll(".distribution-outlier")
                .data(s.outliers)
                .join("circle")
                .attr("class", "distribution-outlier")
                .attr("cx", d => x(d.automation))
                .attr("cy", centerY)
                .attr("r", compact ? 4.5 : 5)
                .attr("tabindex", 0)
                .attr("role", "group")
                .attr(
                    "aria-label",
                    d =>
                        `${d.name}, automation ` +
                        `${format(d.automation)}%`
                )
                .on("mouseenter", (event, activity) => {
                    row.classed("distribution-row-active", true);
                    showTooltip(family, activity);
                })
                .on("mouseleave", () => {
                    row.classed("distribution-row-active", false);
                    hideTooltip();
                })
                .on("focus", (event, activity) => {
                    row.classed("distribution-row-active", true);
                    showTooltip(family, activity);
                })
                .on("blur", () => {
                    row.classed("distribution-row-active", false);
                    hideTooltip();
                });
        });
    }

    // --------------------------------------------------
    // Render and resize
    // --------------------------------------------------

    renderChart();

    let lastWidth = Math.round(
        container.node().getBoundingClientRect().width
    );

    if (typeof ResizeObserver !== "undefined") {
        const observer = new ResizeObserver(entries => {
            const newWidth = Math.round(
                entries[0].contentRect.width
            );

            if (
                newWidth > 0 &&
                Math.abs(newWidth - lastWidth) > 1
            ) {
                lastWidth = newWidth;
                renderChart();
            }
        });

        observer.observe(container.node());
    } else {
        window.addEventListener("resize", renderChart);
    }
})();

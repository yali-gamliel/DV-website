
(async function () {
    "use strict";

    const container = d3.select("#anthropic-distribution-chart");
    if (container.empty()) return;

    const DATA_URL =
        "data/processed/anthropic_activity_hierarchy.json";

    const COLORS = {
        box: "#a8dadc",
        boxStroke: "#367587",
        median: "#173b60",
        whisker: "#475569",
        outlier: "#e76f51",
        text: "#243447",
        muted: "#64748b",
        grid: "#d8e2eb",
        hover: "#dceef2"
    };

    const format = d3.format(".1f");

    // --------------------------------------------------
    // 1. Load and prepare the data
    // --------------------------------------------------

    let families;

    try {
        const response = await fetch(DATA_URL);

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const hierarchy = await response.json();

        families = [...hierarchy]
            .sort(
                (a, b) =>
                    (b.prevalence ?? 0) -
                    (a.prevalence ?? 0)
            )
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
    // 2. Create chart structure
    // --------------------------------------------------

    container.selectAll("*").remove();

    const wrapper = container.append("div")
        .attr("class", "distribution-wrapper")
        .style("position", "relative")
        .style("width", "100%")
        .style("min-width", "0");

    const legend = wrapper.append("div")
        .attr("class", "distribution-legend")
        .style("display", "flex")
        .style("flex-wrap", "wrap")
        .style("gap", "10px 20px")
        .style("align-items", "center")
        .style("margin", "18px 0 20px")
        .style("font-size", "14px");

    const legendItems = [
        { color: COLORS.box, label: "Middle 50% (Q1–Q3)" },
        { color: COLORS.median, label: "Median" },
        { color: COLORS.whisker, label: "Whiskers" },
        { color: COLORS.outlier, label: "Outlier" }
    ];

    legendItems.forEach(item => {
        const entry = legend.append("span")
            .style("display", "inline-flex")
            .style("align-items", "center")
            .style("gap", "7px");

        entry.append("span")
            .style("display", "inline-block")
            .style("width", "13px")
            .style("height", "13px")
            .style("flex-shrink", "0")
            .style("border-radius", "3px")
            .style("background", item.color);

        entry.append("span").text(item.label);
    });

    const svg = wrapper.append("svg")
        .attr("role", "img")
        .attr(
            "aria-label",
            "Boxplots showing automation-rate distributions " +
            "within nine occupational activity families"
        )
        .style("display", "block")
        .style("width", "100%")
        .style("height", "auto")
        .style("overflow", "visible")
        .style("font-family", "Fira Sans, sans-serif");

    // --------------------------------------------------
    // 3. Tooltip
    // --------------------------------------------------

    const tooltip = wrapper.append("div")
        .attr("class", "distribution-tooltip")
        .attr("role", "status")
        .style("position", "absolute")
        .style("display", "none")
        .style("z-index", "100")
        .style("pointer-events", "none")
        .style("background", "#ffffff")
        .style("color", COLORS.text)
        .style("border", "1px solid #cbd5e1")
        .style("border-radius", "8px")
        .style("padding", "12px 14px")
        .style("box-shadow", "0 6px 18px rgba(0,0,0,.14)")
        .style("font-size", "13px")
        .style("line-height", "1.5")
        .style("max-width", "270px")
        .style("box-sizing", "border-box");

    function positionTooltip(event) {
        const rect = wrapper.node().getBoundingClientRect();
        const tip = tooltip.node().getBoundingClientRect();

        let left = event.clientX - rect.left + 12;
        let top = event.clientY - rect.top + 12;

        if (left + tip.width > rect.width) {
            left = event.clientX - rect.left - tip.width - 12;
        }

        if (event.clientY + tip.height + 12 > window.innerHeight) {
            top = event.clientY - rect.top - tip.height - 12;
        }

        left = Math.max(0, Math.min(left, rect.width - tip.width));
        top = Math.max(0, top);

        tooltip
            .style("left", `${left}px`)
            .style("top", `${top}px`);
    }

    function showTooltip(family, activity = null, event = null) {
        tooltip.selectAll("*").remove();

        tooltip.append("strong").text(family.name);

        tooltip.append("div")
            .style("color", COLORS.muted)
            .text(`${family.n} underlying activities (IWA)`);

        tooltip.append("hr")
            .style("border", "0")
            .style("border-top", "1px solid #e2e8f0")
            .style("margin", "8px 0");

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

        tooltip.style("display", "block");

        if (event) {
            positionTooltip(event);
        } else {
            tooltip
                .style("left", "0px")
                .style("top", "0px");
        }
    }

    function hideTooltip() {
        tooltip.style("display", "none");
    }

    // --------------------------------------------------
    // 4. Helper: wrap long family names in SVG
    // --------------------------------------------------

    function addWrappedLabel(group, text, x, y, maxWidth, fontSize) {
        const label = group.append("text")
            .attr("x", x)
            .attr("y", y)
            .attr("text-anchor", "end")
            .attr("font-size", fontSize)
            .attr("font-weight", 600)
            .attr("fill", COLORS.text);

        const words = text.split(/\s+/);
        let line = [];
        const lines = [];

        words.forEach(word => {
            line.push(word);

            const test = label.append("tspan")
                .text(line.join(" "));

            const tooWide =
                test.node().getComputedTextLength() > maxWidth;

            test.remove();

            if (tooWide && line.length > 1) {
                line.pop();
                lines.push(line.join(" "));
                line = [word];
            }
        });

        if (line.length) {
            lines.push(line.join(" "));
        }

        const lineHeight = fontSize * 1.25;
        const firstY =
            y - ((lines.length - 1) * lineHeight) / 2;

        lines.forEach((value, i) => {
            label.append("tspan")
                .attr("x", x)
                .attr("y", firstY + i * lineHeight)
                .text(value);
        });

        return lines.length;
    }

    // --------------------------------------------------
    // 5. Responsive chart rendering
    // --------------------------------------------------

    function renderChart() {
        hideTooltip();
        svg.selectAll("*").remove();

        const availableWidth =
            Math.floor(container.node().getBoundingClientRect().width);

        const width = Math.max(280, availableWidth);

        // Narrow screens: labels above each boxplot.
        // Wide screens: labels beside each boxplot.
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
            .attr("viewBox", `0 0 ${width} ${height}`);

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

        // ----------------------------------------------
        // Grid and axes
        // ----------------------------------------------

        svg.append("g")
            .selectAll("line")
            .data(ticks)
            .join("line")
            .attr("x1", d => x(d))
            .attr("x2", d => x(d))
            .attr("y1", margin.top)
            .attr("y2", height - margin.bottom)
            .attr("stroke", COLORS.grid)
            .attr("stroke-width", 1);

        svg.append("line")
            .attr("x1", x(50))
            .attr("x2", x(50))
            .attr("y1", margin.top)
            .attr("y2", height - margin.bottom)
            .attr("stroke", COLORS.muted)
            .attr("stroke-width", 1.4)
            .attr("stroke-dasharray", "4 5");

        svg.append("g")
            .attr(
                "transform",
                `translate(0, ${height - margin.bottom})`
            )
            .call(
                d3.axisBottom(x)
                    .tickValues(ticks)
                    .tickFormat(d => `${d}%`)
                    .tickSize(5)
            )
            .call(g => g.selectAll("text")
                .attr("font-size", compact ? 12 : 13)
                .attr("fill", COLORS.text)
            );

        svg.append("text")
            .attr("x", (plotLeft + plotRight) / 2)
            .attr("y", height - 14)
            .attr("text-anchor", "middle")
            .attr("font-size", compact ? 13 : 15)
            .attr("font-weight", 600)
            .attr("fill", COLORS.text)
            .text("Automation share (%)");

        // ----------------------------------------------
        // Draw families
        // ----------------------------------------------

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
            const background = row.append("rect")
                .attr("x", 0)
                .attr("y", bandTop)
                .attr("width", width)
                .attr("height", bandHeight)
                .attr("fill", "transparent")
                .style("pointer-events", "none");

            // Family name and sample count
            if (compact) {
                row.append("text")
                    .attr("x", plotLeft)
                    .attr("y", bandTop + 22)
                    .attr("font-size", 13)
                    .attr("font-weight", 600)
                    .attr("fill", COLORS.text)
                    .text(family.name)
                    .each(function () {
                        // Trim overly long labels to fit.
                        const node = d3.select(this);
                        const maxWidth = plotWidth;

                        if (this.getComputedTextLength() > maxWidth) {
                            let name = family.name;

                            while (
                                name.length > 3 &&
                                this.getComputedTextLength() > maxWidth
                            ) {
                                name = name.slice(0, -1);
                                node.text(name + "…");
                            }
                        }
                    });

                row.append("text")
                    .attr("x", plotLeft)
                    .attr("y", bandTop + 43)
                    .attr("font-size", 12)
                    .attr("fill", COLORS.muted)
                    .text(`n = ${family.n} activities`);

            } else {
                const labelWidth = margin.left - 38;

                addWrappedLabel(
                    row,
                    family.name,
                    margin.left - 15,
                    centerY - 7,
                    labelWidth,
                    13
                );

                row.append("text")
                    .attr("x", margin.left - 15)
                    .attr("y", centerY + 22)
                    .attr("text-anchor", "end")
                    .attr("font-size", 11)
                    .attr("fill", COLORS.muted)
                    .text(`n = ${family.n} activities`);
            }

            // Whisker line
            row.append("line")
                .attr("x1", x(s.lower))
                .attr("x2", x(s.upper))
                .attr("y1", centerY)
                .attr("y2", centerY)
                .attr("stroke", COLORS.whisker)
                .attr("stroke-width", 1.7);

            // Whisker caps
            [s.lower, s.upper].forEach(value => {
                row.append("line")
                    .attr("x1", x(value))
                    .attr("x2", x(value))
                    .attr("y1", centerY - 9)
                    .attr("y2", centerY + 9)
                    .attr("stroke", COLORS.whisker)
                    .attr("stroke-width", 1.7);
            });

            // Box: Q1–Q3
            row.append("rect")
                .attr("x", x(s.q1))
                .attr("y", centerY - boxHalfHeight)
                .attr(
                    "width",
                    Math.max(1, x(s.q3) - x(s.q1))
                )
                .attr("height", boxHalfHeight * 2)
                .attr("rx", 3)
                .attr("fill", COLORS.box)
                .attr("stroke", COLORS.boxStroke)
                .attr("stroke-width", 1.3);

            // Median line
            row.append("line")
                .attr("x1", x(s.median))
                .attr("x2", x(s.median))
                .attr("y1", centerY - boxHalfHeight)
                .attr("y2", centerY + boxHalfHeight)
                .attr("stroke", COLORS.median)
                .attr("stroke-width", 2.7);

            // Transparent interaction surface
            row.append("rect")
                .attr("x", 0)
                .attr("y", bandTop)
                .attr("width", width)
                .attr("height", bandHeight)
                .attr("fill", "transparent")
                .attr("tabindex", 0)
                .attr("aria-label",
                    `${family.name}: median ${format(s.median)}%, ` +
                    `IQR ${format(s.iqr)} percentage points`
                )
                .style("cursor", "help")
                .on("mouseenter", function (event) {
                    background.attr("fill", COLORS.hover);
                    showTooltip(family, null, event);
                })
                .on("mousemove", positionTooltip)
                .on("mouseleave", function () {
                    background.attr("fill", "transparent");
                    hideTooltip();
                })
                .on("focus", function () {
                    background.attr("fill", COLORS.hover);
                    showTooltip(family);
                })
                .on("blur", function () {
                    background.attr("fill", "transparent");
                    hideTooltip();
                });

            // Outliers are drawn above the interaction surface
            row.selectAll(".distribution-outlier")
                .data(s.outliers)
                .join("circle")
                .attr("class", "distribution-outlier")
                .attr("cx", d => x(d.automation))
                .attr("cy", centerY)
                .attr("r", compact ? 4.5 : 5)
                .attr("fill", COLORS.outlier)
                .attr("stroke", "#ffffff")
                .attr("stroke-width", 1)
                .attr("tabindex", 0)
                .attr("aria-label", d =>
                    `${d.name}, automation ${format(d.automation)}%`
                )
                .style("cursor", "help")
                .on("mouseenter", function (event, activity) {
                    background.attr("fill", COLORS.hover);
                    showTooltip(family, activity, event);
                })
                .on("mousemove", positionTooltip)
                .on("mouseleave", function () {
                    background.attr("fill", "transparent");
                    hideTooltip();
                })
                .on("focus", function (event, activity) {
                    background.attr("fill", COLORS.hover);
                    showTooltip(family, activity);
                })
                .on("blur", function () {
                    background.attr("fill", "transparent");
                    hideTooltip();
                });
        });
    }

    // --------------------------------------------------
    // 6. Render on load and container resize
    // --------------------------------------------------

    renderChart();

    let lastWidth = Math.round(
        container.node().getBoundingClientRect().width
    );

    if (typeof ResizeObserver !== "undefined") {
        const observer = new ResizeObserver(entries => {
            const newWidth = Math.round(entries[0].contentRect.width);

            if (newWidth > 0 && Math.abs(newWidth - lastWidth) > 1) {
                lastWidth = newWidth;
                renderChart();
            }
        });

        observer.observe(container.node());
    } else {
        window.addEventListener("resize", renderChart);
    }

})();

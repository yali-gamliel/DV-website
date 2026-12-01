// ==========================================
// EUROSTAT Employment Trends
// ==========================================

// Data paths
const EUROSTAT_EMPLOYMENT_PATH = "data/processed/eurostat_employment_trends_clean.json";
const EUROSTAT_TREE_PATH = "data/processed/eurostat_occupation_tree.json";

// Global data
let eurostatEmploymentData = [];
let eurostatOccupationTree = [];
let eurostatCountries = [];

// Chart settings
const EUROSTAT_YEARS = d3.range(2016, 2026);

// Selection state
let eurostatMode = "compare_occupations";

let eurostatSelectedCountry = "Italy";
let eurostatSelectedOccupation = "TOTAL";

let eurostatSelectedCountries = new Set();
let eurostatSelectedOccupations = new Set(["TOTAL"]);

// Expanded occupation tree branches
let eurostatExpandedNodes = new Set();

// Available country-occupation combinations
let eurostatAvailableData = new Map();

// Observation flag descriptions
const EUROSTAT_FLAGS = {
    b: "Break in time series",
    d: "Definition differs",
    u: "Low reliability",
    bd: "Break in time series and definition differs",
    bu: "Break in time series and low reliability",
    du: "Definition differs and low reliability"
};

// Observation flag colors
const EUROSTAT_FLAG_COLORS = {
    b: "#DC9C3E",
    u: "#A382C2",
    d: "#CF7474",
    bu: "#B58D49",
    bd: "#BB637E",
    du: "#8268AD"
};

// Series colors
const EUROSTAT_SERIES_COLORS = [
    "#729CC5",
    "#72AD94",
    "#D18A80",
    "#A18BC7",
    "#D4B36A",
    "#65AEB5",
    "#C48DB1",
    "#8999AD",
    "#9DAA72",
    "#BD987E",
    "#6B80BC",
    "#809B8C"
];

// Employment unit
const EUROSTAT_EMPLOYMENT_UNIT = "Employment (source units)";

// ==========================================
// Initialization
// ==========================================

async function initializeEurostatChart() {

    try {

        // Load employment data and occupation hierarchy
        const [employmentData, occupationTree] = await Promise.all([
            d3.json(EUROSTAT_EMPLOYMENT_PATH),
            d3.json(EUROSTAT_TREE_PATH)
        ]);

        eurostatEmploymentData = employmentData;
        eurostatOccupationTree = occupationTree;

        // Extract unique countries
        eurostatCountries = [...new Set(
            eurostatEmploymentData.map(d => d.country)
        )].sort();

        // Initial country selection
        eurostatSelectedCountries = new Set(["Italy", "France", "Germany"]);

        // Verify loaded data
        console.log("EUROSTAT employment data:", eurostatEmploymentData);
        console.log("EUROSTAT occupation tree:", eurostatOccupationTree);
        console.log("EUROSTAT countries:", eurostatCountries);
        console.log("Number of observations:", eurostatEmploymentData.length);
        console.log("Number of countries:", eurostatCountries.length);

        // Initialize interactive selection panel
        buildEurostatAvailability();
        initializeEurostatControls();
        renderEurostatControls();

    } catch (error) {

        console.error("Error loading EUROSTAT data:", error);

    }
}

// ==========================================
// Data Availability
// ==========================================

function buildEurostatAvailability() {

    eurostatAvailableData.clear();

    eurostatEmploymentData.forEach(d => {

        const key = JSON.stringify([d.country, String(d.occupation_code)]);

        eurostatAvailableData.set(
            key,
            eurostatAvailableData.get(key) === true || d.has_data === true
        );
    });
}


function eurostatHasData(country, occupationCode) {

    const key = JSON.stringify([country, String(occupationCode)]);

    return eurostatAvailableData.get(key) === true;
}


// ==========================================
// Comparison Mode
// ==========================================

function initializeEurostatControls() {

    d3.select("#eurostat-mode-occupations")
        .on("click", () => {

            eurostatMode = "compare_occupations";

            renderEurostatControls();
        });

    d3.select("#eurostat-mode-countries")
        .on("click", () => {

            eurostatMode = "compare_countries";

            renderEurostatControls();
        });
}


function renderEurostatControls() {

    // Update active mode button
    d3.select("#eurostat-mode-occupations")
        .classed("active", eurostatMode === "compare_occupations");

    d3.select("#eurostat-mode-countries")
        .classed("active", eurostatMode === "compare_countries");

    // Remove selections without available data
    validateEurostatSelection();

    // Render selection controls
    renderEurostatCountrySelector();
    renderEurostatOccupationTree();

    // Update chart title and selected series
    updateEurostatSelection();
}


// ==========================================
// Validate Selection
// ==========================================

function validateEurostatSelection() {

    if (eurostatMode === "compare_occupations") {

        eurostatSelectedOccupations = new Set(
            [...eurostatSelectedOccupations].filter(code =>
                eurostatHasData(eurostatSelectedCountry, code)
            )
        );

    } else {

        eurostatSelectedCountries = new Set(
            [...eurostatSelectedCountries].filter(country =>
                eurostatHasData(country, eurostatSelectedOccupation)
            )
        );
    }
}


// ==========================================
// Country Selector
// ==========================================

function renderEurostatCountrySelector() {

    const container = d3.select("#eurostat-country-container");

    container.html("");

    if (eurostatMode === "compare_occupations") {

        container.append("h4")
            .text("Select country");

        const select = container.append("select")
            .attr("class", "eurostat-country-dropdown");

        select.selectAll("option")
            .data(eurostatCountries)
            .join("option")
            .attr("value", d => d)
            .text(d => d);

        select.property("value", eurostatSelectedCountry);

        select.on("change", function () {

            eurostatSelectedCountry = this.value;

            renderEurostatControls();
        });

    } else {

        container.append("h4")
            .text("Select countries");

        const list = container.append("div")
            .attr("class", "eurostat-country-list");

        eurostatCountries.forEach(country => {

            const hasData = eurostatHasData(
                country,
                eurostatSelectedOccupation
            );

            const row = list.append("label")
                .attr("class", "eurostat-option-row")
                .classed("eurostat-no-data", !hasData);

            row.append("input")
                .attr("type", "checkbox")
                .property("checked", eurostatSelectedCountries.has(country))
                .property("disabled", !hasData)
                .on("change", function () {

                    if (this.checked) {

                        eurostatSelectedCountries.add(country);

                    } else {

                        eurostatSelectedCountries.delete(country);
                    }

                    updateEurostatSelection();
                });

            row.append("span")
                .text(hasData ? country : `${country} (No data)`);
        });
    }
}


// ==========================================
// Occupation Tree
// ==========================================

function renderEurostatOccupationTree() {

    const container = d3.select("#eurostat-occupation-container");

    container.html("");

    container.append("h4")
        .text(
            eurostatMode === "compare_occupations"
                ? "Select occupations"
                : "Select occupation"
        );

    const treeContainer = container.append("div")
        .attr("class", "eurostat-occupation-tree");

    renderEurostatTreeNodes(treeContainer, eurostatOccupationTree);
}


function renderEurostatTreeNodes(container, nodes) {

    nodes.forEach(node => {

        const code = String(node.code);

        const hasChildren = node.children && node.children.length > 0;

        const isExpanded = eurostatExpandedNodes.has(code);

        const hasData = eurostatMode === "compare_occupations"
            ? eurostatHasData(eurostatSelectedCountry, code)
            : eurostatCountries.some(country => eurostatHasData(country, code));

        // Node container
        const nodeContainer = container.append("div")
            .attr("class", "eurostat-tree-node");

        const row = nodeContainer.append("div")
            .attr("class", "eurostat-tree-row");

        // Expand / collapse button
        if (hasChildren) {

            row.append("button")
                .attr("type", "button")
                .attr("class", "eurostat-expand-button")
                .attr("aria-expanded", isExpanded)
                .attr("aria-label", `${isExpanded ? "Collapse" : "Expand"} ${node.name}`)
                .text(isExpanded ? "▼" : "▶")
                .on("click", () => {

                    if (isExpanded) {

                        eurostatExpandedNodes.delete(code);

                    } else {

                        eurostatExpandedNodes.add(code);
                    }

                    renderEurostatOccupationTree();
                });

        } else {

            row.append("span")
                .attr("class", "eurostat-expand-placeholder");
        }

        // Occupation selection
        const label = row.append("label")
            .attr("class", "eurostat-option-row")
            .classed("eurostat-no-data", !hasData);

        const input = label.append("input");

        if (eurostatMode === "compare_occupations") {

            input.attr("type", "checkbox")
                .property("checked", eurostatSelectedOccupations.has(code));

        } else {

            input.attr("type", "radio")
                .attr("name", "eurostat-occupation")
                .property("checked", eurostatSelectedOccupation === code);
        }

        input.property("disabled", !hasData);

        input.on("change", function () {

            if (eurostatMode === "compare_occupations") {

                if (this.checked) {

                    eurostatSelectedOccupations.add(code);

                } else {

                    eurostatSelectedOccupations.delete(code);
                }

                updateEurostatSelection();

            } else {

                eurostatSelectedOccupation = code;

                renderEurostatControls();
            }
        });

        label.append("span")
            .classed("eurostat-major-occupation", hasChildren)
            .text(hasData ? node.name : `${node.name} (No data)`);

        // Render children recursively
        if (hasChildren && isExpanded) {

            const childrenContainer = nodeContainer.append("div")
                .attr("class", "eurostat-tree-children");

            renderEurostatTreeNodes(childrenContainer, node.children);
        }
    });
}


// ==========================================
// Update Selection
// ==========================================

// ==========================================
// Update Selection
// ==========================================

function updateEurostatSelection() {

    let selectedData;
    let chartTitle;

    if (eurostatMode === "compare_occupations") {

        selectedData = eurostatEmploymentData.filter(d =>
            d.country === eurostatSelectedCountry &&
            eurostatSelectedOccupations.has(String(d.occupation_code))
        );

        chartTitle = `Employment trends — ${eurostatSelectedCountry}`;

    } else {

        selectedData = eurostatEmploymentData.filter(d =>
            String(d.occupation_code) === eurostatSelectedOccupation &&
            eurostatSelectedCountries.has(d.country)
        );

        const occupationName = eurostatEmploymentData.find(d =>
            String(d.occupation_code) === eurostatSelectedOccupation
        )?.occupation || "";

        chartTitle = `Employment trends — ${occupationName}`;
    }

    d3.select("#eurostat-chart-title")
        .text(chartTitle);

    // Render the employment line chart
    renderEurostatChart(selectedData);
}

// ==========================================
// Employment Line Chart
// ==========================================

function renderEurostatChart(selectedData) {

    const container = d3.select("#eurostat-chart");

    // Clear previous chart
    container.html("");

    d3.select("#eurostat-legend").html("");

    // Handle empty selection
    if (selectedData.length === 0) {

        container.append("div")
            .attr("class", "eurostat-empty-message")
            .text("Select at least one available series.");

        return;
    }

    // ======================================
    // Group observations into series
    // ======================================

    const seriesKey = d =>
        eurostatMode === "compare_occupations"
            ? String(d.occupation_code)
            : d.country;

    const groupedData = d3.group(selectedData, seriesKey);

    const series = Array.from(groupedData, ([key, values]) => ({

        key: key,

        name: eurostatMode === "compare_occupations"
            ? values[0].occupation
            : values[0].country,

        values: values.sort((a, b) => a.year - b.year)

    }));

    // Check whether an observation is available
    const hasValue = d =>
        d.employment !== null &&
        d.employment !== undefined &&
        Number.isFinite(d.employment);

    const validData = selectedData.filter(hasValue);

    if (validData.length === 0) {

        container.append("div")
            .attr("class", "eurostat-empty-message")
            .text("No employment data available.");

        return;
    }

    // ======================================
    // Chart dimensions
    // ======================================

    const margin = {
        top: 35,
        right: 25,
        bottom: 60,
        left: 85
    };

    const width = 900;
    const height = 450;

    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    // ======================================
    // Scales
    // ======================================

    const xScale = d3.scaleLinear()
        .domain([2016, 2025])
        .range([0, innerWidth]);

    const yScale = d3.scaleLinear()
        .domain([
            0,
            d3.max(validData, d => d.employment) * 1.08
        ])
        .nice()
        .range([innerHeight, 0]);

    // Stable color domain
    const colorDomain = eurostatMode === "compare_occupations"
        ? [...new Set(
            eurostatEmploymentData.map(d =>
                String(d.occupation_code)
            )
        )].sort()
        : eurostatCountries;

    const colorScale = d3.scaleOrdinal()
        .domain(colorDomain)
        .range(EUROSTAT_SERIES_COLORS);

    // ======================================
    // Create SVG
    // ======================================

    const svg = container.append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`)
        .attr("class", "eurostat-svg");

    const chart = svg.append("g")
        .attr(
            "transform",
            `translate(${margin.left}, ${margin.top})`
        );

    // ======================================
    // Horizontal grid lines
    // ======================================

    chart.append("g")
        .attr("class", "eurostat-grid")
        .call(
            d3.axisLeft(yScale)
                .ticks(6)
                .tickSize(-innerWidth)
                .tickFormat("")
        );

    // ======================================
    // X axis
    // ======================================

    chart.append("g")
        .attr("class", "eurostat-axis")
        .attr("transform", `translate(0, ${innerHeight})`)
        .call(
            d3.axisBottom(xScale)
                .tickValues(EUROSTAT_YEARS)
                .tickFormat(d3.format("d"))
        );

    chart.append("text")
        .attr("class", "eurostat-axis-label")
        .attr("x", innerWidth / 2)
        .attr("y", innerHeight + 45)
        .attr("text-anchor", "middle")
        .text("Year");

    // ======================================
    // Y axis
    // ======================================

    chart.append("g")
        .attr("class", "eurostat-axis")
        .call(
            d3.axisLeft(yScale)
                .ticks(6)
                .tickFormat(d3.format(",~f"))
        );

    chart.append("text")
        .attr("class", "eurostat-axis-label")
        .attr("transform", "rotate(-90)")
        .attr("x", -innerHeight / 2)
        .attr("y", -65)
        .attr("text-anchor", "middle")
        .text(EUROSTAT_EMPLOYMENT_UNIT);

    // ======================================
    // Line generator
    // ======================================

    const line = d3.line()
        .defined(hasValue)
        .x(d => xScale(d.year))
        .y(d => yScale(d.employment));

    // ======================================
    // Draw employment series
    // ======================================

    series.forEach(s => {

        const seriesColor = colorScale(s.key);

        const seriesGroup = chart.append("g")
            .attr("class", "eurostat-series");

        // Draw individual line segments
        for (let i = 1; i < s.values.length; i++) {

            const previous = s.values[i - 1];
            const current = s.values[i];

            // Do not connect unavailable observations
            if (!hasValue(previous) || !hasValue(current)) {
                continue;
            }

            // Do not connect non-consecutive years
            if (current.year - previous.year !== 1) {
                continue;
            }

            // Check whether the ending observation is flagged
            const hasFlag = Boolean(current.flag);

            seriesGroup.append("path")
                .datum([previous, current])
                .attr("d", line)
                .attr("fill", "none")
                .attr("stroke", seriesColor)
                .attr("stroke-width", hasFlag ? 1.5 : 2.8)
                .attr("stroke-opacity", hasFlag ? 0.4 : 0.95)
                .attr("stroke-linecap", "round");
        }

        // Draw available observations
        const points = seriesGroup.selectAll("circle")
            .data(s.values.filter(hasValue))
            .join("circle")
            .attr("cx", d => xScale(d.year))
            .attr("cy", d => yScale(d.employment))
            .attr("r", d => d.flag ? 5 : 3.5)
            .attr("fill", d =>
                EUROSTAT_FLAG_COLORS[d.flag] || seriesColor
            )
            .attr("stroke", "#ffffff")
            .attr("stroke-width", 1)
            .attr("cursor", "pointer");

        // Tooltip interaction
        points
            .on("mouseenter", function (event, d) {

                d3.select(this)
                    .attr("r", 7);

                showEurostatTooltip(event, d);
            })

            .on("mousemove", function (event, d) {

                showEurostatTooltip(event, d);
            })

            .on("mouseleave", function (event, d) {

                d3.select(this)
                    .attr("r", d.flag ? 5 : 3.5);

                hideEurostatTooltip();
            });
    });

    // ======================================
    // Render legends
    // ======================================

    renderEurostatLegend(series, colorScale);
}

// ==========================================
// Tooltip
// ==========================================

function showEurostatTooltip(event, d) {

    let tooltip = d3.select("#eurostat-tooltip");

    // Create tooltip if it does not exist
    if (tooltip.empty()) {

        tooltip = d3.select("body")
            .append("div")
            .attr("id", "eurostat-tooltip")
            .attr("class", "eurostat-tooltip");
    }

    tooltip.html("");

    tooltip.append("div")
        .attr("class", "eurostat-tooltip-title")
        .text(d.occupation);

    tooltip.append("div")
        .text(`Country: ${d.country}`);

    tooltip.append("div")
        .text(`Year: ${d.year}`);

    tooltip.append("div")
        .text(`Employment: ${d3.format(",.1f")(d.employment)}`);

    // Display observation flag warning
    if (d.flag) {

        tooltip.append("div")
            .attr("class", "eurostat-tooltip-warning")
            .style(
                "border-left-color",
                EUROSTAT_FLAG_COLORS[d.flag]
            )
            .text(`⚠ ${EUROSTAT_FLAGS[d.flag] || d.flag}`);
    }

    tooltip.style("display", "block");

    // Keep tooltip within viewport
    const tooltipWidth = tooltip.node().offsetWidth;
    const tooltipHeight = tooltip.node().offsetHeight;

    const left = Math.max(8, Math.min(
        event.clientX + 15,
        window.innerWidth - tooltipWidth - 10
    ));

    const top = Math.max(8, Math.min(
        event.clientY + 15,
        window.innerHeight - tooltipHeight - 10
    ));

    tooltip
        .style("left", `${left}px`)
        .style("top", `${top}px`);
}


function hideEurostatTooltip() {

    d3.select("#eurostat-tooltip")
        .style("display", "none");
}

// ==========================================
// Chart Legend
// ==========================================

function renderEurostatLegend(series, colorScale) {

    const legend = d3.select("#eurostat-legend");

    legend.html("");

    // ======================================
    // Selected series legend
    // ======================================

    legend.append("h4")
        .text(
            eurostatMode === "compare_occupations"
                ? "Occupations"
                : "Countries"
        );

    const seriesLegend = legend.append("div")
        .attr("class", "eurostat-legend-list");

    series.forEach(s => {

        const item = seriesLegend.append("div")
            .attr("class", "eurostat-legend-item");

        item.append("span")
            .attr("class", "eurostat-legend-line")
            .style("background-color", colorScale(s.key));

        item.append("span")
            .text(s.name);
    });

    // ======================================
    // Observation flags legend
    // ======================================

    legend.append("h4")
        .attr("class", "eurostat-flags-title")
        .text("Observation flags");

    const flagLegend = legend.append("div")
        .attr("class", "eurostat-legend-list");

    Object.entries(EUROSTAT_FLAGS).forEach(([flag, description]) => {

        const item = flagLegend.append("div")
            .attr("class", "eurostat-legend-item");

        item.append("span")
            .attr("class", "eurostat-legend-dot")
            .style("background-color", EUROSTAT_FLAG_COLORS[flag]);

        item.append("span")
            .text(`${flag} — ${description}`);
    });

    // ======================================
    // Missing data explanation
    // ======================================

    legend.append("p")
        .attr("class", "eurostat-chart-note")
        .text(
            "Gaps in lines indicate unavailable employment data. " +
            "Flagged observations should be interpreted with caution."
        );

    legend.append("p")
        .attr("class", "eurostat-chart-note")
        .text("Source: Eurostat — Employed persons by detailed occupation.");
}
document.addEventListener("DOMContentLoaded", initializeEurostatChart);

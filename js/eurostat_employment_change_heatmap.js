// ==========================================
// EUROSTAT Employment Change Map
// ==========================================

// Data paths
const EUROSTAT_MAP_PATH = "data/processed/europe_countries.geojson";
const EUROSTAT_MAP_EMPLOYMENT_PATH = "data/processed/research_occupations_data.json";

// Global data
let eurostatMapGeoData = null;
let eurostatMapEmploymentData = [];
let eurostatMapOccupationTree = [];

// Map settings
const EUROSTAT_MAP_BASE_YEAR = 2022;
const EUROSTAT_MAP_END_YEAR = 2025;
const EUROSTAT_MAP_COLOR_LIMIT = 50;

const EUROSTAT_MAP_NO_DATA_COLOR = "#B5B5B5";

// Occupation selection state
let eurostatMapSelectedOccupations = new Set(["25"]);
let eurostatMapExpandedNodes = new Set(["2"]);

// Employment lookup index
let eurostatMapEmploymentIndex;

// Calculated employment change by country
let eurostatMapCountryChanges = new Map();

// Fixed diverging color scale
const eurostatMapColorScale = d3.scaleLinear()
    .domain([-50, -25, 0, 25, 50])
    .range([
        "#A51F32",
        "#E49A9A",
        "#FAF8F3",
        "#99C8A8",
        "#216B40"
    ])
    .clamp(true);

// Occupational categories selected for the AI-focused analysis
const EUROSTAT_MAP_ALLOWED_OCCUPATIONS = new Set([
    "1", "11", "12", "13",
    "2", "21", "23", "24", "25", "26",
    "3", "31", "33", "34", "35",
    "4", "41", "42", "43", "44", "52"
]);

// ==========================================
// Initialization
// ==========================================

async function initializeEurostatMap() {

    try {

        // Load all required data files
        const [geoData, researchData] = await Promise.all([
            d3.json(EUROSTAT_MAP_PATH),
            d3.json(EUROSTAT_MAP_EMPLOYMENT_PATH)
        ]);
        const excludedCountries = new Set(["Russia", "Russian Federation", "Ukraine", "Belarus"]);
        eurostatMapGeoData = {...geoData, features: geoData.features.filter(f => !excludedCountries.has(f.properties.country))};
        eurostatMapOccupationTree = filterEurostatMapOccupationTree(researchData.euTree);

        // Reuse the exact Eurostat observations already serving the research trends.
        // Array index 0 represents 2016; values are in thousands of employed people.
        const names = new Map();
        function indexNames(nodes) {
            nodes.forEach(n => { names.set(String(n.code), n.name); indexNames(n.children || []); });
        }
        indexNames(eurostatMapOccupationTree);
        eurostatMapEmploymentData = [];
        for (const feature of eurostatMapGeoData.features) {
            const country = feature.properties.country;
            for (const code of EUROSTAT_MAP_ALLOWED_OCCUPATIONS) {
                const series = researchData.series[country]?.[code] || [];
                for (const year of [EUROSTAT_MAP_BASE_YEAR, EUROSTAT_MAP_END_YEAR]) {
                    const observation = series[year - 2016];
                    eurostatMapEmploymentData.push({
                        country, occupation_code: code, occupation: names.get(code), year,
                        employment: observation?.[0] ?? null, flag: observation?.[1] ?? null
                    });
                }
            }
        }

        buildEurostatMapEmploymentIndex();
        renderEurostatMap();
        renderEurostatMapOccupationTree();
        updateEurostatMap();

    } catch (error) {

        console.error("Error loading EUROSTAT map data:", error);

        d3.select("#eurostat-map-chart")
            .text("Error loading map data.");
    }
}


// ==========================================
// Draw geographical map
// ==========================================

function renderEurostatMap() {

    const container = d3.select("#eurostat-map-chart");

    // Clear previous map
    container.html("");

    const width = 900;
    const height = 650;

    // Create SVG
    const svg = container.append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`)
        .attr("class", "eurostat-map-svg")
        .attr("role", "group")
        .attr("aria-label", "Employment change by European country from 2022 to 2025");

    // European geographical projection
    const projection = d3.geoConicConformal()
        .parallels([35, 65])
        .rotate([-15, 0])
        .center([0, 54])
        .scale(680)
        .translate([width / 2, height / 2])
        .clipExtent([[0, 0], [width, height]]);

    // Convert geographical coordinates into SVG paths
    const path = d3.geoPath()
        .projection(projection);

    // Draw countries
    svg.selectAll(".eurostat-map-country")
        .data(eurostatMapGeoData.features)
        .join("path")
        .attr("class", "eurostat-map-country")
        .attr("d", path)
        .attr("fill", EUROSTAT_MAP_NO_DATA_COLOR)
        .attr("stroke", "#FFFFFF")
        .attr("stroke-width", 0.8)
        .append("title")
        .text(d => d.properties.country);
}

// ==========================================
// Employment Data Index
// ==========================================

function buildEurostatMapEmploymentIndex() {

    eurostatMapEmploymentIndex = d3.index(
        eurostatMapEmploymentData,
        d => d.country,
        d => String(d.occupation_code),
        d => Number(d.year)
    );
}


function getEurostatMapObservation(country, occupationCode, year) {

    return eurostatMapEmploymentIndex
        .get(country)
        ?.get(String(occupationCode))
        ?.get(year);
}

// ==========================================
// Occupation Selection Tree
// ==========================================
// ==========================================
// Filter Occupation Tree
// ==========================================

function filterEurostatMapOccupationTree(nodes) {

    return nodes.flatMap(node => {

        const code = String(node.code);

        // Recursively filter child occupations
        const filteredChildren = filterEurostatMapOccupationTree(
            node.children || []
        );

        // Keep selected occupational categories
        if (EUROSTAT_MAP_ALLOWED_OCCUPATIONS.has(code)) {

            return [{
                ...node,
                children: filteredChildren
            }];
        }

        // Promote relevant children of excluded categories
        return filteredChildren;
    });
}


function renderEurostatMapOccupationTree() {

    const container = d3.select("#eurostat-map-occupation-tree");

    const scrollTop = container.node().scrollTop;
    container.html("");

    renderEurostatMapTreeNodes(
        container,
        eurostatMapOccupationTree
    );

    container.append("p")
        .attr("class", "eurostat-map-selection-count")
        .text(
            `${eurostatMapSelectedOccupations.size} selected categories`
        );
    container.node().scrollTop = scrollTop;
}


function renderEurostatMapTreeNodes(container, nodes, parentSelected = false) {

    nodes.forEach(node => {

        const code = String(node.code);

        const hasChildren = node.children && node.children.length > 0;
        const isExpanded = eurostatMapExpandedNodes.has(code);
        const isSelected = eurostatMapSelectedOccupations.has(code);

        const isDisabled = parentSelected;

        // Node container
        const nodeContainer = container.append("div")
            .attr("class", "eurostat-map-tree-node");

        const row = nodeContainer.append("div")
            .attr("class", "eurostat-map-tree-row");

        // Expand / collapse button
        if (hasChildren) {

            row.append("button")
                .attr("type", "button")
                .attr("class", "eurostat-map-expand-button")
                .attr("aria-expanded", isExpanded)
                .text(isExpanded ? "▼" : "▶")
                .on("click", () => {

                    if (isExpanded) {
                        eurostatMapExpandedNodes.delete(code);
                    } else {
                        eurostatMapExpandedNodes.add(code);
                    }

                    renderEurostatMapOccupationTree();
                });

        } else {

            row.append("span")
                .attr("class", "eurostat-map-expand-placeholder");
        }

        // Occupation checkbox
        const label = row.append("label")
            .attr("class", "eurostat-map-option-row")
            .classed("eurostat-map-disabled", isDisabled);

        label.append("input")
            .attr("type", "checkbox")
            .property("checked", isSelected)
            .property("disabled", isDisabled)
            .on("change", function () {

                if (this.checked) {

                    selectEurostatMapOccupation(node);

                } else {

                    eurostatMapSelectedOccupations.delete(code);
                }

                renderEurostatMapOccupationTree();
                updateEurostatMap();
            });

        label.append("span")
            .classed("eurostat-map-major-occupation", hasChildren)
            .text(node.name);

        // Render children
        if (hasChildren && isExpanded) {

            const childrenContainer = nodeContainer.append("div")
                .attr("class", "eurostat-map-tree-children");

            renderEurostatMapTreeNodes(
                childrenContainer,
                node.children,
                parentSelected || isSelected
            );
        }
    });
}

// ==========================================
// Prevent Double Counting
// ==========================================

function selectEurostatMapOccupation(node) {

    const code = String(node.code);

    // Remove selected descendants
    removeEurostatMapDescendants(node);

    // Select occupation
    eurostatMapSelectedOccupations.add(code);
}


function removeEurostatMapDescendants(node) {

    if (!node.children) {
        return;
    }

    node.children.forEach(child => {

        eurostatMapSelectedOccupations.delete(
            String(child.code)
        );

        removeEurostatMapDescendants(child);
    });
}

// ==========================================
// Calculate Employment Change
// ==========================================

function calculateEurostatMapChanges() {

    eurostatMapCountryChanges.clear();

    eurostatMapGeoData.features.forEach(feature => {

        const country = feature.properties.country;

        let employment2022 = 0;
        let employment2025 = 0;

        let hasData = eurostatMapSelectedOccupations.size > 0;

        const flags = [];
        const missingOccupations = [];

        // Process all selected occupations
        eurostatMapSelectedOccupations.forEach(code => {

            const observation2022 = getEurostatMapObservation(
                country, code, EUROSTAT_MAP_BASE_YEAR
            );

            const observation2025 = getEurostatMapObservation(
                country, code, EUROSTAT_MAP_END_YEAR
            );

            // Preserve observation flags
            [observation2022, observation2025].forEach(observation => {

                if (observation?.flag) {

                    flags.push({
                        occupation: observation.occupation,
                        year: observation.year,
                        flag: observation.flag
                    });
                }
            });

            // Require data for both years
            if (
                !Number.isFinite(observation2022?.employment) ||
                !Number.isFinite(observation2025?.employment)
            ) {

                hasData = false;
                missingOccupations.push(code);

                return;
            }

            // Sum employment
            employment2022 += observation2022.employment;
            employment2025 += observation2025.employment;
        });

        // Avoid division by zero
        if (employment2022 <= 0) {
            hasData = false;
        }

        // Calculate percentage change
        const percentChange = hasData
            ? ((employment2025 - employment2022) / employment2022) * 100
            : null;

        // Store country results
        eurostatMapCountryChanges.set(country, {

            country: country,

            employment2022: hasData ? employment2022 : null,
            employment2025: hasData ? employment2025 : null,

            percentChange: percentChange,
            hasData: hasData,

            flags: flags,
            missingOccupations: missingOccupations
        });
    });
}

// ==========================================
// Update Map Colors
// ==========================================

function updateEurostatMap() {

    // Recalculate country-level employment changes
    calculateEurostatMapChanges();

    // Calculate dynamic color scale based on selected occupations
    const validChanges = [...eurostatMapCountryChanges.values()]
        .filter(d => d.hasData && Number.isFinite(d.percentChange))
        .map(d => d.percentChange);

    const maxAbsoluteChange = d3.max(validChanges, d => Math.abs(d)) ?? 0;

    // Dynamic symmetric range, capped at 50%
    const colorLimit = Math.min(
        EUROSTAT_MAP_COLOR_LIMIT,
        Math.max(1, Math.ceil(maxAbsoluteChange))
    );

    // Update color scale domain
    eurostatMapColorScale.domain([
        -colorLimit,
        -colorLimit / 2,
        0,
        colorLimit / 2,
        colorLimit
    ]);

    // Update country colors
    d3.select("#eurostat-map-chart")
        .selectAll(".eurostat-map-country")
        .attr("fill", d => {

            const result = eurostatMapCountryChanges.get(
                d.properties.country
            );

            return result?.hasData
                ? eurostatMapColorScale(result.percentChange)
                : EUROSTAT_MAP_NO_DATA_COLOR;
        });

    // Native hover and keyboard-accessible labels preserve the original observation flags.
    d3.select("#eurostat-map-chart")
        .selectAll(".eurostat-map-country")
        .select("title")
        .text(d => {

            const result = eurostatMapCountryChanges.get(
                d.properties.country
            );

            const lines = [d.properties.country];
            if (!result?.hasData) {
                lines.push(eurostatMapSelectedOccupations.size ? "No data" : "Select an occupation");
                if (result?.missingOccupations?.length) lines.push("Missing occupation codes: " + result.missingOccupations.join(", "));
            } else {
                lines.push(
                    `2022: ${d3.format(",.1f")(result.employment2022)} thousand people`,
                    `2025: ${d3.format(",.1f")(result.employment2025)} thousand people`,
                    `Change: ${d3.format("+.1f")(result.percentChange)}%`
                );
            }
            if (result?.flags?.length) {
                lines.push("Eurostat flags: " + result.flags.map(f => `${f.occupation} (${f.year}): ${f.flag}`).join("; "));
            }
            return lines.join("\n");
        });
    d3.select("#eurostat-map-chart").selectAll(".eurostat-map-country")
        .attr("tabindex", 0)
        .attr("aria-label", function () { return d3.select(this).select("title").text(); });

    const detail = d3.select("#eurostat-map-detail");
    detail.text("Hover over a country or focus it to see employment and observation flags.");
    d3.select("#eurostat-map-chart").selectAll(".eurostat-map-country")
        .on("mouseenter focus", function () {
            detail.text(d3.select(this).select("title").text().replaceAll("\n", " · "));
        })
        .on("mouseleave blur", () => {
            detail.text("Hover over a country or focus it to see employment and observation flags.");
        });

    // Update dynamic color legend
    renderEurostatMapLegend();
}

// ==========================================
// Dynamic Color Legend
// ==========================================

function renderEurostatMapLegend() {

    const container = d3.select("#eurostat-map-legend");

    container.html("");

    const domain = eurostatMapColorScale.domain();

    const colorLimit = d3.max(domain);

    const width = 110;
    const height = 300;

    const barX = 12;
    const barY = 35;
    const barWidth = 18;
    const barHeight = 210;

    // Create legend SVG
    const svg = container.append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`)
        .attr("class", "eurostat-map-legend-svg");

    // Legend title
    svg.append("text")
        .attr("x", 5)
        .attr("y", 15)
        .attr("class", "eurostat-map-legend-title")
        .text("Change (%)");

    // Define continuous color gradient
    const gradient = svg.append("defs")
        .append("linearGradient")
        .attr("id", "eurostat-map-gradient")
        .attr("x1", "0%")
        .attr("y1", "100%")
        .attr("x2", "0%")
        .attr("y2", "0%");

    gradient.selectAll("stop")
        .data(domain)
        .join("stop")
        .attr("offset", d => 
            `${((d + colorLimit) / (2 * colorLimit)) * 100}%`
        )
        .attr("stop-color", d => eurostatMapColorScale(d));

    // Draw gradient rectangle
    svg.append("rect")
        .attr("x", barX)
        .attr("y", barY)
        .attr("width", barWidth)
        .attr("height", barHeight)
        .attr("fill", "url(#eurostat-map-gradient)")
        .attr("stroke", "#cccccc")
        .attr("stroke-width", 0.5);

    // Numeric scale
    const legendScale = d3.scaleLinear()
        .domain([-colorLimit, colorLimit])
        .range([barY + barHeight, barY]);

    // Percentage labels
    const legendAxis = d3.axisRight(legendScale)
        .tickValues(domain)
        .tickSize(5)
        .tickFormat(d => {

            if (d === 0) return "0%";

            const label = `${d3.format("+.1~f")(d)}%`;

            if (colorLimit === EUROSTAT_MAP_COLOR_LIMIT) {
                if (d === -colorLimit) return `≤ ${label}`;
                if (d === colorLimit) return `≥ ${label}`;
            }

            return label;
        });

    svg.append("g")
        .attr("class", "eurostat-map-legend-axis")
        .attr("transform", `translate(${barX + barWidth}, 0)`)
        .call(legendAxis);

    // No data indicator
    svg.append("rect")
        .attr("x", barX)
        .attr("y", 270)
        .attr("width", 15)
        .attr("height", 15)
        .attr("fill", EUROSTAT_MAP_NO_DATA_COLOR);

    svg.append("text")
        .attr("x", barX + 23)
        .attr("y", 282)
        .attr("class", "eurostat-map-legend-label")
        .text("No data");
}

document.addEventListener("DOMContentLoaded", () => {
    if (document.getElementById("eurostat-map-section")) initializeEurostatMap();
});

import waffle from "./future/waffle.js";
import landscape from "./future/landscape.js";
import historical from "./future/historical.js";
import industry from "./future/industry.js";
import drivers from "./future/drivers.js";
import qualifications from "./future/qualifications.js";
import openings from "./future/openings.js";
const root = document.getElementById("research-future-content");
const keys = ["very-high-occupations", "historical-occupation-data", "industry-matrix-data", "drivers-data", "openings-data"];
const modules = [waffle,landscape,historical,industry,drivers,qualifications,openings];
const error = document.getElementById("future-load-error");
async function initialize() {
    if (!root) return;
    let futureData;
    try {
        const entries = await Promise.all(keys.map(async key => {
            const response = await fetch(new URL("../data/processed/future_work/" + key + ".json", import.meta.url));
            if (!response.ok) throw new Error(key + ": HTTP " + response.status);
            return [key, await response.json()];
        }));
        futureData = Object.fromEntries(entries);
    } catch (reason) {
        console.error("Could not load future-work data", reason);
        error.hidden = false;
        return;
    }
    for (const [i, init] of modules.entries()) {
        try { init(root, futureData); }
        catch (reason) {
            console.error("Could not initialize future-work chart " + (i + 1), reason);
            error.hidden = false;
        }
    }
}
initialize();

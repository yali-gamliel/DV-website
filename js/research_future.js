import waffle from "./future/waffle.js";
import landscape from "./future/landscape.js";
import historical from "./future/historical.js";
import industry from "./future/industry.js";
import drivers from "./future/drivers.js";
import driversNetwork from "./future/drivers-network.js";
import qualifications from "./future/qualifications.js";
import openings from "./future/openings.js";
const root = document.getElementById("research-future-content");
const keys = ["very-high-occupations", "historical-occupation-data", "industry-matrix-data", "drivers-data", "openings-data"];
const modules = [waffle,landscape,historical,industry,drivers,driversNetwork,qualifications,openings];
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

// Scroll-driven story transitions, with a reading pause between panels.
function setupStoryMotion() {
  if (!root || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const opening=root.querySelector('.future-opening-story'), intro=opening.querySelector('.future-opening-intro'), sample=opening.querySelector('.future-sample');
  const bridge=root.querySelector('.future-conclusion-bridge'), phrase=bridge.querySelector('.transition'), previous=root.querySelector('#future-opportunities'), conclusion=root.querySelector('.future-conclusion-body');
  const media=matchMedia('(min-width: 760px) and (min-height: 640px)');
  const clamp=x=>Math.max(0,Math.min(1,x)), ramp=(p,a,b)=>clamp((p-a)/(b-a));
  function progress(scene,sticky){const rect=scene.getBoundingClientRect(),top=parseFloat(getComputedStyle(sticky).top)||0;return clamp((top-rect.top)/Math.max(1,rect.height-sticky.offsetHeight))}
  function opacity(node,value){node.style.opacity=value;node.inert=value<.12;}
  let scheduled=false;
  function paint(){
    scheduled=false;if(!media.matches||!root.getClientRects().length)return;
    const p=progress(opening,opening.querySelector('.future-opening-sticky'));
    const a=1-ramp(p,.23,.40),b=ramp(p,.55,.72);
    opacity(intro,a);opacity(sample,b);intro.style.transform='translateY('+(-20*(1-a))+'px)';sample.style.transform='translateY('+(20*(1-b))+'px)';
    const q=progress(bridge,bridge.querySelector('.future-conclusion-sticky'));
    opacity(phrase,ramp(q,.10,.25)*(1-ramp(q,.72,.90)));
    // Keep the preceding chart readable until its bottom is leaving the viewport.
    const bottom=previous.getBoundingClientRect().bottom;
    const fade=clamp((bottom-50)/190);previous.style.opacity=fade;previous.inert=fade<.08;
    const rect=conclusion.getBoundingClientRect();const reveal=clamp((window.innerHeight-rect.top)/(window.innerHeight*.38));opacity(conclusion,reveal);
  }
  function update(){if(!scheduled){scheduled=true;requestAnimationFrame(paint)}}
  function sync(){opening.classList.toggle('future-motion',media.matches);bridge.classList.toggle('future-motion',media.matches);if(!media.matches){for(const x of [intro,sample,phrase,previous,conclusion]){x.style.opacity='';x.style.transform='';x.inert=false}}else update()}
  window.addEventListener('scroll',update,{passive:true});window.addEventListener('resize',sync);media.addEventListener('change',sync);sync();
  new MutationObserver(update).observe(document.getElementById('part-3-future'),{attributes:true,attributeFilter:['hidden','style','class']});
}
setupStoryMotion();

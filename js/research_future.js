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

// Scroll-driven opening crossfade and conclusion reveal, without hiding content if JS is off.
function setupStoryMotion() {
  if (!root || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const opening=root.querySelector('.future-opening-story'), intro=opening.querySelector('.future-opening-intro'), sample=opening.querySelector('.future-sample');
  let scheduled=false;
  function paint(){
    scheduled=false;
    const rect=opening.getBoundingClientRect(), sticky=opening.querySelector('.future-opening-sticky');
    if(!root.getClientRects().length)return;
    const top=parseFloat(getComputedStyle(sticky).top)||0, travel=Math.max(1,rect.height-sticky.offsetHeight);
    const progress=Math.max(0,Math.min(1,(top-rect.top)/travel));
    const a=1-Math.max(0,Math.min(1,(progress-.12)/.40)), b=Math.max(0,Math.min(1,(progress-.43)/.38));
    intro.style.opacity=a;intro.style.transform='translateY('+(-20*(1-a))+'px)';
    sample.style.opacity=b;sample.style.transform='translateY('+(20*(1-b))+'px)';
    intro.inert=a<.15;sample.inert=b<.15;
  }
  function update(){if(!scheduled){scheduled=true;requestAnimationFrame(paint)}}
  // Short or narrow screens use the normal reading flow rather than clipping the introduction.
  const media=matchMedia('(min-width: 760px) and (min-height: 640px)');
  function sync(){opening.classList.toggle('future-motion',media.matches);if(!media.matches){for(const x of [intro,sample]){x.style.opacity='';x.style.transform='';x.inert=false}}else update()}
  window.addEventListener('scroll',()=>{if(media.matches)update()},{passive:true});window.addEventListener('resize',sync);
  media.addEventListener('change',sync);sync();
  const conclusion=root.querySelector('.future-conclusion-body');
  if(conclusion&&'IntersectionObserver' in window){conclusion.classList.add('future-reveal-ready');const observer=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){conclusion.classList.add('future-revealed');observer.disconnect()}},{threshold:.08});observer.observe(conclusion);}
}
setupStoryMotion();

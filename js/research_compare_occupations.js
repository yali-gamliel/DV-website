/* Part 2 — Compare occupations. Independent from Compare Countries.
 * Sources: Eurostat EU-LFS and BLS OEWS national estimates, 2016–2025.
 * Prepared from the approved offline preview; the compact data file preserves the original
 * observations and both occupation trees. Applying display filters does not alter counts.
 */
(async function initializeResearchCompareOccupations() {
  const root = document.getElementById('research-compare-occupations');
  if (!root) return;
  let data;
  try {
    const response = await fetch('data/processed/research_occupations_data.json');
    if (!response.ok) throw new Error('HTTP ' + response.status);
    data = await response.json();
  } catch (error) {
    document.getElementById('research-occ-chart').textContent = 'Employment data could not be loaded. Please reload the page.';
    console.error('Compare occupations:', error);
    return;
  }

// Display-only filter: keep the complete source data and original trees intact.
// Europe mirrors the existing map, including Sales workers (52), not all service workers (5).
const euDisplayCodes = new Set(['TOTAL','1','11','12','13','14','2','21','22','23','24','25','26','3','31','32','33','34','35','4','41','42','43','44','52']);
const usDisplayMajorCodes = new Set(['00-0000','11-0000','13-0000','15-0000','17-0000','19-0000','23-0000','25-0000','27-0000','41-0000','43-0000']);
function filterEurope(nodes) {
  return nodes.flatMap(node => {
    const children = filterEurope(node.children || []);
    return euDisplayCodes.has(node.code) ? [{...node, children}] : children;
  });
}
const displayTrees = {
  europe: filterEurope(data.euTree),
  usa: data.usTree.filter(node => usDisplayMajorCodes.has(node.code))
};
const years = Array.from({length:10}, (_,i)=>2016+i);
const palette=['#66a5a8','#687caf','#aa82a6','#c58d55','#6d9670','#c5757d','#6d909e','#9b8954','#7d75a6','#578b75','#a16b61','#4c7a9c'];
const el = id => document.getElementById('research-occ-' + id);
const byCountry = new Map(Object.entries(data.series));
let country = byCountry.has('Germany') ? 'Germany' : 'United States';
let selected = new Set(), selections = new Map(), expanded = new Set(), names = new Map();
const fmt = n => new Intl.NumberFormat('en-US',{maximumFractionDigits:1}).format(n);
const us = () => country === 'United States';
const svgNS='http://www.w3.org/2000/svg';
function svg(tag, attrs, content) {
  const item=document.createElementNS(svgNS,tag);
  Object.entries(attrs||{}).forEach(([k,v])=>item.setAttribute(k,v));
  if(content!==undefined)item.textContent=content;
  return item;
}
function buildCountries(){
  const select=el('country');
  const group=document.createElement('optgroup');group.label='North America';
  group.append(new Option('United States','United States'));select.append(group);
  const eu=document.createElement('optgroup');eu.label='Europe';
  [...byCountry.keys()].filter(x=>x!=='United States').sort((a,b)=>a.localeCompare(b)).forEach(x=>eu.append(new Option(x,x)));
  select.append(eu);select.value=country;
  select.addEventListener('change',()=>{selections.set(country,new Set(selected));country=select.value;activate();});
}
function activate(){
  const tree=us()?displayTrees.usa:displayTrees.europe;
  selected=new Set(selections.get(country)||[tree[0].code]);expanded=new Set();names=new Map();
  function index(nodes){nodes.forEach(n=>{names.set(n.code,n);index(n.children||[]);});}index(tree);
  selected=new Set([...selected].filter(code=>names.has(code)));
  el('region-note').textContent=us()?'U.S. national data · SOC occupation classification':'Eurostat · ISCO occupation classification';
  el('tree').replaceChildren();renderTree(tree,el('tree'));render();
}
function renderTree(nodes,container){
  nodes.forEach(n=>{
    const row=document.createElement('div');row.className='node';
    const children=document.createElement('div');children.className='children';children.hidden=true;
    if(n.children?.length){
      const toggle=document.createElement('button');toggle.className='toggle';toggle.type='button';toggle.textContent='▸';toggle.setAttribute('aria-label','Expand '+n.name);toggle.setAttribute('aria-expanded','false');
      toggle.onclick=()=>{children.hidden=!children.hidden;toggle.textContent=children.hidden?'▸':'▾';toggle.setAttribute('aria-expanded',String(!children.hidden));if(!children.hidden&&!children.childNodes.length)renderTree(n.children,children);};row.append(toggle);
    }else{const s=document.createElement('span');s.className='spacer';row.append(s);}
    const box=document.createElement('input');box.type='checkbox';box.id='research-occ-option-'+n.code;box.checked=selected.has(n.code);
    const label=document.createElement('label');label.htmlFor=box.id;label.textContent=n.name;
    box.onchange=()=>{if(box.checked)selected.add(n.code);else selected.delete(n.code);render();};
    row.append(box,label);container.append(row);
    if(n.children?.length)container.append(children);
  });
}
function render(){
  el('tooltip').hidden=true;
  const records=byCountry.get(country)||{};
  const series=[...selected].map((code,i)=>({code,name:names.get(code)?.name||code,color:palette[i%palette.length],points:(records[code]||[]).map((r,i)=>({year:years[i],v:r?.[0]??null,flag:r?.[1]??null,meta:r?.[2]??null}))}));
  el('selection-count').textContent=selected.size+' selected';
  el('chart-title').textContent='Employment trends — '+country;
  el('note').textContent=us()?'Reported national estimates, 2016–2025, where available. Orange points mark changes or uncertainty in SOC classification; historical definitions may differ. Lines connect reported values, while unavailable estimates remain gaps. OEWS counts jobs, not distinct people; comparisons across years require caution.':'Orange points and faded lines indicate Eurostat quality flags (break in series, unreliable or definition differs). Missing values remain gaps. Estimates count employed persons.';
  el('source').textContent=us()?'Source: BLS Occupational Employment and Wage Statistics (OEWS), national all-industries estimates, May 2016–2025. Unit: thousands of jobs.':'Source: Eurostat EU Labour Force Survey, employment by occupation. Unit: thousands of employed persons.';
  el('legend').replaceChildren();
  series.forEach(s=>{const item=document.createElement('span');item.className='legend-item';const sw=document.createElement('span');sw.className='swatch';sw.style.background=s.color;item.append(sw,document.createTextNode(s.name+(s.points.some(p=>p.v!==null)?'':' (no data)')));el('legend').append(item);});
  const chart=el('chart');chart.replaceChildren();
  const valid=series.flatMap(s=>s.points).filter(p=>p.v!==null);
  if(!valid.length){const empty=document.createElement('div');empty.className='empty';empty.textContent=selected.size?'No reported data for this selection.':'Select one or more occupations to display the chart.';chart.append(empty);return;}
  const width=Math.max(340,el('chart-wrap').clientWidth),height=Math.max(340,Math.min(460,width*.55));
  const pad={left:78,right:20,top:25,bottom:55}, w=width-pad.left-pad.right,h=height-pad.top-pad.bottom;
  const maximum=Math.max(...valid.map(p=>p.v),1), rough=maximum/5, mag=10**Math.floor(Math.log10(rough));
  const step=[1,2,2.5,5,10].map(v=>v*mag).find(v=>v>=rough), top=Math.ceil(maximum/step)*step;
  const x=y=>pad.left+(y-2016)/9*w, y=v=>pad.top+h-v/top*h;
  const root=svg('svg',{viewBox:'0 0 '+width+' '+height,role:'img','aria-label':'Employment trends for '+country});
  for(let i=0;i<=Math.round(top/step);i++){const v=i*step;root.append(svg('line',{x1:pad.left,x2:width-pad.right,y1:y(v),y2:y(v),stroke:'#e9edf0'}),svg('text',{x:pad.left-9,y:y(v)+4,'text-anchor':'end',fill:'#63717d','font-size':11},fmt(v)));}
  root.append(svg('line',{x1:pad.left,y1:pad.top,x2:pad.left,y2:pad.top+h,stroke:'#bdc7ce'}),svg('line',{x1:pad.left,y1:pad.top+h,x2:width-pad.right,y2:pad.top+h,stroke:'#bdc7ce'}));
  years.forEach((yr,i)=>{if(width>520||i%2===0||i===9)root.append(svg('text',{x:x(yr),y:pad.top+h+21,'text-anchor':'middle',fill:'#596572','font-size':11},yr));});
  root.append(svg('text',{x:pad.left+w/2,y:height-10,'text-anchor':'middle',fill:'#384a5a','font-size':12},'Year'),svg('text',{transform:'translate(17 '+(pad.top+h/2)+') rotate(-90)','text-anchor':'middle',fill:'#384a5a','font-size':12},us()?'Employment (thousand jobs)':'Employment (thousand people)'));
  series.forEach(s=>{
    for(let i=1;i<s.points.length;i++){const a=s.points[i-1],b=s.points[i];if(a.v===null||b.v===null)continue;root.append(svg('line',{x1:x(a.year),y1:y(a.v),x2:x(b.year),y2:y(b.v),stroke:s.color,'stroke-width':2.2,opacity:!us()&&(a.flag||b.flag)?0.45:1}));}
    s.points.filter(p=>p.v!==null).forEach(p=>{
      let point=svg('circle',{cx:x(p.year),cy:y(p.v),r:p.flag?4.8:3.4,fill:p.flag?'#d5a04d':s.color,stroke:'#fff','stroke-width':.8,tabindex:0,'aria-label':s.name+' '+p.year+': '+fmt(p.v)});
      const show=()=>{const tip=el('tooltip');tip.replaceChildren();let strong=document.createElement('strong');strong.textContent=s.name;tip.append(strong,document.createElement('br'),document.createTextNode(p.year+' · '+fmt(p.v)+' thousand '+(us()?'jobs':'people')));if(us()&&p.meta){tip.append(document.createElement('br'),document.createTextNode('Reported SOC: '+p.meta.sourceCode+' · '+p.meta.sourceTitle));const warnings={same_code_changed_scope:'Historical definition differs from current SOC',same_code_unverified_scope:'Historical coverage could not be verified',exact_equivalent_code:'Equivalent historical code (official crosswalk)'};if(warnings[p.meta.comparisonStatus]&&warnings[p.meta.comparisonStatus]!==p.flag)tip.append(document.createElement('br'),document.createTextNode(warnings[p.meta.comparisonStatus]));}if(p.flag){tip.append(document.createElement('br'),document.createTextNode('Flag: '+p.flag));}tip.hidden=false;tip.style.left=Math.max(0,Math.min(x(p.year)+12,width-tip.offsetWidth-5))+'px';tip.style.top=Math.max(0,y(p.v)-tip.offsetHeight-8)+'px';};point.addEventListener('mouseenter',show);point.addEventListener('focus',show);point.addEventListener('mouseleave',()=>el('tooltip').hidden=true);point.addEventListener('blur',()=>el('tooltip').hidden=true);root.append(point);
    });
  });
  chart.append(root);
}
el('clear').onclick=()=>{selected.clear();el('tree').querySelectorAll('input').forEach(x=>x.checked=false);render();};
buildCountries();activate();
let resizeTimer;window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(render,80);});

})();

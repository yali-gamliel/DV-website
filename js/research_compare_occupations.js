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

// Approved occupation shortlist: display only, leaving original counts and trees intact.
// The US list excludes occupations missing any annual estimate (2016–2025).
// Published parent totals still include children not present in the selector.
const euDisplayCodes = new Set(['1', '11', '12', '13', '2', '21', '23', '24', '25', '26', '3', '31', '33', '34', '35', '4', '41', '42', '43', '44', '52']);
const usDisplayCodes = new Set([
  '11-0000', '11-1000', '11-1010', '11-1020', '11-2000', '11-2010', '11-2020', '11-2021', '11-2022', '11-2030', '11-3000', '11-3010',
  '11-3020', '11-3030', '11-3050', '11-3060', '11-3070', '11-3110', '11-3120', '11-3130', '11-9040', '11-9120', '13-0000', '13-1000',
  '13-1030', '13-1031', '13-1032', '13-1050', '13-1070', '13-1071', '13-1075', '13-1081', '13-1110', '13-1120', '13-1130', '13-1140',
  '13-1150', '13-1160', '13-2000', '13-2010', '13-2020', '13-2030', '13-2040', '13-2052', '13-2053', '13-2060', '13-2070', '13-2071',
  '13-2072', '13-2080', '13-2081', '13-2082', '15-0000', '15-1210', '15-1211', '15-1212', '15-1220', '15-1230', '15-1231', '15-1232',
  '15-1241', '15-1244', '15-1251', '15-2000', '15-2010', '15-2020', '15-2030', '15-2040', '17-0000', '17-1000', '17-1010', '17-1011',
  '17-1012', '17-1021', '17-2000', '17-2010', '17-2020', '17-2030', '17-2040', '17-2050', '17-2060', '17-2070', '17-2080', '17-2110',
  '17-2112', '17-2120', '17-2130', '17-2140', '17-2150', '17-2160', '17-2170', '17-3010', '17-3011', '17-3012', '17-3013', '17-3020',
  '19-0000', '19-2000', '19-2010', '19-2020', '19-2030', '19-2040', '19-3000', '19-3010', '19-3020', '19-3030', '19-3040', '19-3050',
  '19-3091', '19-3092', '19-3093', '19-3094', '19-4060', '19-4092', '23-0000', '23-1000', '23-1010', '23-1011', '23-1012', '23-2000',
  '23-2010', '23-2093', '25-0000', '25-1000', '25-1010', '25-1020', '25-1030', '25-1040', '25-1050', '25-1060', '25-1070', '25-1080',
  '25-1110', '25-1120', '25-2000', '25-2020', '25-2030', '25-2050', '25-3000', '25-3010', '25-4000', '25-4011', '25-4020', '25-4030',
  '25-9030', '25-9040', '25-9044', '27-1000', '27-1020', '27-1021', '27-1022', '27-1024', '27-1025', '27-1027', '27-2012', '27-2041',
  '27-3000', '27-3040', '27-3041', '27-3042', '27-3043', '27-3091', '27-3092', '27-4032', '41-0000', '41-1000', '41-2000', '41-2010',
  '41-2030', '41-3000', '41-3010', '41-3020', '41-3030', '41-3040', '41-3091', '41-4000', '41-4011', '41-4012', '41-9020', '41-9030',
  '41-9040', '43-0000', '43-1000', '43-2000', '43-2010', '43-2020', '43-3000', '43-3010', '43-3020', '43-3030', '43-3050', '43-3060',
  '43-3070', '43-4000', '43-4010', '43-4020', '43-4030', '43-4040', '43-4050', '43-4060', '43-4070', '43-4110', '43-4120', '43-4130',
  '43-4140', '43-4150', '43-4160', '43-4170', '43-4180', '43-5060', '43-5070', '43-6000', '43-6011', '43-6012', '43-6013', '43-6014',
  '43-9020', '43-9021', '43-9022', '43-9030', '43-9040', '43-9060', '43-9080', '43-9110'
]);
function filterOccupations(nodes, allowed) {
  return nodes.flatMap(node => {
    const children = filterOccupations(node.children || [], allowed);
    return allowed.has(node.code) ? [{...node, children}] : children;
  });
}
const displayTrees = {
  europe: filterOccupations(data.euTree, euDisplayCodes),
  usa: filterOccupations(data.usTree, usDisplayCodes)
};
const years = Array.from({length:10}, (_,i)=>2016+i);
const palette=['#66a5a8','#687caf','#aa82a6','#c58d55','#6d9670','#c5757d','#6d909e','#9b8954','#7d75a6','#578b75','#a16b61','#4c7a9c'];
const el = id => document.getElementById('research-occ-' + id);
const byCountry = new Map(Object.entries(data.series));
// Provisional preview defaults; to be decided later.
let country = 'United States';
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
  selected=new Set(selections.get(country)||(us()?['15-0000','17-0000']:[tree[0].code]));expanded=new Set();names=new Map();
  function index(nodes){nodes.forEach(n=>{names.set(n.code,n);index(n.children||[]);});}index(tree);
  selected=new Set([...selected].filter(code=>names.has(code)));
  el('region-note').textContent=us()?'U.S. national data · SOC · 224 categories':'Eurostat · ISCO · 21 categories';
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
  el('note').textContent += ' Published aggregate categories include occupations excluded from the selector.';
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

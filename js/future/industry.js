export default function init(root, futureData) {

(()=>{
'use strict';
const data=futureData['industry-matrix-data'];
const occupations=futureData['very-high-occupations'];
const byCode=Object.fromEntries(occupations.map(o=>[o.soc,o]));
const families={'11':'Management','13':'Business & Finance','15':'Computer & Mathematics','17':'Architecture & Engineering','19':'Life, Physical & Social Science','21':'Community & Social Service','23':'Legal','25':'Education & Library','27':'Arts, Design & Media','29':'Healthcare','39':'Personal Care & Service','41':'Sales','43':'Office & Administrative Support','51':'Production'};
const $=id=>document.getElementById(id);
const chart=$('industry-chart'),caption=$('industry-caption'),legend=$('industry-legend'),list=$('industry-picker-list'),search=$('industry-search'),levelEl=$('industry-level');
let selected=['15-1252','15-1251','17-3022','13-2061'],level='sector';
const maxSelected=5,expanded=new Set();
const el=(tag,cls='',str)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(str!==undefined)e.textContent=str;return e};
const count=n=>Math.round(n*1000).toLocaleString('en-US');
const short=n=>Math.abs(n)>=1000?Number((n/1000).toPrecision(3)).toLocaleString('en-US')+'M':Math.abs(n)>=1?Number(n.toPrecision(3)).toLocaleString('en-US')+'K':count(n);
const sign=(n,s)=>n>0?'+'+s(n):n<0?'−'+s(-n):s(0);
const pct=n=>Number(n).toFixed(1)+'%';
const title=k=>data.industries[k];
const top=code=>data.levels[level].filter(id=>data.occupations[code][id]).sort((a,b)=>data.occupations[code][b][0]-data.occupations[code][a][0]||title(a).localeCompare(title(b))).slice(0,7);
function chooseIndustries(codes){
 const tops=codes.map(top),candidates=[...new Set(tops.flat())];
 const score=id=>codes.reduce((acc,c)=>acc+(data.occupations[c][id]?.[0]||0)/data.totals[c][0],0)/codes.length;
 const overlap=id=>tops.filter(a=>a.includes(id)).length;
 const ranked=candidates.sort((a,b)=>overlap(b)-overlap(a)||score(b)-score(a)||title(a).localeCompare(title(b)));
 const keep=new Set(tops.map(a=>a[0]).filter(Boolean));
 if(keep.size>7)return ranked.slice(0,7);
 for(const id of ranked){if(keep.size>=7)break;keep.add(id);}
 return [...keep].sort((a,b)=>overlap(b)-overlap(a)||score(b)-score(a)||title(a).localeCompare(title(b)));
}
function labelItem(cls,label){const n=el('span'),i=el('i',cls);n.append(i,document.createTextNode(label));return n}
function pickerStatus(){
 $('industry-picker-summary').textContent='Select occupations ('+selected.length+'/'+maxSelected+')';
 $('industry-selection-count').textContent=selected.length+' / '+maxSelected+' selected';
 for(const box of list.querySelectorAll('input')){
  box.checked=selected.includes(box.value);
  box.disabled=!box.checked&&selected.length>=maxSelected;
 }
 for(const badge of list.querySelectorAll('.industry-family-count')){
  const n=selected.filter(k=>byCode[k].family===badge.dataset.family).length;
  badge.textContent=n?n+' selected':'';
 }
}
function renderPicker(){
 list.replaceChildren();let matches=0;const q=search.value.trim().toLowerCase();
 for(const [f,name] of Object.entries(families)){
  const group=occupations.filter(o=>o.family===f&&(o.title+' '+name+' '+o.soc).toLowerCase().includes(q)).sort((a,b)=>a.title.localeCompare(b.title));
  if(!group.length)continue;
  const block=el('div','industry-family-group'),header=el('button','industry-picker-family'),arrow=el('span','industry-family-arrow','▸'),nameEl=el('span','industry-family-name',name),badge=el('span','industry-family-count');
  header.type='button';badge.dataset.family=f;header.append(arrow,nameEl,badge);
  const items=el('div','industry-family-items');items.id='industry-family-'+f;
  header.setAttribute('aria-controls',items.id);
  let open=!!q||expanded.has(f);
  const updateOpen=()=>{items.hidden=!open;header.setAttribute('aria-expanded',String(open));arrow.textContent=open?'▾':'▸'};
  header.addEventListener('click',()=>{open=!open;if(open)expanded.add(f);else expanded.delete(f);updateOpen()});updateOpen();
  for(const o of group){
   const label=el('label'),box=el('input');box.type='checkbox';box.value=o.soc;box.checked=selected.includes(o.soc);box.setAttribute('aria-label',o.title);
   box.addEventListener('change',()=>{if(box.checked&&!selected.includes(o.soc)){if(selected.length<maxSelected)selected.push(o.soc);else box.checked=false}else if(!box.checked)selected=selected.filter(k=>k!==o.soc);pickerStatus();render()});
   label.append(box,el('span','',o.title));items.append(label);matches++;
  }
  block.append(header,items);list.append(block);
 }
 if(!matches)list.append(el('p','industry-no-matches','No matching occupations'));
 pickerStatus();
}
function describe(code,id){
 const r=data.occupations[code][id];if(!r)return byCode[code].title+' · '+title(id)+' — No published data (not zero).';
 return byCode[code].title+' · '+title(id)+' — 2025: '+count(r[0])+' jobs; 2035: '+count(r[1])+' jobs; change '+sign(r[3],pct)+' / '+sign(r[2],count)+' jobs; 2025 share of occupation: '+pct(r[4])+'; 2035 share: '+pct(r[5]);
}
function mix(p,max){
 const base=[248,245,237],target=p<0?[232,143,137]:[133,198,164],weight=p===0?0:0.24+0.76*Math.min(1,Math.abs(p)/max);
 return 'rgb('+base.map((v,i)=>Math.round(v+(target[i]-v)*weight)).join(',')+')';
}
function render(){
 chart.replaceChildren();
 if(!selected.length){legend.replaceChildren();caption.textContent='';chart.append(el('p','industry-empty','Select one or more occupations to explore employment projections.'));return;}
 const codes=selected,ids=chooseIndustries(codes),values=ids.flatMap(id=>codes.map(code=>data.occupations[code][id]?.[3]).filter(v=>v!==undefined)),max=Math.max(1,...values.map(Math.abs));
 legend.replaceChildren(labelItem('decline','Decline'),labelItem('growth','Growth'),labelItem('missing','No published data'));
 const gradient=el('span');gradient.append(el('span','','−'+pct(max)),el('i','industry-gradient'),el('span','','+'+pct(max)));legend.append(gradient);
 const levelName=level==='sector'?'major industries':'sub-industries';
 caption.textContent=ids.length+' of '+data.levels[level].length+' '+levelName+' shown · '+(codes.length===1?'Largest published industries in 2025.':'Priority given to industries significant to the selected occupations.');
 if(!ids.length){chart.append(el('p','industry-empty','No published data at this industry level.'));return;}
 const scroll=el('div','industry-heat-scroll'),heat=el('div','industry-heat'+(codes.length===1?' one':''));
 heat.style.setProperty('--n',codes.length);heat.style.setProperty('--minw',(codes.length===1?290:180+codes.length*116)+'px');
 heat.append(el('span','industry-heat-heading industry-sticky','Industry'));
 for(const code of codes)heat.append(el('span','industry-heat-heading',byCode[code].title));
 for(const id of ids){
  heat.append(el('span','industry-heat-label industry-sticky',title(id)));
  for(const code of codes){
   const r=data.occupations[code][id],cell=el('div','industry-heat-cell industry-mark'+(r?'':' missing'),r?sign(r[3],pct):'—');
   if(r){cell.style.background=mix(r[3],max);cell.append(el('small','',short(r[0])+' → '+short(r[1])))}
   cell.dataset.industry=id;cell.dataset.occupation=code;cell.setAttribute('role','img');cell.setAttribute('aria-label',describe(code,id));heat.append(cell);
  }
 }
 scroll.append(heat);chart.append(scroll);
}
search.addEventListener('input',renderPicker);
$('industry-clear').addEventListener('click',()=>{selected=[];renderPicker();render()});
levelEl.addEventListener('change',()=>{level=levelEl.value;$('industry-picker').open=false;levelEl.blur();render()});
document.addEventListener('pointerdown',e=>{const picker=$('industry-picker');if(picker.open&&!picker.contains(e.target))picker.open=false;});
$('industry-picker').addEventListener('keydown',e=>{if(e.key==='Escape'){$('industry-picker').open=false;$('industry-picker-summary').focus()}});
renderPicker();render();
if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&'IntersectionObserver' in window){chart.classList.add('industry-ready');const obs=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){chart.classList.add('industry-revealed');obs.disconnect()}},{threshold:0});obs.observe(chart);chart.addEventListener('focusin',()=>{chart.classList.add('industry-revealed');obs.disconnect()},{once:true});}
})();

}

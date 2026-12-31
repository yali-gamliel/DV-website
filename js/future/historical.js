export default function init(root, futureData) {

(()=>{
'use strict';
const mode='diverging';
const occupations=futureData['very-high-occupations'];
const history=futureData['historical-occupation-data'];
const names={'11':'Management','13':'Business & Finance','15':'Computer & Mathematics','17':'Architecture & Engineering','19':'Life, Physical & Social Science','21':'Community & Social Service','23':'Legal','25':'Education & Library','27':'Arts, Design & Media','29':'Healthcare','39':'Personal Care & Service','41':'Sales','43':'Office & Administrative Support','51':'Production'};
const codes=Object.keys(names),byFamily=Object.fromEntries(codes.map(code=>[code,occupations.filter(d=>d.family===code)]));
const years={start:2021,end:2025};let active=null;
const $=id=>document.getElementById(id);
const startEl=$('scenario-start'),endEl=$('scenario-end'),chart=$('scenario-chart'),coverage=$('scenario-coverage'),warning=$('scenario-short-warning'),back=$('scenario-back'),viewTitle=$('scenario-view-title'),hint=$('scenario-hint');
const fmt=new Intl.NumberFormat('en-US',{maximumFractionDigits:0});
const jobs=n=>fmt.format(n*1000),compact=n=>n===0?'0':n>=1000?Number((n/1000).toPrecision(3))+'M':Number(n.toPrecision(3))+'k';
const pct=n=>Number(n).toLocaleString('en-US',{minimumFractionDigits:1,maximumFractionDigits:1})+'%';
const signed=n=>Math.abs(n)<.05?'0.0%':(n>0?'+':'−')+pct(Math.abs(n));
const shortJobs=n=>{const a=Math.abs(n);return a>=1000?Number((a/1000).toPrecision(3)).toLocaleString('en-US')+'M':a>=1?Number(a.toPrecision(3)).toLocaleString('en-US')+'K':jobs(a)};
const signedJobs=n=>Math.abs(n*1000)<.5?'0':(n>0?'+':'−')+shortJobs(n);
const growth=r=>{const base=r.code?r.included:r.d.employment_2025;return Math.round((r.bls-base)*1000)>0?'growth':Math.round((r.bls-base)*1000)<0?'decline':'neutral'};
const baseline=r=>r.code?r.included:r.d.employment_2025;
function el(tag,cls='',text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e}
function fit(d,a,b){
 const row=history[d.soc]||[],invalid=[],logs=[];
 for(let y=a;y<=b;y++){const v=row[y-2016];if(v==null||!Number.isFinite(v)||v<=0)invalid.push(y);else logs.push(Math.log(v))}
 if(invalid.length||logs.length<2)return {d,valid:false,invalid};
 const mid=(logs.length-1)/2;let numerator=0,denominator=0;logs.forEach((v,i)=>{const x=i-mid;numerator+=x*v;denominator+=x*x});
 const scenario=d.employment_2025*Math.exp(10*numerator/denominator),bls=d.employment_2035;
 if(!Number.isFinite(scenario)||scenario<=0||!Number.isFinite(bls))return {d,valid:false,invalid:[]};
 return {d,valid:true,scenario,bls,ratio:bls/scenario*100,gap:(bls/scenario-1)*100};
}
function summary(code){
 const rows=byFamily[code].map(d=>fit(d,years.start,years.end)),matched=rows.filter(r=>r.valid);
 const baseline=rows.reduce((s,r)=>s+r.d.employment_2025,0),included=matched.reduce((s,r)=>s+r.d.employment_2025,0);
 const scenario=matched.reduce((s,r)=>s+r.scenario,0),bls=matched.reduce((s,r)=>s+r.bls,0);
 return{code,rows,count:matched.length,total:rows.length,baseline,included,scenario,bls,valid:matched.length>0,ratio:scenario>0?bls/scenario*100:null,gap:scenario>0?(bls/scenario-1)*100:null};
}
function niceStep(n){const p=10**Math.floor(Math.log10(Math.max(n,1e-12)));return ([1,2,2.5,5,10].find(v=>v*p>=n)||10)*p}
function domain(rows){
 const valid=rows.filter(r=>r.valid);
 if(mode==='dumbbell'){const max=Math.max(1,...valid.flatMap(r=>[r.scenario,r.bls]));const step=niceStep(max/4),hi=Math.ceil(max/step)*step;return{lo:0,hi,step};}
 const min=Math.min(0,...valid.map(r=>r.gap)),max=Math.max(0,...valid.map(r=>r.gap));
 const step=niceStep(Math.max(max-min,20)/4);
 return{lo:Math.floor(Math.min(-step,min)/step)*step,hi:Math.ceil(Math.max(step,max)/step)*step,step};
}
function ticks(d){const a=[];for(let v=d.lo;v<=d.hi+d.step/100;v+=d.step)a.push(Math.abs(v)<d.step/100?0:v);return a}
function pos(v,d){return 100*(v-d.lo)/(d.hi-d.lo)}
function line(parent,cls,left,width){const n=el('span',cls);n.style.left=left+'%';if(width!==undefined)n.style.width=width+'%';parent.append(n);return n}
function marks(row,d){
 const plot=el('span','scenario-plot');plot.setAttribute('aria-hidden','true');
 const status=growth(row);let bar;
 if(mode==='dumbbell'){
  const a=pos(row.scenario,d),b=pos(row.bls,d);
  bar=line(plot,'scenario-connector scenario-mark '+status,Math.min(a,b),Math.abs(a-b));
  line(plot,'scenario-dot trend scenario-mark',a);line(plot,'scenario-dot bls scenario-mark',b);
 }else{
  line(plot,'scenario-gridline zero',pos(0,d));
  const a=pos(0,d),b=pos(row.gap,d);
  bar=line(plot,'scenario-gap-bar scenario-mark '+status+' '+(row.gap<0?'left':'right'),Math.min(a,b),Math.abs(a-b));
 }
 const label=el('span','scenario-gap-label');label.append(el('b','scenario-gap-percent',signed(row.gap)),el('small','scenario-gap-count',signedJobs(row.bls-row.scenario)));bar.append(label);
 plot.title='2025: '+jobs(baseline(row))+' jobs · 2035 historical trend: '+jobs(row.scenario)+' jobs · 2035 BLS: '+jobs(row.bls)+' jobs · BLS / trend: '+pct(row.ratio)+' · Gap: '+signed(row.gap)+' ('+jobs(row.bls-row.scenario)+' jobs) · BLS vs. 2025: '+signed((row.bls/baseline(row)-1)*100);
 return plot;
}
function makeRow(r,d){
 const family=!active,block=el(family?'button':'div','scenario-row'+(family?' family':'')+(!r.valid?' missing':''));
 if(family){block.type='button';block.dataset.family=r.code;block.addEventListener('click',()=>{active=r.code;render();viewTitle.focus({preventScroll:true})})}
 else{block.dataset.soc=r.d.soc;block.tabIndex=0;}
 const title=family?names[r.code]:r.d.title;
 const name=el('span','scenario-name'),nameText=el('span');
 if(family)name.append(el('span','arrow','›'));
 nameText.append(el('b','',title));
 if(r.valid){
   const counts=el('small','scenario-counts','Trend '+shortJobs(r.scenario)+' · BLS '+shortJobs(r.bls));counts.title='Historical trend: '+jobs(r.scenario)+' · BLS: '+jobs(r.bls);nameText.append(counts);
 }
 if(family&&r.count<r.total)nameText.append(el('small','',r.count+'/'+r.total+' comparable · '+Math.round(r.included/r.baseline*100)+'% of 2025 employment'));
 name.append(nameText);block.append(name);
 if(r.valid){
  const plot=marks(r,d);block.append(plot);block.title=plot.title;
  block.setAttribute('aria-label',(family?'Explore ':'')+title+'. '+plot.title);
 }else{
  const msg=el('span','scenario-missing','No comparable data for all selected years');if(r.invalid?.length)msg.title='Missing or non-comparable years: '+r.invalid.join(', ');
  if(!family)msg.append(el('small','','BLS projection: '+jobs(r.d.employment_2035)+' jobs (reference only)'));
  block.append(msg);
  block.setAttribute('aria-label',(family?'Explore ':'')+title+'. No comparable data for all selected years.');
 }
 return block;
}
function layoutLabels(){
 for(const bar of chart.querySelectorAll('.scenario-gap-bar, .scenario-connector')){
  const label=bar.querySelector('.scenario-gap-label');
  if(label&&bar.clientWidth>=label.scrollWidth+(mode==='dumbbell'?28:14))bar.classList.add('inside');
  else bar.classList.remove('inside');
 }
}
function render(){
 warning.hidden=years.end-years.start>=3;
 const groups=codes.map(summary),g=active?groups.find(g=>g.code===active):null,rows=g?g.rows:groups;
 const total=g?g.total:occupations.length,matched=g?g.count:groups.reduce((s,g)=>s+g.count,0);
 const valid=rows.filter(r=>r.valid),growing=valid.filter(r=>growth(r)==='growth'),slower=growing.filter(r=>r.bls<r.scenario-1e-8),below=valid.filter(r=>r.bls<r.scenario-1e-8),unit=g?'occupations':'families';
 const insight=$('scenario-insight');
 insight.textContent=valid.length? `For ${years.start}–${years.end}, ${below.length} of ${valid.length} comparable ${unit} have a BLS projection below the historical trend scenario.`+(growing.length?` Of the ${growing.length} projected to grow relative to 2025, ${slower.length} are projected to grow less than the historical trend would imply.`:''):'No comparable observations for the selected period.';
 coverage.textContent=matched+' / '+total+' occupations comparable'+(matched<total?' · Gray rows excluded':'');
 back.hidden=!g;hint.hidden=!!g;viewTitle.textContent=g?names[g.code]:'All 14 occupational families';
 chart.setAttribute('aria-label',g?'Compare projected employment for '+names[g.code]:'Compare projected employment by occupational family');
 chart.replaceChildren();const d=domain(rows);
 for(const r of rows)chart.append(makeRow(r,d));
 const axis=el('div','scenario-axis'),p=el('span','scenario-axis-plot');
 for(const t of ticks(d)){const tick=el('span','scenario-axis-tick'+(t===0?' reference':''),mode==='dumbbell'?compact(t):t+'%');tick.style.left=pos(t,d)+'%';p.append(tick)}
 axis.append(p);chart.append(axis);
 chart.append(el('p','scenario-axis-caption',mode==='dumbbell'?'Projected employment in 2035 (jobs) · labels show BLS minus trend':'Gap vs. historical trend (%) · 0% = equal projections'));
 layoutLabels();
}
function update(which){
 let a=Number(startEl.value),b=Number(endEl.value);
 if(a>=b){if(which==='start')a=b-1;else b=a+1;}
 years.start=a;years.end=b;startEl.value=String(a);endEl.value=String(b);
 startEl.setAttribute('aria-valuetext',String(a));endEl.setAttribute('aria-valuetext',String(b));
 $('scenario-period').textContent=a+'–'+b;
 const fill=$('scenario-range-fill');fill.style.left=(a-2016)/9*100+'%';fill.style.width=(b-a)/9*100+'%';
 render();
}
for(let y=2016;y<=2025;y++)root.querySelector('.scenario-year-ticks').append(el('span','',String(y)));
startEl.addEventListener('input',()=>update('start'));endEl.addEventListener('input',()=>update('end'));
back.addEventListener('click',()=>{const prev=active;active=null;render();chart.querySelector('[data-family="'+prev+'"]')?.focus({preventScroll:true})});
update();
if('ResizeObserver' in window)new ResizeObserver(layoutLabels).observe(chart);else window.addEventListener('resize',layoutLabels);
if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&'IntersectionObserver' in window){chart.classList.add('scenario-ready');const obs=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){chart.classList.add('scenario-revealed');obs.disconnect()}},{threshold:0,rootMargin:'0px 0px -24px 0px'});obs.observe(chart);chart.addEventListener('focusin',()=>{chart.classList.add('scenario-revealed');obs.disconnect()},{once:true});}
})();

}

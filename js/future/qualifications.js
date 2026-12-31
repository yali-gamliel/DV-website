export default function init(root, futureData) {

(()=>{
'use strict';
const data=futureData['very-high-occupations'];
const family={'11':['Management','#B3D0F9'],'13':['Business & Finance','#F9C49E'],'15':['Computer & Mathematics','#7BC7A5'],'17':['Architecture & Engineering','#B69BDF'],'19':['Life, Physical & Social Science','#DCC96E'],'21':['Community & Social Service','#EEC4E7'],'23':['Legal','#A0A8C6'],'25':['Education & Library','#BBE5F5'],'27':['Arts, Design & Media','#F39DA5'],'29':['Healthcare','#66BBC5'],'39':['Personal Care & Service','#F9E7AE'],'41':['Sales','#C69C85'],'43':['Office & Administrative Support','#CB85A6'],'51':['Production','#AFD690']};
const edu=["No formal educational credential","High school diploma or equivalent","Some college, no degree","Postsecondary nondegree award","Associate's degree","Bachelor's degree","Master's degree","Doctoral or professional degree"];
const eduShort=[['No formal','credential'],['High school','diploma'],['Some college','no degree'],['Postsecondary','certificate'],['Associate’s','degree'],['Bachelor’s','degree'],['Master’s','degree'],['Doctoral /','professional']];
const experience=['None','Less than 5 years','5 years or more'];
const expLabel=v=>v==='None'?'None required':v;
const $=id=>document.getElementById(id),chart=$('qual-chart'),axes=$('qual-axes'),points=$('qual-points'),wrap=$('qual-wrap'),tip=$('qual-tooltip'),sizeLegend=$('qual-size-legend'),familyLegend=$('qual-family-legend'),detail=$('qual-detail'),status=$('qual-status'),expControls=$('qual-experience-controls');
const controls=root.querySelectorAll('[data-qual]'),expButtons=expControls.querySelectorAll('button'),chosen=new Set(['wage']);
let exp='all', selected=null;const activeFamilies=new Set(),activeEducation=new Set();
const distribution=$('qual-distribution'),trend=$('qual-trend'),familyReset=$('qual-family-reset');
const NS='http://www.w3.org/2000/svg';
function svg(tag,attrs={},str){const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(str!==undefined)e.textContent=str;return e}
function el(tag,str,cls){const e=document.createElement(tag);if(str!==undefined)e.textContent=str;if(cls)e.className=cls;return e}
const wage=v=>'$'+v.toLocaleString('en-US'),pct=v=>(v>0?'+':'')+v.toFixed(1)+'%';
const radius=i=>4.25+i*2.15;
const outline=hex=>'#'+hex.slice(1).match(/../g).map(x=>Math.round(parseInt(x,16)*.69).toString(16).padStart(2,'0')).join('');
const axisMode=()=>chosen.has('wage')?'wage':chosen.has('education')?'education':'experience';
const bySize=()=>chosen.has('wage')&&chosen.has('education');
const expFilter=()=>chosen.has('experience')&&chosen.size>1;
const dim=o=>(activeFamilies.size>0&&!activeFamilies.has(o.family))||(expFilter()&&exp!=='all'&&o.experience!==exp)||(bySize()&&activeEducation.size>0&&!activeEducation.has(o.education));
const rFor=o=>bySize()?radius(edu.indexOf(o.education)):7;
const W=1000,H=550,m={l:78,r:34,t:27,b:86},pw=W-m.l-m.r,ph=H-m.t-m.b;
const py=v=>m.t+(40-v)/80*ph;
const wageX=v=>m.l+(v-25000)/200000*pw;
function xCat(v,vals){return m.l+(vals.indexOf(v)+.5)*pw/vals.length}
function drawAxes(){
 axes.replaceChildren();const a=(tag,attrs,text)=>axes.append(svg(tag,attrs,text));
 for(let y=-40;y<=40;y+=10){const yy=py(y);a('line',{x1:m.l,x2:W-m.r,y1:yy,y2:yy,class:y===0?'qual-zero':'qual-grid'});a('text',{x:m.l-9,y:yy+4,'text-anchor':'end',class:'qual-tick'},(y>0?'+':'')+y+'%')}
 const mode=axisMode();
 if(mode==='wage'){
  for(let x=25000;x<=225000;x+=25000){const xx=wageX(x);a('line',{x1:xx,x2:xx,y1:m.t,y2:H-m.b,class:'qual-grid'});a('text',{x:xx,y:H-m.b+21,'text-anchor':'middle',class:'qual-tick'},'$'+x/1000+'k')}
 }else{
  const vals=mode==='education'?edu:experience;
  for(let i=0;i<vals.length;i++){
   const x=xCat(vals[i],vals);a('line',{x1:x,x2:x,y1:m.t,y2:H-m.b,class:'qual-grid'});
   const lines=mode==='education'?eduShort[i]:[expLabel(vals[i])];
   lines.forEach((v,j)=>a('text',{x,y:H-m.b+20+j*15,'text-anchor':'middle',class:'qual-tick'},v));
  }
 }
 a('line',{x1:m.l,x2:W-m.r,y1:H-m.b,y2:H-m.b,class:'qual-axis'});
 a('line',{x1:m.l,x2:m.l,y1:m.t,y2:H-m.b,class:'qual-axis'});
 a('text',{x:(m.l+W-m.r)/2,y:H-15,'text-anchor':'middle',class:'qual-axis-label'},mode==='wage'?'Median annual wage, 2025 (USD)':mode==='education'?'Typical entry-level education':'Typical prior experience in a related occupation');
 a('text',{transform:'translate(18 '+(m.t+ph/2)+') rotate(-90)','text-anchor':'middle',class:'qual-axis-label'},'Projected employment change, 2025–2035 (%)');
}
function positions(){
 const mode=axisMode(),out={};
 if(mode==='wage'){for(const o of data)out[o.soc]={x:wageX(o.median_wage),y:py(o.change_percent),r:rFor(o)};return out}
 const vals=mode==='education'?edu:experience,step=pw/vals.length,limit=step*.42;
 for(const v of vals){const placed=[];const rows=data.filter(o=>o[mode]===v).sort((a,b)=>a.change_percent-b.change_percent||a.soc.localeCompare(b.soc));
  for(const o of rows){const y=py(o.change_percent),r=rFor(o),center=xCat(v,vals);let best=0,bestScore=Infinity;
   const opts=[0];for(let dx=7;dx<=limit-r;dx+=7)opts.push(dx,-dx);
   for(const off of opts){let score=0;for(const p of placed){const gap=Math.hypot(center+off-p.x,y-p.y);score+=Math.max(0,r+p.r+1-gap)**2}if(score<bestScore){best=off;bestScore=score}if(score===0)break}
   const item={x:center+best,y,r};out[o.soc]=item;placed.push(item);
  }
 }
 return out;
}
function describe(o){return o.title+' · '+family[o.family][0]+' · '+pct(o.change_percent)+' · '+wage(o.median_wage)+' · '+o.education+' · '+expLabel(o.experience)}
function fillInfo(node,o){node.replaceChildren(el('strong',o.title),el('p',family[o.family][0]),el('p','Projected change: '+pct(o.change_percent)+' · Median annual wage: '+wage(o.median_wage)),el('p','Education: '+o.education),el('p','Prior experience: '+expLabel(o.experience)))}
function showTip(o,evt,g){fillInfo(tip,o);tip.hidden=false;const b=wrap.getBoundingClientRect(),c=g.querySelector('circle').getBoundingClientRect();const x=evt&&Number.isFinite(evt.clientX)?evt.clientX-b.left:c.left+c.width/2-b.left,y=evt&&Number.isFinite(evt.clientY)?evt.clientY-b.top:c.top-b.top;
 tip.style.left=Math.max(2,Math.min(x+12,b.width-tip.offsetWidth-4))+'px';tip.style.top=Math.max(2,y-tip.offsetHeight-8)+'px'}
function hideTip(){tip.hidden=true}
function select(o){selected=selected===o.soc?null:o.soc;for(const p of points.querySelectorAll('.qual-point')){p.classList.toggle('selected',p.dataset.soc===selected);p.setAttribute('aria-pressed',String(p.dataset.soc===selected))}detail.hidden=!selected;if(selected)fillInfo(detail,o)}
function drawSizeLegend(){
 sizeLegend.replaceChildren();sizeLegend.hidden=!bySize();if(!bySize())return;
 const heading=el('div',undefined,'qual-edu-heading');heading.append(el('strong','Bubble size: education'));
 const reset=el('button','Reset education','qual-edu-reset');reset.type='button';reset.addEventListener('click',()=>{activeEducation.clear();applyHighlights()});heading.append(reset);sizeLegend.append(heading);
 for(const [i,name] of edu.entries()){
  const b=el('button',undefined,'qual-edu-choice');b.type='button';b.dataset.education=name;b.setAttribute('aria-label','Highlight '+name);b.setAttribute('aria-pressed',String(activeEducation.has(name)));
  const r=radius(i),ico=svg('svg',{width:43,height:43,viewBox:'0 0 43 43','aria-hidden':'true'});ico.append(svg('circle',{cx:21.5,cy:21.5,r,fill:'#a8d1bd',stroke:'#607869','stroke-width':.8}));
  b.append(ico,el('span',eduShort[i].join(' ')));b.addEventListener('click',()=>{if(activeEducation.has(name))activeEducation.delete(name);else activeEducation.add(name);applyHighlights()});sizeLegend.append(b);
 }
}
// Summaries use the highlighted observations, without changing axes or point positions.
function drawSummaries(rows){
 distribution.replaceChildren();trend.replaceChildren();
 const mode=axisMode();
 if(mode==='wage'){
  if(rows.length<2)return;
  const mx=rows.reduce((s,o)=>s+o.median_wage,0)/rows.length,my=rows.reduce((s,o)=>s+o.change_percent,0)/rows.length;
  const ss=rows.reduce((s,o)=>s+(o.median_wage-mx)**2,0);
  if(ss===0)return;
  const slope=rows.reduce((s,o)=>s+(o.median_wage-mx)*(o.change_percent-my),0)/ss,lo=Math.min(...rows.map(o=>o.median_wage)),hi=Math.max(...rows.map(o=>o.median_wage));
  const y=x=>my+slope*(x-mx);
  // Clip in data coordinates so even small, steep fitted samples stay inside fixed axes.
  const breaks=[lo,hi];if(slope!==0)for(const edge of [-40,40]){const x=mx+(edge-my)/slope;if(x>lo&&x<hi)breaks.push(x)}
  breaks.sort((a,b)=>a-b);
  for(let i=0;i<breaks.length-1;i++){const a=breaks[i],b=breaks[i+1];if(Math.abs(y((a+b)/2))>40)continue;
   trend.append(svg('line',{x1:wageX(a),x2:wageX(b),y1:py(Math.max(-40,Math.min(40,y(a)))),y2:py(Math.max(-40,Math.min(40,y(b)))),class:'qual-trend-line'}));
  }
  trend.append(svg('text',{x:W-m.r,y:16,'text-anchor':'end',class:'qual-summary-label'},'Linear trend · n = '+rows.length));
  return;
 }
 const vals=mode==='education'?edu:experience, bandwidth=3.5, ys=Array.from({length:161},(_,i)=>-40+i*.5), kernel=x=>Math.exp(-.5*x*x)/(bandwidth*Math.sqrt(2*Math.PI));
 const groups=vals.map(v=>{const values=rows.filter(o=>o[mode]===v).map(o=>o.change_percent);return {v,values,density:values.length>=3?ys.map(y=>values.reduce((sum,z)=>sum+kernel((y-z)/bandwidth),0)/values.length):[]}});
 const max=Math.max(0,...groups.flatMap(g=>g.density)),halfWidth=pw/vals.length*.42;
 for(const g of groups){
  const center=xCat(g.v,vals);distribution.append(svg('text',{x:center,y:17,'text-anchor':'middle',class:'qual-summary-label'},'n = '+g.values.length));
  if(!g.density.length||!max)continue;
  const left=ys.map((y,i)=>[center-halfWidth*g.density[i]/max,py(y)]),right=ys.map((y,i)=>[center+halfWidth*g.density[i]/max,py(y)]).reverse();
  const path='M'+[...left,...right].map(a=>a.map(v=>v.toFixed(2)).join(',')).join('L')+'Z';
  distribution.append(svg('path',{d:path,class:'qual-violin','data-category':g.v}));
 }
}
function applyHighlights(){
 for(const n of points.querySelectorAll('.qual-point')){const o=data.find(r=>r.soc===n.dataset.soc);n.classList.toggle('faded',Boolean(dim(o)))}
 for(const b of familyLegend.querySelectorAll('button'))b.setAttribute('aria-pressed',String(activeFamilies.has(b.dataset.family)));
 for(const b of expButtons)b.setAttribute('aria-pressed',String(b.dataset.exp===exp));
 for(const b of sizeLegend.querySelectorAll('button')){if(b.dataset.education)b.setAttribute('aria-pressed',String(activeEducation.has(b.dataset.education)));else b.disabled=activeEducation.size===0}
 const rows=data.filter(o=>!dim(o)),n=rows.length;
 familyReset.disabled=activeFamilies.size===0;drawSummaries(rows);
 status.textContent=n===data.length?'206 occupations · Select a bubble for details':n+' of 206 occupations highlighted';
}
function render(){
 hideTip();selected=null;detail.hidden=true;
 for(const b of controls){b.setAttribute('aria-pressed',String(chosen.has(b.dataset.qual)));b.disabled=chosen.size===1&&chosen.has(b.dataset.qual)}
 expControls.hidden=!expFilter();if(!expFilter())exp='all';if(!bySize())activeEducation.clear();
 drawAxes();drawSizeLegend();points.replaceChildren();const coords=positions();
 const sorted=data.slice().sort((a,b)=>coords[b.soc].r-coords[a.soc].r||a.soc.localeCompare(b.soc));
 for(const o of sorted){const pos=coords[o.soc],g=svg('g',{class:'qual-point','data-soc':o.soc,tabindex:0,role:'button','aria-label':describe(o),'aria-pressed':'false'});g.dataset.soc=o.soc;
  g.append(svg('circle',{class:'qual-dot',cx:pos.x,cy:pos.y,r:pos.r,fill:family[o.family][1],stroke:outline(family[o.family][1])}));
  g.addEventListener('pointerenter',e=>showTip(o,e,g));g.addEventListener('pointermove',e=>showTip(o,e,g));g.addEventListener('pointerleave',hideTip);g.addEventListener('focus',()=>showTip(o,null,g));g.addEventListener('blur',hideTip);g.addEventListener('click',()=>select(o));g.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();select(o)}});points.append(g);
 }
 applyHighlights();
}
for(const b of controls)b.addEventListener('click',()=>{const v=b.dataset.qual;if(chosen.has(v)){if(chosen.size===1)return;chosen.delete(v)}else chosen.add(v);render()});
for(const b of expButtons)b.addEventListener('click',()=>{exp=b.dataset.exp;applyHighlights()});
for(const [k,[name,color]] of Object.entries(family)){const b=el('button');b.type='button';b.dataset.family=k;b.setAttribute('aria-pressed','false');const sw=el('i');sw.style.background=color;b.append(sw,document.createTextNode(name));b.addEventListener('click',()=>{if(activeFamilies.has(k))activeFamilies.delete(k);else activeFamilies.add(k);applyHighlights()});familyLegend.append(b)}
familyReset.addEventListener('click',()=>{activeFamilies.clear();applyHighlights()});
render();
if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&'IntersectionObserver' in window){chart.classList.add('qual-ready');const obs=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){chart.classList.add('qual-revealed');obs.disconnect()}},{threshold:0});obs.observe(chart);chart.addEventListener('focusin',()=>{chart.classList.add('qual-revealed');obs.disconnect()},{once:true})}
})();

}

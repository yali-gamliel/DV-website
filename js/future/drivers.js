export default function init(root, futureData) {

(()=>{
'use strict';
const occupations=futureData['very-high-occupations'];
const explanations=futureData['drivers-data'];
const factors={demand:'Demand change',productivity:'Productivity change',capital:'Capital/labor substitution',occupation:'Occupational substitution',sourcing:'Sourcing change'};
const families={'11':['Management','#A1BCE7'],'13':['Business & Finance','#F2B18F'],'15':['Computer & Mathematics','#9ACFB2'],'17':['Architecture & Engineering','#C5B1E2'],'19':['Life, Physical & Social Science','#DCC68A'],'21':['Community & Social Service','#E9B3D5'],'23':['Legal','#A8B1CA'],'25':['Education & Library','#A2D9EA'],'27':['Arts, Design & Media','#F4A8B2'],'29':['Healthcare','#81C4C8'],'39':['Personal Care & Service','#F4DE9E'],'41':['Sales','#D7B5A1'],'43':['Office & Administrative Support','#D99BAA'],'51':['Production','#C1D699']};
const codes=Object.keys(families),byFamily=Object.fromEntries(codes.map(k=>[k,occupations.filter(o=>o.family===k)]));
const $=id=>document.getElementById(id),map=$('drivers-map'),filters=$('drivers-filters'),detail=$('drivers-detail'),back=$('drivers-back'),coverage=$('drivers-coverage'),hint=$('drivers-hint'),matchEl=$('drivers-match'),matchWrap=$('drivers-match-wrap');
const familySelect=$('drivers-family-select'),tooltip=$('drivers-tooltip');
function showTooltip(o,event,g){tooltip.replaceChildren(el('strong','',o.title),el('span','',signed(o.change_percent,pct)),el('span','',signed(o.change_thousands,count)));tooltip.hidden=false;const b=map.parentElement.getBoundingClientRect(),r=g.getBoundingClientRect();const x=event?.clientX??(r.x+r.width/2),y=event?.clientY??r.y;tooltip.style.left=Math.max(0,Math.min(x-b.left+10,b.width-tooltip.offsetWidth-5))+'px';tooltip.style.top=Math.max(0,Math.min(y-b.top+10,b.height-tooltip.offsetHeight-5))+'px';}
function hideTooltip(){tooltip.hidden=true;}
const NS='http://www.w3.org/2000/svg';const chosen=new Set();let mode='magnitude',match='any',zoom=null,active=null;
const el=(tag,cls='',str)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(str!==undefined)e.textContent=str;return e};
function svg(tag,attrs={},str){const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(str!==undefined)e.textContent=str;return e}
const count=n=>Math.round(n*1000).toLocaleString('en-US');
const compact=n=>Math.abs(n)>=1000?Number((n/1000).toPrecision(3)).toLocaleString('en-US')+'M':Math.abs(n)>=1?Number(n.toPrecision(3)).toLocaleString('en-US')+'K':count(n);
const pct=n=>Number(n).toFixed(1)+'%';const signed=(n,f)=>n>0?'+'+f(n):n<0?'−'+f(-n):f(0);
const glyph=o=>o.change_percent>0?'+':o.change_percent<0?'−':'0';
const known=o=>!!explanations[o.soc];const tags=o=>explanations[o.soc]?.tags||[];
function matches(o){if(!chosen.size)return known(o);return match==='all'?[...chosen].every(k=>tags(o).includes(k)):[...chosen].some(k=>tags(o).includes(k))}
const weight=o=>Math.max(1,Math.abs(o.change_thousands));
const familyCount=k=>byFamily[k].filter(matches).length;
function truncate(str,pixels,size){let cap=Math.floor(pixels/(size*.56));if(cap<2)return '';return str.length<=cap?str:str.slice(0,cap-1)+'…'}
function wrapTitle(str,pixels,maxLines,size=10){
 const cap=Math.floor(pixels/(size*.56));if(cap<3||maxLines<1)return [];
 const words=str.split(/\s+/),lines=[];
 while(words.length&&lines.length<maxLines){
  if(lines.length===maxLines-1){lines.push(truncate(words.join(' '),pixels,size));break}
  let line=words.shift();
  if(line.length>cap){lines.push(line.slice(0,cap-1)+'…');continue}
  while(words.length&&(line+' '+words[0]).length<=cap)line+=' '+words.shift();
  lines.push(line);
 }
 return lines;
}
function activate(node,fn){node.setAttribute('tabindex','0');node.setAttribute('role','button');node.addEventListener('click',fn);node.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fn()}})}
// Deterministic squarified treemap. Rectangles tile the available area using the supplied weights.
function layout(items,rect){
 if(!items.length||rect.w<=0||rect.h<=0)return [];
 const sorted=items.slice().sort((a,b)=>b.weight-a.weight||String(a.id).localeCompare(String(b.id)));
 const scale=rect.w*rect.h/sorted.reduce((s,d)=>s+d.weight,0);
 const queue=sorted.map(d=>({...d,area:d.weight*scale})),out=[];
 let x=rect.x,y=rect.y,w=rect.w,h=rect.h;
 function worst(row,side){const sum=row.reduce((s,d)=>s+d.area,0),min=Math.min(...row.map(d=>d.area)),max=Math.max(...row.map(d=>d.area));return Math.max(side*side*max/(sum*sum),sum*sum/(side*side*min))}
 while(queue.length&&w>0.00001&&h>0.00001){
  const side=Math.min(w,h),row=[queue.shift()];
  while(queue.length&&worst([...row,queue[0]],side)<=worst(row,side))row.push(queue.shift());
  const total=row.reduce((s,d)=>s+d.area,0);
  if(w>=h){
   const rw=Math.min(w,total/h);let ry=y;
   row.forEach((d,i)=>{const rh=i===row.length-1?Math.max(0,y+h-ry):d.area/rw;out.push({...d,x,y:ry,w:rw,h:rh});ry+=rh});x+=rw;w-=rw;
  }else{
   const rh=Math.min(h,total/w);let rx=x;
   row.forEach((d,i)=>{const rw=i===row.length-1?Math.max(0,x+w-rx):d.area/rh;out.push({...d,x:rx,y,w:rw,h:rh});rx+=rw});y+=rh;h-=rh;
  }
 }
 return out;
}
function itemLegend(cls,label){const n=el('span'),i=el('i',cls);n.append(i,document.createTextNode(label));return n}
function showDetail(o){
 active=o.soc;detail.hidden=false;detail.replaceChildren(el('h4','',o.title));
 detail.append(el('p','drivers-detail-metrics','2025: '+count(o.employment_2025)+' jobs · 2035: '+count(o.employment_2035)+' jobs · Overall change: '+signed(o.change_percent,pct)+' / '+signed(o.change_thousands,count)+' jobs'));
 const exp=explanations[o.soc];
 if(!exp){detail.append(el('p','','No occupation-specific explanation in BLS Table 1.12. This does not imply that any factor has no effect.'));return;}
 const p=el('p','', 'Factors mentioned: '+exp.tags.map(t=>factors[t]).join(' · '));detail.append(p);
 if(exp.ai)detail.append(el('span','drivers-ai-tag','AI explicitly mentioned in a BLS explanation'));
 const ordered=exp.rows.slice().sort((a,b)=>(b.industryCode==='TE1000')-(a.industryCode==='TE1000')||Number(b.tags.some(t=>chosen.has(t)))-Number(a.tags.some(t=>chosen.has(t))));
 for(const r of ordered){const box=el('div','drivers-explanation');box.append(el('div','drivers-source-tag',r.industry+' · '+r.tags.map(t=>factors[t]).join(', ')),el('p','',r.text));detail.append(box)}
}
function resetDetail(){active=null;detail.hidden=true;detail.replaceChildren()}
function setZoom(k){zoom=zoom===k?null:k;resetDetail();render()}
function makeDefs(){const defs=svg('defs'),pattern=svg('pattern',{id:'drivers-unknown-pattern',patternUnits:'userSpaceOnUse',width:6,height:6,patternTransform:'rotate(45)'});pattern.append(svg('line',{x1:0,y1:0,x2:0,y2:6,stroke:'#91928d','stroke-opacity':.85,'stroke-width':1.2}));defs.append(pattern);map.append(defs);return defs}
function renderLeaf(d,k,defs){
 const o=d.o,x=d.x+.6,y=d.y+.6,w=Math.max(0,d.w-1.2),h=Math.max(0,d.h-1.2);if(w<=0||h<=0)return;
 const faded=chosen.size>0&&!matches(o)&&known(o);
 const group=svg('g',{class:'drivers-leaf'+(faded?' faded':'')+(!known(o)&&chosen.size?' unknown-filtered':'')+(active===o.soc?' selected':''),'data-soc':o.soc,'data-family':k,'data-match':String(matches(o))});
 const color=!known(o)?'#D8D8D4':o.change_percent===0?'#FFFFFF':mode==='families'?families[k][1]:o.change_percent>0?'#A7DCC0':'#F1ADA9';
 group.append(svg('rect',{class:'drivers-tile'+(known(o)&&o.change_percent===0?' drivers-zero':''),x,y,width:w,height:h,fill:color}));
 if(!known(o))group.append(svg('rect',{x,y,width:w,height:h,rx:3,fill:'url(#drivers-unknown-pattern)','pointer-events':'none'}));
 const clipId='drivers-clip-'+o.soc,clip=svg('clipPath',{id:clipId});clip.append(svg('rect',{x:x+2,y:y+1,width:Math.max(0,w-4),height:Math.max(0,h-2),rx:2}));defs.append(clip);
 const labels=svg('g',{'clip-path':'url(#'+clipId+')'});
 const value=signed(o.change_thousands,compact),jobs=value;
 const valueText=w>=40?value:glyph(o),small=byFamily[k].length<=5;
 if(!zoom){
  if(w>=74&&h>=33&&byFamily[k].length<=5){labels.append(svg('text',{x:x+4,y:y+12,class:'drivers-name'},truncate(o.title,w-8,10)));labels.append(svg('text',{x:x+4,y:y+25,class:'drivers-value'},jobs));}
 }else if(w>=38&&h>=38){
  const maxLines=Math.min(3,Math.max(1,Math.floor((h-27)/11))),lines=wrapTitle(o.title,w-8,maxLines);
  lines.forEach((line,i)=>labels.append(svg('text',{x:x+4,y:y+11+i*11,class:'drivers-name'},line)));
  const next=11+lines.length*11;
  if(h>=next+2)labels.append(svg('text',{x:x+4,y:y+next,class:'drivers-value'},valueText));
  
 }else if(small&&w>=35&&h>=19){
  labels.append(svg('text',{x:x+4,y:y+10,class:'drivers-name'},truncate(o.title,w-8,10)));
  if(h>=25)labels.append(svg('text',{x:x+4,y:y+22,class:'drivers-value'},valueText));
 }else if(h>=28&&w>=40){
  labels.append(svg('text',{x:x+w/2,y:y+12,'text-anchor':'middle',class:'drivers-value'},valueText));
  
 }else if(h>=12&&w>=12){labels.append(svg('text',{x:x+w/2,y:y+h/2+4,'text-anchor':'middle',class:'drivers-value'},valueText))}
 group.append(labels);
 const desc=o.title+' · National employment change: '+signed(o.change_percent,pct)+' ('+signed(o.change_thousands,count)+' jobs) · '+(known(o)?tags(o).map(t=>factors[t]).join(', '):'No BLS explanation')+' · Select to read details';
 group.setAttribute('aria-label',desc);group.addEventListener('pointerenter',e=>showTooltip(o,e,group));group.addEventListener('pointermove',e=>showTooltip(o,e,group));group.addEventListener('pointerleave',hideTooltip);group.addEventListener('focus',()=>showTooltip(o,null,group));group.addEventListener('blur',hideTooltip);
 activate(group,()=>{for(const t of map.querySelectorAll('.drivers-leaf'))t.classList.remove('selected');group.classList.add('selected');showDetail(o)});
 map.append(group);
}
function render(){
 const universe=zoom?byFamily[zoom]:occupations,covered=universe.filter(known).length,matched=universe.filter(matches).length;
 $('drivers-filter-mode').setAttribute('aria-pressed',String(mode==='magnitude'));$('drivers-family-mode').setAttribute('aria-pressed',String(mode==='families'));
 for(const b of filters.querySelectorAll('button'))b.setAttribute('aria-pressed',String(chosen.has(b.dataset.factor)));
 matchWrap.hidden=chosen.size<2;back.hidden=!zoom;familySelect.value=zoom||'';
 coverage.textContent=(zoom?families[zoom][0]+' · ':'')+(chosen.size?matched+' / '+universe.length+' occupations match selected factors':covered+' / '+universe.length+' occupations have BLS explanations')+' · '+(universe.length-covered)+' without explanations';
 hint.textContent='';
 $('drivers-reset').disabled=chosen.size===0;
 hideTooltip();map.replaceChildren();const defs=makeDefs();
 const groups=(zoom?[zoom]:codes).map(k=>{const rows=byFamily[k];return{id:k,rows,weight:rows.reduce((s,o)=>s+weight(o),0)}}).filter(g=>g.rows.length);
 const gLayout=layout(groups,{x:2,y:2,w:996,h:656});
 if(!groups.length){map.append(svg('text',{x:500,y:330,'text-anchor':'middle',class:'drivers-empty'},'No occupations match the selected factors.'))}
 for(const g of gLayout){
  const k=g.id,x=g.x+2,y=g.y+2,w=Math.max(0,g.w-4),h=Math.max(0,g.h-4);if(w<=0||h<=0)continue;
  const small=byFamily[k].length<=5,headerH=h>40?(small?15:19):Math.min(10,h/3);
  const title=svg('g',{class:'drivers-family-header','aria-label':'Explore '+families[k][0]+', '+familyCount(k)+' of '+byFamily[k].length+' occupations '+(chosen.size?'match':'have explanations')});
  title.append(svg('rect',{class:'drivers-family-backdrop',x,y,width:w,height:headerH,rx:3,style:mode==='families'?'fill:'+families[k][1]+';fill-opacity:.55':''}));
  if(w>=35&&headerH>=14){
   const ratio=familyCount(k)+'/'+byFamily[k].length,titleText=truncate(families[k][0],w-(chosen.size?39:8),12)+(chosen.size&&w>=85?' '+ratio:'');
   title.append(svg('text',{x:x+4,y:y+13},titleText));
  }
  title.append(svg('title',{},families[k][0]+' · '+familyCount(k)+' / '+byFamily[k].length+(chosen.size?' match':' have explanations')));
  activate(title,()=>setZoom(k));map.append(title);
  const leaves=layout(g.rows.map(o=>({id:o.soc,o,weight:weight(o)})),{x,y:y+headerH+1,w,h:Math.max(0,h-headerH-1)});
  leaves.forEach(d=>renderLeaf(d,k,defs));
 }

}
for(const [k,name] of Object.entries(factors)){
 const b=el('button','',name);b.type='button';b.dataset.factor=k;b.setAttribute('aria-pressed','false');
 b.addEventListener('click',()=>{if(chosen.has(k))chosen.delete(k);else chosen.add(k);resetDetail();render()});filters.append(b);
}
$('drivers-reset').addEventListener('click',()=>{chosen.clear();match='any';matchEl.value='any';resetDetail();render()});
$('drivers-filter-mode').addEventListener('click',()=>{mode='magnitude';resetDetail();render()});
$('drivers-family-mode').addEventListener('click',()=>{mode='families';resetDetail();render()});
matchEl.addEventListener('change',()=>{match=matchEl.value;resetDetail();render()});
for(const k of codes)familySelect.add(new Option(families[k][0],k));
familySelect.addEventListener('change',()=>{zoom=familySelect.value||null;resetDetail();render()});
back.addEventListener('click',()=>{zoom=null;resetDetail();render()});render();
if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&'IntersectionObserver' in window){map.classList.add('drivers-ready');const obs=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){map.classList.add('drivers-revealed');obs.disconnect()}},{threshold:0});obs.observe(map);map.addEventListener('focusin',()=>{map.classList.add('drivers-revealed');obs.disconnect()},{once:true})}
})();

}

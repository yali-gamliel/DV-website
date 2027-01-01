export default function init(root, futureData) {

(()=>{
'use strict';
const occupations=futureData['very-high-occupations'],raw=futureData['openings-data'],data=occupations.map(o=>({...o,...raw[o.soc]}));
const family={'11':'Management','13':'Business & Finance','15':'Computer & Mathematics','17':'Architecture & Engineering','19':'Life, Physical & Social Science','21':'Community & Social Service','23':'Legal','25':'Education & Library','27':'Arts, Design & Media','29':'Healthcare','39':'Personal Care & Service','41':'Sales','43':'Office & Administrative Support','51':'Production'};
const short={'11':['Management'],'13':['Business','& Finance'],'15':['Computer &','Math'],'17':['Architecture','& Eng.'],'19':['Life, Physical','& Social Sci.'],'21':['Community','& Social'],'23':['Legal'],'25':['Education','& Library'],'27':['Arts, Design','& Media'],'29':['Healthcare'],'39':['Personal','Care'],'41':['Sales'],'43':['Office &','Admin.'],'51':['Production']};
const $=id=>document.getElementById(id),chart=$('openings-chart'),axes=$('openings-axes'),points=$('openings-points'),back=$('openings-back'),viewTitle=$('openings-view-title'),wrap=$('openings-wrap'),scroll=$('openings-scroll'),tip=$('openings-tooltip');
let active=null,page=0;
const keys=['exits','transfers','separations','openings','change','employment_2025'];
const families=Object.entries(family).map(([code,title])=>{const rows=data.filter(o=>o.family===code);return {family:code,title,...Object.fromEntries(keys.map(k=>[k,rows.reduce((s,o)=>s+o[k],0)]))}});
const NS='http://www.w3.org/2000/svg';
function svg(tag,attrs={},str){const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(str!==undefined)e.textContent=str;return e}
function el(tag,str){const e=document.createElement(tag);if(str!==undefined)e.textContent=str;return e}
const jobs=n=>Math.abs(n)>=1000?(n/1000).toLocaleString('en-US',{maximumFractionDigits:2})+'M':Math.abs(n)>=1?n.toLocaleString('en-US',{maximumFractionDigits:1})+'k':Math.round(n*1000).toLocaleString('en-US');
const signed=n=>n>1e-8?'+'+jobs(n):n< -1e-8?'−'+jobs(-n):'0';
const pc=n=>(n>1e-8?'+':n< -1e-8?'−':'')+Math.abs(n).toFixed(Math.abs(n)>1e-8&&Math.abs(n)<.01?3:2)+'%';
const direction=o=>o.change>1e-8?'growth':o.change< -1e-8?'decline':'neutral';
const annualPercent=o=>o.employment_2025?100*o.change/o.employment_2025:0;
const colors={growth:'#258568',decline:'#B84D60',neutral:'#858884'};
function nice(max){const rough=max/5,pow=10**Math.floor(Math.log10(rough||1));const step=[1,2,2.5,5,10].map(v=>v*pow).find(v=>v>=rough)||pow*10;return{step,max:Math.ceil(max/step)*step}}
function wrapTitle(title,max=16){const words=title.split(/\s+/),lines=[];while(words.length&&lines.length<3){let line=words.shift();while(words.length&&(line+' '+words[0]).length<=max)line+=' '+words.shift();if(line.length>max)line=line.slice(0,max-1)+'…';lines.push(line)}if(words.length)lines[2]=lines[2].slice(0,max-1)+'…';return lines}
function describe(o){return o.title+' · Labor force exits: '+jobs(o.exits)+' · Occupational transfers: '+jobs(o.transfers)+' · Separations: '+jobs(o.separations)+' · Occupational openings: '+jobs(o.openings)+' · Annual net change: '+signed(o.change)+' ('+pc(annualPercent(o))+')'}
function showTip(o,g,evt){tip.replaceChildren(el('strong',o.title),el('div','Labor force exits: '+jobs(o.exits)),el('div','Occupational transfers: '+jobs(o.transfers)),el('div','Separations: '+jobs(o.separations)),el('div','Occupational openings: '+jobs(o.openings)),el('div','Annual net change: '+signed(o.change)+' ('+pc(annualPercent(o))+')'));tip.hidden=false;
 const b=wrap.getBoundingClientRect(),c=g.querySelector('.openings-hit').getBoundingClientRect(),x=evt&&Number.isFinite(evt.clientX)?evt.clientX-b.left:c.left+c.width/2-b.left,y=evt&&Number.isFinite(evt.clientY)?evt.clientY-b.top:c.top+35-b.top;
 tip.style.left=Math.max(2,Math.min(x+9,b.width-tip.offsetWidth-5))+'px';tip.style.top=Math.max(2,Math.min(y+12,b.height-tip.offsetHeight-3))+'px';
}
function hideTip(){tip.hidden=true}
function render(){
 hideTip();axes.replaceChildren();points.replaceChildren();const allRows=active?data.filter(o=>o.family===active):families, pageCount=Math.ceil(allRows.length/14);page=Math.min(page,pageCount-1);const rows=allRows.slice(page*14,(page+1)*14);
 const nav=$('openings-pagination');nav.hidden=pageCount<=1;nav.replaceChildren();if(pageCount>1){const previous=el('button','← Previous'),next=el('button','Next →');previous.type=next.type='button';previous.disabled=page===0;next.disabled=page===pageCount-1;previous.onclick=()=>{page--;render()};next.onclick=()=>{page++;render()};nav.append(previous,el('span',(page+1)+' / '+pageCount),next);}
 viewTitle.textContent=active?family[active]:'All occupational families';back.hidden=!active;
 const W=Math.max(1380,rows.length*(active?100:93)+82),H=610,m={l:80,r:20,t:40,b:135},pw=W-m.l-m.r,ph=H-m.t-m.b,base=H-m.b,stepX=pw/rows.length;
 const domain=nice(Math.max(...allRows.map(o=>Math.max(o.openings,o.separations)),.1)),Y=v=>base-v/domain.max*ph;
 wrap.style.minWidth='0';chart.setAttribute('viewBox','0 0 '+W+' '+H);
 for(let v=0;v<=domain.max+1e-8;v+=domain.step){const y=Y(v);axes.append(svg('line',{x1:m.l,x2:W-m.r,y1:y,y2:y,class:v===0?'openings-axis':'openings-grid'}),svg('text',{x:m.l-9,y:y+4,'text-anchor':'end',class:'openings-tick'},jobs(v)))}
 axes.append(svg('text',{transform:'translate(18 '+(m.t+ph/2)+') rotate(-90)','text-anchor':'middle',class:'openings-axis-label'},'Average annual jobs'));
 const barW=Math.min(51,stepX*.55),markerW=barW+9;
 for(const [i,o] of rows.entries()){
  const x=m.l+(i+.5)*stepX,dir=direction(o),color=colors[dir],sepY=Y(o.separations),openY=Y(o.openings),total=o.exits+o.transfers,exitH=total?o.separations*o.exits/total/domain.max*ph:0,transferH=Math.max(0,base-sepY-exitH);
  const g=svg('g',{class:'openings-column '+dir,tabindex:0,role:active?'img':'button','aria-label':describe(o)+(active?'':' · Select to explore occupations'),'data-key':active?o.soc:o.family});
  g.append(svg('rect',{x:x-stepX/2,y:m.t,width:stepX,height:H-m.t,fill:'transparent',class:'openings-hit'}));
  g.append(svg('rect',{x:x-barW/2,y:base-exitH,width:barW,height:exitH,fill:'#F8E7A8',stroke:'#DBCA83','stroke-width':.45,class:'openings-exit'}),svg('rect',{x:x-barW/2,y:sepY,width:barW,height:transferH,fill:'#D5AA42',class:'openings-transfer'}));
  if(dir!=='neutral'&&Math.abs(sepY-openY)>.3&&(dir==='growth'?openY<sepY:openY>sepY)){
   g.append(svg('rect',{x:x-barW/2,y:Math.min(openY,sepY),width:barW,height:Math.abs(openY-sepY),fill:color,'fill-opacity':dir==='growth'?.12:.23,stroke:color,'stroke-width':1.2,'stroke-dasharray':'4 3',class:'openings-gap'}));
  }
  g.append(svg('line',{x1:x-markerW/2,x2:x+markerW/2,y1:openY,y2:openY,stroke:color,class:'openings-marker'}));
  if(dir!=='neutral')g.append(svg('text',{x,y:Math.min(sepY,openY)-9,'text-anchor':'middle',fill:color,class:'openings-change'},signed(o.change)));
  const lines=active?wrapTitle(o.title,15):short[o.family];lines.forEach((v,j)=>g.append(svg('text',{x,y:base+23+j*16,'text-anchor':'middle',class:'openings-label',fill:dir==='decline'?color:'#262923'},v)));
  g.append(svg('text',{x,y:base+23+lines.length*16+3,'text-anchor':'middle',fill:color,class:'openings-rate'},(dir==='decline'?'▼ ':dir==='growth'?'▲ ':'')+pc(annualPercent(o))));
  g.addEventListener('pointerenter',e=>showTip(o,g,e));g.addEventListener('pointermove',e=>showTip(o,g,e));g.addEventListener('pointerleave',hideTip);g.addEventListener('focus',()=>showTip(o,g));g.addEventListener('blur',hideTip);
  if(!active){const zoom=()=>{active=o.family;page=0;render();scroll.scrollLeft=0;back.focus()};g.addEventListener('click',zoom);g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();zoom()}})}
  points.append(g);
 }
}
back.addEventListener('click',()=>{active=null;page=0;render();scroll.scrollLeft=0});
render();
if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&'IntersectionObserver' in window){chart.classList.add('openings-ready');const obs=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){chart.classList.add('openings-revealed');obs.disconnect()}},{threshold:0});obs.observe(chart);chart.addEventListener('focusin',()=>{chart.classList.add('openings-revealed');obs.disconnect()},{once:true})}
})();

}

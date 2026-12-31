export default function init(root, futureData) {

(()=>{
'use strict';
const data=futureData['very-high-occupations'];
const names={
'11':['Management','Management','#A1BCE7'],'13':['Business and financial operations','Business & Finance','#F2B18F'],'15':['Computer and mathematical','Computer & Mathematics','#9ACFB2'],'17':['Architecture and engineering','Architecture & Engineering','#C5B1E2'],'19':['Life, physical, and social science','Life, Physical & Social Science','#DCC68A'],'21':['Community and social service','Community & Social Service','#E9B3D5'],'23':['Legal','Legal','#A8B1CA'],'25':['Educational instruction and library','Education & Library','#A2D9EA'],'27':['Arts, design, entertainment, sports, and media','Arts, Design & Media','#F4A8B2'],'29':['Healthcare practitioners and technical','Healthcare','#81C4C8'],'39':['Personal care and service','Personal Care & Service','#F4DE9E'],'41':['Sales and related','Sales','#D7B5A1'],'43':['Office and administrative support','Office & Administrative Support','#D99BAA'],'51':['Production','Production','#C1D699']};
const codes=Object.keys(names), US={2025:170280.8,2035:176198.5};
const grouped=codes.map(code=>{
 const rows=data.filter(d=>d.family===code);
 const a=rows.reduce((s,d)=>s+d.employment_2025,0),b=rows.reduce((s,d)=>s+d.employment_2035,0);
 return{title:names[code][0]+' occupations',family:code,id:'family-'+code,employment_2025:a,employment_2035:b,change_percent:(b/a-1)*100,change_thousands:b-a,count:rows.length};
});
const occupations=data.map(d=>({...d,id:d.soc,count:1}));
const chart=document.getElementById('bubble-chart'),axes=document.getElementById('bubble-axes'),layer=document.getElementById('bubble-points'),wrap=document.getElementById('bubble-wrap'),scopeEl=document.getElementById('bubble-scope'),scaleEl=document.getElementById('bubble-scale'),detail=document.getElementById('bubble-detail'),legend=document.getElementById('bubble-legend'),tooltip=document.getElementById('bubble-tooltip'),hint=document.getElementById('bubble-hint');
const ns='http://www.w3.org/2000/svg',reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const year=2035;
let scope='families',scale='log',active=null,hovered=null,revealed=false,layout=null,anim=0,resizeRaf=0;
const fmt=new Intl.NumberFormat('en-US',{maximumFractionDigits:0});
const number=n=>fmt.format(n*1000),percent=n=>(n>0?'+':'')+n.toFixed(1)+'%',share=(d,y)=>100*d['employment_'+y]/US[y],shareText=n=>n<.01?n.toFixed(4)+'%':n.toFixed(2)+'%';
const short=n=>n>=1000?(n/1000).toLocaleString('en-US',{maximumFractionDigits:1})+'M':n===0?'0':n.toLocaleString('en-US',{maximumFractionDigits:1})+'k';
function svg(tag,attrs={},text){const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(text!=null)e.textContent=text;return e}
function elem(tag,text,cls){const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e}
function current(){return scope==='families'?grouped:scope==='all'?occupations:occupations.filter(d=>d.family===scope)}
function chooseScope(value){scope=value;scopeEl.value=value;active=null;hovered=null;hideTooltip();legend.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.family===scope)));hint.textContent=scope==='families'?'Select a family bubble or its name to explore its occupations. Hover or focus a bubble for details.':'Hover or focus a bubble for details. Select an occupation to keep its values visible.';render(true);showDetail(null)}
[...grouped].sort((a,b)=>share(b,year)-share(a,year)).forEach(d=>{const k=d.family;scopeEl.add(new Option(names[k][1],k));const b=elem('button');b.type='button';b.dataset.family=k;b.setAttribute('aria-pressed','false');const sw=elem('i');sw.style.background=names[k][2];b.append(sw,elem('span',names[k][1],'bubble-family-name'),elem('strong',shareText(share(d,year)),'bubble-family-share'));b.addEventListener('click',()=>chooseScope(scope===k?'families':k));legend.append(b)});
scopeEl.addEventListener('change',()=>chooseScope(scopeEl.value));
scaleEl.addEventListener('change',()=>{scale=scaleEl.value;render(false)});
function showDetail(d){
 detail.replaceChildren();
 if(!d){detail.hidden=true;return;}
 detail.hidden=false;
 detail.append(elem('strong',d.title+(d.count>1?' · '+d.count+' occupations':'')));
 const m=elem('div',null,'bubble-metrics');
 [['2035 employment (projected)',number(d['employment_'+year])],['Projected change, 2025–35',percent(d.change_percent)],['Share of U.S. employment',shareText(share(d,year))],['Change in jobs',(d.change_thousands>0?'+':'')+number(d.change_thousands)]].forEach(([label,value])=>{const box=elem('span',label),v=elem('b',value);box.append(v);m.append(box)});detail.append(m);
}
function tooltipAt(d,event,g){
 tooltip.replaceChildren(elem('strong',d.title),elem('div',year+': '+number(d['employment_'+year])+' jobs'),elem('div','2025–35: '+percent(d.change_percent)),elem('div','U.S. employment share: '+shareText(share(d,year))));
 tooltip.hidden=false;const r=wrap.getBoundingClientRect(),c=g.querySelector('.bubble-dot').getBoundingClientRect();
 const px=event&&event.clientX!=null?event.clientX-r.left:c.left+c.width/2-r.left,py=event&&event.clientY!=null?event.clientY-r.top:c.top-r.top;
 tooltip.style.left=Math.max(2,Math.min(px+12,r.width-tooltip.offsetWidth-3))+'px';tooltip.style.top=Math.max(tooltip.offsetHeight+3,py-10)+'px';
}
function hideTooltip(){tooltip.hidden=true}
function selectPoint(d){if(scope==='families'){chooseScope(d.family);scopeEl.focus();return}active=active&&active.id===d.id?null:d;layer.querySelectorAll('.bubble-point').forEach(n=>n.classList.toggle('active',n.dataset.id===active?.id));showDetail(active||d)}
function render(animate){
 cancelAnimationFrame(anim);
 const rows=current(),isFamily=scope==='families',w=Math.max(320,Math.round(wrap.clientWidth||980)),h=w<600?395:480,m={l:w<600?51:76,r:w<600?16:37,t:36,b:59},pw=w-m.l-m.r,ph=h-m.t-m.b;
 chart.setAttribute('viewBox','0 0 '+w+' '+h);
 const xdomain=isFamily?[-10,15]:[-40,40], maxY=isFamily?20000:5000;
 // Fixed projected-employment scale within each view.
 const minY=1, mapX=v=>m.l+(v-xdomain[0])/(xdomain[1]-xdomain[0])*pw;
 const mapY=v=>m.t+ph*(scale==='log'?(Math.log(maxY)-Math.log(Math.max(minY,v)))/(Math.log(maxY)-Math.log(minY)):(maxY-v)/maxY);
 const xTicks=isFamily?[-10,-5,0,5,10,15]:[-40,-20,0,20,40],yTicks=scale==='log'?(isFamily?[1,10,100,1000,10000,20000]:[1,10,100,1000,5000]):isFamily?[0,5000,10000,15000,20000]:[0,1000,2000,3000,4000,5000];
 axes.replaceChildren();
 const add=(tag,attrs,text)=>axes.append(svg(tag,attrs,text));
 for(const y of yTicks){const py=mapY(y);add('line',{x1:m.l,x2:w-m.r,y1:py,y2:py,class:'bubble-grid'});add('text',{x:m.l-9,y:py+4,'text-anchor':'end',class:'bubble-axis-tick'},short(y))}
 for(const x of xTicks){const px=mapX(x);add('line',{x1:px,x2:px,y1:m.t,y2:h-m.b,class:x===0?'bubble-zero':'bubble-grid'});add('text',{x:px,y:h-m.b+20,'text-anchor':'middle',class:'bubble-axis-tick'},(x>0?'+':'')+x+'%')}
 add('line',{x1:m.l,x2:w-m.r,y1:h-m.b,y2:h-m.b,class:'bubble-axis'});add('line',{x1:m.l,x2:m.l,y1:m.t,y2:h-m.b,class:'bubble-axis'});
 add('text',{x:(m.l+w-m.r)/2,y:h-10,'text-anchor':'middle',class:'bubble-axis-label'},'Projected employment change, 2025–2035 (%)');
 add('text',{x:m.l,y:15,class:'bubble-axis-label'},'Employment ('+year+')'+(scale==='log'?' · log scale':''));
 const refShare=isFamily?10:2.5,maxR=Math.min(isFamily?38:27,pw/(isFamily?10:15)),minR=isFamily?20:18;
 // Area grows monotonically with market share, with a visibility offset for small occupations.
 const rScale=d=>Math.sqrt(minR*minR+maxR*maxR*share(d,year)/refShare);
 const prev=new Map([...layer.querySelectorAll('.bubble-point')].map(g=>[g.dataset.id,{x:Number(g.dataset.x),y:Number(g.dataset.y),r:Number(g.querySelector('.bubble-dot').getAttribute('r'))}]));
 layer.replaceChildren();let targets=[];
 // Small occupations sit on top of larger overlapping bubbles.
 const ordered=[...rows].sort((a,b)=>b['employment_'+year]-a['employment_'+year]);
 for(const d of ordered){
   const tx=mapX(d.change_percent),ty=mapY(d['employment_'+year]),tr=rScale(d),prior=prev.get(d.id),g=svg('g',{class:'bubble-point'+(active?.id===d.id?' active':''),tabindex:'0',role:'button','aria-label':d.title+', '+number(d['employment_'+year])+' jobs in '+year+', projected change '+percent(d.change_percent)+', U.S. employment share '+shareText(share(d,year))+(isFamily?', select to explore occupations':'')});
   g.dataset.id=d.id;
   const hit=svg('circle',{r:Math.max(8,tr),fill:'transparent','pointer-events':'all'});
   const dot=svg('circle',{class:'bubble-dot',r:tr,fill:names[d.family][2],'pointer-events':'none'});
   const value=share(d,year), label=value<.001?value.toFixed(4)+'%':value<.01?value.toFixed(3)+'%':value.toFixed(2)+'%';
   const marketLabel=svg('text',{class:'bubble-share-label','font-size':Math.max(8,Math.min(11,tr*.43)),'aria-hidden':'true'},label);
   g.append(hit,dot,marketLabel);
   g.addEventListener('pointerenter',e=>{hovered=d;showDetail(d);tooltipAt(d,e,g)});
   g.addEventListener('pointermove',e=>tooltipAt(d,e,g));
   g.addEventListener('pointerleave',()=>{hovered=null;hideTooltip();showDetail(active)});
   g.addEventListener('focus',()=>{hovered=d;showDetail(d);tooltipAt(d,null,g)});
   g.addEventListener('blur',()=>{hovered=null;hideTooltip();showDetail(active)});
   g.addEventListener('click',()=>selectPoint(d));
   g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectPoint(d)}});
   layer.append(g);
   let from=prior&&animate?prior:{x:tx,y:animate?h-m.b:ty,r:animate?0:tr};
   if(!revealed&&!reduced)from={x:tx,y:h-m.b,r:0};
   targets.push({g,dot,hit,marketLabel,tx,ty,tr,from});
 }
 const place=(t,p)=>{const a=t.from,x=a.x+(t.tx-a.x)*p,y=a.y+(t.ty-a.y)*p,r=a.r+(t.tr-a.r)*p;t.g.setAttribute('transform','translate('+x+','+y+')');t.g.dataset.x=x;t.g.dataset.y=y;t.dot.setAttribute('r',r);t.hit.setAttribute('r',Math.max(8,r));t.marketLabel.setAttribute('opacity',r>=12?1:0)};
 if(!revealed&&!reduced){for(const t of targets)place(t,0);layer.style.opacity='0';return}
 layer.style.opacity='1';
 if(!animate||reduced){for(const t of targets)place(t,1);return}
 const start=performance.now();for(const t of targets)place(t,0);
 const frame=now=>{const p=Math.min(1,(now-start)/650),e=1-Math.pow(1-p,3);for(const t of targets)place(t,e);if(p<1)anim=requestAnimationFrame(frame)};anim=requestAnimationFrame(frame);
}
showDetail(null);render(false);
function reveal(){if(revealed)return;revealed=true;render(true)}
if(reduced||!('IntersectionObserver' in window))reveal();else{const obs=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){reveal();obs.disconnect()}},{threshold:.15});obs.observe(wrap);wrap.addEventListener('focusin',()=>{reveal();obs.disconnect()},{once:true})}
if('ResizeObserver' in window){let lastW=wrap.clientWidth;new ResizeObserver(()=>{if(Math.abs(wrap.clientWidth-lastW)<1)return;lastW=wrap.clientWidth;cancelAnimationFrame(resizeRaf);resizeRaf=requestAnimationFrame(()=>render(false))}).observe(wrap)}else window.addEventListener('resize',()=>render(false));
})();


}

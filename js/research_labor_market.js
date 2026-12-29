(()=>{const root=document.getElementById('adoption-chart');const pts=[[2021,7.7],[2022,null],[2023,8.1],[2024,13.5],[2025,20],[2026,32.5]],w=830,h=390,top=35,bottom=335,left=65,right=810;const x=i=>left+(i+.5)*(right-left)/pts.length, y=v=>bottom-v*(bottom-top)/35;const ns='http://www.w3.org/2000/svg';const S=(t,a,v)=>{const e=document.createElementNS(ns,t);Object.entries(a).forEach(([k,x])=>e.setAttribute(k,x));if(v!=null)e.textContent=v;return e};const s=S('svg',{viewBox:`0 0 ${w} ${h}`,role:'img','aria-label':'EU enterprises using AI: 7.7% in 2021, no data 2022, 8.1% in 2023, 13.5% in 2024, 20% in 2025, 32.5% in 2026'});for(let t=0;t<=35;t+=5){s.append(S('line',{x1:left,x2:right,y1:y(t),y2:y(t),stroke:'#dfe6e7'}),S('text',{x:left-12,y:y(t)+4,'text-anchor':'end',fill:'#63757c','font-size':13},t+'%'))}pts.forEach(([yr,v],i)=>{if(v!==null){s.append(S('rect',{x:x(i)-31,y:y(v),width:62,height:bottom-y(v),rx:3,fill:yr===2026?'#26736e':'#8fbabf'}),S('text',{x:x(i),y:y(v)-11,'text-anchor':'middle',fill:'#245b60','font-weight':'bold','font-size':18},v.toFixed(1)+'%'));}else{s.append(S('text',{x:x(i),y:bottom-15,'text-anchor':'middle',fill:'#627181','font-size':12},'No data'));}s.append(S('text',{x:x(i),y:bottom+25,'text-anchor':'middle',fill:'#344e59','font-size':14},yr));});root.append(s);})();

(function(){
const menus=[...document.querySelectorAll('.labor-market .filter-menu')];
function sync(m){
 const tree=document.getElementById(m.dataset.tree);
 const checked=[...tree.querySelectorAll('input:checked')];
 const target=m.querySelector('.filter-value');
 let value;
 if(m.dataset.radio==='yes'){
   const inp=checked[0];value=inp?(inp.labels?.[0]?.textContent.trim()||inp.value):'Choose';
 }else{value=checked.length+' selected';}
 target.textContent=value;target.title=value;
}
for(const m of menus){
 const tree=document.getElementById(m.dataset.tree);
 new MutationObserver(()=>sync(m)).observe(tree,{childList:true,subtree:true,attributes:true,attributeFilter:['checked','aria-checked']});
 tree.addEventListener('change',()=>{sync(m);if(m.dataset.radio==='yes')m.open=false;});
 m.addEventListener('click',()=>requestAnimationFrame(()=>sync(m)));
 m.addEventListener('toggle',()=>{if(m.open){for(const other of menus)if(other!==m)other.open=false;}sync(m);});
 sync(m);
}
document.addEventListener('click',e=>{for(const m of menus)if(m.open&&!m.contains(e.target))m.open=false;});
document.addEventListener('keydown',e=>{if(e.key==='Escape')for(const m of menus)if(m.open){m.open=false;m.querySelector('summary').focus();}});
})();


/* Redrawn Eurostat comparison. This is a digitized preview, not raw microdata. */
(()=>{
const rows=[
['EU',13.5,20.0],['Denmark',27.5,42.0],['Finland',24.3,37.8],['Sweden',25.0,35.0],['Belgium',24.5,34.5],['Luxembourg',23.5,33.5],['Netherlands*',22.8,33.0],['Austria',20.2,29.9],['Germany',19.6,25.9],['Estonia',13.8,23.3],['Slovenia',20.8,21.5],['Malta',17.2,21.5],['Lithuania',8.7,21.2],['Spain',11.3,20.1],['Ireland',14.8,19.5],['France',9.9,18.2],['Slovakia',10.7,17.8],['Czechia',11.1,17.6],['Italy',8.2,16.3],['Croatia',11.8,15.1],['Latvia',8.8,12.2],['Portugal',8.6,11.6],['Hungary',7.3,10.3],['Cyprus',7.8,9.2],['Greece',9.8,9.3],['Bulgaria',6.5,8.5],['Poland',5.7,8.4],['Romania',3.1,5.2],['Norway',20.7,28.8]];
const root=document.getElementById('country-adoption-chart');
const NS='http://www.w3.org/2000/svg', make=(t,a={},val)=>{const e=document.createElementNS(NS,t);Object.entries(a).forEach(([k,v])=>e.setAttribute(k,v));if(val!==undefined)e.textContent=val;return e};
const W=1140,H=500,left=51,right=1120,top=28,bottom=360,step=(right-left)/rows.length,bar=Math.min(13,step*.35),y=v=>bottom-v*(bottom-top)/45;
const svg=make('svg',{viewBox:`0 0 ${W} ${H}`,role:'group','aria-label':'Grouped bar chart of approximate enterprise AI use in 2024 and 2025 by European country. Focus a country to inspect its values.'});
for(let v=0;v<=45;v+=5)svg.append(make('line',{x1:left,x2:right,y1:y(v),y2:y(v),stroke:'#d9e3df','stroke-width':1}),make('text',{x:left-9,y:y(v)+4,fill:'#566761','font-size':12,'text-anchor':'end'},v+'%'));
svg.append(make('text',{x:left,y:15,fill:'#52635d','font-size':12},'% of enterprises'));
rows.forEach(([country,a,b],i)=>{
 const x=left+(i+.5)*step,g=make('g',{tabindex:0,role:'group','aria-label':`${country}: 2024 approximately ${a} percent, 2025 approximately ${b} percent`});
 for(const [j,v,col] of [[0,a,'#94b4c9'],[1,b,'#3c897e']]){
   const r=make('rect',{x:x+(j===0?-bar-1:1),y:y(v),width:bar,height:bottom-y(v),rx:1.5,fill:col,class:'chart-bar'});
   r.style.setProperty('--delay',Math.min(i*23,600)+'ms');r.append(make('title',{},`${country} • ${2024+j}: ≈${v.toFixed(1)}%`));g.append(r);
 }
 const lbl=make('text',{x:x-1,y:bottom+15,transform:`rotate(-58 ${x-1} ${bottom+15})`,'text-anchor':'end',fill:'#394a44','font-size':12,'font-weight':country==='EU'?'bold':'normal'},country);g.append(lbl);

 svg.append(g);
});
for(const k of [1,28]){const x=left+k*step;svg.append(make('line',{x1:x,x2:x,y1:top,y2:bottom,stroke:'#bfcfc7','stroke-dasharray':'3 4'}));}
root.append(svg);
})();
/* Motions are separated: a section opens once, each chart has its own scroll reveal. */
(()=>{
 function ready(){
   const main=document.querySelector('.labor-market-flow');
   if(!main || matchMedia('(prefers-reduced-motion: reduce)').matches)return;
   const chartDefs=[
     ['#adoption-chart','bars'],['.oecd-visual','mini'],['.adaptive-visual','mini'],
     ['#research-occ-chart','lines'],['#country-adoption-chart','bars'],['#eurostat-map-chart','map'],
     ['#research-country-chart','lines'],['.ai-hiring-chart','ridges']
   ];
   const charts=chartDefs.map(([sel,mode])=>({el:main.querySelector(sel),mode})).filter(x=>x.el);
   const sections=[...main.querySelectorAll('.chapter-block')];
   function prep(root,mode){
     // D3 charts may be redrawn by controls. Set an explicit font on the generated SVG text.
     root.querySelectorAll('svg text,svg tspan').forEach(t=>t.style.setProperty('font-family','Georgia, Times New Roman, serif','important'));
     if(root.id==='adoption-chart'){
       root.querySelectorAll('svg rect').forEach((r,i)=>{r.classList.add('chart-bar');r.style.setProperty('--delay',i*100+'ms')});
       root.querySelectorAll('svg text').forEach(t=>{if(/^\d+\.\d%$/.test(t.textContent)){t.classList.add('bar-label')}});
     }
     if(mode==='map'||mode==='ridges')root.querySelectorAll('.eurostat-map-country,.ai-hiring-ridge').forEach((r,i)=>r.style.setProperty('--delay',Math.min(i*22,620)+'ms'));
   }
   function showSection(section){section.classList.add('section-revealed');}
   function chartVisibility(el,visible){
     if(visible){if(!el.classList.contains('chart-visible')){el.classList.add('chart-visible');}}
     else if(el.classList.contains('chart-visible'))el.classList.remove('chart-visible');
   }
   charts.forEach(({el,mode})=>{
     el.classList.add('chart-entrance','motion-'+mode);
     prep(el,mode);
     new MutationObserver(()=>prep(el,mode)).observe(el,{childList:true,subtree:true});
   });
   main.classList.add('motion-ready');
   // A parent scrolling frame is handled by the browser's intersection observer, too.
   if('IntersectionObserver' in window){
     const chartObs=new IntersectionObserver(entries=>{
       entries.forEach(e=>chartVisibility(e.target,e.isIntersecting&&e.intersectionRect.height>3));
     },{threshold:[0,.015],rootMargin:'0px 0px -3% 0px'});
     charts.forEach(({el})=>chartObs.observe(el));
     const sectionObs=new IntersectionObserver(entries=>{
       entries.forEach(e=>{
         if(e.isIntersecting){
           const section=e.target.classList.contains('chapter-block')?e.target:e.target.closest('.chapter-block');
           if(section){showSection(section);sectionObs.unobserve(section);}
         }
       });
     },{threshold:0,rootMargin:'0px 0px -5% 0px'});
     sections.forEach(section=>sectionObs.observe(section));
   }else{
     let pending=false;
     function measure(){
       pending=false;
       const h=window.innerHeight;
       for(const section of sections){const r=section.getBoundingClientRect();if(r.top<h*.93&&r.bottom>0)showSection(section);}
       for(const {el} of charts){const r=el.getBoundingClientRect();chartVisibility(el,r.top<h*.97&&r.bottom>3);}
     }
     function schedule(){if(!pending){pending=true;requestAnimationFrame(measure);}}
     window.addEventListener('scroll',schedule,{passive:true,capture:true});window.addEventListener('resize',schedule);schedule();
   }
   // Keyboard navigation or a link into a section should never leave text or charts invisible.
   main.addEventListener('focusin',event=>{
     const block=event.target.closest('.chapter-block');if(block)showSection(block);
     const chart=event.target.closest('.chart-entrance');if(chart)chartVisibility(chart,true);
   });
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();


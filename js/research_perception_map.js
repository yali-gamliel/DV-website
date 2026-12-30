(()=>{
// fig_9.1.6.csv has duplicate Response headers. Columns by position: topic, country, fraction.
// Values below are percentages in layer order. Global is the published row.
const outlook={"Global": [40, 33, 36], "Argentina": [39, 41, 36], "Australia": [31, 18, 26], "Belgium": [27, 21, 20], "Brazil": [44, 40, 37], "Canada": [22, 15, 20], "Chile": [44, 35, 42], "China": [65, 52, 75], "Colombia": [45, 39, 38], "France": [34, 23, 28], "Germany": [28, 21, 28], "Great Britain": [30, 20, 24], "Hungary": [32, 24, 23], "India": [55, 48, 49], "Indonesia": [62, 47, 49], "Ireland": [33, 22, 28], "Italy": [34, 27, 25], "Japan": [20, 20, 21], "Malaysia": [54, 45, 54], "Mexico": [47, 45, 43], "Netherlands": [28, 19, 30], "Peru": [51, 50, 43], "Poland": [25, 24, 32], "Singapore": [49, 39, 57], "South Africa": [50, 45, 45], "South Korea": [18, 14, 29], "Spain": [30, 25, 26], "Sweden": [31, 20, 21], "Switzerland": [33, 25, 32], "Thailand": [60, 51, 54], "Turkey": [42, 45, 31], "United States": [33, 20, 28]};
const buttons=[...document.querySelectorAll('#layers button')], select=document.querySelector('#place'),out=document.querySelector('#readout');
const labels=['their own job','the job market','their country’s economy'];
let index=0;
const palette=['#d9e7ce','#a4ccae','#68ad96','#378977','#1b655d','#103e40'];
const atlas=document.querySelector('#atlas'),zoom=document.querySelector('#zoom'),tip=document.querySelector('#tip');
const shapes=[...atlas.querySelectorAll('[data-country]')].filter(el=>el.dataset.country);
function color(v){return palette[Math.min(5,Math.max(0,Math.floor(v/10)-1))]}
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const centers={"Argentina": [348.6, 378.0, 3.16], "Australia": [857.5, 337.8, 3.15], "Belgium": [520.1, 73.3, 11], "Brazil": [360.1, 299.1, 2.23], "Canada": [301.6, 61.1, 3.66], "Chile": [338.4, 372.4, 2.64], "China": [759.2, 119.0, 2.9], "Colombia": [308.2, 232.8, 5.07], "France": [514.0, 84.8, 11], "Germany": [533.5, 71.9, 11], "Great Britain": [505.3, 63.1, 11], "Hungary": [555.3, 83.2, 11], "India": [727.7, 169.1, 3.22], "Indonesia": [841, 256, 3.8], "Ireland": [491.6, 65.2, 11], "Italy": [540.5, 97.8, 10.94], "Japan": [853, 113, 5.2], "Malaysia": [818, 233, 6], "Mexico": [243.6, 161.8, 4.89], "Netherlands": [521.9, 68.8, 11], "Peru": [304.2, 281.9, 4.66], "Poland": [553.0, 69.5, 11], "Singapore": [797.2, 243.0, 11], "South Africa": [574.6, 351.4, 7.14], "South Korea": [830.2, 117.1, 11], "Spain": [502.9, 106.0, 11], "Sweden": [545.4, 43.7, 9.84], "Switzerland": [529.2, 84.2, 11], "Thailand": [785.0, 199.8, 5.79], "Turkey": [597.9, 109.0, 11], "United States": [266, 115, 3.2]};
const by=id=>document.getElementById(id);
let cam=[510,236,1],target=cam,anim=0,drag=null,suppress=false;
const limit=(n,a,b)=>Math.max(a,Math.min(n,b));
function bounded(x,y,k){
 k=limit(k,1,16);
 return [limit(x,510/k,1020-510/k),limit(y,236/k,472-236/k),k]
}
function draw(c){
 cam=c;const [x,y,k]=c;
 atlas.setAttribute('viewBox',[x-510/k,y-236/k,1020/k,472/k].join(' '));
 atlas.classList.toggle('magnified',k>1);
 by('minus').disabled=k<=1;by('plus').disabled=k>=16;
 for(const el of shapes)if(el.tagName.toLowerCase()==='circle')el.setAttribute('r',Math.max(.7,4.3/k));
}
function go(x,y,k,instant=false){
 cancelAnimationFrame(anim);tip.hidden=true;
 target=bounded(x,y,k);
 if(instant||reduce.matches){draw(target);return}
 const from=cam,start=performance.now();
 function step(now){
  const u=limit((now-start)/430,0,1),t=u*u*(3-2*u);
  const z=1/((1-t)/from[2]+t/target[2]);
  draw([from[0]+t*(target[0]-from[0]),from[1]+t*(target[1]-from[1]),z]);
  if(u<1)anim=requestAnimationFrame(step);
 }
 anim=requestAnimationFrame(step)
}
function focusCountry(name){
 if(name==='Global')go(510,236,1);
 else go(...centers[name])
}
function change(factor){go(target[0],target[1],target[2]*factor)}
by('plus').onclick=()=>change(1.6);by('minus').onclick=()=>change(1/1.6);
by('reset-map').onclick=()=>{select.value='Global';refresh();focusCountry('Global')};
zoom.onclick=()=>{select.value='Global';refresh();go(531,77,4.1)};
atlas.onpointerdown=e=>{
 suppress=false;
 if(cam[2]<=1||e.button!==0)return;
 cancelAnimationFrame(anim);target=cam;
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,c:cam,scale:atlas.getScreenCTM().a}
};
atlas.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(!suppress&&Math.hypot(dx,dy)<5)return;
 if(!suppress)atlas.setPointerCapture(e.pointerId);
 suppress=true;const [x,y,k]=drag.c;go(x-dx/drag.scale,y-dy/drag.scale,k,true)
};
atlas.onpointerup=atlas.onpointercancel=atlas.onlostpointercapture=()=>{drag=null};
atlas.onkeydown=e=>{
 const [x,y,k]=target;
 const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
 if(d&&k>1)go(x+d[0]*110/k,y+d[1]*70/k,k);
 else if(['+','='].includes(e.key))change(1.6);
 else if(e.key==='-')change(1/1.6);
 else if(e.key==='Escape')by('reset-map').click();
 else return;
 e.preventDefault()
};
draw(cam);
function refresh(){
 tip.hidden=true;
 buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
 const name=select.value,v=outlook[name][index],avg=outlook.Global[index];
 out.innerHTML='<strong>'+v+'%</strong> expect AI to improve '+labels[index]+(name==='Global'?'':' · Global average '+avg+'%');
 for(const el of shapes){
  const n=el.dataset.country;
  el.setAttribute('fill',color(outlook[n][index]));
  el.classList.toggle('chosen',n===name)
 }
}
for(const el of shapes){
 const n=el.dataset.country;
 el.onclick=()=>{if(suppress)return;select.value=n;refresh();focusCountry(n)};
 el.onpointermove=e=>{
  if(drag||e.pointerType==='touch')return;
  const r=atlas.getBoundingClientRect();
  tip.textContent=n+' · '+outlook[n][index]+'%';tip.hidden=false;
  tip.style.left=Math.max(0,Math.min(r.width-tip.offsetWidth,e.clientX-r.left+12))+'px';
  tip.style.top=Math.max(0,e.clientY-r.top-44)+'px'
 };
 el.onpointerleave=()=>tip.hidden=true
}
buttons.forEach((b,i)=>b.onclick=()=>{index=i;refresh()});
select.onchange=()=>{refresh();focusCountry(select.value)};
refresh()
})();

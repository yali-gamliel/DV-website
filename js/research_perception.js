(() => {

const q=s=>document.querySelector(s),root=document.body,stage=q('#stage'),hero=q('#story header'),intro=q('#intro'),motion=matchMedia('(prefers-reduced-motion: reduce)');
const ending=q('#ending'),button=q('.research-start'),story=q('#story'),nav=q('.research-chapter-nav');
let enabled=false,span=1;
function ease(v){v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)}
function scene(el,alpha){
 el.style.opacity=alpha;
 el.style.visibility=alpha===0?'hidden':'visible';
 el.inert=alpha<0.25;
}
let frame=0,last=0,position=0,target=0;
function drawHands(reach){
 const d=39*(1-reach);
 q('#human').setAttribute('transform','translate('+(-d)+' 0)');
 q('#robot').setAttribute('transform','translate('+d+' 0)');
 q('#spark').style.opacity=ease((reach-.84)/.16);
}
function tick(now){
 const dt=last?Math.min(64,now-last):16;
 last=now;
 position+=(target-position)*(1-Math.exp(-dt/145));
 if(Math.abs(target-position)<.0005){position=target;last=0;frame=0}
 else frame=requestAnimationFrame(tick);
 drawHands(position);
}
function paint(){
 if(story.hidden)return;
 const t=enabled?scrollY/span:0;
 const h=innerHeight;
 const top=intro.getBoundingClientRect().top;
 const end=ending.getBoundingClientRect().top;
 const plain=motion.matches;
 if(enabled){
  scene(hero,1-ease(t/.18));
  scene(intro,ease((t-.155)/.155)*(1-ease((t-.625)/.14)));
  scene(ending,ease((t-.755)/.135));
  scene(button,ease((t-.875)/.08));
 }else{
  scene(hero,plain?1:1-ease((h*.67-top)/(.62*h)));
  scene(intro,plain?1:ease((h-top)/(.38*h))*(1-ease((.56*h-end)/(.52*h))));
  scene(ending,plain?1:ease((h-end)/(.55*h)));
  scene(button,1)
 }
 target=plain?1:enabled?ease((t-.175)/.38):ease((h-q('#intro svg').getBoundingClientRect().top)/(.80*h));
 if(plain||intro.style.visibility==='hidden'){
  if(frame)cancelAnimationFrame(frame);
  frame=last=0;position=target;drawHands(position);
 }else if(!frame)frame=requestAnimationFrame(tick);
}
function layout(){
 if(story.hidden)return;
 const n=getComputedStyle(nav).position==='sticky'?nav.offsetHeight:0;
 root.style.setProperty('--nav',n+'px');
 root.style.setProperty('--top',n+'px');
 enabled=!motion.matches&&innerWidth>840;
 root.classList.toggle('perception-scroll',enabled);
 if(enabled&&stage.offsetHeight+n>innerHeight+1){
  enabled=false;root.classList.remove('perception-scroll')
 }
 span=Math.max(1,story.offsetHeight-stage.offsetHeight);
 paint()
}
q('.pp-cue').onclick=e=>{
 e.preventDefault();
 if(enabled)scrollTo({top:span*.40,behavior:'smooth'});
 else intro.scrollIntoView({behavior:motion.matches?'auto':'smooth'})
};
addEventListener('scroll',paint,{passive:true});
addEventListener('resize',layout);addEventListener('load',layout);
addEventListener('pageshow',layout);window.addEventListener('perception-layout',layout);
motion.onchange=layout;layout();
(()=>{
const lines=[...document.querySelectorAll('.pp-line')],track=q('#track'),pin=q('#pin'),art=q('#pp-future');
const attr=(id,k,v)=>q('#'+id).setAttribute(k,v);
const move=(id,x,y)=>attr(id,'transform','translate('+x+' '+y+')');
const alpha=(id,v)=>attr(id,'opacity',v);
const range=(t,start,end)=>ease((t-start)/(end-start));
function render(t){
 const endFade=range(t,.925,1);
 q('#after35').style.opacity=endFade;
 art.style.opacity=1-.86*endFade;
 const open=range(t,.26,.38),reach=range(t,.04,.235),click=range(t,.225,.26)-range(t,.26,.31);
 move('drone',t*200,-t*38);
 attr('head','transform','rotate('+(open*5-range(t,.66,.9)*9)+' 264 298)');
 move('hand',reach*7,click*5);
 move('pointer',470-200*reach,255-171*reach+click*4);
 alpha('pointer',1-open);alpha('selection',reach);alpha('jobs',1-open);
 alpha('listing',open);move('listing',0,14*(1-open));
 for(let i=0;i<3;i++){
  const a=range(t,.46+i*.105,.60+i*.105);
  alpha('t'+(i+1),1-a);move('t'+(i+1),a*48,-a*8)
 }
 const shift=range(t,.77,.91);
 move('remain',0,-138*shift);
 q('#label').textContent=t<.51?'YOUR PREVIOUS TASKS':'RESPONSIBILITIES · 2035';
 alpha('label',Math.min(1,Math.abs(t-.51)*22));
 if(innerWidth<=650){
  const pan=range(t,.08,.33);
  art.setAttribute('viewBox',Math.round(422*pan)+' 0 640 560')
 }else art.setAttribute('viewBox','0 0 1060 560');
}
const replay=q('#again');
let played=false,frameId=0,elapsed=0,previous=null,visible=false;
const duration=7600;
function pause(){
 cancelAnimationFrame(frameId);frameId=0;previous=null;
}
function tick(now){
 frameId=0;
 if(previous!==null)elapsed+=Math.min(100,now-previous);
 previous=now;
 render(Math.min(1,elapsed/duration));
 if(elapsed<duration)frameId=requestAnimationFrame(tick);
}
function play(){
 if(!frameId && elapsed<duration){
  played=true;previous=null;frameId=requestAnimationFrame(tick)
 }
}
replay.onclick=()=>{pause();elapsed=0;render(0);play()};
render(0);
const passages=[...document.querySelectorAll('.pp-passage')];
function update(){
 if(story.hidden){pause();return}
 const top=parseFloat(getComputedStyle(root).getPropertyValue('--nav'))||0;
 const h=innerHeight-top;
 const swap=q('#switcher'),progress=(top-swap.getBoundingClientRect().top)/innerHeight;
 if(progress>.115)swap.classList.add('next');
 else if(progress<.065)swap.classList.remove('next');
 for(const el of passages){
  const box=el.getBoundingClientRect();
  el.style.opacity=motion.matches?1:range(box.bottom-top,0,box.height+Math.min(70,h*.09))*range(innerHeight-box.top,0,Math.min(100,h*.14))
 }
 for(const el of lines){
  const r=el.getBoundingClientRect(),y=(r.top+r.height/2-top)/h;
  const edge=Math.min(.32,r.height/h*.5);
  const a=range(y,-.04-edge,.28-edge*.4)*(1-range(y,.56+edge*.65,1.04+edge));
  el.style.opacity=motion.matches||el.matches(':focus-within')?1:a;
 }
 const p=pin.getBoundingClientRect(),r=art.getBoundingClientRect();
 const fraction=Math.max(0,Math.min(innerHeight,r.bottom)-Math.max(top,r.top))/Math.max(1,Math.min(h,r.height));
 pin.style.opacity=motion.matches||pin.matches(':focus-within')?1:range((innerHeight-p.top)/h,0,.54)*range((p.bottom-top)/h,0,.47);
 visible=fraction>=.6&&!document.hidden;
 if(motion.matches&&!played){render(1);return}
 if(fraction<.15||document.hidden)pause();
 else if(visible)play();
}
document.addEventListener('visibilitychange',update);
for(const ev of ['scroll','resize','pageshow','focusin','focusout'])addEventListener(ev,update,{passive:true});
motion.addEventListener('change',()=>{pause();elapsed=0;played=false;render(0);update()});update()
})();

})();

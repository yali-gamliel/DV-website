(function(){
"use strict";
const D=JSON.parse(document.getElementById("data").textContent);
const $=id=>document.getElementById("ba-"+id);
const N=(tag,cls,txt)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(txt!==undefined)a.textContent=txt;return a;};
const S=(tag,attrs,txt)=>{const e=document.createElementNS("http://www.w3.org/2000/svg",tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(txt!==undefined)e.textContent=txt;return e;};
const pct=x=>x==null?"—":(x>0?"+":"")+x.toFixed(2)+"%";
const pp=x=>x==null?"—":(x>0?"+":"")+x.toFixed(2)+" pp";
const valid=x=>typeof x==="number"&&Number.isFinite(x)&&x>0;
const flatten=ns=>ns.flatMap(n=>[n,...flatten(n.children||[])]);
const EU="European Union - 27 countries (from 2020)";
const isUS=()=>$("country").value==="United States";
const nodes=()=>isUS()?D.usTree:D.euTree;
let selected=new Set(),focus=null;
function period(seq,a,b){
 const vals=seq.slice(a,b+1).map(x=>x?.[0]);
 if(vals.length!==b-a+1||!vals.every(valid))return null;
 const n=vals.length, logs=vals.map(Math.log), xm=(n-1)/2, ym=logs.reduce((s,v)=>s+v,0)/n;
 const slope=logs.reduce((s,y,i)=>s+(i-xm)*(y-ym),0)/logs.reduce((s,y,i)=>s+(i-xm)**2,0);
 const ss=logs.reduce((s,y)=>s+(y-ym)**2,0), err=logs.reduce((s,y,i)=>s+(y-ym-slope*(i-xm))**2,0);
 const yoy=vals.slice(1).map((v,i)=>100*(v/vals[i]-1));
 return {cagr:100*Math.expm1((logs[n-1]-logs[0])/(n-1)),fit:100*Math.expm1(slope),r2:ss>1e-14?Math.max(0,1-err/ss):null,yoy,pos:yoy.filter(x=>x>0).length,neg:yoy.filter(x=>x<0).length,min:Math.min(...yoy),max:Math.max(...yoy)};
}
function stats(n){const seq=D.series[$("country").value]?.[n.code]||[];const caution=seq.some(x=>x?.[1]||["same_code_changed_scope","same_code_unverified_scope"].includes(x?.[2]?.comparisonStatus));return {...n,seq,pre:period(seq,0,6),post:period(seq,6,9),caution};}
function metric(r,k){return r.pre&&r.post?[r.pre[k],r.post[k]]:null;}
function initCountry(){let cs=Object.keys(D.series);cs.sort((a,b)=>a===EU?-1:b===EU?1:a.localeCompare(b));for(const c of cs){let o=N("option",null,c);o.value=c;$("country").append(o);}$("country").value=cs.includes(EU)?EU:cs[0];}
function reset(){selected=new Set(isUS()?nodes().map(n=>n.code):flatten(nodes()).map(n=>n.code));focus=isUS()?nodes()[0]?.code:"25";buildTree();render();}
function buildTree(){
 $("tree").replaceChildren();
 function rec(ns,root,depth){for(const n of ns){const row=N("div","node"),ch=N("div","children");if(n.children?.length){const t=N("button","toggle",depth===0&&!isUS()?"▾":"▸");t.type="button";ch.hidden=!(depth===0&&!isUS());t.setAttribute("aria-expanded",String(!ch.hidden));t.onclick=()=>{ch.hidden=!ch.hidden;t.textContent=ch.hidden?"▸":"▾";t.setAttribute("aria-expanded",String(!ch.hidden));};row.append(t);}else row.append(N("span","spacer"));const input=N("input");input.type="checkbox";input.checked=selected.has(n.code);input.id="ba-occ-"+n.code;input.onchange=()=>{if(input.checked)selected.add(n.code);else selected.delete(n.code);render();};const label=N("label",null,n.name);label.htmlFor=input.id;row.append(input,label);root.append(row);if(n.children?.length){root.append(ch);rec(n.children,ch,depth+1);}}}
 rec(nodes(),$("tree"),0);
}
function render(){
 const k=$("method").value,rows=flatten(nodes()).filter(n=>selected.has(n.code)).map(stats);
 $("method-note").textContent=k==="cagr"?"Uses start and end values, adjusted for period length.":"Fits all annual log employment values; converts slope to annual percentage.";
 $("count").textContent=selected.size+" selected";
 $("title").textContent="Annualised growth — "+$("country").value;
 $("source").textContent=isUS()?"Source: BLS OEWS annual employment, harmonised SOC series.":"Source: Eurostat Labour Force Survey, ISCO-08 two-digit occupation.";
 const complete=rows.filter(r=>metric(r,k)), missing=rows.length-complete.length;
 complete.sort((a,b)=>{const A=metric(a,k),B=metric(b,k);return (B[1]-B[0])-(A[1]-A[0]);});
 const max=Math.max(1,...complete.flatMap(r=>metric(r,k).map(Math.abs)));
 const root=$("overview");root.replaceChildren();
 const header=N("div","ba-head");header.append(N("span",null,"Occupation"),N("span",null,"−"+max.toFixed(1)+"%     ·     0     ·     +"+max.toFixed(1)+"%"),N("span",null,"Rate change"));root.append(header);
 if(!rows.length){root.append(N("div","ba-empty","Select at least one occupation."));}
 for(const r of [...complete,...rows.filter(r=>!metric(r,k))]){
  const m=metric(r,k),button=N("button","ba-row"+(focus===r.code?" active":""));button.type="button";button.dataset.code=r.code;button.setAttribute("aria-pressed",String(focus===r.code));
  const name=N("span","ba-name",r.name);if(r.caution)name.append(N("span","ba-flag"," ●"));
  const track=N("div","ba-track"),zero=N("span","ba-zero");zero.style.left="50%";track.append(zero);
  const values=N("span","ba-values");
  if(m){for(let i=0;i<2;i++){const bar=N("span","ba-bar "+(i?"ba-after":"ba-before"));bar.style.left=(50+Math.min(0,m[i])/max*50)+"%";bar.style.width=Math.abs(m[i])/max*50+"%";bar.title=(i?"2022–2025: ":"2016–2022: ")+pct(m[i]);track.append(bar);}
   values.append(N("b",null,pp(m[1]-m[0])),N("br"),N("span",null,pct(m[0])+" / "+pct(m[1])));
  }else{values.textContent="Insufficient data";}
  button.append(name,track,values);button.onclick=()=>{focus=r.code;root.querySelectorAll(".ba-row").forEach(el=>{el.classList.toggle("active",el.dataset.code===focus);el.setAttribute("aria-pressed",String(el.dataset.code===focus));});detail(r);};root.append(button);
 }
 const mixed=p=>p&&p.pos>0&&p.neg>0;
 $("summary").textContent=complete.length+" complete series · "+complete.filter(r=>mixed(r.pre)).length+" with both rising and falling years before 2022 · "+complete.filter(r=>mixed(r.post)).length+" after 2022 · "+complete.filter(r=>r.caution).length+" with source cautions"+(missing?" · "+missing+" incomplete":"")+". Categories are separate series; parent and child occupations are not summed.";
 const r=rows.find(r=>r.code===focus)||complete[0]||rows[0];focus=r?.code||null;root.querySelectorAll(".ba-row").forEach(el=>{el.classList.toggle("active",el.dataset.code===focus);el.setAttribute("aria-pressed",String(el.dataset.code===focus));});detail(r);
}
function detail(r){
 const root=$("detail");root.replaceChildren();$("detail-title").textContent=r?"Occupation detail — "+r.name:"Occupation detail";
 if(!r){root.append(N("p","ba-empty","Select an occupation above."));return;}
 const vals=Array.from({length:10},(_,i)=>r.seq[i]?.[0]??null);
 const flags=Array.from({length:10},(_,i)=>{const o=r.seq[i],meta=o?.[2];return o?.[1]||(["same_code_changed_scope","same_code_unverified_scope"].includes(meta?.comparisonStatus)?meta.comparisonStatus:null);});
 let base=valid(vals[0])?vals[0]:null;const display=vals.map(v=>valid(v)?(base?v/base*100:v):null);
 const yoy=Array.from({length:9},(_,i)=>valid(vals[i])&&valid(vals[i+1])?100*(vals[i+1]/vals[i]-1):null);
 const grid=N("div","ba-detail-grid");
 function chart(kind){
 const isLine=kind==="line",a=isLine?display:yoy,offset=isLine?0:1,box=N("div");box.append(N("p","ba-subtitle",isLine?(base?"Employment index (2016 = 100)":"Employment (thousands; 2016 missing)"):"Year-on-year employment change (%)"));
 const svg=S("svg",{viewBox:"0 0 430 218",role:"img","aria-label":isLine?"Observed annual employment":"Annual percentage changes"});
 const x=i=>48+i*39.5,top=16,bottom=178;
 let finite=a.filter(v=>v!==null);
 if(!finite.length){box.append(N("div","ba-empty","No valid observations."));return box;}
 let min=Math.min(...finite,...(isLine?[]:[0])),max=Math.max(...finite,...(isLine?[]:[0]));let span=max-min||Math.max(1,Math.abs(max)*.05);min-=span*.09;max+=span*.09;
 const y=v=>bottom-(v-min)/(max-min)*(bottom-top);
 svg.append(S("rect",{x:x(6),y:top,width:x(9)+14-x(6),height:bottom-top,fill:"#f8f2ed"}));
 for(let j=0;j<=4;j++){let v=min+(max-min)*j/4;svg.append(S("line",{x1:42,y1:y(v),x2:410,y2:y(v),stroke:"#e5e9ec"}),S("text",{x:39,y:y(v)+4,"text-anchor":"end","font-size":10,fill:"#5b6876"},v.toFixed(isLine?0:1)));}
 svg.append(S("line",{x1:x(6),x2:x(6),y1:top,y2:bottom,stroke:"#a87965","stroke-dasharray":"4 3"}));
 if(!isLine)svg.append(S("line",{x1:42,x2:410,y1:y(0),y2:y(0),stroke:"#778898"}));
 for(let i=0;i<10;i++)svg.append(S("text",{x:x(i),y:195,"text-anchor":"middle","font-size":10,fill:"#586879"},i+2016));
 for(let i=0;i<a.length;i++){let v=a[i],j=i+offset;if(v===null)continue;let flagged=flags[j]||(!isLine&&flags[j-1]);if(isLine){
  if(i>0&&a[i-1]!==null)svg.append(S("line",{x1:x(j-1),y1:y(a[i-1]),x2:x(j),y2:y(v),stroke:j<=6?"#789aba":"#bc8b76","stroke-width":2.5,"stroke-dasharray":flags[j]||flags[j-1]?"4 3":"none"}));
  const p=S("circle",{cx:x(j),cy:y(v),r:flagged?4.6:3.3,fill:flagged?"#d5a04d":j<=6?"#789aba":"#bc8b76",stroke:"#fff","stroke-width":1,tabindex:0});p.append(S("title",{},(2016+j)+": "+vals[j].toLocaleString("en-US")+" thousand"+(flags[j]?" · "+flags[j]:"")));svg.append(p);
 }else{const end=y(v),zero=y(0),p=S("rect",{x:x(j)-10,y:Math.min(end,zero),width:20,height:Math.max(1,Math.abs(end-zero)),fill:j<=6?"#789aba":"#bc8b76",stroke:flagged?"#b47f29":"none","stroke-width":2,tabindex:0});p.append(S("title",{},(2016+j)+": "+pct(v)+(flagged?" · Source caution in adjacent years":"")));svg.append(p);}}
 svg.append(S("text",{x:x(6)+4,y:12,"font-size":10,fill:"#92674f"},"2022"));box.append(svg);return box;
 }
 grid.append(chart("line"),chart("yoy"));root.append(grid);
 const tbl=N("table","ba-stat-table");const head=N("tr");["Measure","2016–2022","2022–2025"].forEach(x=>head.append(N("th",null,x)));tbl.append(head);
 for(const [name,fn] of [["CAGR",p=>pct(p.cagr)],["Log-linear fitted annual rate",p=>pct(p.fit)],["Log-linear fit (R²)",p=>p.r2===null?"—":p.r2.toFixed(2)],["Years with increases / all intervals",p=>p.pos+"/"+p.yoy.length],["Annual change range",p=>pct(p.min)+" to "+pct(p.max)]]){
 const row=N("tr");row.append(N("td",null,name),N("td",null,r.pre?fn(r.pre):"—"),N("td",null,r.post?fn(r.post):"—"));tbl.append(row);}
 root.append(tbl,N("p","ba-note-line","R² describes how closely the logged levels follow a straight line. With only four annual observations after 2022, even a high R² does not establish a stable trend."));
 if(flags.some(Boolean)){const message=flags.flatMap((f,i)=>f?[(2016+i)+": "+f]:[]).join(" · ");root.append(N("p","ba-caution","Source cautions: "+message+". Eurostat: b = break in series, d = definition differs, u = low reliability (combined flags may apply)."));}
}
initCountry();$("country").onchange=reset;$("method").onchange=render;$("all").onclick=()=>{selected=new Set(flatten(nodes()).map(n=>n.code));buildTree();render();};$("none").onclick=()=>{selected.clear();buildTree();render();};reset();
})();

const fs=require('fs'),vm=require('vm'),assert=require('assert');
const html=fs.readFileSync(__dirname+'/employment_before_after_2022_preview.html','utf8');
const data=html.match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/)[1];
const ids={};
class E{
 constructor(tag){this.tagName=tag;this.children=[];this.dataset={};this.style={};this.textContent='';this.className='';this.value='';this.classList={toggle:(c,v)=>{this.className=this.className.replace(/\bactive\b/g,'').trim()+(v?' '+c:'');}}}
 append(...x){this.children.push(...x);}
 replaceChildren(...x){this.children=x;}
 setAttribute(k,v){this[k]=v;}
 querySelectorAll(q){let a=[];for(const c of this.children){if(c instanceof E){if(q==='.ba-row'&&c.className.includes('ba-row'))a.push(c);a.push(...c.querySelectorAll(q));}}return a;}
}
const document={getElementById(id){if(!ids[id])ids[id]=new E('div');return ids[id]},createElement(t){return new E(t)},createElementNS(ns,t){return new E(t)}};
document.getElementById('data').textContent=data;
document.getElementById('ba-method').value='cagr';
const src=fs.readFileSync(__dirname+'/before_after.js','utf8').replace('initCountry();$("country")','globalThis.testPeriod=period;initCountry();$("country")');
let context={document,console};vm.createContext(context);vm.runInContext(src,context);
const el=i=>document.getElementById('ba-'+i);
assert.match(el('summary').textContent,/21 complete series · 13 with both rising and falling years before 2022 · 6 after 2022/);
assert.match(el('detail-title').textContent,/Information and communications technology/);
const p=context.testPeriod([[100],[110],[121]],0,2);assert(Math.abs(p.cagr-10)<1e-10);assert(Math.abs(p.fit-10)<1e-10);assert.equal(p.pos,2);assert.equal(context.testPeriod([[100],[null],[121]],0,2),null);
el('country').value='Italy';el('country').onchange();assert.match(el('summary').textContent,/21 complete series · 20 with both rising and falling years before 2022 · 11 after 2022/);
el('method').value='fit';el('method').onchange();assert.match(el('method-note').textContent,/Fits all annual/);
el('overview').querySelectorAll('.ba-row')[0].onclick();assert(el('detail-title').textContent.startsWith('Occupation detail — '));
el('none').onclick();assert.match(el('summary').textContent,/0 complete series/);el('all').onclick();assert.match(el('summary').textContent,/21 complete series/);
el('country').value='United States';el('country').onchange();assert.match(el('source').textContent,/BLS OEWS/);
console.log('PASS: metric calculations, default data audit, country and method controls, click details, clear/select all, US switch.');

export default function init(root, futureData) {

(()=>{const chart=root.querySelector('.waffle'),shares=[...chart.querySelectorAll('.share')],reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;if(reduced)return;
let triggered=false;const reveal=()=>{if(triggered)return;triggered=true;shares.forEach(el=>{el.textContent='0.0%'});chart.classList.add('revealed');let start=performance.now();const tick=now=>{const p=Math.min(1,(now-start)/1480),e=1-Math.pow(1-p,3);shares.forEach(el=>{el.textContent=(Number(el.dataset.target)*e).toFixed(1)+'%'});if(p<1)requestAnimationFrame(tick)};requestAnimationFrame(tick)};
if('IntersectionObserver'in window){root.classList.add('motion-ready');const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){reveal();observer.disconnect()}},{threshold:.15});observer.observe(chart.querySelector('.chart-body'));chart.addEventListener('focusin',()=>{reveal();observer.disconnect()},{once:true});}else reveal();
})();

}

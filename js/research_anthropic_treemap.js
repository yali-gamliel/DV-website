// Compact labels for tiles. The table and accessible names use full labels.
const labels = new Map([
    ["4.A.4.b.6", "Consultation"],
    ["4.A.1.a.1", "Getting information"],
    ["4.A.3.b.1", "Computer work"],
    ["4.A.3.b.6", "Documentation"],
    ["4.A.2.b.2", "Creative thinking"],
    ["4.A.2.a.4", "Data analysis"],
    ["4.A.2.b.1", "Decision making"],
    ["4.A.4.a.1", "Interpretation"],
    ["4.A.4.a.8", "Public contact"],
    ["4.A.4.b.3", "Teaching"],
    ["4.A.4.a.3", "External contact"],
    ["4.A.2.a.2", "Processing"],
    ["4.A.4.c.1", "Administration"],
    ["4.A.2.a.1", "Quality checks"],
    ["4.A.1.b.3", "Estimation"],
    ["4.A.2.b.6", "Planning"],
    ["4.A.1.a.2", "Monitoring"],
    ["4.A.2.a.3", "Compliance"],
    ["4.A.4.a.2", "Internal contact"],
    ["4.A.2.b.4", "Strategy"],
    ["4.A.2.b.5", "Scheduling"],
    ["4.A.4.b.5", "Coaching"],
    ["4.A.4.a.5", "Care"],
    ["4.A.1.b.2", "Inspection"],
    ["4.A.4.a.6", "Selling"],
    ["4.A.1.b.1", "Identification"],
    ["4.A.3.a.2", "Moving objects"],
    ["4.A.4.b.4", "Supervision"],
    ["4.A.4.c.2", "Staffing"],
    ["4.A.2.b.3", "Updating skills"],
    ["4.A.4.a.7", "Negotiation"],
    ["4.A.3.b.4", "Repairs"],
    ["4.A.4.c.3", "Resources"],
    ["4.A.4.a.4", "Relationships"],
    ["4.A.3.a.1", "Physical work"],
]);

export function renderTreemap(root, families) {
    // Keep layout indices stable while ranking each view independently.
    const data = families.map(({id, name, shares}) => ({
        name,
        label: labels.get(id) || name,
        s: [shares.automation, shares.usage, shares.augmentation]
    }));
    const $=id=>root.querySelector('#aei-' + id), modes=['Automation','All usage','Augmentation'],colors=['#864624','#203d39','#356b60'];
    const fmt=x=>x.toFixed(2)+'%',sum=(arr,m)=>arr.reduce((s,i)=>s+data[i].s[m],0);
    const indices=data.map((_,i)=>i),shown=indices.filter(i=>data[i].s[1]>0);
    // Keep the same neighbors and split directions across modes. Shared edges
    // then move together, without gaps or overlaps during interpolation.
    function layout(ids,m,x,y,w,h,boxes,baseW=w,baseH=h){
        if(ids.length===1){boxes[ids[0]]={x,y,w,h};return}
        const total = sum(ids, 0);
        let k = 1, weight = data[ids[0]].s[0];
        while (k < ids.length - 1 &&
               Math.abs(weight + data[ids[k]].s[0] - total/2) < Math.abs(weight - total/2)) {
            weight += data[ids[k++]].s[0];
        }
        const first = ids.slice(0,k), second = ids.slice(k);
        const t = sum(first,m) / sum(ids,m), base = weight / total;
        if (baseW >= baseH) {
            layout(first,m,x,y,w*t,h,boxes,baseW*base,baseH);
            layout(second,m,x+w*t,y,w*(1-t),h,boxes,baseW*(1-base),baseH);
        } else {
            layout(first,m,x,y,w,h*t,boxes,baseW,baseH*base);
            layout(second,m,x,y+h*t,w,h*(1-t),boxes,baseW,baseH*(1-base));
        }
    }
    let mode=0,selected=0;
    const nav=[...root.querySelectorAll('nav button')],tiles=[];
    function select(i){
        selected=i;
        tiles.forEach((b,j)=>{b.classList.toggle('pick',i===j);b.setAttribute('aria-pressed',String(i===j))});
        const d = data[i];
        const title = document.createElement('b');
        title.textContent = d.name;
        $('readout').replaceChildren(title, modes.map((n,j) => n + ' ' + fmt(d.s[j])).join(' / '));
    }
    shown.forEach(i=>{
        const b=document.createElement('button');b.className='tile';
        b.onclick=()=>select(i);b.onfocus=()=>select(i);tiles[i]=b;$('map').append(b)
    });
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    function draw(animate = false){
        const map=$('map'),W=map.clientWidth,H=map.clientHeight,boxes=[];
        if (!W || !H) return;
        layout(shown,mode,0,0,W,H,boxes);
        const moving = animate === true && !reduced.matches && tiles[0]?.animate;
        const before = moving && tiles.map(tile => {
            const {left, top, width, height, backgroundColor} = getComputedStyle(tile);
            return {left, top, width, height, backgroundColor};
        });
        root.style.setProperty('--ink', colors[mode]);
        boxes.forEach(({x,y,w,h},i)=>{
        const b=tiles[i],d=data[i],value=fmt(d.s[mode]);
        b.getAnimations?.().forEach(animation => animation.cancel());
        b.classList.toggle('major', leaders.includes(i));
        Object.assign(b.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px',fontSize:(w>205&&h>110?21:w>145?17:14)+'px'});
        b.title=(b.classList.contains('major') ? 'Top 3 · ' : '')+d.name+' — '+modes[mode]+' '+value;b.setAttribute('aria-label',b.title);
        b.innerHTML=(w>112&&h>87||w>155&&h>66?'<span>'+d.label+'</span>':'')+(w>76&&h>36?'<b>'+value+'</b>':'');
        if (moving) {
            b.animate([before[i], {}], {duration: 550, easing: 'ease-in-out'});
            for (const label of b.children) {
                label.animate([{opacity: 0}, {opacity: 0, offset: 0.55}, {opacity: 1}], {duration: 550});
            }
        }
        });
    }
    let leaders = [];
    function change(m) {
        const animate = m !== mode;
        mode = m;
        nav.forEach((b, j) => b.setAttribute('aria-pressed', String(m === j)));
        const ranked = [...indices].sort((a, b) => data[b].s[m] - data[a].s[m]);
        leaders = ranked.slice(0, 3);
        const names = leaders.map(i => data[i].label.toLowerCase());
        const metric = ['estimated automation', 'normalized usage', 'estimated augmentation'][m];
        $('total').textContent = fmt(sum(leaders, m));
        $('caption').textContent = 'of ' + metric + ' across the 35 families comes from ' +
            names[0] + ', ' + names[1] + ' and ' + names[2] + ' combined.';

        const list = $('list');
        list.replaceChildren();
        const headers = list.closest('table').querySelectorAll('th');
        headers.forEach((header, index) => {
            if (index === m + 1) header.setAttribute('aria-sort', 'descending');
            else header.removeAttribute('aria-sort');
        });
        for (const i of ranked) {
            const row = list.insertRow();
            const button = document.createElement('button');
            button.textContent = data[i].name;
            button.onclick = () => {
                select(i);
                (tiles[i] || $('readout')).scrollIntoView({block: 'center'});
            };
            row.insertCell().append(button);
            data[i].s.forEach((share, j) => {
                const cell = row.insertCell();
                cell.textContent = fmt(share);
                cell.classList.toggle('active', j === m);
            });
        }
        draw(animate);
        select(selected);
    }
    nav.forEach((b,i)=>b.onclick=()=>change(i));
    $('takeaway').textContent='People ask Claude for advice so often that consultation accounts for a larger estimated share of automation than computer work, even though a smaller share of those requests is automated.';
    change(0);
    reduced.addEventListener('change', () => draw());
    if ('ResizeObserver' in window) {
        new ResizeObserver(draw).observe($('map'));
    } else {
        window.addEventListener('resize', draw);
    }
}

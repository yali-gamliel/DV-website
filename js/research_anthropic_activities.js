// Short names stay linked to O*NET IDs when the hierarchy is reordered.
const aliases = new Map([
    ["4.A.4.b.6", "Consultation"],
    ["4.A.1.a.1", "Getting information"],
    ["4.A.2.b.2", "Creative thinking"],
    ["4.A.3.b.6", "Documentation"],
    ["4.A.3.b.1", "Computer work"],
    ["4.A.2.b.1", "Decision making"],
    ["4.A.2.a.4", "Data analysis"],
    ["4.A.4.a.1", "Interpretation"],
    ["4.A.4.b.3", "Training and teaching"],
    ["4.A.4.a.8", "Working with the public"],
    ["4.A.4.a.3", "External communication"],
    ["4.A.4.c.1", "Administration"],
    ["4.A.2.a.2", "Processing information"],
    ["4.A.2.a.1", "Assessing quality"],
    ["4.A.1.b.3", "Estimation"],
    ["4.A.2.a.3", "Compliance checks"],
    ["4.A.2.b.6", "Planning work"],
    ["4.A.4.a.2", "Internal communication"],
    ["4.A.2.b.4", "Strategy"],
    ["4.A.4.b.5", "Coaching"],
    ["4.A.1.a.2", "Monitoring processes"],
    ["4.A.4.a.5", "Caring for others"],
    ["4.A.2.b.5", "Scheduling"],
    ["4.A.1.b.2", "Inspection"],
    ["4.A.4.a.6", "Selling and influencing"],
    ["4.A.2.b.3", "Updating knowledge"],
    ["4.A.1.b.1", "Identifying objects and events"],
    ["4.A.4.c.2", "Staffing"],
    ["4.A.4.b.4", "Supervision"],
    ["4.A.3.a.2", "Moving objects"],
    ["4.A.4.a.7", "Conflict resolution"],
    ["4.A.4.a.4", "Building relationships"],
    ["4.A.3.b.4", "Mechanical repairs"],
    ["4.A.4.c.3", "Managing resources"],
    ["4.A.3.a.1", "Physical activities"],
]);

export function renderActivities(root, data, overall, patterns) {
    root.querySelector('.reference b').textContent = overall.toFixed(2) + '%';
    function gap(value){
        if(value==null)return 'Automation comparison unavailable';
        const delta=Math.round(value*100)-Math.round(overall*100);
        return 'Automation vs. overall: '+(delta>0?'+':'')+(delta/100).toFixed(2)+' pp';
    }

    const names = {
        directive: 'Directive', feedback_loop: 'Feedback Loop',
        task_iteration: 'Task Iteration', learning: 'Learning', validation: 'Validation'
    };
    const keys = Object.keys(names);
    const $ = id => root.querySelector('#aei-' + id);
    const fmt = x => x == null ? 'N/A' : x.toFixed(2) + '%';
    const value = (row, key) => keys.includes(key) ? patterns[row.id]?.[key] : row[key];
    const by = key => (a, b) => (value(b, key) ?? -1) - (value(a, key) ?? -1);
    const topNine = [...data].sort(by('prevalence')).slice(0, 9);
    const path = [];
    let all = false;
    let detailed = false;
    const sort = $('sort');
    const modes = [...$('breakdown').querySelectorAll('button')];
    const options = document.createElement('optgroup');
    options.label = 'Interaction patterns';
    for (const key of keys) options.append(new Option(names[key], key));

    function visible(path, all, key) {
        const source = path.length ? path.at(-1).children : all ? data : topNine;
        return [...source].sort(by(key));
    }

    function describe(row) {
        const split = patterns[row.id];
        const list = fields => fields.map(k => names[k] + ' ' + fmt(split[k])).join(' · ');
        const lines = [row.name + ' · Usage ' + fmt(row.prevalence)];
        lines.push('Automation ' + fmt(row.automation));
        if (detailed && split) lines.push(list(keys.slice(0, 2)));
        lines.push('Augmentation ' + fmt(row.augmentation));
        if (detailed && split) lines.push(list(keys.slice(2)));
        lines.push(gap(row.automation));
        return lines.join(detailed ? '\n' : ' · ');
    }

    // Measure the unshifted center so repeated resizes never accumulate offsets.
    function placeLabels() {
        const updates = [];
        for (const bar of $('rows').querySelectorAll('.bar')) {
            const rect = bar.getBoundingClientRect();
            const line = rect.left + rect.width * overall / 100 + 1;
            for (const label of bar.querySelectorAll('b')) {
                const half = label.getBoundingClientRect().width / 2;
                if (!half) continue;
                const {left, right} = label.parentElement.getBoundingClientRect();
                const center = (left + right) / 2;
                const gap = half + 6;
                let offset = 0;
                if (Math.abs(center - line) < gap) {
                    const target = center < line ? line - gap : line + gap;
                    offset = target < left + half + 3 || target > right - half - 3
                        ? null : target - center;
                }
                updates.push({label, offset});
            }
        }
        for (const {label, offset} of updates) {
            label.style.visibility = offset === null ? 'hidden' : '';
            label.style.transform = offset ? 'translateX(' + offset + 'px)' : '';
        }
    }
    if ('ResizeObserver' in window) {
        new ResizeObserver(placeLabels).observe($('rows'));
    } else {
        window.addEventListener('resize', placeLabels);
    }

    function render(focus) {
        const items = visible(path, all, sort.value);
        const depth = path.length;
        $('back').hidden = !depth;
        $('all').hidden = !!depth;
        $('all').textContent = all ? 'Show top 9' : 'Show all 35';
        $('level').textContent = ['Activity family · GWA', 'Intermediate activity · IWA', 'Detailed activity · DWA'][depth];
        $('crumb').textContent = ['All activity families', ...path.map(x => aliases.get(x.id) || x.name)].join(' / ');
        $('status').textContent = depth ? items.length + ' activities' :
            all ? 'All 35 activity families' : '9 most common families out of 35 · Sorting keeps this selection';
        const rows = $('rows');
        rows.replaceChildren();
        const reset = () => $('detail').textContent = 'Focus or point to a row to compare its automation rate with the overall rate.';
        reset();
        for (const row of items) {
            const expandable = row.children.length > 0;
            const el = document.createElement(expandable ? 'button' : 'div');
            el.className = 'grid';
            el.tabIndex = 0;
            const info = describe(row);
            el.setAttribute('aria-label', (expandable ? 'Explore ' : '') + info);
            function part(cls, text) {
                const span = document.createElement('span');
                span.className = cls;
                span.textContent = text;
                el.append(span);
                return span;
            }
            part('label', aliases.get(row.id) || row.name);
            if (row.automation == null || row.augmentation == null || (detailed && !patterns[row.id])) {
                part('missing', 'Split unavailable');
            } else {
                const bar = part('bar', '');
                const total = row.automation + row.augmentation;
                for (const key of detailed ? keys : ['automation', 'augmentation']) {
                    const share = value(row, key);
                    const segment = document.createElement('span');
                    segment.className = key;
                    segment.style.width = (100 * share / total) + '%';
                    if (share > 0) {
                        const label = document.createElement('b');
                        label.textContent = share.toFixed(1) + '%';
                        segment.append(label);
                    }
                    bar.append(segment);
                }
            }
            part('usage', fmt(row.prevalence));
            part('tip', info).setAttribute('aria-hidden', 'true');
            el.onkeydown = e => { if (e.key === 'Escape') el.classList.add('dismissed'); };
            el.onmouseenter = el.onfocus = () => {
                el.classList.remove('dismissed');
                $('detail').textContent = info;
            };
            el.onmouseleave = el.onblur = reset;
            el.onclick = () => {
                if (!expandable) {
                    $('detail').textContent = info;
                    return;
                }
                path.push(row);
                render();
                $('back').focus({preventScroll: true});
                $('chart').scrollIntoView();
            };
            rows.append(el);
            // Touch users can inspect a family without opening its children.
            if (expandable && detailed && patterns[row.id]) {
                const disclosure = document.createElement('details');
                disclosure.className = 'pattern-details';
                const summary = document.createElement('summary');
                summary.textContent = 'View pattern shares';
                summary.setAttribute('aria-label', 'View pattern shares for ' + row.name);
                const text = document.createElement('p');
                text.textContent = info;
                disclosure.append(summary, text);
                rows.append(disclosure);
            }
            if (row === focus) el.focus();
        }
        placeLabels();
    }

    modes.forEach((button, index) => {
        button.onclick = () => {
            if (detailed === (index === 1)) return;
            detailed = index === 1;
            modes.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
            $('pattern-key').hidden = !detailed;
            $('chart').querySelector('.legend').hidden = detailed;
            if (detailed) sort.append(options);
            else {
                if (keys.includes(sort.value)) sort.value = 'prevalence';
                options.remove();
            }
            render();
            boxplots();
        };
    });
    $('back').onclick = () => render(path.pop());
    sort.onchange = () => render();
    $('all').onclick = () => { all = !all; render(); };
    render();

    function distribution(family){
        const points=family.children.filter(x=>Number.isFinite(x.automation)).sort((a,b)=>a.automation-b.automation);
        const values=points.map(x=>x.automation);
        function quantile(p){
            const i=(values.length-1)*p, k=Math.floor(i);
            return values[k]+(i-k)*(values[Math.ceil(i)]-values[k]);
        }
        const q1=quantile(.25),mid=quantile(.5),q3=quantile(.75),limit=1.5*(q3-q1);
        const inner=values.filter(x=>x>=q1-limit&&x<=q3+limit);
        return {points,q1,mid,q3,lo:inner[0],hi:inner.at(-1)};
    }
    function boxplots(){
        const panel=$('boxrows');panel.replaceChildren();

        for(const family of visible([], false, keys.includes(sort.value) ? 'prevalence' : sort.value)){
            const {points,q1,mid,q3,lo,hi}=distribution(family);
            const row=document.createElement('div'),name=aliases.get(family.id);
            row.className='bxrow';
            row.innerHTML='<button class="bxname"><b>'+name+'</b><span>'+points.length+' activities &middot; Median '+mid.toFixed(1)+'%</span></button><div class="bxtrack"><i class="whisk" style="left:'+lo+'%;width:'+(hi-lo)+'%"></i><i class="quart" style="left:'+q1+'%;width:'+(q3-q1)+'%"></i><i class="mid" style="left:'+mid+'%"></i></div>';

            const track=row.lastElementChild,tip=document.createElement('span');
            tip.className='bxtip';tip.setAttribute('aria-hidden','true');row.append(tip);
            const summary=family.name+' | Q1 '+fmt(q1)+' | Median '+fmt(mid)+' | Q3 '+fmt(q3)+' | Whiskers '+fmt(lo)+' to '+fmt(hi)+' | IQR '+(q3-q1).toFixed(2)+' pp';
            function show(info){tip.textContent=info;row.classList.add('hasinfo')}
            function bind(button,info){
                button.setAttribute('aria-label',info);
                button.onfocus=button.onclick=()=>show(info);
                button.onblur=()=>row.classList.remove('hasinfo');
                button.onkeydown=e=>{if(e.key==='Escape')row.classList.remove('hasinfo')};
            }
            bind(row.firstElementChild,summary);
            row.onpointerover=e=>show(e.target.closest('.point')?.getAttribute('aria-label')||summary);
            row.onpointerleave=()=>row.classList.remove('hasinfo');
            for(const d of points.filter(d=>d.automation<lo||d.automation>hi)){
                const dot=document.createElement('button');dot.className='point';dot.style.left=d.automation+'%';
                bind(dot,d.name+' | Automation '+fmt(d.automation)+' | Usage '+fmt(d.prevalence)+(Number.isFinite(d.prevalence) && d.prevalence<.05?' (very low reported usage)':''));
                track.append(dot)
            }
            panel.append(row)
        }
    }
    boxplots();
    $('sort').addEventListener('change',boxplots);
}

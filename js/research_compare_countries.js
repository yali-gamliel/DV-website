/* Part 2 — Compare Countries. Eurostat EU-LFS, approved ISCO display groups only.
 * US SOC is intentionally not selectable in this cross-country view.
 * Relative change is an employment index with 2016 = 100, not an employment rate.
 */
(async function initializeResearchCompareCountries() {
  const panel = document.getElementById('research-compare-countries');
  if (!panel) return;
  const el = id => document.getElementById('research-country-' + id);
  const years = Array.from({length: 10}, (_, i) => 2016 + i);
  const allowed = new Set(['1','11','12','13','2','21','23','24','25','26','3','31','33','34','35','4','41','42','43','44','52']);
  const palette = ['#66a5a8','#687caf','#aa82a6','#c58d55','#6d9670','#c5757d','#6d909e','#9b8954','#7d75a6','#578b75','#a16b61','#4c7a9c'];
  const fmt = n => new Intl.NumberFormat('en-US', {maximumFractionDigits: 1}).format(n);
  const svg = (tag, attrs, content) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
    if (content !== undefined) node.textContent = content;
    return node;
  };
  let data;
  try {
    const response = await fetch('data/processed/research_occupations_data.json');
    if (!response.ok) throw new Error('HTTP ' + response.status);
    data = await response.json();
  } catch (error) {
    el('chart').textContent = 'Employment data could not be loaded. Please reload the page.';
    console.error('Compare countries:', error);
    return;
  }
  const names = new Map();
  function filterTree(nodes) {
    return nodes.flatMap(n => {
      const children = filterTree(n.children || []);
      return allowed.has(n.code) ? [{...n, children}] : children;
    });
  }
  const tree = filterTree(data.euTree);
  function indexTree(nodes) {
    nodes.forEach(n => { names.set(n.code, n.name); indexTree(n.children); });
  }
  indexTree(tree);
  let occupation = names.has('25') ? '25' : tree[0]?.code;
  function containsSelection(node) {
    return node.code === occupation || node.children.some(containsSelection);
  }
  function renderOccupationTree(nodes, container) {
    for (const n of nodes) {
      const row = document.createElement('div');
      row.className = 'node' + (n.code.length === 1 ? ' major' : '');
      const children = document.createElement('div');
      children.className = 'children';
      children.hidden = !n.children.some(containsSelection);
      if (n.children.length) {
        const toggle = document.createElement('button');
        toggle.className = 'toggle';
        toggle.type = 'button';
        toggle.textContent = children.hidden ? '▸' : '▾';
        toggle.setAttribute('aria-label', 'Expand or collapse ' + n.name);
        toggle.setAttribute('aria-expanded', String(!children.hidden));
        toggle.onclick = () => {
          children.hidden = !children.hidden;
          toggle.textContent = children.hidden ? '▸' : '▾';
          toggle.setAttribute('aria-expanded', String(!children.hidden));
        };
        row.append(toggle);
      } else {
        const spacer = document.createElement('span'); spacer.className = 'spacer'; row.append(spacer);
      }
      const input = document.createElement('input');
      input.type = 'radio'; input.name = 'research-country-occupation';
      input.id = 'research-country-occupation-' + n.code;
      input.value = n.code; input.checked = n.code === occupation;
      input.onchange = () => { if (input.checked) { occupation = n.code; render(); } };
      const label = document.createElement('label');
      label.htmlFor = input.id; label.textContent = n.name;
      row.append(input, label);
      container.append(row);
      if (n.children.length) {
        renderOccupationTree(n.children, children);
        container.append(children);
      }
    }
  }
  renderOccupationTree(tree, el('occupation'));
  const countries = Object.keys(data.series).filter(c => c !== 'United States' &&
    !c.startsWith('European Union') && !c.startsWith('Euro area')).sort((a,b) => a.localeCompare(b));
  const selected = new Set(['France', 'Germany', 'Italy'].filter(c => countries.includes(c)));
  const countryColor = new Map(countries.map((c, i) => [c, i < palette.length ? palette[i] : 'hsl(' + Math.round((i * 137.508) % 360) + ' 38% 46%)']));
  countryColor.set('France','#7c9fbe');
  countryColor.set('Germany','#78aa9c');
  countryColor.set('Italy','#c28ba7');
  function countryRow(country, disabled = false) {
    const row = document.createElement('div'); row.className = 'node';
    const input = document.createElement('input'); input.type = 'checkbox';
    input.id = 'research-country-option-' + country.replaceAll(/[^a-zA-Z0-9]/g, '-');
    input.checked = selected.has(country); input.disabled = disabled;
    const label = document.createElement('label'); label.htmlFor = input.id;
    label.textContent = country;
    if (disabled) { label.textContent += ' (unavailable)'; label.style.color = '#7b8791'; }
    input.onchange = () => { if (input.checked) selected.add(country); else selected.delete(country); render(); };
    row.append(input, label); el('tree').append(row);
  }
  countries.forEach(c => countryRow(c));
  countryRow('United States', true);
  const flagInfo = {
    b: ['#d4a044', 'Break in time series'],
    d: ['#c97a79', 'Definition differs'],
    u: ['#a28abd', 'Low reliability'],
    bd: ['#b86889', 'Break in time series and definition differs'],
    bu: ['#b49355', 'Break in time series and low reliability'],
    du: ['#8c78b4', 'Definition differs and low reliability']
  };
  Object.entries(flagInfo).forEach(([flag, [color, description]]) => {
    const item = document.createElement('span'); item.className = 'legend-item';
    const dot = document.createElement('span'); dot.className = 'flag-dot'; dot.style.background = color;
    item.append(dot, document.createTextNode(flag + ' — ' + description));
    el('flags').append(item);
  });
  const cleanFlag = flag => String(flag || '').toLowerCase().replace(/\s/g, '');
  const describeFlag = flag => flagInfo[cleanFlag(flag)]?.[1] || String(flag);

  function render() {
    el('tooltip').hidden = true;
    const code = occupation, relative = el('metric').value === 'relative';
    el('count').textContent = selected.size + ' selected';
    el('title').textContent = 'Employment trends — ' + (names.get(code) || 'Select occupation');
    const series = [...selected].map(country => {
      const records = data.series[country]?.[code] || [];
      const baseline = records[0]?.[0];
      const usableBaseline = Number.isFinite(baseline) && baseline > 0;
      const baseFlag = records[0]?.[1] || null;
      const points = years.map((year, i) => {
        const original = records[i]?.[0];
        const available = Number.isFinite(original);
        return {year, original: available ? original : null,
          v: available && (!relative || usableBaseline) ? (relative ? 100 * original / baseline : original) : null,
          flag: records[i]?.[1] || null, baseFlag: relative ? baseFlag : null};
      });
      return {country, color: countryColor.get(country), points, missingBaseline: relative && !usableBaseline};
    });
    el('note').textContent = (relative ?
      'Index: 2016 = 100 for each country; 120 means employment is 20% above its own 2016 value. Countries without a positive reported 2016 baseline cannot be indexed. ' :
      'Employment in thousands of employed people. ') +
      'Colored markers and lighter segments denote Eurostat observation flags. Gaps indicate unavailable employment data. Flagged observations should be interpreted with caution.' +
      (relative ? ' A flagged 2016 baseline also affects subsequent index values.' : '');
    el('legend').replaceChildren();
    for (const s of series) {
      const item = document.createElement('span'); item.className = 'legend-item';
      const sw = document.createElement('span'); sw.className = 'swatch'; sw.style.background = s.color;
      const suffix = s.missingBaseline ? ' (no 2016 baseline)' : !s.points.some(p=>p.v!==null) ? ' (no reported data)' : '';
      item.append(sw, document.createTextNode(s.country + suffix)); el('legend').append(item);
    }
    const chart = el('chart'); chart.replaceChildren();
    const valid = series.flatMap(s=>s.points).filter(p=>p.v!==null);
    if (!valid.length) {
      const empty = document.createElement('div'); empty.className = 'empty';
      empty.textContent = selected.size ? 'No data available for this selection and display mode.' : 'Select one or more countries to display employment trends.';
      chart.append(empty); return;
    }
    const width = Math.max(280, el('chart-wrap').clientWidth);
    const height = Math.max(340, Math.min(530, width * .57));
    const pad = {left:72, right:22, top:24, bottom:55}, w = width-pad.left-pad.right, h = height-pad.top-pad.bottom;
    let low = relative ? Math.min(100,...valid.map(p=>p.v)) : 0;
    let high = relative ? Math.max(100,...valid.map(p=>p.v)) : Math.max(1,...valid.map(p=>p.v));
    if (high === low) { low = Math.max(0, low-5); high += 5; }
    const rough = (high-low)/5, mag = 10**Math.floor(Math.log10(rough));
    const step = [1,2,2.5,5,10].map(v=>v*mag).find(v=>v>=rough);
    const bottom = Math.floor(low/step)*step, top = Math.ceil(high/step)*step;
    const x = yr=>pad.left+(yr-2016)/9*w, y = v=>pad.top+h-(v-bottom)/(top-bottom)*h;
    const root = svg('svg', {viewBox:'0 0 '+width+' '+height, role:'img', 'aria-label':'Employment trends: '+names.get(code)});
    for (let i=0; i<=Math.round((top-bottom)/step); i++) {
      const v = bottom+i*step;
      root.append(svg('line',{x1:pad.left,x2:width-pad.right,y1:y(v),y2:y(v),stroke:'#e9edf0'}),
        svg('text',{x:pad.left-9,y:y(v)+4,'text-anchor':'end',fill:'#63717d','font-size':11},fmt(v)));
    }
    if(relative && bottom<=100 && top>=100) root.append(svg('line',{x1:pad.left,x2:width-pad.right,y1:y(100),y2:y(100),stroke:'#7d8c99','stroke-dasharray':'5 4'}));
    root.append(svg('line',{x1:pad.left,x2:pad.left,y1:pad.top,y2:pad.top+h,stroke:'#bdc7ce'}),
      svg('line',{x1:pad.left,x2:width-pad.right,y1:pad.top+h,y2:pad.top+h,stroke:'#bdc7ce'}));
    years.forEach((yr,i)=>{ if(width>520||i%2===0||i===9) root.append(svg('text',{x:x(yr),y:pad.top+h+21,'text-anchor':'middle',fill:'#596572','font-size':11},yr)); });
    root.append(svg('text',{x:pad.left+w/2,y:height-10,'text-anchor':'middle',fill:'#384a5a','font-size':12},'Year'),
      svg('text',{transform:'translate(17 '+(pad.top+h/2)+') rotate(-90)','text-anchor':'middle',fill:'#384a5a','font-size':12},relative?'Employment index (2016 = 100)':'Employment (thousand people)'));
    for (const s of series) {
      for (let i=1;i<s.points.length;i++) {
        const a=s.points[i-1],b=s.points[i];
        if(a.v===null||b.v===null) continue;
        root.append(svg('line',{x1:x(a.year),y1:y(a.v),x2:x(b.year),y2:y(b.v),stroke:s.color,'stroke-width':2.2,opacity:a.flag||b.flag||a.baseFlag||b.baseFlag?0.45:1}));
      }
      for(const p of s.points.filter(p=>p.v!==null)) {
        const flagged=p.flag||p.baseFlag;
        const point=svg('circle',{cx:x(p.year),cy:y(p.v),r:flagged?4.8:3.4,fill:flagged?(flagInfo[cleanFlag(flagged)]?.[0] || '#d5a04d'):s.color,stroke:'#fff','stroke-width':.8,tabindex:0,'aria-label':s.country+' '+p.year+': '+fmt(p.v)});
        const show=()=>{
          const tip=el('tooltip'); tip.replaceChildren();
          const strong=document.createElement('strong'); strong.textContent=s.country+' · '+p.year;
          tip.append(strong,document.createElement('br'),document.createTextNode(fmt(p.original)+' thousand people'));
          if(relative) tip.append(document.createElement('br'),document.createTextNode('Index: '+fmt(p.v)+' ('+(p.v>=100?'+':'')+fmt(p.v-100)+'% vs. 2016)'));
          if(p.flag) tip.append(document.createElement('br'),document.createTextNode('Eurostat flag: '+p.flag+' — '+describeFlag(p.flag)));
          if(p.baseFlag && p.year!==2016) tip.append(document.createElement('br'),document.createTextNode('2016 baseline flag: '+p.baseFlag+' — '+describeFlag(p.baseFlag)));
          tip.hidden=false;
          tip.style.left=Math.max(0,Math.min(x(p.year)+12,width-tip.offsetWidth-5))+'px';
          tip.style.top=Math.max(0,y(p.v)-tip.offsetHeight-8)+'px';
        };
        point.addEventListener('mouseenter',show); point.addEventListener('focus',show);
        point.addEventListener('mouseleave',()=>el('tooltip').hidden=true); point.addEventListener('blur',()=>el('tooltip').hidden=true);
        root.append(point);
      }
    }
    chart.append(root);
  }
  el('metric').addEventListener('change',render);
  el('clear').addEventListener('click',()=>{selected.clear();el('tree').querySelectorAll('input').forEach(input=>input.checked=false);render();});
  let timer;window.addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(render,80);});
  render();
})();

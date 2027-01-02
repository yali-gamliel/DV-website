import { renderActivities } from './research_anthropic_activities.js';
import { renderTreemap } from './research_anthropic_treemap.js';

function renderUsage(root, {rates, patterns}) {
    const keys = ['directive', 'feedback_loop', 'task_iteration', 'learning', 'validation'];
    const percent = value => value.toFixed(2) + '%';
    root.querySelectorAll('.mainbar strong').forEach((label, index) => {
        label.textContent = percent(index ? rates.augmentation : rates.automation);
    });
    root.querySelectorAll('.strip button').forEach(button => {
        const value = patterns[keys[button.dataset.id]];
        button.style.width = value + '%';
        button.querySelector('b').textContent = percent(value);
        button.setAttribute('aria-label', button.querySelector('.direct').firstChild.textContent + ', ' + percent(value));
    });

    const buttons=root.querySelectorAll('[data-id]');
    let selected=null;
    function highlight(id){buttons.forEach(b=>b.classList.toggle('active',b.dataset.id===id))}
    buttons.forEach(b=>{
        const id=b.dataset.id;
        b.onpointerenter=e=>{if(e.pointerType==='mouse')highlight(id)};
        b.onpointerleave=()=>highlight(selected);
        b.onfocus=()=>highlight(id);
        b.onblur=()=>highlight(selected);
        b.onclick=()=>{selected=selected===id?null:id;buttons.forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.id===selected)));highlight(selected)};
    });
}

async function loadData(file) {
    const response = await fetch(new URL('../data/processed/' + file, import.meta.url));
    if (!response.ok) throw new Error(file + ' HTTP ' + response.status);
    return response.json();
}

async function initialize(story) {
    try {
        const [summary, hierarchy, patterns] = await Promise.all([
            loadData('anthropic_usage_summary.json'),
            loadData('anthropic_activity_hierarchy.json'),
            loadData('anthropic_activity_patterns.json')
        ]);
        const rate = summary.overall.rates.automation;
        story.style.setProperty('--aei-rate', rate + '%');
        renderUsage(story.querySelector('#aei-usage'), summary.overall);
        renderActivities(story.querySelector('#aei-activities'), hierarchy, rate, patterns);
        renderTreemap(story.querySelector('#aei-volume'), summary.families);
        if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
            const observer = new IntersectionObserver(entries => {
                for (const entry of entries) {
                    if (!entry.isIntersecting) continue;
                    observer.unobserve(entry.target);
                    entry.target.animate?.([{opacity: 0.4}, {opacity: 1}], {duration: 650});
                }
            });
            story.querySelectorAll('figure, #aei-rows, #aei-boxrows, #aei-map').forEach(chart => observer.observe(chart));
        }
    } catch (error) {
        const message = story.querySelector('#aei-error');
        message.hidden = false;
        message.textContent = 'Some Claude charts could not load. Please refresh the page.';
        console.error(error);
    }
}

const story = document.querySelector('#part-2-reality .anthropic-story');
if (story) initialize(story);

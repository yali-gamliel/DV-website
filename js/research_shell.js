/* Chapters are separate reading views on the same research page. */
(() => {
    const nav = document.querySelector('.research-chapter-nav');
    if (!nav) return;

    const hero = document.getElementById('story') || document.querySelector('.research-hero');
    const links = [...nav.querySelectorAll('.research-nav-links a')];
    const chapters = links.map(link => document.getElementById(link.hash.slice(1)));
    if (chapters.some(chapter => !chapter)) return;

    let active = -1;
    function routeTarget(hash) {
        let id = '';
        try { id = decodeURIComponent(hash.replace(/^#/, '')); } catch { return null; }
        return document.getElementById(id || 'research-top');
    }

    function showChapter(hash, scroll = false) {
        const target = routeTarget(hash);
        const home = !hash || target?.id === 'research-top';
        const index = home ? 0 : chapters.findIndex(chapter => chapter === target || chapter.contains(target));
        if (index < 0) return;
        const changed = index !== active;
        active = index;

        // The introduction belongs to the first reading view only.
        hero.hidden = index !== 0;
        chapters.forEach((chapter, i) => { chapter.hidden = i !== index; });
        links.forEach((link, i) => {
            if (i === index) link.setAttribute('aria-current', 'location');
            else link.removeAttribute('aria-current');
        });

        // Restore the sticky introduction height before resolving a chapter anchor.
        if (changed) window.dispatchEvent(new Event('perception-layout'));
        if (scroll) {
            if (home) window.scrollTo({ top: 0, behavior: 'instant' });
            else target.scrollIntoView({ block: 'start', behavior: 'instant' });
        }

        // Charts drawn initially while a chapter was hidden need its visible width.
        if (changed) {
            requestAnimationFrame(() => {
                requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
            });
        }
    }

    // Only explicit chapter navigation changes the reading view. Links within
    // the current chapter keep their normal anchor behavior.
    document.addEventListener('click', event => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey ||
            event.ctrlKey || event.shiftKey || event.altKey) return;
        const link = event.target.closest('a[href^="#"]');
        if (!link || !link.matches('.research-nav-links a, .research-brand, .research-start, .research-chapter-next')) return;
        event.preventDefault();
        if (location.hash !== link.hash) history.pushState(null, '', link.hash);
        showChapter(link.hash, true);
    });

    // Direct links, browser Back/Forward, and links to individual subsections
    // restore their chapter before scrolling to the target.
    addEventListener('hashchange', () => showChapter(location.hash, true));
    showChapter(location.hash, Boolean(location.hash));
})();

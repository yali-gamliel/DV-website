/* Highlight the chapter currently reached, while preserving continuous scrolling. */
(() => {
    const nav = document.querySelector('.research-chapter-nav');
    if (!nav) return;
    const links = [...nav.querySelectorAll('.research-nav-links a')];
    const chapters = links.map(link => document.querySelector(link.hash));
    let pending = false;
    function update() {
        pending = false;
        const line = nav.getBoundingClientRect().bottom + Math.min(160, innerHeight * .22);
        let current = -1;
        chapters.forEach((section, index) => {
            if (section && section.getBoundingClientRect().top <= line) current = index;
        });
        if (window.scrollY > 0 && window.scrollY + innerHeight >= document.documentElement.scrollHeight - 4) {
            current = chapters.length - 1;
        }
        links.forEach((link, index) => {
            if (index === current) link.setAttribute('aria-current', 'location');
            else link.removeAttribute('aria-current');
        });
    }
    function schedule() {
        if (!pending) {
            pending = true;
            requestAnimationFrame(update);
        }
    }
    addEventListener('scroll', schedule, { passive: true });
    addEventListener('resize', schedule);
    addEventListener('load', schedule);
    update();
})();

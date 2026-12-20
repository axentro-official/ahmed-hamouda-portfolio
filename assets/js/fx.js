/* ============================================================
   FX — starfield, living portrait, orbit icons, scroll reveals
   ============================================================ */
(() => {
    // start the hero's looping animations only once the page has painted and gone quiet
    const animOn = () => document.documentElement.classList.add('anim-on');
    const idle = f => ('requestIdleCallback' in window) ? requestIdleCallback(f, { timeout: 2500 }) : setTimeout(f, 1200);
    if (document.readyState === 'complete') idle(animOn); else window.addEventListener('load', () => idle(animOn), { once: true });

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------- Orbit radius follows the stage size ---------- */
    const stage = document.getElementById('face-stage');
    const orbits = document.getElementById('face-orbits');
    if (stage && orbits && 'ResizeObserver' in window) {
        const orbitRO = new ResizeObserver(() => {
            orbits.style.setProperty('--rad', Math.round(stage.clientWidth * 0.47) + 'px');
        });
        orbitRO.observe(stage);
    }

    /* ---------- Counting stats ----------
       Each number counts up once, the first time its card scrolls into
       view, and lands on the exact figure written in the HTML.        */
    const nums = document.querySelectorAll('.stat strong');
    const parse = (el) => {
        const m = el.textContent.trim().match(/^(\D*)(\d+)(\D*)$/);
        return m ? { pre: m[1], end: Number(m[2]), suf: m[3] } : null;
    };
    const run = (el) => {
        const d = parse(el);
        if (!d) return;
        const isYear = d.end > 1900;
        const from = isYear ? d.end - 24 : 0;
        const dur = isYear ? 1600 : 1800;
        const t0 = performance.now();
        el.closest('.stat').classList.add('is-counting');
        const step = (t) => {
            const p = Math.min(1, (t - t0) / dur);
            const e = 1 - Math.pow(1 - p, 4);
            el.textContent = d.pre + Math.round(from + (d.end - from) * e) + d.suf;
            if (p < 1) requestAnimationFrame(step);
            else { el.textContent = d.pre + d.end + d.suf; el.closest('.stat').classList.replace('is-counting', 'is-done'); }
        };
        el.textContent = d.pre + from + d.suf;
        requestAnimationFrame(step);
    };
    if (nums.length && !reduce && 'IntersectionObserver' in window) {
        nums.forEach((el) => { const d = parse(el); if (d) el.dataset.final = el.textContent; });
        const countIO = new IntersectionObserver((entries) => {
            entries.forEach((e) => { if (e.isIntersecting) { run(e.target); countIO.unobserve(e.target); } });
        }, { threshold: 0.6 });
        nums.forEach((el) => countIO.observe(el));
    }

    /* ---------- Scroll reveals ---------- */
    const targets = document.querySelectorAll('.section-header, .section-title, .showcase-card, .timeline-item, .skill-group, .cert-card, .stats');
    if (!reduce && 'IntersectionObserver' in window) {
        const revealIO = new IntersectionObserver((entries) => {
            entries.forEach((e) => {
                if (e.isIntersecting) { e.target.classList.add('in'); revealIO.unobserve(e.target); }
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
        targets.forEach((el) => { el.classList.add('reveal'); revealIO.observe(el); });
    }

    /* ---------- Active nav link ---------- */
    const links = document.querySelectorAll('.main-nav a[href^="#"]');
    const map = new Map();
    links.forEach((a) => { const s = document.querySelector(a.getAttribute('href')); if (s) map.set(s, a); });
    if (map.size) {
        const navIO = new IntersectionObserver((entries) => {
            entries.forEach((e) => {
                if (e.isIntersecting) { links.forEach((l) => l.classList.remove('active')); map.get(e.target).classList.add('active'); }
            });
        }, { rootMargin: '-45% 0px -50% 0px' });
        map.forEach((_, s) => navIO.observe(s));
    }
})();

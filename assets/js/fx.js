/* ============================================================
   FX — starfield, living portrait, orbit icons, scroll reveals
   ============================================================ */
(() => {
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

    /* ---------- Starfield ---------- */
    const cv = document.getElementById('hero-stars');
    if (cv && cv.getContext) {
        const cx = cv.getContext('2d');
        let stars = [];
        let w = 0, h = 0;
        const host = cv.parentElement;
        cv.style.position = 'absolute'; cv.style.inset = '0';
        cv.style.width = '100%'; cv.style.height = '100%'; cv.style.pointerEvents = 'none';
        const size = () => {
            // Measure the hero, never the canvas itself, so resizing the
            // canvas can't feed back into the observer.
            const nw = host.clientWidth, nh = host.clientHeight;
            if (!nw || !nh || (nw === w && nh === h)) return;
            const dp = Math.min(window.devicePixelRatio || 1, 2);
            w = nw; h = nh;
            cv.width = Math.round(w * dp); cv.height = Math.round(h * dp);
            cx.setTransform(dp, 0, 0, dp, 0, 0);
            stars = Array.from({ length: Math.min(600, Math.round(w * h / 4500)) }, () => ({
                x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.3 + 0.2, p: Math.random() * 6
            }));
            draw(0);
        };
        const draw = (t) => {
            cx.clearRect(0, 0, w, h);
            const light = document.documentElement.getAttribute('data-theme') === 'light';
            cx.fillStyle = light ? '#5b7bb0' : '#d4e6ff';
            for (const s of stars) {
                cx.globalAlpha = 0.2 + 0.6 * Math.abs(Math.sin(s.p + t / 1500));
                cx.beginPath(); cx.arc(s.x, s.y, s.r, 0, 6.283); cx.fill();
            }
        };
        let visible = true;
        const loop = (t) => { if (visible) draw(t); requestAnimationFrame(loop); };
        const starRO = new ResizeObserver(size); starRO.observe(host);
        const starIO = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
        starIO.observe(cv);
        if (!reduce) requestAnimationFrame(loop);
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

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

    /* ---------- Living portrait ----------
       The clip starts and ends facing the camera and turns the head to
       one side in between, so it loops seamlessly while idle. When the
       pointer or a finger moves, the head follows it: the clip is
       scrubbed by how far the pointer is from the portrait, and mirrored
       when the pointer is on the other side.                          */
    const video = document.getElementById('face-video');
    const frame = document.getElementById('face-frame');
    if (video && frame && stage && !reduce) {
        const FRONT = Number(video.dataset.front || 0.35);   // seconds: facing camera
        const TURNED = Number(video.dataset.turned || 2.6);  // seconds: fully turned
        let idleTimer = null;
        let target = FRONT;
        let following = false;

        const start = () => { video.src = video.dataset.src; video.loop = true; video.load(); };
        video.addEventListener('canplay', () => {
            frame.classList.add('is-live');
            if (!following) video.play().catch(() => {});
        }, { once: true });

        const seek = () => {
            if (!following) return;
            const cur = video.currentTime;
            const next = cur + (target - cur) * 0.22;
            if (Math.abs(next - cur) > 0.008 && !video.seeking) video.currentTime = next;
            requestAnimationFrame(seek);
        };
        const follow = (clientX, clientY) => {
            const r = stage.getBoundingClientRect();
            if (r.bottom < 0 || r.top > window.innerHeight) return;
            let k = (clientX - (r.left + r.width / 2)) / (window.innerWidth * 0.42);
            k = Math.max(-1, Math.min(1, k));
            // The clip turns toward screen-left; mirror it for screen-right.
            frame.classList.toggle('is-mirrored', k > 0.04);
            target = FRONT + Math.abs(k) * (TURNED - FRONT);
            if (!following) { following = true; video.pause(); requestAnimationFrame(seek); }
            clearTimeout(idleTimer);
            idleTimer = setTimeout(() => {
                following = false;
                frame.classList.remove('is-mirrored');
                video.play().catch(() => {});
            }, 2500);
        };

        const live = () => frame.classList.contains('is-live');
        if (window.matchMedia('(pointer: fine)').matches) {
            window.addEventListener('pointermove', (e) => { if (live()) follow(e.clientX, e.clientY); }, { passive: true });
        } else {
            const touch = (e) => { if (live() && e.touches[0]) follow(e.touches[0].clientX, e.touches[0].clientY); };
            stage.addEventListener('touchstart', touch, { passive: true });
            stage.addEventListener('touchmove', touch, { passive: true });
        }

        const faceIO = new IntersectionObserver(([e]) => {
            if (!live()) return;
            if (e.isIntersecting) { if (!following) video.play().catch(() => {}); }
            else video.pause();
        });
        faceIO.observe(stage);

        if (document.readyState === 'complete') start();
        else window.addEventListener('load', start, { once: true });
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

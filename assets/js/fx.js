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
        const size = () => {
            const r = cv.getBoundingClientRect();
            const dp = Math.min(window.devicePixelRatio || 1, 2);
            w = r.width; h = r.height;
            cv.width = w * dp; cv.height = h * dp;
            cx.setTransform(dp, 0, 0, dp, 0, 0);
            stars = Array.from({ length: Math.round(w * h / 4500) }, () => ({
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
        const starRO = new ResizeObserver(size); starRO.observe(cv);
        const starIO = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
        starIO.observe(cv);
        if (!reduce) requestAnimationFrame(loop);
    }

    /* ---------- Living portrait ----------
       The video holds a head sweep (look left → look right) played
       forward then backward, so it loops seamlessly. Idle: it plays.
       Pointer / finger: the head follows, by scrubbing the sweep.   */
    const video = document.getElementById('face-video');
    const frame = document.getElementById('face-frame');
    if (video && frame && !reduce) {
        // Seconds inside the clip where the head looks fully left / fully right.
        const LOOK_LEFT = Number(video.dataset.left || 1.4);
        const LOOK_RIGHT = Number(video.dataset.right || 3.4);
        let idleTimer = null;
        let target = null;
        let following = false;

        const start = () => {
            video.src = video.dataset.src;
            video.loop = true;
            video.load();
        };
        video.addEventListener('canplay', () => {
            frame.classList.add('is-live');
            if (!following) video.play().catch(() => {});
        }, { once: true });

        const follow = (clientX) => {
            const r = stage.getBoundingClientRect();
            let k = (clientX - (r.left + r.width / 2)) / (window.innerWidth * 0.45);
            k = Math.max(-1, Math.min(1, k));
            // Screen-left means he looks to his own left (our right in the frame).
            const mid = (LOOK_LEFT + LOOK_RIGHT) / 2;
            const half = (LOOK_RIGHT - LOOK_LEFT) / 2;
            target = mid - k * half;
            if (!following) { following = true; video.pause(); requestAnimationFrame(seek); }
            clearTimeout(idleTimer);
            idleTimer = setTimeout(() => { following = false; video.play().catch(() => {}); }, 2200);
        };
        const seek = () => {
            if (!following || target === null) return;
            const cur = video.currentTime;
            const next = cur + (target - cur) * 0.25;
            if (Math.abs(next - cur) > 0.01 && !video.seeking) video.currentTime = next;
            requestAnimationFrame(seek);
        };

        const fine = window.matchMedia('(pointer: fine)').matches;
        if (fine) {
            window.addEventListener('pointermove', (e) => { if (frame.classList.contains('is-live')) follow(e.clientX); }, { passive: true });
        } else {
            stage.addEventListener('touchmove', (e) => { if (frame.classList.contains('is-live') && e.touches[0]) follow(e.touches[0].clientX); }, { passive: true });
            stage.addEventListener('touchstart', (e) => { if (frame.classList.contains('is-live') && e.touches[0]) follow(e.touches[0].clientX); }, { passive: true });
        }

        // Pause the clip when the hero is off screen.
        const faceIO = new IntersectionObserver(([e]) => {
            if (!frame.classList.contains('is-live')) return;
            if (e.isIntersecting) { if (!following) video.play().catch(() => {}); }
            else video.pause();
        });
        faceIO.observe(stage);

        if (document.readyState === 'complete') start();
        else window.addEventListener('load', start, { once: true });
    }

    /* ---------- Scroll reveals ---------- */
    const targets = document.querySelectorAll('.section-header, .section-title, .showcase-card, .timeline-item, .skill-group, .cert-card, .stat');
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

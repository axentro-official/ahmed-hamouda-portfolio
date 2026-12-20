/* Portrait: a cut-out head whose eyes follow the pointer, with a small, purposeful set of
   real expressions (blink, smiles, laugh, wink, think, surprise, smirk). The head is one
   still image; every expression is a feathered patch from one sprite sheet laid over it. */
(() => {
    const stage = document.getElementById('face-stage');
    const head = document.getElementById('face-head');
    if (!stage || !head) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const SHEET = head.dataset.sheet;

    // cell order in the sheet (5 columns x 3 rows); directions are as seen on screen
    const CELLS = ['right', 'left', 'up', 'upLeft', 'upRight', 'down', 'downLeft',
        'blink', 'smile', 'bigSmile', 'laugh', 'wink', 'think', 'surprised', 'smirk'];
    const pos = {};
    CELLS.forEach((n, i) => { pos[n] = ((i % 5) * 25) + '% ' + (Math.floor(i / 5) * 50) + '%'; });

    // two layers so every change is a short cross-fade, never a hard cut
    const layers = [0, 1].map(() => {
        const d = document.createElement('div');
        d.className = 'face-x';
        d.setAttribute('aria-hidden', 'true');
        head.appendChild(d);
        return d;
    });
    let front = 0, shown = 'rest', ready = false;

    function show(name) {
        if (!ready || name === shown) return;
        shown = name;
        const cur = layers[front], next = layers[1 - front];
        if (name === 'rest') { cur.classList.remove('on'); next.classList.remove('on'); return; }
        next.style.backgroundPosition = pos[name];
        next.classList.add('on');
        cur.classList.remove('on');
        front = 1 - front;
    }

    /* ---------- expression timeline ---------- */
    let gaze = 'rest', hold = null, holdUntil = 0, blinkAt = 0, idleAt = 0, timer = 0;
    const now = () => performance.now();
    const base = () => (hold && now() < holdUntil) ? hold : gaze;

    // play a short sequence of [expression, ms]; the gaze takes over again when it ends
    function play(seq) {
        clearTimeout(timer);
        let i = 0;
        const step = () => {
            if (i >= seq.length) { hold = null; timer = 0; show(base()); return; }
            const [n, ms] = seq[i++];
            hold = n; holdUntil = now() + ms;
            show(n);
            timer = setTimeout(step, ms);
        };
        step();
    }
    const blink = () => {
        if (hold) return;
        show('blink');
        setTimeout(() => { if (!hold) show(base()); }, 130);
    };

    // idle moments: each one plays once before any repeats
    const IDLE = [
        [['up', 700], ['think', 1500], ['smile', 1100]],
        [['left', 900], ['right', 900], ['smile', 900]],
        [['smirk', 1300]],
        [['smile', 1400], ['wink', 380], ['smile', 600]],
        [['downLeft', 800], ['upRight', 800], ['surprised', 700], ['bigSmile', 1000]],
        [['upLeft', 900], ['think', 1300]]
    ];
    let pool = [];
    const nextIdle = () => { if (!pool.length) pool = IDLE.map((_, i) => i).sort(() => Math.random() - .5); return IDLE[pool.pop()]; };

    // clicks and taps on the face: a reaction each time, cycling through the set
    const TAPS = [
        [['surprised', 500], ['laugh', 1200], ['smile', 700]],
        [['wink', 420], ['bigSmile', 1100]],
        [['bigSmile', 1300]],
        [['smirk', 900], ['wink', 380], ['smile', 700]],
        [['laugh', 1400]]
    ];
    let tapN = 0;

    function tick() {
        const t = now();
        if (hold && t >= holdUntil && !timer) hold = null;
        if (t > blinkAt) { blinkAt = t + 2600 + Math.random() * 3600; blink(); }
        if (t > idleAt && !hold) { idleAt = t + 7000 + Math.random() * 6000; play(nextIdle()); }
    }

    /* ---------- the eyes follow the pointer ---------- */
    function look(x, y) {
        const r = head.getBoundingClientRect();
        const dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height * .45);
        const far = Math.hypot(dx, dy);
        let g = 'rest';
        if (far > r.width * .45) {
            const a = Math.atan2(dy, dx) * 180 / Math.PI; // 0 = right, 90 = down
            g = a > -22.5 && a <= 22.5 ? 'right'
                : a > 22.5 && a <= 67.5 ? 'down'      // down-right reads best as down
                : a > 67.5 && a <= 112.5 ? 'down'
                : a > 112.5 && a <= 157.5 ? 'downLeft'
                : a > 157.5 || a <= -157.5 ? 'left'
                : a > -157.5 && a <= -112.5 ? 'upLeft'
                : a > -112.5 && a <= -67.5 ? 'up' : 'upRight';
        }
        // a small turn of the head towards the pointer
        const k = Math.min(1, far / 600);
        head.style.setProperty('--ry', (dx / (far || 1) * k * 7).toFixed(2) + 'deg');
        head.style.setProperty('--rx', (-dy / (far || 1) * k * 5).toFixed(2) + 'deg');
        if (g !== gaze) { gaze = g; if (!hold) show(g); }
        idleAt = now() + 6000;
    }

    /* ---------- the orbit icons: what I build ---------- */
    const orbits = document.getElementById('face-orbits');
    const tip = document.createElement('span');
    tip.className = 'orb-tip';
    tip.setAttribute('role', 'status');
    stage.appendChild(tip);
    let tipT = 0;
    if (orbits) orbits.addEventListener('click', e => {
        const b = e.target.closest('.orb'); if (!b) return;
        const ar = (document.documentElement.lang || 'ar').startsWith('ar');
        tip.textContent = ar ? b.dataset.ar : b.dataset.en;
        tip.style.setProperty('--c', getComputedStyle(b).getPropertyValue('--c'));
        tip.classList.remove('on'); void tip.offsetWidth; tip.classList.add('on');
        clearTimeout(tipT); tipT = setTimeout(() => tip.classList.remove('on'), 2600);
        play([['surprised', 380], ['bigSmile', 1200]]);
    });

    /* ---------- start once the sheet is in memory ---------- */
    function start() {
        ready = true;
        stage.classList.add('face-ready');
        blinkAt = now() + 1800; idleAt = now() + 5000;
        if (reduce) return;
        let vis = true;
        new IntersectionObserver(([e]) => { vis = e.isIntersecting; }).observe(stage);
        setInterval(() => { if (vis && !document.hidden) tick(); }, 250);
        if (fine) {
            let raf = 0, px = 0, py = 0;
            window.addEventListener('pointermove', e => {
                px = e.clientX; py = e.clientY;
                if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (vis) look(px, py); });
            }, { passive: true });
            document.addEventListener('mouseleave', () => { gaze = 'rest'; if (!hold) show('rest'); head.style.setProperty('--ry', '0deg'); head.style.setProperty('--rx', '0deg'); });
        }
        head.addEventListener('click', () => { play(TAPS[tapN++ % TAPS.length]); idleAt = now() + 8000; });
        // the CTA buttons get a friendly look
        document.querySelectorAll('.hero-ctas .btn').forEach(b => {
            b.addEventListener('pointerenter', () => { if (fine) play([['smile', 1200]]); });
            b.addEventListener('focus', () => play([['smile', 1000]]));
        });
        document.addEventListener('tabchange', e => { if (e.detail === 'home') play([['surprised', 300], ['smile', 1100]]); });
    }

    const go = () => {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
            const set = () => { layers.forEach(l => { l.style.backgroundImage = 'url("' + SHEET + '")'; }); start(); };
            if (img.decode) img.decode().then(set, set); else set();
        };
        img.src = SHEET;
    };
    // the sheet is not needed for the first paint, so it loads after the page has settled
    if (document.readyState === 'complete') setTimeout(go, 300);
    else window.addEventListener('load', () => setTimeout(go, 300), { once: true });
})();

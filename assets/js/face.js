/* Portrait: a cut-out head whose eyes follow the pointer, with real expressions laid over it
   as feathered patches from sprite sheets, reactions to each part of the face, heart eyes for
   Contact, and hair colour from the orbit icons. */
(() => {
    const stage = document.getElementById('face-stage');
    const head = document.getElementById('face-head');
    if (!stage || !head) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    /* ---------- sheets: 5 columns x 3 rows of patches, all cut from the same head ---------- */
    const SHEETS = [
        { url: head.dataset.sheet, rows: 3, cells: ['right', 'left', 'up', 'upLeft', 'upRight', 'down', 'downLeft',
            'blink', 'smile', 'bigSmile', 'laugh', 'wink', 'think', 'surprised', 'smirk'] }
    ];
    if (head.dataset.sheet2) SHEETS.push({ url: head.dataset.sheet2, rows: +(head.dataset.rows2 || 3), cells: (head.dataset.cells2 || '').split(',') });
    if (head.dataset.sheet3) SHEETS.push({ url: head.dataset.sheet3, rows: +(head.dataset.rows3 || 3), cells: (head.dataset.cells3 || '').split(',') });
    const CELL = {};
    // heart eyes are drawn over the lenses; under them he simply beams
    const STAND_IN = { heartEyes: 'bigSmile' };
    const resolve = n => CELL[n] ? n : (STAND_IN[n] && CELL[STAND_IN[n]] ? STAND_IN[n] : 'rest');

    const layers = [0, 1].map(() => {
        const d = document.createElement('div');
        d.className = 'face-x';
        d.setAttribute('aria-hidden', 'true');
        head.appendChild(d);
        return d;
    });
    let front = 0, shown = 'rest', ready = false;

    function show(name) {
        if (!ready) return;
        name = name === 'rest' ? 'rest' : resolve(name);
        if (name === shown) return;
        shown = name;
        const cur = layers[front], next = layers[1 - front];
        if (name === 'rest') { cur.classList.remove('on'); next.classList.remove('on'); return; }
        const c = CELL[name];
        next.style.backgroundImage = 'url("' + c.url + '")';
        next.style.backgroundPosition = c.pos;
        next.style.backgroundSize = c.size;
        next.classList.add('on');
        cur.classList.remove('on');
        front = 1 - front;
    }

    /* ---------- expression timeline ----------
       Priority: a short reaction (hold) > heart eyes (love) > hovering a part of the face (part) > gaze */
    let gaze = 'rest', part = null, love = false, hold = null, blinkAt = 0, idleAt = 0, timer = 0;
    const now = () => performance.now();
    const base = () => love ? 'heartEyes' : (part || gaze);
    const settle = () => show(hold || base());

    function play(seq) {
        clearTimeout(timer);
        let i = 0;
        const step = () => {
            if (i >= seq.length) { hold = null; timer = 0; settle(); return; }
            const [n, ms] = seq[i++];
            hold = n; show(n);
            timer = setTimeout(step, ms);
        };
        step();
    }
    const blink = () => {
        if (hold || part || love) return;
        const half = CELL.halfBlink ? 'halfBlink' : 'blink';
        show(half);
        setTimeout(() => { if (!hold) show('blink'); }, 55);
        setTimeout(() => { if (!hold) show(half); }, 150);
        setTimeout(() => { if (!hold) settle(); }, 210);
    };
    const bag = list => { let pool = []; return () => { if (!pool.length) pool = list.map((_, i) => i).sort(() => Math.random() - .5); return list[pool.pop()]; }; };

    // idle moments: each one plays once before any repeats
    const nextIdle = bag([
        [['up', 700], ['think', 1500], ['smile', 1100]],
        [['left', 900], ['right', 900], ['smile', 900]],
        [['smirk', 1300]],
        [['smile', 1400], ['wink', 380], ['smile', 600]],
        [['downLeft', 800], ['upRight', 800], ['surprised', 700], ['bigSmile', 1000]],
        [['upLeft', 900], ['think', 1300]],
        [['upRight', 600], ['whistle', 1700], ['smile', 600]],
        [['cheeky', 1300], ['wink', 380], ['chuckle', 900]],
        [['grin', 1400]],
        [['sideEye', 1100], ['right', 700], ['chuckle', 900]],
        [['proud', 1500], ['smile', 600]]
    ]);
    // a click on the face (away from the eyes and lips): he is not pleased, then lets it go
    const nextPoke = bag([
        [['surprised', 380], ['annoyed', 1100], ['smirk', 600]],
        [['ouch', 420], ['angry', 1100], ['smile', 600]],
        [['skeptic', 1300], ['smile', 500]],
        [['annoyed', 800], ['angry', 900], ['smirk', 600]],
        [['eyeroll', 1100], ['smirk', 600]],
        [['disgust', 900], ['deadpan', 900], ['smile', 500]],
        [['sideEye', 1000], ['pout', 900], ['smile', 500]],
        [['startled', 420], ['nervous', 1000], ['chuckle', 700]]
    ]);

    let lastAct = 0, yawned = false;
    const act = () => { lastAct = now(); yawned = false; };
    function tick() {
        const t = now();
        // nobody has moved for a while: he gets bored and yawns (once per quiet spell)
        if (!yawned && !hold && !love && t - lastAct > 25000) { yawned = true; idleAt = t + 12000; play([['sleepy', 1800], ['halfBlink', 500], ['yawn', 1700], ['sleepy', 1200], ['blink', 260], ['smile', 900]]); return; }
        if (t > blinkAt) { blinkAt = t + 2600 + Math.random() * 3600; blink(); }
        if (t > idleAt && !hold && !part && !love) { idleAt = t + 7000 + Math.random() * 6000; play(nextIdle()); }
    }

    /* ---------- parts of the face, as fractions of the 470 x 600 head image ---------- */
    const zoneAt = (x, y) => {
        const r = head.getBoundingClientRect();
        const u = (x - r.left) / r.width, v = (y - r.top) / r.height;
        if (Math.hypot((u - .351) * 1.28, v - .487) < .075) return 'eyeA';   // the eye on the viewer's left
        if (Math.hypot((u - .649) * 1.28, v - .487) < .075) return 'eyeB';   // the eye on the viewer's right
        if (Math.abs(u - .5) < .12 && Math.abs(v - .695) < .045) return 'lips';
        if (Math.abs(u - .5) < .065 && v > .385 && v < .63) return 'nose';    // the nose and the gap between the brows
        if (u > .08 && u < .92 && v > .02 && v < .96) return 'face';
        return '';
    };
    // hovering the lips purses them; an eye winks it and sticks the tongue out to the other side;
    // the nose or the gap between the brows makes him look at the pointer cross-eyed
    const PART = { lips: 'kiss', eyeA: 'winkTongueL', eyeB: 'winkTongueR', nose: 'cross' };

    /* ---------- the eyes follow the pointer ---------- */
    let zone = '', spinPrev = null, spinSum = 0, spinT = 0, dizzyUntil = 0;
    function look(x, y) {
        const r = head.getBoundingClientRect();
        // direction from the point between his eyes, in all 8 directions
        const dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height * .487);
        const far = Math.hypot(dx, dy);
        let g = 'rest';
        if (far > r.width * .14) {
            const a = Math.atan2(dy, dx) * 180 / Math.PI;      // 0 = right, 90 = down
            g = a > -22.5 && a <= 22.5 ? 'right'
                : a > 22.5 && a <= 67.5 ? 'downRight'
                : a > 67.5 && a <= 112.5 ? 'down'
                : a > 112.5 && a <= 157.5 ? 'downLeft'
                : a > 157.5 || a <= -157.5 ? 'left'
                : a > -157.5 && a <= -112.5 ? 'upLeft'
                : a > -112.5 && a <= -67.5 ? 'up' : 'upRight';
        }
        // circling the pointer fast around his head makes him dizzy
        const ang = Math.atan2(dy, dx), t = now();
        if (spinPrev !== null && far < r.width * 1.6) {
            let d = ang - spinPrev; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
            if (t - spinT > 900) spinSum = 0;
            spinSum += d; spinT = t;
            if (Math.abs(spinSum) > Math.PI * 4 && t > dizzyUntil) { spinSum = 0; dizzyUntil = t + 4000; play([['dizzy', 1900], ['blink', 220], ['smile', 700]]); }
        }
        spinPrev = ang;
        if (yawned && t - lastAct > 20000) play([['startled', 450], ['chuckle', 900]]);   // woken up
        act();
        const k = Math.min(1, far / 600);
        head.style.setProperty('--ry', (dx / (far || 1) * k * 7).toFixed(2) + 'deg');
        head.style.setProperty('--rx', (-dy / (far || 1) * k * 5).toFixed(2) + 'deg');
        idleAt = now() + 6000;
        const z = zoneAt(x, y);
        let changed = g !== gaze;
        gaze = g;
        if (z !== zone) { zone = z; part = PART[z] || null; changed = true; }
        if (changed && !hold) settle();
    }

    /* ---------- hair colour from the orbit icons ---------- */
    const hair = document.createElement('canvas');
    hair.className = 'face-hair';
    hair.setAttribute('aria-hidden', 'true');
    head.appendChild(hair);
    let hairImg = null, hairColor = '';
    function paintHair(col) {
        if (!hairImg) return;
        const c = hair.getContext('2d');
        hair.width = hairImg.naturalWidth; hair.height = hairImg.naturalHeight;
        c.globalCompositeOperation = 'source-over';
        c.drawImage(hairImg, 0, 0);
        c.globalCompositeOperation = 'multiply';
        c.fillStyle = col; c.fillRect(0, 0, hair.width, hair.height);
        c.globalCompositeOperation = 'destination-in';
        c.drawImage(hairImg, 0, 0);
    }
    const orbits = document.getElementById('face-orbits');
    const tip = document.createElement('span');
    tip.className = 'orb-tip';
    tip.setAttribute('role', 'status');
    stage.appendChild(tip);
    let tipT = 0;
    if (orbits) orbits.addEventListener('click', e => {
        const b = e.target.closest('.orb'); if (!b) return;
        const col = getComputedStyle(b).getPropertyValue('--c').trim();
        const ar = (document.documentElement.lang || 'ar').startsWith('ar');
        const again = hairColor === col;
        orbits.querySelectorAll('.orb').forEach(o => o.setAttribute('aria-pressed', o === b && !again ? 'true' : 'false'));
        if (again) {                                   // the same icon again: back to his own hair
            hairColor = ''; hair.classList.remove('on');
            play([['pout', 700], ['smile', 900]]);
        } else {
            hairColor = col; paintHair(col); hair.classList.add('on');
            play([['surprised', 650], ['bigSmile', 1300]]);
        }
        tip.textContent = (ar ? b.dataset.ar : b.dataset.en) || '';
        tip.style.setProperty('--c', col);
        tip.classList.remove('on'); void tip.offsetWidth; tip.classList.add('on');
        clearTimeout(tipT); tipT = setTimeout(() => tip.classList.remove('on'), 2600);
    });

    /* ---------- Contact: heart eyes ---------- */
    const hearts = document.createElement('div');
    hearts.className = 'face-hearts';
    hearts.setAttribute('aria-hidden', 'true');
    const HEART = '<svg viewBox="0 0 24 22"><path d="M12 21s-9-5.6-9-12A5 5 0 0 1 12 6a5 5 0 0 1 9 3c0 6.4-9 12-9 12z"/></svg>';
    hearts.innerHTML = '<span class="h-eye h-a">' + HEART + '</span><span class="h-eye h-b">' + HEART + '</span>';
    head.appendChild(hearts);
    const floatHeart = () => {
        const s = document.createElement('span');
        s.className = 'h-float'; s.innerHTML = HEART;
        s.style.left = (28 + Math.random() * 44) + '%';
        s.style.setProperty('--d', (Math.random() * 2 - 1).toFixed(2));
        hearts.appendChild(s);
        s.addEventListener('animationend', () => s.remove(), { once: true });
    };
    let heartT = 0;
    function contactOn(on) {
        if (on === love) return;
        love = on;
        hearts.classList.toggle('on', on);
        clearInterval(heartT);
        if (on) { hold = null; clearTimeout(timer); settle(); floatHeart(); heartT = setInterval(floatHeart, 650); }
        else play([['smile', 800]]);
    }

    /* ---------- start once the first sheet is in memory ---------- */
    function start() {
        ready = true;
        stage.classList.add('face-ready');
        blinkAt = now() + 1800; idleAt = now() + 5000; lastAct = now();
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
            let leftAt = 0;
            document.addEventListener('mouseenter', () => { if (leftAt && now() - leftAt > 1200 && vis) play([['relief', 1100], ['smile', 700]]); leftAt = 0; act(); });
            document.addEventListener('mouseleave', () => {
                leftAt = now();
                gaze = 'rest'; zone = ''; part = null;
                if (vis) play([['sad', 1600]]); else if (!hold) settle();
                head.style.setProperty('--ry', '0deg'); head.style.setProperty('--rx', '0deg');
            });
        }
        let pokes = [];
        head.addEventListener('dblclick', e => { e.preventDefault(); pokes = []; play([['mindBlown', 1400], ['amazed', 800], ['bellyLaugh', 1100]]); });
        head.addEventListener('click', e => {
            act();
            const z = zoneAt(e.clientX, e.clientY);
            const t = now(); pokes = pokes.filter(p => t - p < 2600); pokes.push(t);
            if (pokes.length >= 4) { pokes = []; play([['shout', 1300], ['annoyed', 900], ['smile', 500]]); }
            else if (z === 'lips') play([['tongue', 1400]]);
            else if (z === 'eyeA' || z === 'eyeB') play([['ouch', 600], ['annoyed', 900]]);
            else play(nextPoke());
            idleAt = now() + 8000;
        });
        document.querySelectorAll('.hero-ctas .btn').forEach(b => {
            const isContact = /\/contact$/.test(b.getAttribute('href') || '');
            b.addEventListener('pointerenter', () => { if (!fine) return; if (isContact) contactOn(true); else if (/\/projects$/.test(b.getAttribute('href') || '')) play([['amazed', 1400]]); else play([['smile', 1200]]); });
            b.addEventListener('pointerleave', () => { if (isContact) contactOn(false); });
            b.addEventListener('focus', () => { if (isContact) contactOn(true); else play([['smile', 1000]]); });
            b.addEventListener('blur', () => { if (isContact) contactOn(false); });
        });
        const on = (sel, ev, fn) => document.querySelectorAll(sel).forEach(el => el.addEventListener(ev, fn));
        if (fine) {
            on('.hero-title', 'pointerenter', () => play([['shy', 1500]]));                 // his own name
            on('.header-cv', 'pointerenter', () => play([['grin', 1300]]));                 // download CV
            on('.hero .stat, .float-chip', 'pointerenter', () => play([['proud', 1400]]));  // achievements
            on('.hero-ctas a[target="_blank"]', 'pointerenter', () => play([['cheeky', 1200]])); // LinkedIn
        }
        on('.theme-switch', 'click', () => play([['startled', 420], ['blink', 220], ['smile', 800]]));
        on('.lang-switch', 'click', () => play([['think', 700], ['grin', 900]]));
        document.addEventListener('tabchange', e => { if (e.detail === 'home') { contactOn(false); play([['surprised', 300], ['smile', 1100]]); } });
    }

    const loadImg = src => new Promise((ok, no) => {
        const i = new Image(); i.decoding = 'async';
        i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => ok(i));
        i.onerror = no; i.src = src;
    });
    const go = () => {
        const later = f => ('requestIdleCallback' in window) ? requestIdleCallback(f, { timeout: 4000 }) : setTimeout(f, 2500);
        SHEETS.forEach((s, k) => {
            const get = () => loadImg(s.url);
            (k === 0 ? get() : new Promise(r => later(() => r(get()))).then(x => x)).then(() => {
                s.cells.forEach((n, i) => { if (n) CELL[n] = { url: s.url, size: '500% ' + (s.rows * 100) + '%', pos: ((i % 5) * 25) + '% ' + (Math.floor(i / 5) * 100 / (s.rows - 1)) + '%' }; });
                if (k === 0) start();
            }).catch(() => {});
        });
        if (head.dataset.hair) loadImg(head.dataset.hair).then(i => { hairImg = i; if (hairColor) paintHair(hairColor); }).catch(() => {});
    };
    // the sheets are not needed for the first paint, so they load after the page has settled
    if (document.readyState === 'complete') setTimeout(go, 300);
    else window.addEventListener('load', () => setTimeout(go, 300), { once: true });
})();

/* Portrait: a cut-out head whose eyes follow the pointer (or the finger on touch screens), with
   real expressions laid over it as feathered patches from sprite sheets, reactions to each part of
   the face, sounds, falling asleep when left alone, heart eyes for Contact and hair colour from the
   orbit icons. Every expression is a photo; nothing is drawn by code. */
(() => {
    const stage = document.getElementById('face-stage');
    const head = document.getElementById('face-head');
    if (!stage || !head) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    /* ---------- sound: tiny synthesised effects, off until the visitor touches the page ---------- */
    const Sfx = (() => {
        let ctx = null, master = null, on = true;
        try { on = localStorage.getItem('ah-sound') !== 'off'; } catch (e) {}
        const ensure = () => {
            if (!on) return null;
            if (!ctx) {
                const AC = window.AudioContext || window.webkitAudioContext;
                if (!AC) return null;
                ctx = new AC();
                master = ctx.createGain(); master.gain.value = 0.22;
                const comp = ctx.createDynamicsCompressor();
                master.connect(comp); comp.connect(ctx.destination);
            }
            if (ctx.state === 'suspended') ctx.resume();
            return ctx;
        };
        const tone = (f0, f1, dur, type, vol, delay = 0, vib = 0) => {
            const c = ensure(); if (!c) return;
            const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
            o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
            if (vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = vib; lg.gain.value = f0 * .04; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur); }
            g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(.03, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
            o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .02);
        };
        const noise = (dur, freq, q, vol, delay = 0, f1) => {
            const c = ensure(); if (!c) return;
            const t = c.currentTime + delay, n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
            for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
            const s = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain();
            s.buffer = buf; bp.type = 'bandpass'; bp.Q.value = q; bp.frequency.setValueAtTime(freq, t);
            if (f1) bp.frequency.exponentialRampToValueAtTime(f1, t + dur);
            g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(.04, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
            s.connect(bp); bp.connect(g); g.connect(master); s.start(t); s.stop(t + dur + .02);
        };
        const LIB = {
            wink: () => { tone(1500, 2100, .07, 'sine', .25); tone(2300, 2600, .05, 'sine', .12, .06); },
            kiss: () => { noise(.09, 2400, 2.5, .35); tone(700, 1300, .12, 'sine', .25, .02); },
            blep: () => { tone(420, 180, .14, 'triangle', .3); noise(.08, 900, 1.2, .18, .03); },
            ouch: () => { tone(620, 300, .22, 'sawtooth', .16, 0, 18); tone(380, 220, .18, 'triangle', .14, .05); },
            hit: () => { noise(.09, 500, .8, .4); tone(160, 60, .12, 'sine', .35); },
            shout: () => { tone(260, 170, .45, 'sawtooth', .16, 0, 24); noise(.4, 800, .9, .1); },
            grrr: () => { tone(120, 95, .38, 'sawtooth', .18, 0, 32); },
            hmph: () => { noise(.12, 650, 1.4, .3); tone(210, 150, .12, 'triangle', .14, .02); },
            ugh: () => { tone(300, 190, .28, 'sawtooth', .1, 0, 9); },
            hmm: () => { tone(230, 260, .32, 'sine', .18, 0, 6); },
            yawn: () => { tone(480, 210, 1.1, 'sine', .2, 0, 5); noise(1.0, 700, .7, .06); },
            snore: () => { noise(.9, 240, 1.6, .16, 0, 140); tone(95, 80, .8, 'sawtooth', .05, .05, 3); },
            whoosh: () => { noise(.35, 400, .7, .22, 0, 2200); },
            boing: () => { tone(180, 520, .18, 'sine', .22); tone(520, 300, .25, 'triangle', .12, .16, 8); },
            gasp: () => { noise(.22, 1300, 1.0, .3, 0, 2600); tone(500, 900, .14, 'sine', .14, .02); },
            laugh: () => { [0, .14, .28].forEach((d, i) => tone(520 - i * 30, 360 - i * 20, .1, 'triangle', .2, d)); },
            hearts: () => { tone(880, 880, .14, 'sine', .22); tone(1320, 1320, .22, 'sine', .2, .12); },
            sparkle: () => { [0, .07, .14, .21].forEach((d, i) => tone(1500 + i * 280, 1700 + i * 300, .14, 'sine', .14, d)); },
            dizzy: () => { tone(700, 300, .6, 'sine', .14, 0, 9); },
            aww: () => { tone(420, 260, .4, 'triangle', .16, 0, 5); },
            pop: () => { tone(260, 120, .06, 'sine', .3); },
            ooh: () => { tone(330, 520, .32, 'sine', .2, 0, 5); },
            whistle: () => { tone(1250, 1650, .22, 'sine', .14, 0, 7); tone(1650, 1200, .3, 'sine', .14, .24, 7); }
        };
        return {
            play(name) { if (on && LIB[name]) try { LIB[name](); } catch (e) {} },
            unlock() { if (on) ensure(); },
            get on() { return on; },
            set(v) { on = v; try { localStorage.setItem('ah-sound', v ? 'on' : 'off'); } catch (e) {} if (!v && ctx) ctx.suspend(); else if (v) ensure(); }
        };
    })();

    const soundBtn = document.getElementById('sound-switch');
    if (soundBtn) {
        soundBtn.setAttribute('aria-pressed', Sfx.on ? 'true' : 'false');
        soundBtn.addEventListener('click', () => { Sfx.set(!Sfx.on); soundBtn.setAttribute('aria-pressed', Sfx.on ? 'true' : 'false'); if (Sfx.on) Sfx.play('pop'); });
    }
    let userActed = false;
    ['pointerdown', 'keydown', 'touchstart'].forEach(ev => window.addEventListener(ev, () => { userActed = true; Sfx.unlock(); }, { passive: true, once: false }));
    const SOUND = {
        ouch: 'ouch', angry: 'grrr', annoyed: 'hmph', shout: 'shout', yawn: 'yawn', snore: 'snore',
        laugh: 'laugh', bellyLaugh: 'laugh', chuckle: 'laugh', kiss: 'kiss', tongue: 'blep', winkTongueL: 'blep', winkTongueR: 'blep',
        wink: 'wink', surprised: 'gasp', startled: 'gasp', mindBlown: 'ooh', amazed: 'ooh', heartEyes: 'hearts', dizzy: 'dizzy',
        sad: 'aww', pout: 'aww', eyeroll: 'hmph', deadpan: 'hmph', sideEye: 'hmm', disgust: 'ugh', nervous: 'ugh',
        skeptic: 'hmm', think: 'hmm', whistle: 'whistle', cross: 'boing', groggy: 'yawn', relief: 'whoosh'
    };
    const sfxFor = n => { if (userActed && SOUND[n]) Sfx.play(SOUND[n]); };

    /* ---------- sheets: 5 columns x 3 rows of patches, all cut from the same head ---------- */
    const SHEETS = [
        { url: head.dataset.sheet, rows: 3, cells: ['right', 'left', 'up', 'upLeft', 'upRight', 'down', 'downLeft',
            'blink', 'smile', 'bigSmile', 'laugh', 'wink', 'think', 'surprised', 'smirk'] }
    ];
    if (head.dataset.sheet2) SHEETS.push({ url: head.dataset.sheet2, rows: +(head.dataset.rows2 || 3), cells: (head.dataset.cells2 || '').split(',') });
    if (head.dataset.sheet3) SHEETS.push({ url: head.dataset.sheet3, rows: +(head.dataset.rows3 || 3), cells: (head.dataset.cells3 || '').split(',') });
    const CELL = {};
    const STAND_IN = { heartEyes: 'bigSmile', asleep: 'blink', snore: 'blink', groggy: 'halfBlink' };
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
        if (name === 'rest') { clearTimeout(cur._off); clearTimeout(next._off); cur.classList.remove('on'); next.classList.remove('on'); return; }
        const c = CELL[name];
        next.style.backgroundImage = 'url("' + c.url + '")';
        next.style.backgroundPosition = c.pos;
        next.style.backgroundSize = c.size;
        // the new expression fades in ON TOP of the old one, which stays fully visible underneath
        // until the fade is done; so the plain head (open eyes) never shows through mid-swap
        clearTimeout(next._off);
        next.style.zIndex = 2; cur.style.zIndex = 1;
        next.classList.add('on');
        clearTimeout(cur._off);
        cur._off = setTimeout(() => cur.classList.remove('on'), 160);
        front = 1 - front;
    }

    /* ---------- expression timeline ----------
       Priority: a short reaction (hold) > heart eyes (love) > hovering a part of the face (part) > gaze */
    let gaze = 'rest', part = null, love = false, hold = null, blinkAt = 0, idleAt = 0, timer = 0, asleep = false, breathAt = 0, snoring = false;
    const now = () => performance.now();
    const base = () => asleep ? (snoring ? 'snore' : 'asleep') : love ? 'heartEyes' : (part || gaze);
    const settle = () => show(hold || base());

    function play(seq) {
        clearTimeout(timer);
        let i = 0;
        const step = () => {
            if (i >= seq.length) { hold = null; timer = 0; settle(); return; }
            const [n, ms] = seq[i++];
            hold = n; show(n); sfxFor(n);
            timer = setTimeout(step, ms);
        };
        step();
    }
    const blink = () => {
        if (hold || part || love || asleep) return;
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
    // any activity wakes him: groggy first, then a start, then he is himself again
    const act = () => {
        lastAct = now(); yawned = false;
        if (asleep) { asleep = false; snoring = false; play([['groggy', 900], ['startled', 420], ['chuckle', 800]]); return true; }
        return false;
    };
    function tick() {
        const t = now();
        // a quiet spell: he gets sleepy, yawns, and after a while falls asleep and snores
        if (!yawned && !hold && !love && t - lastAct > 22000) { yawned = true; idleAt = t + 1e9; play([['sleepy', 1800], ['halfBlink', 500], ['yawn', 1800], ['sleepy', 1600], ['halfBlink', 700], ['asleep', 400]]); return; }
        if (yawned && !asleep && !hold) { asleep = true; breathAt = t + 2200; settle(); return; }
        if (asleep) {
            if (t > breathAt) { snoring = !snoring; breathAt = t + (snoring ? 1500 : 2300); if (!hold) settle(); if (snoring) sfxFor('snore'); }
            return;
        }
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
        if (act()) return;   // he was asleep: waking up is the reaction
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
            if (userActed) Sfx.play('sparkle');
        }
        tip.textContent = (ar ? b.dataset.ar : b.dataset.en) || '';
        tip.style.setProperty('--c', col);
        tip.classList.remove('on'); void tip.offsetWidth; tip.classList.add('on');
        clearTimeout(tipT); tipT = setTimeout(() => tip.classList.remove('on'), 2600);
    });

    /* ---------- Contact: heart eyes (a real expression image) ---------- */
    function contactOn(on) {
        if (on === love) return;
        love = on;
        if (on) { act(); hold = null; clearTimeout(timer); settle(); sfxFor('heartEyes'); }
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
        if (!fine) {
            let back = 0;
            const follow = e => {
                if (e.pointerType === 'mouse' || !vis) return;
                look(e.clientX, e.clientY);
                clearTimeout(back);
                back = setTimeout(() => { gaze = 'rest'; zone = ''; part = null; if (!hold) settle(); head.style.setProperty('--ry', '0deg'); head.style.setProperty('--rx', '0deg'); }, 2200);
            };
            window.addEventListener('pointerdown', follow, { passive: true });
            window.addEventListener('pointermove', e => { if (e.buttons || e.pressure) follow(e); }, { passive: true });
            window.addEventListener('scroll', () => act(), { passive: true });
        }
        let pokes = [];
        head.addEventListener('dblclick', e => { e.preventDefault(); pokes = []; play([['mindBlown', 1400], ['amazed', 800], ['bellyLaugh', 1100]]); });
        head.addEventListener('click', e => {
            if (userActed) Sfx.play('hit');
            if (act()) return;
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
        const later = (f, t) => ('requestIdleCallback' in window) ? requestIdleCallback(f, { timeout: t }) : setTimeout(f, t);
        const addCells = s => s.cells.forEach((n, i) => { if (n) CELL[n] = { url: s.url, size: '500% ' + (s.rows * 100) + '%', pos: ((i % 5) * 25) + '% ' + (Math.floor(i / 5) * 100 / (s.rows - 1)) + '%' }; });
        // first sheet (gaze, blink, smiles) when the browser is idle; the rest on the visitor's first move
        later(() => loadImg(SHEETS[0].url).then(() => { addCells(SHEETS[0]); start(); }).catch(() => {}), 2000);
        let more = false;
        const rest = () => {
            if (more) return; more = true;
            SHEETS.slice(1).forEach(s => loadImg(s.url).then(() => addCells(s)).catch(() => {}));
            if (head.dataset.hair) loadImg(head.dataset.hair).then(i => { hairImg = i; if (hairColor) paintHair(hairColor); }).catch(() => {});
        };
        ['pointermove', 'pointerdown', 'touchstart', 'scroll', 'keydown'].forEach(ev => window.addEventListener(ev, rest, { once: true, passive: true }));
        setTimeout(() => later(rest, 3000), 6000);
    };
    // the sheets are not needed for the first paint, so they load after the page has settled
    if (document.readyState === 'complete') go();
    else window.addEventListener('load', go, { once: true });
})();

/* Interactive portrait: a still head whose eyes follow the pointer, with real expressions,
   reactions to each part of the face, hair colour from the orbit icons, and optional sound. */
(() => {
    const stage = document.getElementById('face-stage');
    const host = document.getElementById('face-live');
    if (!stage || !host) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const BASE = host.dataset.base || 'assets/images/face/', VER = host.dataset.v || '1';
    const NSHEETS = +(host.dataset.sheets || 7), NCELLS = +(host.dataset.cells || 73);
    const COLS = 4, ROWS = 3;
    const C = {
        rest: 0, right: 1, left: 2, up: 3, down: 4, closed: 5, half: 6, smile: 7, laugh: 8, wink: 9, shock: 10, smirk: 11,
        upR: 12, upL: 13, downL: 14, downR: 15, nose: 16, brows: 17, ouch: 18, annoyed: 19, angry: 20, shout: 21, disgust: 22, sad: 23,
        tongue: 24, kiss: 25, bigLaugh: 26, yawn: 27, think: 28, skeptic: 29, shy: 30, puff: 31, grimace: 32, dizzy: 33, proud: 34, relief: 35,
        winkL: 36, hearts: 37, stars: 38, tongueSide: 39, cheeky: 40, admire: 41, delight: 42, eyeroll: 43, glare: 44, clench: 45, pout: 46, sigh: 47, warn: 48,
        hello: 49, warm: 50, browPlay: 51, wow: 52, sly: 53, bored: 54, blush: 55, hardLaugh: 56, glance: 57, happyGasp: 58, content: 59, focused: 60
    };
    const FALLBACK = {
        hello: 'smile', warm: 'smile', browPlay: 'skeptic', wow: 'shock', sly: 'smirk', bored: 'half', blush: 'shy', hardLaugh: 'bigLaugh', glance: 'smirk', happyGasp: 'shock', content: 'relief', focused: 'proud',
        winkL: 'wink', hearts: 'bigLaugh', stars: 'shock', tongueSide: 'tongue', cheeky: 'proud', admire: 'proud', delight: 'laugh',
        eyeroll: 'annoyed', glare: 'angry', clench: 'grimace', pout: 'sad', sigh: 'relief', warn: 'skeptic',
        grin: 'smile', softSmile: 'smile', sly: 'smirk', ooh: 'shock', sideGlance: 'left', narrow: 'skeptic', squintSmile: 'smile', happyOh: 'laugh', glanceSmile: 'smile', delightOh: 'laugh', bliss: 'relief', quizzical: 'skeptic',
        bellyLaugh: 'bigLaugh', mindBlown: 'shock', thinkHard: 'think', deadpan: 'rest', nervous: 'grimace', sleepy: 'half', startled: 'shock', chuckle: 'laugh', whistle: 'kiss', disappointed: 'sad', wow: 'shock', satisfied: 'proud',
        upR: 'up', upL: 'up', downL: 'down', downR: 'down', nose: 'down', brows: 'up', ouch: 'closed', annoyed: 'smirk', angry: 'smirk',
        shout: 'shock', disgust: 'smirk', sad: 'rest', tongue: 'laugh', kiss: 'smile', bigLaugh: 'laugh', yawn: 'shock', think: 'up',
        skeptic: 'smirk', shy: 'smile', puff: 'rest', grimace: 'smile', dizzy: 'half', proud: 'smile', relief: 'closed'
    };
    const IDLE = [
        [['softSmile', 1300], ['glanceSmile', 900]],
        [['think', 1200], ['thinkHard', 900], ['ooh', 600], ['satisfied', 1000]],
        [['sideGlance', 800], ['right', 600], ['quizzical', 1100]],
        [['sly', 1100], ['wink', 450], ['squintSmile', 800]],
        [['shy', 1100], ['down', 500], ['softSmile', 900]],
        [['whistle', 1400], ['up', 500], ['satisfied', 900]],
        [['proud', 1300]],
        [['puff', 900], ['relief', 900]],
        [['upL', 600], ['think', 1100], ['happyOh', 800], ['smile', 700]],
        [['cheeky', 1100], ['chuckle', 900]],
        [['narrow', 900], ['deadpan', 900], ['grin', 900]],
        [['wow', 800], ['delightOh', 900], ['bliss', 900]],
        [['kiss', 800], ['shy', 900]]
    ];
    const bag = (list) => { let pool = []; return () => { if (!pool.length) pool = list.map((_, i) => i).sort(() => Math.random() - .5); return list[pool.pop()]; }; };
    const nextIdleSeq = bag(IDLE);
    // every click on the face shows the next one; never the same twice in a row, loops after the last
    const GRUMPY = ['quizzical', 'skeptic', 'annoyed', 'eyeroll', 'deadpan', 'disgust', 'glare', 'disappointed', 'angry', 'clench', 'pout', 'nervous', 'shout', 'warn', 'sad', 'dizzy'];
    const SOUND_OF = {
        wink: 'wink', winkL: 'wink', kiss: 'kiss', tongue: 'blep', tongueSide: 'blep', ouch: 'ouch', shout: 'shout', yawn: 'yawn',
        shock: 'gasp', stars: 'gasp', laugh: 'laugh', bigLaugh: 'laugh', delight: 'laugh', hearts: 'hearts', admire: 'sparkle',
        dizzy: 'dizzy', sad: 'aww', pout: 'aww', angry: 'grrr', clench: 'grrr', glare: 'hmph', annoyed: 'hmph', eyeroll: 'hmph',
        disgust: 'ugh', warn: 'hmph', skeptic: 'hmm', grimace: 'ugh', hardLaugh: 'laugh', happyGasp: 'gasp', wow: 'gasp'
    };

    /* ---------- Sound (synthesised, tiny, optional) ---------- */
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
            shout: () => { tone(260, 170, .45, 'sawtooth', .16, 0, 24); noise(.4, 800, .9, .1); },
            grrr: () => { tone(120, 95, .38, 'sawtooth', .18, 0, 32); },
            hmph: () => { noise(.12, 650, 1.4, .3); tone(210, 150, .12, 'triangle', .14, .02); },
            ugh: () => { tone(300, 190, .28, 'sawtooth', .1, 0, 9); },
            hmm: () => { tone(230, 260, .32, 'sine', .18, 0, 6); },
            yawn: () => { tone(480, 210, 1.1, 'sine', .2, 0, 5); noise(1.0, 700, .7, .06); },
            snore: () => { noise(.7, 260, 1.5, .14, 0, 160); },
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
    ['pointerdown', 'keydown', 'touchstart'].forEach(ev => window.addEventListener(ev, () => { userActed = true; Sfx.unlock(); }, { passive: true }));
    const sfx = (name) => { if (userActed && name) Sfx.play(name); };

    /* ---------- WebGL ---------- */
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    let gl = null;
    try {
        const o = { premultipliedAlpha: true, alpha: true, antialias: false, depth: false, stencil: false, failIfMajorPerformanceCaveat: !/[?&]softgl/.test(location.search), powerPreference: 'low-power' };
        gl = canvas.getContext('webgl', o) || canvas.getContext('experimental-webgl', o);
    } catch (e) { gl = null; }
    if (!gl) return;   // the static cut-out portrait stays

    const VS = `attribute vec2 a; varying vec2 v; uniform vec2 grab, pull;
    void main(){ v=a; vec2 g=a-grab; float w=exp(-dot(g,g)/.028); vec2 p=a+pull*w;
      gl_Position=vec4((p.x-.5)*2.,(.5-p.y)*2.,0.,1.); }`;
    const FS = `precision mediump float; varying vec2 v;
    uniform sampler2D tA, tB, mA, mB; uniform vec2 ca, cb; uniform float fade, hm; uniform vec3 tint;
    vec2 at(vec2 cell){ return (cell+v)/vec2(${COLS}.,${ROWS}.); }
    void main(){
      vec4 c=mix(texture2D(tA,at(ca)),texture2D(tB,at(cb)),fade);
      if(c.a<.01){ gl_FragColor=vec4(0.); return; }
      vec3 s=c.rgb;
      float m=mix(texture2D(mA,at(ca)).r,texture2D(mB,at(cb)).r,fade)*hm;
      if(m>.003){
        float l=dot(s,vec3(.299,.587,.114));
        float t=clamp(pow(max(l*2.4,.001),.9),0.,1.3);
        vec3 d=clamp(tint*t+mix(tint,vec3(1.),.45)*smoothstep(.42,.9,l)*.5,0.,1.);
        s=mix(s,d,m);
      }
      gl_FragColor=vec4(s*c.a,c.a);
    }`;
    const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    const N = 30, verts = [], idx = [];
    for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) verts.push(x / N, y / N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * (N + 1) + x; idx.push(i, i + 1, i + N + 1, i + 1, i + N + 2, i + N + 1); }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    const aLoc = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(aLoc);
    gl.vertexAttribPointer(aLoc, 2, gl.FLOAT, false, 0, 0);
    const U = {};
    ['grab', 'pull', 'tA', 'tB', 'mA', 'mB', 'ca', 'cb', 'fade', 'hm', 'tint'].forEach(n => { U[n] = gl.getUniformLocation(prog, n); });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform1i(U.tA, 0); gl.uniform1i(U.tB, 1); gl.uniform1i(U.mA, 2); gl.uniform1i(U.mB, 3);

    const tex = [], msk = [];
    const loadTex = (url) => new Promise((res, rej) => {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
            const t = gl.createTexture();
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, t);
            gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            res(t);
        };
        img.onerror = rej;
        img.src = url;
    });
    const loadSheet = (i) => Promise.all([loadTex(`${BASE}face-${i}.webp?v=${VER}`), loadTex(`${BASE}face-hair-${i}.webp?v=${VER}`)])
        .then(([t, m]) => { tex[i] = t; msk[i] = m; });

    /* ---------- State ---------- */
    let curCell = 0, prevCell = 0, fade = 1, fadeDur = 90, fadeAt = 0;
    let queue = [], qUntil = 0, qSound = true, qSounded = false;
    let fu = .5, fv = .52, seen = false, lastMove = 0;
    let lastInput = performance.now(), nextBlink = 0, blinkUntil = 0, nextIdle = 0, asleep = false, yawned = false, nextSnore = 0;
    let tint = [0, 0, 0], tintTarget = [0, 0, 0], hm = 0, hmTarget = 0;
    let grabbing = false, grabU = .5, grabV = .5, pullX = 0, pullY = 0, pullTX = 0, pullTY = 0, grabStart = 0, grabMoved = 0, grabStage = '';
    let grumpyAt = 0, lastClick = 0, eyeZone = '', eyeAt = 0, lipsSince = 0, contactHover = false;
    let gazeKey = 'rest', gazeCand = 'rest', gazeCandAt = 0;
    let visible = true, running = false, introAt = 0;
    const fine = window.matchMedia('(pointer: fine)').matches;

    const has = (name) => { const c = C[name]; return c !== undefined && c < NCELLS && tex[Math.floor(c / 12)]; };
    const resolve = (name) => { let n = name, k = 0; while (!has(n) && FALLBACK[n] && k++ < 4) n = FALLBACK[n]; return has(n) ? n : 'rest'; };
    function setCell(name, dur) {
        const c = C[resolve(name)];
        if (c === curCell) return;
        prevCell = fade < .5 ? prevCell : curCell;
        curCell = c; fade = 0; fadeDur = dur || 90; fadeAt = performance.now();
    }
    // play a chain of expressions; with sound unless quiet (idle and welcome stay silent)
    function play(seq, quiet) { queue = seq.slice(); qUntil = 0; qSound = !quiet; qSounded = false; }
    function wake(now) {
        lastInput = now; yawned = false;
        if (asleep) { asleep = false; play([['startled', 600], ['mindBlown', 450], ['nervous', 700]]); }
        nextIdle = now + 6000 + Math.random() * 4000;
    }

    /* zones of the face, in face space (0..1 over the canvas) */
    const zoneAt = (u, v) => {
        if (Math.hypot(u - .38, (v - .52) * 1.3) < .062) return 'eyeL';
        if (Math.hypot(u - .60, (v - .52) * 1.3) < .062) return 'eyeR';
        if (Math.abs(u - .5) < .1 && Math.abs(v - .765) < .048) return 'lips';
        if (Math.abs(u - .495) < .045 && v > .53 && v < .70) return 'nose';
        if (Math.abs(u - .495) < .055 && v > .40 && v <= .53) return 'brows';
        if (u > .27 && u < .73 && v > .08 && v < .96) return 'face';
        return '';
    };
    let zone = '';

    function pointerAt(x, y, now) {
        const r = canvas.getBoundingClientRect();
        if (!r.width) return;
        fu = (x - r.left) / r.width; fv = (y - r.top) / r.height; seen = true; lastMove = now;
        zone = zoneAt(fu, fv);
        if (queue.length && !qSound && zone && zone !== 'face') queue = [];   // the visitor's touch beats an idle expression
        if (introAt) introAt = 0;
        if (grabbing) {
            pullTX = Math.max(-.08, Math.min(.08, (fu - grabU) * .7));
            pullTY = Math.max(-.08, Math.min(.08, (fv - grabV) * .7));
            grabMoved = Math.max(grabMoved, Math.hypot(pullTX, pullTY));
        } else if (!asleep) {
            const ez = zone === 'eyeL' ? 'L' : zone === 'eyeR' ? 'R' : '';
            if (ez && ez !== eyeZone && now - eyeAt > 900) { play([[ez === 'L' ? 'winkL' : 'wink', 650], ['smile', 800]]); eyeAt = now; }
            eyeZone = ez;
        }
        if (zone === 'lips') { if (!lipsSince) lipsSince = now; } else lipsSince = 0;
        wake(now);
    }
    function rawGaze() {
        if (!seen) return 'rest';
        if (zone === 'nose') return 'nose';
        if (zone === 'brows') return 'brows';
        const inside = fu > .22 && fu < .78 && fv > .05 && fv < .98;
        if (!inside && performance.now() - lastMove > 1300) return 'rest';
        const dx = fu - .5, dy = fv - .52;
        if (Math.hypot(dx, dy) < .1) return 'rest';
        const a = Math.atan2(-dy, dx) * 180 / Math.PI;
        const s = ((Math.round(a / 45) % 8) + 8) % 8;
        return ['right', 'upR', 'up', 'upL', 'left', 'downL', 'down', 'downR'][s];
    }

    /* ---------- Loop ---------- */
    let lastDraw = 0, lostGL = false;
    function frame(now) {
        if (!visible || lostGL) { running = false; return; }
        requestAnimationFrame(frame);
        const busy = fade < 1 || grabbing || Math.abs(pullX) + Math.abs(pullY) > .002 || Math.abs(hmTarget - hm) > .005;
        if (!busy && now - lastDraw < 32) return;
        lastDraw = now;

        for (let i = 0; i < 3; i++) tint[i] += (tintTarget[i] - tint[i]) * .1;
        hm += (hmTarget - hm) * .08;
        if (!grabbing) { pullTX = 0; pullTY = 0; }
        pullX += (pullTX - pullX) * (grabbing ? .35 : .14); pullY += (pullTY - pullY) * (grabbing ? .35 : .14);

        // welcome a moment after arriving: quiet blinks first, then a warm greeting
        if (introAt && now > introAt) { introAt = 0; if (!queue.length && !asleep) play([['hello', 1400], ['warm', 900], ['wink', 520], ['laugh', 950], ['smile', 800]], true); }

        const idleFor = now - lastInput;
        if (!reduce && !asleep && !grabbing && !contactHover) {
            if (idleFor > 24000 && !yawned) { yawned = true; play([['sleepy', 900], ['yawn', 1600], ['sleepy', 900], ['half', 600]]); }
            else if (idleFor > 27500) { asleep = true; queue = []; nextSnore = now + 1500; }
            else if (now > nextIdle && idleFor > 3500 && !introAt) {
                play(nextIdleSeq(), true);
                nextIdle = now + 4200 + Math.random() * 3000;
                if (!fine) { fu = .5 + (Math.random() - .5) * .9; fv = .5 + (Math.random() - .5) * .6; seen = true; lastMove = now; zone = ''; }
            }
        }
        if (asleep && now > nextSnore) { sfx('snore'); nextSnore = now + 3400; }
        if (now > nextBlink && !asleep) { blinkUntil = now + 190; nextBlink = now + 2600 + Math.random() * 3600; if (Math.random() < .18) nextBlink = now + 420; }

        let want, dur = 110;
        if (asleep) want = (Math.sin(now / 900) > .985) ? 'half' : 'closed';
        else if (grabbing) {
            const t = now - grabStart, m = grabMoved;
            const st = m < .02 ? (t > 900 ? 'annoyed' : 'grimace') : (t > 3200 ? 'shout' : t > 2200 ? 'clench' : t > 1300 ? 'angry' : t > 550 ? 'annoyed' : 'ouch');
            if (st !== grabStage) { grabStage = st; sfx(SOUND_OF[st]); }
            want = st;
        } else {
            if (queue.length) {
                if (!qUntil) qUntil = now + queue[0][1];
                if (now > qUntil) { queue.shift(); qUntil = queue.length ? now + queue[0][1] : 0; qSounded = false; }
            }
            if (queue.length) {
                want = queue[0][0];
                if (qSound && !qSounded) { qSounded = true; sfx(SOUND_OF[want]); }
            } else if (contactHover) want = 'hearts';
            else if (lipsSince && now - lipsSince > 120) want = 'kiss';
            else {
                const g = rawGaze();
                if (g !== gazeCand) { gazeCand = g; gazeCandAt = now; }
                if (gazeCand !== gazeKey && now - gazeCandAt > 60) gazeKey = gazeCand;
                want = gazeKey; dur = 75;
                if (now < blinkUntil) { const k = blinkUntil - now; want = (k > 140 || k < 55) ? 'half' : 'closed'; dur = 50; }
            }
        }
        setCell(want, dur);
        fade = Math.min(1, (now - fadeAt) / fadeDur);

        const w = canvas.width, h = canvas.height;
        gl.viewport(0, 0, w, h);
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform2f(U.grab, grabU, grabV);
        gl.uniform2f(U.pull, pullX, pullY);
        const sA = Math.floor(prevCell / 12), sB = Math.floor(curCell / 12);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[sA]);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex[sB]);
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, msk[sA]);
        gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, msk[sB]);
        const pc = prevCell % 12, cc = curCell % 12;
        gl.uniform2f(U.ca, pc % COLS, Math.floor(pc / COLS));
        gl.uniform2f(U.cb, cc % COLS, Math.floor(cc / COLS));
        gl.uniform1f(U.fade, fade);
        gl.uniform1f(U.hm, hm);
        gl.uniform3f(U.tint, tint[0], tint[1], tint[2]);
        gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    }
    const kick = () => { if (!running && visible) { running = true; requestAnimationFrame(frame); } };
    function size() {
        const dp = Math.min(window.devicePixelRatio || 1, 2);
        const s = Math.round(host.clientWidth * dp);
        if (s && canvas.width !== s) { canvas.width = s; canvas.height = s; }
    }

    /* ---------- Input ---------- */
    const P = e => pointerAt(e.clientX, e.clientY, performance.now());
    if (window.PointerEvent) {
        window.addEventListener('pointermove', P, { passive: true });
        window.addEventListener('pointerdown', P, { passive: true });
    } else {
        const T = e => { const t = e.touches[0]; if (t) pointerAt(t.clientX, t.clientY, performance.now()); };
        window.addEventListener('touchstart', T, { passive: true });
        window.addEventListener('touchmove', T, { passive: true });
        window.addEventListener('mousemove', P, { passive: true });
    }
    host.addEventListener('pointerleave', () => { lipsSince = 0; });

    host.addEventListener('pointerdown', e => {
        const now = performance.now();
        pointerAt(e.clientX, e.clientY, now);
        if (!zone) return;
        grabbing = true; grabU = fu; grabV = fv; grabStart = now; grabMoved = 0; grabStage = '';
        host.setPointerCapture && host.setPointerCapture(e.pointerId);
        host.classList.add('grabbing');
        e.preventDefault();
    });
    const release = () => {
        if (!grabbing) return;
        const now = performance.now(), held = now - grabStart, moved = grabMoved, where = zoneAt(grabU, grabV);
        grabbing = false; host.classList.remove('grabbing'); grabStage = '';
        if (moved > .025 || held > 600) {
            play(held > 1500 ? [['angry', 700], ['disappointed', 900], ['pout', 700]] : [['annoyed', 900], ['eyeroll', 700]]);
            return;
        }
        if (where === 'lips') { play([['tongueSide', 1300], ['cheeky', 700]]); return; }
        if (where === 'nose') { play([['ouch', 900], ['annoyed', 700]]); return; }
        if (where === 'eyeL' || where === 'eyeR') { play([['ouch', 700], ['glare', 800]]); return; }
        if (where === 'brows') { play([['quizzical', 800], ['deadpan', 700]]); return; }
        if (now - lastClick > 6000) grumpyAt = 0;
        lastClick = now;
        play([[GRUMPY[grumpyAt], 1300]]);
        grumpyAt = (grumpyAt + 1) % GRUMPY.length;
    };
    host.addEventListener('pointerup', release);
    host.addEventListener('pointercancel', () => { grabbing = false; grabStage = ''; host.classList.remove('grabbing'); });
    host.addEventListener('lostpointercapture', () => { if (grabbing) release(); });
    window.addEventListener('touchend', () => setTimeout(() => { if (!grabbing) { fu = .5; fv = .52; seen = false; zone = ''; lipsSince = 0; } }, 900), { passive: true });

    /* Contact buttons make him happy */
    const contactSel = 'a[href="#contact"], .cf-submit, .cf-direct a';
    document.addEventListener('pointerover', e => {
        const on = !!(e.target.closest && e.target.closest(contactSel));
        if (on && !contactHover) { contactHover = true; wake(performance.now()); queue = []; sfx('hearts'); }
        else if (!on && contactHover) { contactHover = false; play([['smile', 700]], true); }
    }, { passive: true });

    /* Orbit icons recolour the hair: startled first, then he likes the new look */
    const hex = h => { const n = parseInt(h.replace('#', ''), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
    let activeOrb = null;
    document.querySelectorAll('#face-orbits .orb').forEach(orb => {
        orb.addEventListener('click', () => {
            wake(performance.now());
            if (activeOrb === orb) {
                activeOrb = null; hmTarget = 0; orb.setAttribute('aria-pressed', 'false');
                play([['sigh', 900], ['smile', 600]]);
            } else {
                if (activeOrb) activeOrb.setAttribute('aria-pressed', 'false');
                activeOrb = orb; orb.setAttribute('aria-pressed', 'true');
                const c = getComputedStyle(orb).getPropertyValue('--c').trim() || '#3ee08f';
                tintTarget = hex(c); hmTarget = 1;
                play([['shock', 600], ['up', 500], ['admire', 1300], ['delight', 900], ['warm', 700]]);
            }
            kick();
        });
    });

    /* ---------- Start ---------- */
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lostGL = true; stage.classList.remove('face-ready'); });
    let extrasStarted = false;
    const extras = () => {
        if (extrasStarted) return; extrasStarted = true;
        let p = Promise.resolve();
        for (let i = 1; i < NSHEETS; i++) p = p.then(() => loadSheet(i)).catch(() => {});
    };
    const begin = () => loadSheet(0).then(() => {
        host.appendChild(canvas);
        size();
        if ('ResizeObserver' in window) new ResizeObserver(size).observe(host);
        else window.addEventListener('resize', size);
        requestAnimationFrame(() => stage.classList.add('face-ready'));
        const now = performance.now();
        nextBlink = now + 900; nextIdle = now + 9000; lastInput = now; introAt = reduce ? 0 : now + 2600;
        if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }).observe(host);
        document.addEventListener('visibilitychange', () => { visible = !document.hidden; kick(); });
        kick();
        ['pointerdown', 'pointermove', 'touchstart', 'scroll'].forEach(ev => window.addEventListener(ev, extras, { once: true, passive: true }));
        setTimeout(extras, 3000);
    }).catch(() => {});
    if (document.readyState === 'complete') begin();
    else window.addEventListener('load', begin, { once: true });
})();

/* Interactive portrait: gaze follows the pointer, real expressions, face pulling, hair colour from the orbit icons */
(() => {
    const stage = document.getElementById('face-stage');
    const host = document.getElementById('face-live');
    if (!stage || !host) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const BASE = host.dataset.base || 'assets/images/face/', VER = host.dataset.v || '1';
    const COLS = 4, ROWS = 3;
    const C = {
        rest: 0, right: 1, left: 2, up: 3, down: 4, closed: 5, half: 6, smile: 7, laugh: 8, wink: 9, shock: 10, smirk: 11,
        upR: 12, upL: 13, downL: 14, downR: 15, nose: 16, brows: 17, ouch: 18, annoyed: 19, angry: 20, shout: 21, disgust: 22, sad: 23,
        tongue: 24, kiss: 25, bigLaugh: 26, yawn: 27, think: 28, skeptic: 29, shy: 30, puff: 31, grimace: 32, dizzy: 33, proud: 34, relief: 35,
        winkL: 36
    };
    const FALLBACK = { winkL: 'wink', upR: 'up', upL: 'up', downL: 'down', downR: 'down', nose: 'down', brows: 'up', ouch: 'closed', annoyed: 'smirk', angry: 'smirk', shout: 'shock', disgust: 'smirk', sad: 'rest', tongue: 'laugh', kiss: 'smile', bigLaugh: 'laugh', yawn: 'shock', think: 'up', skeptic: 'smirk', shy: 'smile', puff: 'rest', grimace: 'smile', dizzy: 'half', proud: 'smile', relief: 'closed' };
    const IDLE = [
        [['think', 1400], ['up', 500], ['smile', 900]],
        [['smile', 1200]],
        [['left', 700], ['right', 700], ['skeptic', 1000]],
        [['smirk', 1100], ['wink', 450]],
        [['shy', 1200], ['down', 600]],
        [['proud', 1300]],
        [['puff', 900], ['relief', 900]],
        [['upL', 600], ['think', 1100], ['smile', 800]],
        [['tongue', 900], ['laugh', 900]],
        [['kiss', 900], ['shy', 900]]
    ];
    const FUN = ['laugh', 'wink', 'tongue', 'kiss', 'proud', 'bigLaugh', 'smile', 'shy'];
    // every click shows the next one; never the same twice in a row, loops after the last
    const GRUMPY = ['skeptic', 'annoyed', 'disgust', 'angry', 'grimace', 'shout', 'sad', 'dizzy'];
    let grumpyAt = 0, lastClick = 0;

    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    let gl = null;
    try {
        const o = { premultipliedAlpha: true, alpha: true, antialias: false, depth: false, stencil: false, failIfMajorPerformanceCaveat: !/[?&]softgl/.test(location.search), powerPreference: 'low-power' };
        gl = canvas.getContext('webgl', o) || canvas.getContext('experimental-webgl', o);
    } catch (e) { gl = null; }
    if (!gl) return;   // the static cut-out portrait stays

    /* ---------- GL ---------- */
    const VS = `attribute vec2 a; varying vec2 v; uniform vec2 lean, turn, sq, grab, pull; uniform float wob;
    void main(){ v=a; vec2 c=a-.5; float b=clamp(1.-length(c)*1.7,0.,1.);
      vec2 p=a+turn*b*.065+lean;
      vec2 g=a-grab; float w=exp(-dot(g,g)/.028);
      p+=pull*w;
      p.x=.5+(p.x-.5)*sq.x; p.y=.97+(p.y-.97)*sq.y;
      p.x+=sin(a.y*9.+wob*14.)*wob*.012;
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
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const i = y * (N + 1) + x;
        idx.push(i, i + 1, i + N + 1, i + 1, i + N + 2, i + N + 1);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    const aLoc = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(aLoc);
    gl.vertexAttribPointer(aLoc, 2, gl.FLOAT, false, 0, 0);
    const U = {};
    ['lean', 'turn', 'sq', 'grab', 'pull', 'wob', 'tA', 'tB', 'mA', 'mB', 'ca', 'cb', 'fade', 'hm', 'tint'].forEach(n => { U[n] = gl.getUniformLocation(prog, n); });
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
    let queue = [], qUntil = 0;                       // chained expressions [name, ms]
    let px = 0, py = 0, tx = 0, ty = 0;               // smoothed / target head offset (-1..1)
    let fu = .5, fv = .52, onFace = false, seen = false, lastMove = 0;             // pointer position in face space
    let lastInput = performance.now(), nextBlink = 0, blinkUntil = 0, nextIdle = 0, asleep = false, yawned = false;
    let tint = [0, 0, 0], tintTarget = [0, 0, 0], hm = 0, hmTarget = 0;
    let sqX = 1, sqY = 1, vSqX = 0, vSqY = 0, wob = 0;
    let grabbing = false, grabU = .5, grabV = .5, pullX = 0, pullY = 0, pullTX = 0, pullTY = 0, grabStart = 0, grabMoved = 0;
    let clicks = [], hovering = false, visible = true, running = false, eyeZone = '', eyeAt = 0;
    const fine = window.matchMedia('(pointer: fine)').matches;

    const has = (name) => { const c = C[name]; return c !== undefined && tex[Math.floor(c / 12)]; };
    const resolve = (name) => has(name) ? name : (FALLBACK[name] && has(FALLBACK[name]) ? FALLBACK[name] : 'rest');
    function setCell(name, dur) {
        const c = C[resolve(name)];
        if (c === curCell) return;
        prevCell = fade < .5 ? prevCell : curCell;
        curCell = c; fade = 0; fadeDur = dur || 90; fadeAt = performance.now();
    }
    function play(seq) { queue = seq.slice(); qUntil = 0; }
    function poke() {}
    function wake(now) {
        lastInput = now; yawned = false;
        if (asleep) { asleep = false; play([['shock', 450], ['dizzy', 500]]); poke(.6); }
        nextIdle = now + 7000 + Math.random() * 5000;
    }

    function pointerAt(x, y, now) {
        const r = canvas.getBoundingClientRect();
        if (!r.width) return;
        fu = (x - r.left) / r.width; fv = (y - r.top) / r.height; seen = true; lastMove = now;
        onFace = fu > .3 && fu < .7 && fv > .1 && fv < .95;
        const cx = r.left + r.width / 2, cy = r.top + r.height * .5;
        const sx = Math.max(window.innerWidth * .45, 260), sy = Math.max(window.innerHeight * .45, 260);
        tx = Math.max(-1, Math.min(1, (x - cx) / sx));
        ty = Math.max(-1, Math.min(1, (y - cy) / sy));
        if (!grabbing && !asleep) {
            const ez = Math.hypot(fu - .38, (fv - .52) * 1.3) < .062 ? 'L' : Math.hypot(fu - .6, (fv - .52) * 1.3) < .062 ? 'R' : '';
            if (ez && ez !== eyeZone && now - eyeAt > 900) { play([[ez === 'L' ? 'winkL' : 'wink', 650], ['laugh', 900]]); eyeAt = now; }
            eyeZone = ez;
        }
        if (grabbing) {
            pullTX = Math.max(-.08, Math.min(.08, (fu - grabU) * .7));
            pullTY = Math.max(-.08, Math.min(.08, (fv - grabV) * .7));
            grabMoved = Math.max(grabMoved, Math.hypot(pullTX, pullTY));
        }
        wake(now);
    }
    // gaze from where the pointer is relative to the eyes (face space)
    function pickGaze() {
        if (!seen) return 'rest';
        const inside = fu > .22 && fu < .78 && fv > .05 && fv < .98;
        if (!inside && performance.now() - lastMove > 1300) return 'rest';   // pointer resting away from the face: look at the camera
        const dn = Math.hypot(fu - .5, (fv - .6) * 1.2);
        if (dn < .055) return 'nose';
        const db = Math.hypot(fu - .49, (fv - .45) * 1.3);
        if (db < .05) return 'brows';
        const dx = fu - .5, dy = fv - .52;
        const d = Math.hypot(dx, dy);
        if (d < .1) return 'rest';
        const a = Math.atan2(-dy, dx) * 180 / Math.PI;      // 0 = right, 90 = up
        const s = ((Math.round(a / 45) % 8) + 8) % 8;
        return ['right', 'upR', 'up', 'upL', 'left', 'downL', 'down', 'downR'][s];
    }

    /* ---------- Loop ---------- */
    let lastDraw = 0, lostGL = false;
    function frame(now) {
        if (!visible || lostGL) { running = false; return; }
        requestAnimationFrame(frame);
        const busy = fade < 1 || grabbing || Math.abs(tx - px) + Math.abs(ty - py) > .004 || Math.abs(1 - sqX) + Math.abs(1 - sqY) > .002 || wob > .01 || Math.abs(pullX) + Math.abs(pullY) > .002 || Math.abs(hmTarget - hm) > .005;
        if (!busy && now - lastDraw < 32) return;     // ~30 fps while calm
        lastDraw = now;

        px += (tx - px) * .09; py += (ty - py) * .09;
        for (let i = 0; i < 3; i++) tint[i] += (tintTarget[i] - tint[i]) * .12;
        hm += (hmTarget - hm) * .1;
        vSqX += (1 - sqX) * .18; vSqY += (1 - sqY) * .18; vSqX *= .78; vSqY *= .78;
        sqX += vSqX; sqY += vSqY; wob *= .93;
        if (!grabbing) { pullTX = 0; pullTY = 0; }
        pullX += (pullTX - pullX) * (grabbing ? .35 : .16); pullY += (pullTY - pullY) * (grabbing ? .35 : .16);

        // idle behaviour
        const idleFor = now - lastInput;
        if (!reduce && !asleep && !grabbing) {
            if (idleFor > 24000 && !yawned) { yawned = true; play([['yawn', 1500], ['half', 600]]); }
            else if (idleFor > 27000) { asleep = true; queue = []; tx = 0; ty = .12; }
            else if (now > nextIdle && idleFor > 3500) {
                play(IDLE[Math.floor(Math.random() * IDLE.length)]);
                nextIdle = now + 4200 + Math.random() * 3000;
                if (!fine) { fu = .5 + (Math.random() - .5) * .9; fv = .5 + (Math.random() - .5) * .6; tx = (fu - .5) * 1.6; ty = (fv - .5) * 1.2; }
            }
        }
        if (now > nextBlink && !asleep) { blinkUntil = now + 190; nextBlink = now + 2600 + Math.random() * 3600; if (Math.random() < .18) nextBlink = now + 420; }

        let want;
        if (asleep) want = (Math.sin(now / 900) > .985) ? 'half' : 'closed';
        else if (grabbing) {
            const t = now - grabStart, m = grabMoved;
            want = m < .02 ? (t > 900 ? 'annoyed' : 'grimace') : (t > 2600 ? 'shout' : t > 1500 ? 'angry' : t > 600 ? 'annoyed' : 'ouch');
        } else {
            if (queue.length) {
                if (!qUntil) qUntil = now + queue[0][1];
                if (now > qUntil) { queue.shift(); qUntil = queue.length ? now + queue[0][1] : 0; }
            }
            if (queue.length) want = queue[0][0];
            else {
                want = pickGaze();
                if (now < blinkUntil) { const k = blinkUntil - now; want = (k > 140 || k < 55) ? 'half' : 'closed'; }
            }
        }
        setCell(want, want === 'half' || want === 'closed' ? 55 : 110);
        fade = Math.min(1, (now - fadeAt) / fadeDur);

        const w = canvas.width, h = canvas.height;
        gl.viewport(0, 0, w, h);
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform2f(U.lean, 0, 0);
        gl.uniform2f(U.turn, 0, 0);
        gl.uniform2f(U.sq, sqX, sqY);
        gl.uniform2f(U.grab, grabU, grabV);
        gl.uniform2f(U.pull, pullX, pullY);
        gl.uniform1f(U.wob, wob);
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
        host.addEventListener('click', () => { clicks.push(performance.now()); poke(.9); play([[FUN[Math.floor(Math.random() * FUN.length)], 1300]]); });
    }
    host.addEventListener('pointerenter', () => { hovering = true; });
    host.addEventListener('pointerleave', () => { hovering = false; });

    host.addEventListener('pointerdown', e => {
        const now = performance.now();
        pointerAt(e.clientX, e.clientY, now);
        if (!onFace) return;
        grabbing = true; grabU = fu; grabV = fv; grabStart = now; grabMoved = 0;
        host.setPointerCapture && host.setPointerCapture(e.pointerId);
        host.classList.add('grabbing');
        e.preventDefault();
    });
    const release = () => {
        if (!grabbing) return;
        const now = performance.now(), held = now - grabStart, moved = grabMoved;
        grabbing = false; host.classList.remove('grabbing');
        if (moved > .025 || held > 600) {
            // let go after pulling: wobble back, then grumble
            poke(1.2);
            play(held > 1500 ? [['angry', 700], ['annoyed', 900], ['sad', 700]] : [['annoyed', 900], ['skeptic', 700]]);
            clicks = [];
            return;
        }
        const onLips = Math.abs(grabU - .5) < .1 && Math.abs(grabV - .765) < .045;
        const onNose = Math.hypot(grabU - .5, (grabV - .6) * 1.1) < .065;
        if (onLips) { play([['kiss', 1200], ['smile', 600]]); return; }
        if (onNose) {
            clicks = clicks.filter(t => now - t < 1800); clicks.push(now);
            play(clicks.length > 2 ? [['ouch', 700], ['angry', 900], ['annoyed', 700]] : [['ouch', 900], ['annoyed', 600]]);
            return;
        }
        // a click: the next grumpy face in the sequence
        if (now - lastClick > 6000) grumpyAt = 0;      // calmed down after a pause
        lastClick = now;
        play([[GRUMPY[grumpyAt], 1300]]);
        grumpyAt = (grumpyAt + 1) % GRUMPY.length;
    };
    host.addEventListener('pointerup', release);
    const cancel = () => { grabbing = false; host.classList.remove('grabbing'); };
    host.addEventListener('pointercancel', cancel);
    host.addEventListener('lostpointercapture', () => { if (grabbing) release(); });
    window.addEventListener('touchend', () => setTimeout(() => { if (!grabbing) { tx *= .3; ty *= .3; fu = .5; fv = .52; seen = false; } }, 900), { passive: true });

    /* Orbit icons recolour the hair */
    const hex = h => { const n = parseInt(h.replace('#', ''), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
    let activeOrb = null;
    document.querySelectorAll('#face-orbits .orb').forEach(orb => {
        orb.addEventListener('click', () => {
            wake(performance.now());
            if (activeOrb === orb) {
                activeOrb = null; hmTarget = 0; orb.setAttribute('aria-pressed', 'false');
                play([['relief', 900]]);
            } else {
                if (activeOrb) activeOrb.setAttribute('aria-pressed', 'false');
                activeOrb = orb; orb.setAttribute('aria-pressed', 'true');
                const c = getComputedStyle(orb).getPropertyValue('--c').trim() || '#3ee08f';
                tintTarget = hex(c); hmTarget = 1;
                play([['shock', 500], [Math.random() < .5 ? 'proud' : 'bigLaugh', 1000]]);
            }
            poke(.8);
            kick();
        });
    });

    /* ---------- Start ---------- */
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lostGL = true; stage.classList.remove('face-ready'); });
    let extrasStarted = false;
    const extras = () => { if (extrasStarted) return; extrasStarted = true; loadSheet(1).then(() => loadSheet(2)).then(() => loadSheet(3)).catch(() => {}); };
    const begin = () => loadSheet(0).then(() => {
        host.appendChild(canvas);
        size();
        if ('ResizeObserver' in window) new ResizeObserver(size).observe(host);
        else window.addEventListener('resize', size);
        requestAnimationFrame(() => stage.classList.add('face-ready'));
        const now = performance.now();
        nextBlink = now + 1800; nextIdle = now + 8000; lastInput = now;
        if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }).observe(host);
        document.addEventListener('visibilitychange', () => { visible = !document.hidden; kick(); });
        kick();
        // the other 24 expressions load on first interaction, or shortly after
        ['pointerdown', 'pointermove', 'touchstart', 'scroll'].forEach(ev => window.addEventListener(ev, extras, { once: true, passive: true }));
        setTimeout(extras, 3500);
    }).catch(() => {});
    if (document.readyState === 'complete') begin();
    else window.addEventListener('load', begin, { once: true });
})();

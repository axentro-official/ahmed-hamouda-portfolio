/* Clickable work cards: two moving strips of projects on the home tab, and a full preview
   for project and certificate cards (close with X, a click outside, or Esc). */
(() => {
    const projects = [...document.querySelectorAll('#projects .showcase-card')];
    const certs = [...document.querySelectorAll('#certifications .cert-card')];
    const T = () => document.documentElement.lang === 'en'
        ? { close: 'Close', prev: 'Previous', next: 'Next', open: 'Open preview', label: 'Selected work' }
        : { close: 'إغلاق', prev: 'السابق', next: 'التالي', open: 'عرض المعاينة', label: 'أعمال مختارة' };

    /* ---------- Moving strips ---------- */
    const stats = document.querySelector('#home .stats');
    if (stats && projects.length >= 4) {
        const wrap = document.createElement('div');
        wrap.className = 'work-marquee';
        wrap.innerHTML = `<p class="wm-label"><span class="wm-dot" aria-hidden="true"></span><span data-i18n="marquee_label">${T().label}</span></p>`;
        const half = Math.ceil(projects.length / 2);
        [projects.slice(0, half), projects.slice(half)].forEach((group, row) => {
            const strip = document.createElement('div');
            strip.className = 'wm-strip' + (row ? ' wm-rev' : '');
            const track = document.createElement('div');
            track.className = 'wm-track';
            const cards = group.map(card => {
                const i = projects.indexOf(card);
                const img = card.querySelector('img'), h = card.querySelector('h3'), p = card.querySelector('.card-body p');
                const b = document.createElement('button');
                b.type = 'button'; b.className = 'wm-card'; b.dataset.idx = i;
                b.innerHTML = `<span class="wm-img"><img src="${img.getAttribute('src').replace('/projects/', '/projects/thumb/')}" alt="" width="480" height="300" loading="lazy" decoding="async"></span>
                    <span class="wm-info"><span class="wm-title"${h.dataset.i18n ? ` data-i18n="${h.dataset.i18n}"` : ''}>${h.textContent}</span>
                    <span class="wm-sub"${p && p.dataset.i18n ? ` data-i18n="${p.dataset.i18n}"` : ''}>${p ? p.textContent : ''}</span></span>
                    <span class="wm-zoom" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg></span>`;
                b.setAttribute('aria-label', h.textContent);
                return b;
            });
            cards.forEach(c => track.appendChild(c));
            cards.forEach(c => { const d = c.cloneNode(true); d.setAttribute('aria-hidden', 'true'); d.tabIndex = -1; track.appendChild(d); });   // seamless loop
            strip.appendChild(track);
            wrap.appendChild(strip);
        });
        stats.after(wrap);
        wrap.addEventListener('click', e => { const c = e.target.closest('.wm-card'); if (c) open('p', +c.dataset.idx, c); });
    }

    /* ---------- Preview dialog ---------- */
    const dlg = document.createElement('div');
    dlg.className = 'pv';
    dlg.hidden = true;
    dlg.innerHTML = `
        <div class="pv-backdrop" data-close></div>
        <div class="pv-panel" role="dialog" aria-modal="true" aria-labelledby="pv-title" tabindex="-1">
            <button type="button" class="pv-close" data-close><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
            <div class="pv-media"><div class="pv-frame"><div class="pv-bar" aria-hidden="true"><span></span><span></span><span></span></div><img class="pv-img" alt=""></div></div>
            <div class="pv-body">
                <p class="pv-kicker"></p>
                <h3 id="pv-title" class="pv-title"></h3>
                <p class="pv-desc"></p>
                <ul class="pv-feats"></ul>
                <div class="pv-actions"></div>
            </div>
            <div class="pv-nav">
                <button type="button" class="pv-btn pv-prev"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button>
                <span class="pv-count"></span>
                <button type="button" class="pv-btn pv-next"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button>
            </div>
        </div>`;
    document.body.appendChild(dlg);
    const $ = s => dlg.querySelector(s);
    let kind = 'p', at = 0, lastFocus = null;

    function fill() {
        const t = T();
        $('.pv-close').setAttribute('aria-label', t.close);
        $('.pv-prev').setAttribute('aria-label', t.prev);
        $('.pv-next').setAttribute('aria-label', t.next);
        const list = kind === 'p' ? projects : certs;
        const card = list[at];
        const img = card.querySelector('img');
        const pimg = $('.pv-img');
        pimg.classList.remove('pv-in'); void pimg.offsetWidth; pimg.classList.add('pv-in');
        pimg.src = kind === 'c' ? (card.querySelector('.view-cert')?.dataset.img || img.getAttribute('src')) : img.getAttribute('src');
        pimg.alt = img.alt || '';
        dlg.classList.toggle('pv-cert', kind === 'c');
        const title = card.querySelector('h3, h4');
        $('.pv-title').textContent = title ? title.textContent : '';
        const desc = kind === 'p' ? card.querySelector('.card-body p') : card.querySelector('.provider');
        $('.pv-desc').textContent = desc ? desc.textContent : '';
        $('.pv-kicker').textContent = kind === 'p' ? (document.querySelector('#projects-heading')?.textContent || '') : (document.querySelector('#certifications h2')?.textContent || '');
        const feats = $('.pv-feats'); feats.innerHTML = '';
        card.querySelectorAll('.proj-features li').forEach(li => { const n = document.createElement('li'); n.textContent = li.textContent; feats.appendChild(n); });
        const acts = $('.pv-actions'); acts.innerHTML = '';
        card.querySelectorAll('a[href]').forEach(a => { const c = a.cloneNode(true); c.className = 'btn btn-violet btn-sm'; acts.appendChild(c); });
        $('.pv-count').textContent = `${at + 1} / ${list.length}`;
    }
    function open(k, i, from) {
        kind = k; at = i; lastFocus = from || document.activeElement;
        fill();
        dlg.hidden = false;
        document.documentElement.classList.add('pv-open');
        requestAnimationFrame(() => dlg.classList.add('pv-show'));
        $('.pv-close').focus({ preventScroll: true });
    }
    function close() {
        if (dlg.hidden) return;
        dlg.classList.remove('pv-show');
        document.documentElement.classList.remove('pv-open');
        setTimeout(() => { dlg.hidden = true; $('.pv-img').removeAttribute('src'); }, 220);
        if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    }
    function step(d) {
        const n = (kind === 'p' ? projects : certs).length;
        at = (at + d + n) % n; fill();
    }
    dlg.addEventListener('click', e => { if (e.target.closest('[data-close]')) close(); });
    $('.pv-prev').addEventListener('click', () => step(document.documentElement.dir === 'rtl' ? 1 : -1));
    $('.pv-next').addEventListener('click', () => step(document.documentElement.dir === 'rtl' ? -1 : 1));
    document.addEventListener('keydown', e => {
        if (dlg.hidden) return;
        if (e.key === 'Escape') { e.preventDefault(); close(); }
        else if (e.key === 'ArrowRight') step(document.documentElement.dir === 'rtl' ? -1 : 1);
        else if (e.key === 'ArrowLeft') step(document.documentElement.dir === 'rtl' ? 1 : -1);
        else if (e.key === 'Tab') {   // keep focus inside the dialog
            const f = [...dlg.querySelectorAll('button, a[href]')].filter(x => x.offsetParent);
            if (!f.length) return;
            if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
            else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
        }
    });
    let sx = 0, sy = 0;
    $('.pv-media').addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    $('.pv-media').addEventListener('touchend', e => {
        const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) step((dx < 0) !== (document.documentElement.dir === 'rtl') ? 1 : -1);
    }, { passive: true });

    /* make the cards themselves clickable */
    const wire = (list, k) => list.forEach((card, i) => {
        card.classList.add('is-clickable');
        card.tabIndex = 0;
        card.setAttribute('role', 'button');
        card.setAttribute('aria-haspopup', 'dialog');
        card.addEventListener('click', e => { if (e.target.closest('a[href]')) return; e.preventDefault(); open(k, i, card); });
        card.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target === card) { e.preventDefault(); open(k, i, card); } });
    });
    wire(projects, 'p');
    wire(certs, 'c');
    // the old "View" buttons on certificates open the new preview instead of the old image modal
    document.querySelectorAll('.view-cert').forEach(btn => btn.addEventListener('click', e => {
        e.stopImmediatePropagation(); e.preventDefault();
        const card = btn.closest('.cert-card'); open('c', certs.indexOf(card), btn);
    }, true));
})();

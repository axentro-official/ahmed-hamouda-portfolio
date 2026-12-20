/* Tabs: each nav item shows only its own section; long grids are paged */
(() => {
    const ids = ['home', 'projects', 'experience', 'certifications', 'contact'];
    const alias = { '': 'home', top: 'home', home: 'home' };
    const secs = {};
    ids.forEach(id => { const el = document.getElementById(id); if (el) secs[id] = el; });
    if (!secs.home) return;
    document.documentElement.classList.add('tabs-on');

    const nav = document.querySelector('.main-nav');
    if (nav) {
        const bar = document.createElement('nav');
        bar.className = 'tabbar';
        bar.setAttribute('aria-label', 'Sections');
        bar.innerHTML = nav.innerHTML;
        document.body.appendChild(bar);
    }
    // every section has its own clean address: /, /projects, /experience, /certifications, /contact
    const links = [...document.querySelectorAll('.main-nav a, .tabbar a')].filter(a => /^(#|\/)/.test(a.getAttribute('href') || ''));
    const norm = h => {
        const k = (h || '').replace(/^[#/]+/, '').replace(/\/$/, '').replace(/\.html$/, '');
        const id = alias[k] ?? k;
        return secs[id] ? id : null;
    };
    const pathOf = id => id === 'home' ? '/' : '/' + id;
    const HOME_TITLE = 'Ahmed Hamouda | Web & Business Systems Developer';
    const canon = document.querySelector('link[rel="canonical"]');
    const PAGE_TITLES = { projects: 'Projects', experience: 'Experience & Skills', certifications: 'Certifications', contact: 'Contact' };
    let current = null;

    function show(id, push) {
        if (!id || id === current) { if (id) window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
        current = id;
        ids.forEach(k => {
            const el = secs[k]; if (!el) return;
            const on = k === id;
            el.classList.toggle('tab-hidden', !on);
            el.classList.remove('tab-in');
            if (on) { void el.offsetWidth; el.classList.add('tab-in'); }
        });
        links.forEach(a => {
            const on = norm(a.getAttribute('href')) === id;
            a.classList.toggle('active', on);
            if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
        });
        window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
        if (push) history.pushState({ tab: id }, '', pathOf(id));
        {
            document.title = id === 'home' ? HOME_TITLE : PAGE_TITLES[id] + ' | Ahmed Hamouda';
            if (canon) canon.href = location.origin + pathOf(id);
        }
        document.dispatchEvent(new CustomEvent('tabchange', { detail: id }));
    }

    document.addEventListener('click', e => {
        const a = e.target.closest && e.target.closest('a[href]');
        if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank' || a.hasAttribute('download')) return;
        const href = a.getAttribute('href');
        if (!/^(#|\/[a-z]*$)/.test(href)) return;
        const id = norm(href);
        if (!id) return;
        e.preventDefault();
        show(id, true);
        const t = secs[id].querySelector('h1, h2');
        if (t && a.closest('.main-nav, .tabbar')) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }
    });
    const fromUrl = () => { const p = norm(location.pathname); return (p && p !== 'home') ? p : (norm(location.hash) || 'home'); };
    window.addEventListener('popstate', () => show(fromUrl(), false));
    const first = document.documentElement.dataset.tab || fromUrl();
    show(first, false);
    // old #section links move to the clean address of that section
    if (/^#(projects|experience|certifications|contact)$/.test(location.hash)) history.replaceState({ tab: first }, '', pathOf(first));

    /* ---------- Experience / Skills switch ---------- */
    const exp = secs.experience;
    const tl = exp && exp.querySelector('.timeline');
    const sk = exp && exp.querySelector('.skill-groups');
    if (tl && sk) {
        const subt = exp.querySelector('.subsection-title');
        const seg = document.createElement('div');
        seg.className = 'seg'; seg.setAttribute('role', 'tablist');
        seg.innerHTML = '<button type="button" role="tab" class="on" aria-selected="true" data-i18n="nav_experience">Experience</button><button type="button" role="tab" aria-selected="false" data-i18n="skills_title">Skills</button>';
        const title = exp.querySelector('.section-title');
        (title || tl).after(seg);
        if (subt) subt.classList.add('seg-hide');
        sk.hidden = true;
        seg.addEventListener('click', e => {
            const b = e.target.closest('button'); if (!b) return;
            const second = b === seg.lastElementChild;
            seg.querySelectorAll('button').forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); });
            tl.hidden = second; sk.hidden = !second;
            const el = second ? sk : tl; el.classList.remove('pg-in'); void el.offsetWidth; el.classList.add('pg-in');
        });
    }

    /* ---------- Paged grids ---------- */
    const pagers = [];
    function makePager(grid) {
        const items = [...grid.children];
        if (items.length < 4) return;
        const bar = document.createElement('div');
        bar.className = 'pager';
        bar.innerHTML = '<button type="button" class="pager-btn" data-d="-1" aria-label="Previous"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button><div class="pager-dots" role="tablist"></div><button type="button" class="pager-btn" data-d="1" aria-label="Next"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button>';
        grid.after(bar);
        const dots = bar.querySelector('.pager-dots');
        const st = { page: 0, per: 0, pages: 1 };
        const perPage = () => {
            const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length || 1;
            return cols === 1 ? 1 : cols * 2;
        };
        function render(anim) {
            items.forEach((it, i) => {
                const on = Math.floor(i / st.per) === st.page;
                it.hidden = !on;
                if (on && anim) { it.classList.remove('pg-in'); void it.offsetWidth; it.classList.add('pg-in'); }
            });
            dots.querySelectorAll('button').forEach((b, i) => { b.classList.toggle('on', i === st.page); b.setAttribute('aria-selected', i === st.page); });
            bar.querySelector('[data-d="-1"]').disabled = st.page === 0;
            bar.querySelector('[data-d="1"]').disabled = st.page >= st.pages - 1;
            bar.hidden = st.pages < 2;
        }
        function layout() {
            items.forEach(it => { it.hidden = false; });
            const per = perPage();
            if (per === st.per && dots.children.length) { render(false); return; }
            st.per = per; st.pages = Math.ceil(items.length / per); st.page = Math.min(st.page, st.pages - 1);
            dots.innerHTML = '';
            for (let i = 0; i < st.pages; i++) {
                const b = document.createElement('button');
                b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-label', String(i + 1));
                b.addEventListener('click', () => go(i));
                dots.appendChild(b);
            }
            render(false);
        }
        function go(p) {
            p = Math.max(0, Math.min(st.pages - 1, p));
            if (p === st.page) return;
            st.page = p; render(true);
            const top = grid.getBoundingClientRect().top;
            if (top < 70) window.scrollBy({ top: top - 90, behavior: 'smooth' });
        }
        bar.addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (b) go(st.page + +b.dataset.d); });
        let sx = 0, sy = 0;
        grid.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
        grid.addEventListener('touchend', e => {
            const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
            if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) {
                const rtl = document.documentElement.dir === 'rtl';
                go(st.page + ((dx < 0) !== rtl ? 1 : -1));
            }
        }, { passive: true });
        pagers.push(layout);
        layout();
    }
    document.querySelectorAll('.proj-grid, .cert-grid').forEach(makePager);
    let rt;
    window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => pagers.forEach(f => f()), 150); });
    document.addEventListener('tabchange', () => pagers.forEach(f => f()));
})();

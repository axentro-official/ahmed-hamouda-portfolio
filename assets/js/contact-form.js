/* Portfolio contact form: hiring, remote work, freelance or Axentro services -> Telegram */
(() => {
    const root = document.getElementById('contact-form-root');
    if (!root) return;
    const ENDPOINT = '/api/contact';
    const T = {
        ar: {
            title: 'ابعتلي رسالتك',
            sub: 'سواء عرض توظيف، شغل عن بُعد، أو مشروع من خدمات Axentro، املا البيانات وهرد عليك في أقرب وقت.',
            type: 'نوع الطلب',
            types: { job: 'توظيف بدوام كامل', remote: 'عمل عن بُعد', freelance: 'فريلانس / مشروع', axentro: 'خدمة من Axentro', other: 'استفسار آخر' },
            name: 'الاسم', namePh: 'اسمك بالكامل',
            company: 'الشركة / الجهة', companyPh: 'اسم الشركة (اختياري)',
            phone: 'الموبايل / واتساب', phonePh: '01xxxxxxxxx  |  +971…',
            email: 'البريد الإلكتروني', emailPh: 'name@company.com',
            role: 'الوظيفة أو المشروع', rolePh: 'مثال: مطور ويب، نظام مبيعات… (اختياري)',
            msg: 'الرسالة', msgPh: 'اكتب تفاصيل العرض أو المشروع، والمطلوب، والموعد المناسب…',
            optional: '(اختياري)',
            send: 'إرسال', sending: 'جاري الإرسال…',
            okTitle: 'تم إرسال رسالتك ✅', okText: 'شكرًا يا {name}، وصلتني رسالتك وهتواصل معاك قريب.', again: 'إرسال رسالة أخرى',
            eName: 'اكتب اسمك.', ePhone: 'اكتب رقم موبايل صحيح.', eEmail: 'البريد الإلكتروني مش صحيح.', eMsg: 'اكتب رسالتك (10 حروف على الأقل).',
            eRate: 'رسائل كتير ورا بعض. استنى دقيقة وجرّب تاني.', eNet: 'حصلت مشكلة في الإرسال. جرّب تاني أو كلمني على واتساب.'
        },
        en: {
            title: 'Send me a message',
            sub: 'A job offer, remote work, or a project with Axentro: fill in the details and I will get back to you soon.',
            type: 'Inquiry type',
            types: { job: 'Full-time role', remote: 'Remote work', freelance: 'Freelance / project', axentro: 'Axentro service', other: 'Other' },
            name: 'Name', namePh: 'Your full name',
            company: 'Company / organisation', companyPh: 'Company name (optional)',
            phone: 'Phone / WhatsApp', phonePh: 'e.g. +20 1xx xxx xxxx',
            email: 'Email', emailPh: 'name@company.com',
            role: 'Role or project', rolePh: 'e.g. Web developer, sales system… (optional)',
            msg: 'Message', msgPh: 'Tell me about the role or project, what you need and your timeline…',
            optional: '(optional)',
            send: 'Send message', sending: 'Sending…',
            okTitle: 'Message sent ✅', okText: 'Thanks {name}, I received your message and will be in touch soon.', again: 'Send another message',
            eName: 'Please enter your name.', ePhone: 'Please enter a valid phone number.', eEmail: 'This email address is not valid.', eMsg: 'Please write a message (at least 10 characters).',
            eRate: 'Too many messages in a row. Please wait a minute and try again.', eNet: 'Something went wrong. Please try again or reach me on WhatsApp.'
        }
    };
    const lang = () => (document.documentElement.lang === 'en' ? 'en' : 'ar');
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    let state = { type: 'job', sent: false, sentName: '' };
    let draft = {};

    function render() {
        const t = T[lang()];
        if (state.sent) {
            root.innerHTML = `<div class="cf-success" role="status" tabindex="-1"><div class="cf-ok-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg></div><h3>${t.okTitle}</h3><p>${esc(t.okText.replace('{name}', state.sentName))}</p><button type="button" class="btn btn-ghost cf-again">${t.again}</button></div>`;
            root.querySelector('.cf-again').addEventListener('click', () => { state.sent = false; draft = {}; render(); });
            return;
        }
        const chips = Object.entries(t.types).map(([k, v]) =>
            `<label class="cf-chip"><input type="radio" name="type" value="${k}" ${state.type === k ? 'checked' : ''}><span>${v}</span></label>`).join('');
        root.innerHTML = `
        <form class="cf glass-card" novalidate>
            <div class="cf-head"><h3>${t.title}</h3><p>${t.sub}</p></div>
            <fieldset class="cf-types"><legend>${t.type}</legend><div class="cf-chips">${chips}</div></fieldset>
            <div class="cf-grid">
                <div class="cf-field"><label for="cf-name">${t.name}</label><input id="cf-name" name="name" autocomplete="name" placeholder="${t.namePh}" required maxlength="100"><small class="cf-err" data-for="name"></small></div>
                <div class="cf-field"><label for="cf-company">${t.company}</label><input id="cf-company" name="company" autocomplete="organization" placeholder="${t.companyPh}" maxlength="120"></div>
                <div class="cf-field"><label for="cf-phone">${t.phone}</label><input id="cf-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr" placeholder="${t.phonePh}" required maxlength="40"><small class="cf-err" data-for="phone"></small></div>
                <div class="cf-field"><label for="cf-email">${t.email} <span class="cf-opt">${t.optional}</span></label><input id="cf-email" name="email" type="email" inputmode="email" autocomplete="email" dir="ltr" placeholder="${t.emailPh}" maxlength="150"><small class="cf-err" data-for="email"></small></div>
                <div class="cf-field cf-full"><label for="cf-role">${t.role}</label><input id="cf-role" name="role" placeholder="${t.rolePh}" maxlength="120"></div>
                <div class="cf-field cf-full"><label for="cf-msg">${t.msg}</label><textarea id="cf-msg" name="message" rows="5" placeholder="${t.msgPh}" required maxlength="2500"></textarea><small class="cf-err" data-for="message"></small></div>
            </div>
            <input class="cf-hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
            <div class="cf-actions"><button type="submit" class="btn btn-violet cf-submit"><span>${t.send}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/></svg></button><p class="cf-status" role="alert"></p></div>
        </form>`;
        const form = root.querySelector('form');
        // keep what was typed when the language switches
        Object.entries(draft).forEach(([k, v]) => { if (form.elements[k] && k !== 'type') form.elements[k].value = v; });
        form.addEventListener('input', e => { if (e.target.name) draft[e.target.name] = e.target.value; if (e.target.name === 'type') state.type = e.target.value; });
        form.addEventListener('submit', e => submit(e, form));
    }

    function submit(e, form) {
        e.preventDefault();
        const t = T[lang()];
        const v = n => (form.elements[n] ? form.elements[n].value.trim() : '');
        const errs = {};
        if (v('name').length < 2) errs.name = t.eName;
        if (v('phone').replace(/\D/g, '').length < 8) errs.phone = t.ePhone;
        if (v('email') && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v('email'))) errs.email = t.eEmail;
        if (v('message').length < 10) errs.message = t.eMsg;
        form.querySelectorAll('.cf-err').forEach(el => { el.textContent = errs[el.dataset.for] || ''; });
        form.querySelectorAll('input,textarea').forEach(el => el.setAttribute('aria-invalid', errs[el.name] ? 'true' : 'false'));
        const first = Object.keys(errs)[0];
        if (first) { form.elements[first].focus(); return; }

        const btn = form.querySelector('.cf-submit'), status = form.querySelector('.cf-status');
        btn.disabled = true; btn.querySelector('span').textContent = t.sending; status.textContent = '';
        const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
        const timer = setTimeout(() => ctrl && ctrl.abort(), 20000);
        fetch(ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ type: state.type, name: v('name'), company: v('company'), phone: v('phone'), email: v('email'), role: v('role'), message: v('message'), website: v('website'), language: lang() }),
            signal: ctrl ? ctrl.signal : undefined
        }).then(r => r.json().catch(() => ({})).then(j => ({ s: r.status, j })))
            .then(({ s, j }) => {
                clearTimeout(timer);
                if (s === 200 && j.ok) {
                    state.sent = true; state.sentName = v('name').split(/\s+/)[0];
                    render();
                    const box = root.querySelector('.cf-success'); if (box) box.focus();
                    return;
                }
                throw { s };
            })
            .catch(err => {
                clearTimeout(timer);
                btn.disabled = false; btn.querySelector('span').textContent = t.send;
                status.textContent = err && err.s === 429 ? t.eRate : t.eNet;
            });
    }

    render();
    new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
})();

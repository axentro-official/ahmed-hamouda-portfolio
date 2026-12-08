// Portfolio contact form -> Axentro assistant API -> Telegram bot.
// Runs on Cloudflare Pages Functions (same origin as the portfolio).
const UPSTREAM = 'https://axentro.site/api/assistant/contact';
const TYPES = {
    job: 'توظيف بدوام كامل',
    remote: 'عمل عن بُعد (Remote)',
    freelance: 'فريلانس / مشروع مؤقت',
    axentro: 'خدمة من Axentro',
    other: 'استفسار آخر'
};
const clean = (s, max) => String(s || '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);
const reply = (data, status = 200) => new Response(JSON.stringify(data), {
    status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }
});

export async function onRequestPost({ request }) {
    const origin = request.headers.get('Origin') || '';
    if (origin && !/^https:\/\/([a-z0-9-]+\.)?ahmed-hamouda-portfolio\.pages\.dev$|^https:\/\/ahmed\.axentro\.site$/.test(origin)) {
        return reply({ ok: false, error: 'forbidden' }, 403);
    }
    if ((request.headers.get('Content-Length') | 0) > 12000) return reply({ ok: false, error: 'too_large' }, 413);
    let b;
    try { b = await request.json(); } catch (e) { return reply({ ok: false, error: 'invalid_form' }, 400); }
    if (b.website) return reply({ ok: true });              // honeypot

    const type = TYPES[b.type] || TYPES.other;
    const name = clean(b.name, 100), company = clean(b.company, 120), role = clean(b.role, 120);
    const phone = clean(b.phone, 40), email = clean(b.email, 150), message = clean(b.message, 2500);
    if (name.length < 2 || message.length < 10) return reply({ ok: false, error: 'invalid_form' }, 400);
    if (phone.replace(/\D/g, '').length < 8) return reply({ ok: false, error: 'invalid_form' }, 400);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return reply({ ok: false, error: 'invalid_form' }, 400);

    const details = [
        '💼 من البورتفوليو: ahmed.axentro.site',
        '📌 نوع الطلب: ' + type,
        company ? '🏢 الشركة / الجهة: ' + company : '',
        role ? '🎯 الوظيفة / المشروع: ' + role : '',
        '',
        message
    ].filter((l, i, a) => l !== '' || (i > 0 && a[i - 1] !== '')).join('\n');

    const payload = {
        service: '💼 البورتفوليو | ' + type,
        details, name, phone, email,
        language: b.language === 'en' ? 'en' : 'ar'
    };
    try {
        const r = await fetch(UPSTREAM, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Origin': 'https://axentro.site',
                'Referer': 'https://ahmed.axentro.site/#contact',
                'X-Forwarded-For': request.headers.get('CF-Connecting-IP') || ''
            },
            body: JSON.stringify(payload)
        });
        const j = await r.json().catch(() => ({}));
        if (r.status === 429) return reply({ ok: false, error: 'rate_limited' }, 429);
        if (r.ok && j.ok) return reply({ ok: true });
        return reply({ ok: false, error: j.error || 'upstream_' + r.status }, 502);
    } catch (e) {
        return reply({ ok: false, error: 'network' }, 502);
    }
}

export const onRequest = () => reply({ ok: false, error: 'method_not_allowed' }, 405);

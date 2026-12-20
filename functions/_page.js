// Serves the single-page portfolio at a clean URL (/projects, /experience, ...)
// with that section's own title, description and canonical link, so every
// section is a real, shareable, indexable page.
const SITE = 'https://ahmed.axentro.site';
export const PAGES = {
    projects: {
        title: 'Projects | Ahmed Hamouda',
        desc: 'Websites, online stores and business systems built by Ahmed Hamouda and Axentro: QR ordering, sales and inventory, booking, licensing and dashboards.'
    },
    experience: {
        title: 'Experience & Skills | Ahmed Hamouda',
        desc: 'Ten years of client-facing work in collections, accounts receivable and operations, now building web and business systems as founder of Axentro.'
    },
    certifications: {
        title: 'Certifications | Ahmed Hamouda',
        desc: 'Professional certificates earned by Ahmed Hamouda, web and business systems developer and founder of Axentro.'
    },
    contact: {
        title: 'Contact | Ahmed Hamouda',
        desc: 'Hire Ahmed Hamouda for a full-time or remote role, or start a website or business-system project with Axentro.'
    }
};

class Attr {
    constructor(attr, value) { this.attr = attr; this.value = value; }
    element(el) { el.setAttribute(this.attr, this.value); }
}

export async function render({ request, env }, id) {
    const u = new URL(request.url);
    if (u.pathname.endsWith('/')) return Response.redirect(SITE + '/' + id + u.search, 301);
    const page = PAGES[id];
    const res = await env.ASSETS.fetch(new URL('/', request.url));
    if (!page || !res.ok) return res;
    const url = SITE + '/' + id;
    const out = new HTMLRewriter()
        .on('html', new Attr('data-tab', id))
        // show this section in the first paint, before any script runs
        .on('section#home', { element(el) { el.setAttribute('class', (el.getAttribute('class') || '') + ' tab-hidden'); } })
        .on('section#' + id, { element(el) { el.setAttribute('class', (el.getAttribute('class') || '').replace(/\s*tab-hidden/g, '')); } })
        .on('title', { element(el) { el.setInnerContent(page.title); } })
        .on('meta[name="description"]', new Attr('content', page.desc))
        .on('link[rel="canonical"]', new Attr('href', url))
        .on('meta[property="og:url"]', new Attr('content', url))
        .on('meta[property="og:title"]', new Attr('content', page.title))
        .on('meta[name="twitter:title"]', new Attr('content', page.title))
        .on('meta[property="og:description"]', new Attr('content', page.desc))
        .on('meta[name="twitter:description"]', new Attr('content', page.desc))
        .transform(res);
    const h = new Headers(out.headers);
    h.set('Cache-Control', 'public, max-age=0, must-revalidate');
    return new Response(out.body, { status: 200, headers: h });
}

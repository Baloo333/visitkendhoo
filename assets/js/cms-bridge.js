/**
 * VISUAL CMS BRIDGE
 * This script allows the static site to be data-driven while remaining
 * fully functional as a static site.
 */

async function initCMS() {
  const pathParts = window.location.pathname.split('/');
  let page = pathParts.pop().replace('.html', '') || 'index';
  if (page === 'index') page = 'home';

  const dataPath = `data/${page}.yml`;
  const siteDataPath = 'data/site.yml';

  try {
    if (typeof jsyaml === 'undefined') {
        await loadScript('https://cdnjs.cloudflare.com/ajax/libs/js-yaml/4.1.0/js-yaml.min.js');
    }

    const [pageData, siteData] = await Promise.all([
      // the credits page has no data file of its own
      page === 'credits' ? null : fetchData(dataPath),
      fetchData(siteDataPath)
    ]);

    if (siteData) applySiteData(siteData);
    if (pageData) applyPageData(pageData, page);

    // Refresh reveal animations after content injection
    document.querySelectorAll('.reveal:not(.is-visible)').forEach(el => {
        if (window.observer) window.observer.observe(el);
        else el.classList.add('is-visible');
    });

    // Injected lists change the page height, so jump to the #section again
    jumpToSection();

  } catch (e) {
    console.log('CMS Bridge: Operating in static mode.', e);
  }
}

async function fetchData(path) {
  try {
    // always check for a newer copy, so CMS edits show up straight away
    const res = await fetch(path, { cache: 'no-cache' });
    if (!res.ok) return null;
    const text = await res.text();
    return jsyaml.load(text);
  } catch(e) { return null; }
}

// Makes CMS text safe to place inside HTML
function esc(value) {
    return String(value == null ? '' : value)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function icon(name) {
    return `<span class="material-symbols-outlined" aria-hidden="true">${name}</span>`;
}

// Picks an icon from words in a title; the first match wins
function pickIcon(text, rules, fallback) {
    const match = rules.find(([pattern]) => pattern.test(text || ''));
    return match ? match[1] : fallback;
}

function applySiteData(data) {
    document.querySelectorAll('[data-cms-site]').forEach(el => {
        const key = el.dataset.cmsSite;
        if (data[key]) {
            if (el.tagName === 'A' && key === 'contact_email') el.href = `mailto:${data[key]}`;
            el.textContent = data[key];
        }
    });
}

function applyPageData(data, page) {
    if (data.hero) {
        // Home hero. Inner-page banners are filled by the data-cms fallback below.
        const heroSection = document.querySelector('section.relative.min-h-screen');
        if (heroSection) {
            if (data.hero.image) {
                const img = heroSection.querySelector('img, .bg-cover');
                if (img) {
                    if (img.tagName === 'IMG') img.src = data.hero.image;
                    else img.style.backgroundImage = `url('${data.hero.image}')`;
                }
            }
            const eyebrow = heroSection.querySelector('.font-label-md, .font-label-caps');
            if (eyebrow) eyebrow.textContent = data.hero.eyebrow;
            const h1 = heroSection.querySelector('h1');
            if (h1) {
                const titleText = data.hero.title || '';
                if (data.hero.dhivehi_title) {
                    h1.innerHTML = `${titleText}<span class="block font-headline-md text-headline-md text-secondary-fixed mt-2">${data.hero.dhivehi_title}</span>`;
                } else {
                    h1.textContent = titleText;
                }
            }
            const lede = heroSection.querySelector('p.font-body-lg');
            if (lede) lede.textContent = data.hero.lede;
        }
    }

    // Home Page Specifics
    if (page === 'home') {
        if (data.stats) {
            const statsGrid = document.querySelector('section.py-section-gap .grid.grid-cols-2');
            if (statsGrid) {
                const statCards = statsGrid.querySelectorAll('.bg-surface-container-lowest, .bg-white');
                data.stats.forEach((s, i) => {
                    if (statCards[i]) {
                        const h3 = statCards[i].querySelector('h3');
                        if (h3) h3.textContent = s.value;
                        const p = statCards[i].querySelector('p');
                        if (p) p.textContent = s.label;
                    }
                });
            }
        }
        if (data.experiences) {
            const expCards = document.querySelectorAll('section.bg-surface-container-low .grid .group');
            data.experiences.forEach((exp, i) => {
                if (expCards[i]) {
                    const ic = expCards[i].querySelector('.material-symbols-outlined');
                    if (ic) ic.textContent = exp.icon;
                    const h3 = expCards[i].querySelector('h3');
                    if (h3) h3.textContent = exp.title;
                    const p = expCards[i].querySelector('p');
                    if (p) p.textContent = exp.text;
                    const a = expCards[i].querySelector('a');
                    if (a) {
                        a.innerHTML = `${exp.link_label} <span class="material-symbols-outlined text-[18px]">arrow_forward</span>`;
                        a.href = exp.link_url;
                    }
                }
            });
        }
        if (data.split_sections) {
            const sections = document.querySelectorAll('section[data-split]');
            // Storytelling and Culture sections
            data.split_sections.forEach((sec, i) => {
                const el = sections[i];
                if (el) {
                    const img = el.querySelector('img');
                    if (img) img.src = sec.image;
                    const tagEmoji = el.querySelector('.glass-card span.text-2xl');
                    if (tagEmoji) tagEmoji.textContent = sec.float_tag_emoji || '';
                    const tag = el.querySelector('.glass-card span.font-body-md');
                    if (tag) tag.textContent = sec.float_tag_text || '';
                    const eyebrow = el.querySelector('.font-label-md');
                    if (eyebrow) eyebrow.textContent = sec.eyebrow;
                    const h2 = el.querySelector('h2');
                    if (h2) h2.textContent = sec.title;
                    const p = el.querySelector('p.font-body-lg');
                    if (p) p.textContent = sec.text;
                    const btn = el.querySelector('a.inline-flex');
                    if (btn) {
                        btn.textContent = sec.button_label;
                        btn.href = sec.button_url;
                    }
                }
            });
        }
    }

    // History Page Specifics
    if (page === 'history') {
        if (data.quick_facts) {
            const statsGrid = document.querySelector('#quick-facts-grid');
            if (statsGrid) {
                statsGrid.innerHTML = data.quick_facts.map(fact => `
                    <div class="vk-fact reveal">
                        <h3>${esc(fact.value)}</h3>
                        <p>${esc(fact.label)}</p>
                    </div>
                `).join('');
            }
        }
        if (data.content_sections) {
            const sections = document.querySelectorAll('main section[data-story]');
            const squash = s => String(s || '').replace(/\s+/g, ' ').trim();
            data.content_sections.forEach((sec, i) => {
                const el = sections[i];
                if (el) {
                    const img = el.querySelector('img');
                    if (img && sec.image) img.src = sec.image;
                    const tagLabel = el.querySelector('.vk-tag__label');
                    if (tagLabel && sec.float_tag_text) tagLabel.textContent = sec.float_tag_text;

                    const h2 = el.querySelector('h2');
                    if (h2 && sec.title) h2.textContent = sec.title;
                    // Only the text column: the first paragraph takes the CMS text,
                    // and later paragraphs that merely repeat it are removed.
                    const ps = el.querySelectorAll('.vk-row__body p');
                    if (ps.length && sec.text) {
                        const text = squash(sec.text);
                        ps[0].textContent = sec.text;
                        Array.from(ps).slice(1).forEach(p => {
                            if (text.includes(squash(p.textContent))) p.remove();
                        });
                    }
                }
            });
        }
    }

    // Culture Page Specifics
    if (page === 'culture' && data.remedies) {
        const grid = document.querySelector('#remedies');
        if (grid) {
            const icons = [[/coconut|water|oil/i, 'water_drop'], [/pine|leaf|leaves|herb/i, 'eco'], [/spirit|prayer/i, 'self_improvement']];
            grid.innerHTML = data.remedies.map(r => `
                <article class="vk-card reveal">
                    ${icon(pickIcon(r.name, icons, 'spa'))}
                    <h3>${esc(r.name)}</h3>
                    <p>${esc(r.description)}</p>
                </article>
            `).join('');
        }
    }

    // Explore Page Specifics
    if (page === 'explore' && data.excursions) {
        const list = document.querySelector('#excursions .vk-excursions');
        if (list) {
            const icons = [
                [/snorkel/i, 'scuba_diving'], [/dinner|lunch/i, 'restaurant'], [/fishing/i, 'phishing'],
                [/castaway|sandbank|picnic/i, 'beach_access'], [/hopper/i, 'sailing'], [/resort/i, 'pool'],
                [/spear/i, 'set_meal']
            ];
            list.innerHTML = data.excursions.map(e => `
                <article class="vk-exc reveal">
                    ${icon(pickIcon(e.name, icons, 'waves'))}
                    <div>
                        <h3>${esc(e.name)}</h3>
                        ${e.note ? `<p>${esc(e.note)}</p>` : ''}
                    </div>
                </article>
            `).join('');
        }
    }

    // Plan Page Specifics
    if (page === 'plan') {
        if (data.guesthouses) {
            const grid = document.querySelector('#guesthouse-grid');
            if (grid) {
                grid.innerHTML = data.guesthouses.map(guesthouseCard).join('');
            }
        }
        if (data.ways_to_reach) {
            const ways = document.querySelectorAll('#getting-there .vk-way');
            const emojiIcons = { '✈️': 'flight', '🚤': 'sailing', '⛴️': 'directions_boat' };
            data.ways_to_reach.forEach((w, i) => {
                if (ways[i]) {
                    const ic = ways[i].querySelector('.material-symbols-outlined');
                    if (ic && emojiIcons[w.icon]) ic.textContent = emojiIcons[w.icon];
                    const h3 = ways[i].querySelector('h3');
                    if (h3) h3.textContent = w.title;
                    const p = ways[i].querySelector('p');
                    if (p) p.textContent = w.text;
                }
            });
        }
        if (data.etiquette) {
            const etiquetteGrid = document.querySelector('#etiquette-grid');
            if (etiquetteGrid) {
                etiquetteGrid.innerHTML = data.etiquette.map(e => `
                    <div class="vk-faq__item reveal">
                        ${icon('info')}
                        <div>
                            <h3>${esc(e.question)}</h3>
                            <p>${esc(e.answer)}</p>
                        </div>
                    </div>
                `).join('');
            }
        }
    }

    // Generic data-cms fallback
    document.querySelectorAll('[data-cms]').forEach(el => {
        const path = el.dataset.cms.split('.');
        let value = data;
        for (const key of path) {
            value = value ? value[key] : null;
        }
        if (value && typeof value !== 'object') {
            if (el.tagName === 'IMG') el.src = value;
            else if (path[path.length - 1] === 'image') el.style.backgroundImage = `url('${value}')`;
            else el.textContent = value;
        }
    });
}

// One guesthouse listing: description on the left, contact details on the right.
// Contact fields may sit directly on the entry (CMS) or under "details".
function guesthouseCard(g) {
    const d = g.details || g;
    const website = d.website ? String(d.website).trim() : '';
    const url = website && !/^https?:\/\//i.test(website) ? `https://${website}` : website;
    const shown = website.replace(/^https?:\/\//i, '').replace(/\/$/, '');
    const contacts = [
        d.phone && ['call', `<a href="tel:${esc(String(d.phone).replace(/[^+\d]/g, ''))}">${esc(d.phone)}</a>`],
        d.email && ['mail', `<a href="mailto:${esc(d.email)}">${esc(d.email)}</a>`],
        url && ['language', `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(shown)}</a>`],
        d.address && ['location_on', `<span>${esc(d.address)}</span>`]
    ].filter(Boolean);
    const buttonUrl = g.button_url || url;
    const buttonLabel = g.button_label || 'Visit website';
    return `
        <article class="vk-stay reveal">
            <div class="vk-stay__main">
                <h3>${esc(g.name)}${g.featured ? ' <span class="material-symbols-outlined" title="Featured">star</span>' : ''}</h3>
                <p>${esc(g.description)}</p>
                ${buttonUrl ? `<a class="vk-btn vk-btn--sm" href="${esc(buttonUrl)}" target="_blank" rel="noopener">${esc(buttonLabel)}</a>` : ''}
            </div>
            ${contacts.length ? `
                <div class="vk-stay__contact">
                    <h4>Contact Info</h4>
                    <ul>${contacts.map(([name, html]) => `<li>${icon(name)} ${html}</li>`).join('')}</ul>
                </div>
            ` : ''}
        </article>
    `;
}

// Scrolls to the #section in the address, and once more after fonts and
// photos have settled (unless the visitor has started scrolling).
function jumpToSection() {
    const target = window.location.hash && document.getElementById(window.location.hash.slice(1));
    if (!target) return;
    let touched = false;
    ['wheel', 'touchstart', 'keydown'].forEach(type =>
        window.addEventListener(type, () => { touched = true; }, { once: true, passive: true }));
    const jump = () => { if (!touched) target.scrollIntoView({ behavior: 'instant' }); };
    jump();
    if (document.fonts) document.fonts.ready.then(() => requestAnimationFrame(jump));
    if (document.readyState !== 'complete') window.addEventListener('load', jump, { once: true });
    setTimeout(jump, 700);
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = resolve;
    s.onerror = reject;
    document.head.appendChild(s);
  });
}

document.addEventListener('DOMContentLoaded', initCMS);

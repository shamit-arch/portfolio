// Recruiter-facing views: the monitor's project gallery, the notebook's dossier
// and the plain "quick view". Everything is read from content.js.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const ICONS = {
  github: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 0a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38v-1.34c-2.23.48-2.7-1.07-2.7-1.07-.36-.93-.89-1.17-.89-1.17-.73-.5.05-.49.05-.49.8.06 1.23.83 1.23.83.72 1.22 1.87.87 2.33.66.07-.52.28-.87.5-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48v2.2c0 .21.15.46.55.38A8 8 0 0 0 8 0Z"/></svg>',
  linkedin: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M0 1.15C0 .52.52 0 1.17 0h13.66C15.48 0 16 .52 16 1.15v13.7c0 .63-.52 1.15-1.17 1.15H1.17C.52 16 0 15.48 0 14.85V1.15Zm4.94 12.24V6.17H2.54v7.22h2.4ZM3.74 5.18c.84 0 1.36-.55 1.36-1.25-.02-.71-.52-1.25-1.34-1.25-.82 0-1.36.54-1.36 1.25 0 .7.52 1.25 1.33 1.25h.01Zm4.91 8.21V9.36c0-.22.02-.43.08-.59.18-.43.57-.88 1.23-.88.87 0 1.21.66 1.21 1.63v3.87h2.4V9.25c0-2.22-1.18-3.25-2.76-3.25-1.3 0-1.86.72-2.18 1.22v.03h-.02l.02-.03V6.17h-2.4c.03.68 0 7.22 0 7.22h2.4Z"/></svg>',
  email: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.5" d="M1.5 3.5h13v9h-13zM1.5 3.5 8 9l6.5-5.5"/></svg>',
  resume: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.5" d="M3 1.5h7l3 3v10H3zM10 1.5v3h3M5.5 8h5M5.5 10.5h5M5.5 13h3"/></svg>',
};

/** Pull GitHub / LinkedIn / Email out of content.contact. */
export function contactLinks(c) {
  const find = (re) => c.contact.find((x) => re.test(x.label));
  return [
    { key: 'github', label: 'GitHub', item: find(/github/i) },
    { key: 'linkedin', label: 'LinkedIn', item: find(/linkedin/i) },
    { key: 'email', label: 'Email', item: find(/e-?mail/i) },
  ].filter((l) => l.item);
}

/** Small icon links (GitHub, LinkedIn, Email, Resume). */
export function renderContactRow(c, cls = 'contact-row') {
  const links = contactLinks(c).map(
    (l) => `<a class="${cls}-link" href="${esc(l.item.href)}" ${l.key === 'email' ? '' : 'target="_blank" rel="noopener"'} aria-label="${l.label}">${ICONS[l.key]}<span>${l.label}</span></a>`,
  );
  if (c.profile.resumeUrl) {
    links.push(`<a class="${cls}-link" href="${esc(c.profile.resumePdf || c.profile.resumeUrl)}" target="_blank" rel="noopener">${ICONS.resume}<span>Resume</span></a>`);
  }
  return `<div class="${cls}">${links.join('')}</div>`;
}

function linkButtons(p) {
  const links = p.links || [];
  if (!links.length) return `<span class="pc-private">${p.kind === 'internship' ? 'Code not public' : 'Link coming soon'}</span>`;
  return links
    .map((l) => {
      const live = /live|demo/i.test(l.label);
      return `<a class="pc-btn ${live ? 'pc-live' : 'pc-src'}" href="${esc(l.href)}" target="_blank" rel="noopener">${live ? 'Live demo' : 'Source code'} ↗</a>`;
    })
    .join('');
}

export function projectCard(p) {
  return `
    <article class="pc" style="--pc:${esc(p.color || '#f2b233')}">
      <header>
        <h3>${esc(p.title)}</h3>
        ${p.year ? `<span class="pc-year">${esc(p.year)}</span>` : ''}
      </header>
      <p class="pc-hook">${esc(p.hook || p.description)}</p>
      <ul class="pc-tags">${(p.tags || []).map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
      ${p.built?.length ? `<div class="pc-built"><b>How I built it</b><ul>${p.built.map((b) => `<li>${esc(b)}</li>`).join('')}</ul></div>` : ''}
      <div class="pc-actions">${linkButtons(p)}</div>
    </article>`;
}

const FILTERS = [
  { id: 'all', label: 'All', test: () => true },
  { id: 'real', label: 'Real-world', test: (p) => p.kind === 'client' || p.kind === 'internship' },
  { id: 'ai', label: 'AI', test: (p) => p.kind === 'ai' },
];

/**
 * The wall monitor's project gallery. It is drawn on top of the monitor's glass
 * (main.js keeps it aligned) and powers on like a CRT, then the cards load in one by one.
 */
export function createProjects(el, c) {
  let filter = 'all';
  let offTimer;
  el.innerHTML = `
    <div class="pj-frame" role="dialog" aria-label="Projects">
      <div class="pj-bar">
        <span class="pj-prompt">shamit@desk:~$ <span class="pj-cmd">ls projects/</span><span class="pj-caret"></span></span>
        <div class="pj-filters" role="tablist">
          ${FILTERS.map((f) => `<button role="tab" data-f="${f.id}">${f.label} <small>${c.projects.filter(f.test).length}</small></button>`).join('')}
        </div>
      </div>
      <div class="pj-grid"></div>
      <p class="pj-foot">Open the laptop for the interactive desktop, or <a href="${esc(c.profile.resumeUrl)}" target="_blank" rel="noopener">read my resume ↗</a></p>
    </div>`;
  const grid = el.querySelector('.pj-grid');
  el.querySelector('.pj-filters').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.dataset.f === filter) return;
    filter = b.dataset.f;
    render(0);
  });
  function render(delay) {
    el.querySelectorAll('.pj-filters button').forEach((b) => b.setAttribute('aria-selected', b.dataset.f === filter));
    const f = FILTERS.find((x) => x.id === filter);
    grid.style.setProperty('--base', `${delay}s`);
    grid.innerHTML = c.projects
      .filter(f.test)
      .map((p, i) => projectCard(p).replace('<article class="pc"', `<article class="pc" style="--i:${i};`).replace('" style="--pc', ' --pc'))
      .join('');
    grid.scrollTop = 0;
  }
  return {
    open() {
      clearTimeout(offTimer);
      el.hidden = false;
      el.classList.remove('on', 'off');
      void el.offsetWidth; // restart the power-on animation
      el.classList.add('on');
      render(0.75);
    },
    close() {
      if (el.hidden) return;
      el.classList.remove('on');
      el.classList.add('off');
      offTimer = setTimeout(() => (el.hidden = true), 260);
    },
  };
}

/** The notebook: experience, education, stack and resume, as a sketchbook dossier. */
export function createDossier(el, c) {
  const p = c.profile;
  const groups = c.resume?.skillGroups || [{ name: 'Skills', items: c.skills.map((s) => s.name) }];
  el.innerHTML = `
    <div class="dz-page" role="dialog" aria-label="Experience, skills and resume">
      <div class="dz-kicker">dossier · ${esc(p.location)}</div>
      <h2>${esc(p.name)}</h2>
      <p class="dz-role"><span>${esc(p.role || p.title)}</span>${p.status ? ` <mark>${esc(p.status)}</mark>` : ''}</p>
      <div class="dz-actions">
        <a class="dz-resume" href="${esc(p.resumePdf || p.resumeUrl)}" target="_blank" rel="noopener">${ICONS.resume} Resume (PDF) ↗</a>
        ${renderContactRow({ ...c, profile: { ...p, resumeUrl: '' } }, 'dz-contact')}
      </div>

      <h3>Experience</h3>
      ${(c.experience || []).map((x) => `
        <div class="dz-item">
          <div class="dz-row"><b>${esc(x.role)}</b><span>${esc(x.years)}</span></div>
          <div class="dz-sub">${esc(x.org)}</div>
          <ul>${x.points.map((pt) => `<li>${esc(pt)}</li>`).join('')}</ul>
        </div>`).join('')}

      <h3>Education</h3>
      ${(c.education || []).map((e) => `
        <div class="dz-item">
          <div class="dz-row"><b>${esc(e.degree)}</b><span>${esc(e.years)}</span></div>
          <div class="dz-sub">${esc(e.school)}</div>
          ${e.notes ? `<p>${esc(e.notes)}</p>` : ''}
        </div>`).join('')}

      <h3>Stack</h3>
      ${groups.map((g) => `<div class="dz-stack"><span>${esc(g.name)}</span><ul>${g.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul></div>`).join('')}

      ${c.now ? `<h3>${esc(c.now.heading)}</h3><ul class="dz-now">${c.now.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>` : ''}
      <div class="nb-sign">— scribbled at my desk</div>
    </div>`;
}

const KIND = { client: 'Client work', internship: 'Internship', ai: 'AI project', tool: 'Web app' };

/** Quick-view card: what it is and where to see it. No tech jargon (that lives on the monitor). */
function plainCard(p) {
  const links = (p.links || [])
    .map((l) => `<a href="${esc(l.href)}" target="_blank" rel="noopener">${/live|demo/i.test(l.label) ? 'Visit site' : 'View code'} ↗</a>`)
    .join('');
  return `
    <article class="qc">
      <div class="qc-top">
        <span class="qc-meta">${esc(KIND[p.kind] || 'Project')}${p.year ? ` · ${esc(p.year)}` : ''}</span>
        ${p.stack?.length ? `<ul class="qc-stack" aria-label="Built with">${p.stack.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
      </div>
      <h3>${esc(p.title)}</h3>
      <p>${esc(p.hook || p.description)}</p>
      <div class="qc-links">${links || '<span>Code not public</span>'}</div>
    </article>`;
}

const STATUS = { watching: 'Watching', completed: 'Completed', plan: 'Plan to watch', dropped: 'Dropped' };

/** Quick recruiter view: one scannable page, work first, hobbies last. No WebGL needed. */
export function createPlain(el, c) {
  const p = c.profile;
  const featured = c.projects.filter((x) => x.featured);
  const rest = c.projects.filter((x) => !x.featured);
  el.innerHTML = `
    <div class="plain-inner">
      <div class="plain-top">
        <button class="plain-close">◀ back</button>
        <a class="plain-resume" href="${esc(p.resumePdf || p.resumeUrl)}" target="_blank" rel="noopener">Resume (PDF) ↗</a>
      </div>
      <header class="plain-head">
        <div class="plain-kicker">sketchbook · quick view</div>
        <h1>${esc(p.name)}</h1>
        <p class="plain-role"><span>${esc(p.role || p.title)}</span><span class="plain-loc">${esc(p.location)}</span>${p.status ? ` <mark>${esc(p.status)}</mark>` : ''}</p>
        <p class="plain-lede">${esc(c.resume?.summary || p.tagline)}</p>
        ${renderContactRow(c, 'plain-contact')}
      </header>

      <h2>Selected work</h2>
      <div class="plain-grid">${featured.map(plainCard).join('')}</div>
      ${rest.length ? `<details class="plain-more"><summary>${rest.length} more project${rest.length > 1 ? 's' : ''}</summary><div class="plain-grid">${rest.map(plainCard).join('')}</div></details>` : ''}

      <h2>Experience</h2>
      ${(c.experience || []).map((x) => `<article class="plain-item"><div class="plain-row"><h3>${esc(x.role)}</h3><span>${esc(x.years)}</span></div><p class="plain-sub">${esc(x.org)}</p>
        <ul>${x.points.map((pt) => `<li>${esc(pt)}</li>`).join('')}</ul></article>`).join('')}

      <h2>Education</h2>
      ${(c.education || []).map((e) => `<article class="plain-item"><div class="plain-row"><h3>${esc(e.degree)}</h3><span>${esc(e.years)}</span></div><p class="plain-sub">${esc(e.school)}</p>${e.notes ? `<p>${esc(e.notes)}</p>` : ''}</article>`).join('')}

      <h2>Stack</h2>
      ${(c.resume?.skillGroups || []).map((g) => `<div class="plain-stack"><span>${esc(g.name)}</span><ul>${g.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul></div>`).join('')}

      <h2>Off the keyboard</h2>
      <p>${esc(c.resume?.interests || '')}</p>
      <details class="plain-more"><summary>Drawings &amp; anime log</summary>
        <ul>${(c.drawings || []).map((d) => `<li><a href="${esc(d.src)}" target="_blank" rel="noopener">${esc(d.title)}</a>${d.medium ? ` — ${esc([d.medium, d.year].filter(Boolean).join(', '))}` : ''}</li>`).join('')}</ul>
        <ul>${c.anime.map((a) => `<li>${esc(a.title)} — ${esc(STATUS[a.status] || a.status)}${a.status !== 'plan' ? ` (${a.rating}/10)` : ''}</li>`).join('')}</ul>
      </details>

      <h2>Contact</h2>
      <ul>${c.contact.map((x) => `<li>${esc(x.label)}: <a href="${esc(x.href)}">${esc(x.value.trim())}</a></li>`).join('')}</ul>
      <p class="plain-foot">Prefer the fun version? <button class="plain-close plain-close-inline">Step into my desk →</button></p>
    </div>`;
  // staggered fade-in each time the view opens (pure CSS, keyed off --i)
  [...el.querySelector('.plain-inner').children].forEach((n, i) => n.style.setProperty('--i', Math.min(i, 14)));
  el.querySelectorAll('.qc').forEach((n, i) => n.style.setProperty('--j', i));
}

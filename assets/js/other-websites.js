'use strict';

let allWebsites = [];
const container = document.getElementById('websites-container');
const modal = document.getElementById('website-panel');

function escapeHtml(value = '') {
  return String(value).replace(/[&<>'"]/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
  })[character]);
}

function initials(name = '') {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]).join('').toUpperCase() || '↗';
}

function resolveAssetPath(path = '') {
  const value = String(path).trim();
  if (!value) return '';
  if (/^(?:https?:)?\/\//i.test(value) || value.startsWith('data:') || value.startsWith('/')) return value;
  return `/${value.replace(/^\.\//, '')}`;
}

function renderWebsites() {
  if (!allWebsites.length) {
    container.innerHTML = '<div class="empty-state glass-panel"><h2>No websites available</h2></div>';
    return;
  }

  const grouped = allWebsites.reduce((groups, site) => {
    const category = site.category || 'Other';
    (groups[category] ||= []).push(site);
    return groups;
  }, {});

  container.innerHTML = Object.entries(grouped).map(([category, websites], sectionIndex) => `
    <section class="website-section reveal" style="--reveal-delay:${220 + sectionIndex * 70}ms">
      <div class="section-heading"><div><h2>${escapeHtml(category)}</h2></div></div>
      <div class="website-grid">
        ${websites.map((site) => {
          const index = allWebsites.indexOf(site);
          const tag = site.isModal ? 'button' : 'a';
          const attributes = site.isModal
            ? `type="button" data-modal-index="${index}"`
            : `href="${escapeHtml(site.url)}" target="_blank" rel="noopener noreferrer"`;
          return `<${tag} ${attributes} class="glass-card website-card">
            <div class="website-icon"><img src="${escapeHtml(resolveAssetPath(site.icon))}" alt="" loading="lazy" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span hidden>${escapeHtml(initials(site.name))}</span></div>
            <div class="website-copy"><div class="card-meta">${escapeHtml(site.category || 'Website')}</div><h3>${escapeHtml(site.name)}</h3><p>${escapeHtml(site.description || '')}</p></div>
            <span class="website-arrow" aria-hidden="true">${site.isModal ? '＋' : '↗'}</span>
          </${tag}>`;
        }).join('')}
      </div>
    </section>
  `).join('');

  container.querySelectorAll('[data-modal-index]').forEach((button) => button.addEventListener('click', () => openModal(Number(button.dataset.modalIndex))));
  container.querySelectorAll('img[loading="lazy"]').forEach((image) => {
    if (image.complete) image.classList.add('loaded');
    else image.addEventListener('load', () => image.classList.add('loaded'), { once: true });
  });
  requestAnimationFrame(() => document.getElementById('content')?.classList.add('loaded'));
}

function openModal(index) {
  const site = allWebsites[index];
  if (!site || !modal) return;
  document.getElementById('panel-website-title').textContent = site.name;
  document.getElementById('panel-website-desc').textContent = site.description;
  document.getElementById('panel-website-links').innerHTML = (site.links || []).map((link) => `
    <a href="${escapeHtml(link.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(link.title)}<span>↗</span></a>
  `).join('');
  modal.hidden = false;
  document.body.classList.add('modal-open');
  requestAnimationFrame(() => modal.classList.add('is-open'));
  document.getElementById('modal-close')?.focus();
}

function closeModal() {
  if (!modal) return;
  modal.classList.remove('is-open');
  document.body.classList.remove('modal-open');
  window.setTimeout(() => { modal.hidden = true; }, 240);
}

fetch('/data/otherwebsites.json')
  .then((response) => { if (!response.ok) throw new Error(`HTTP ${response.status}`); return response.json(); })
  .then((data) => { allWebsites = Array.isArray(data) ? data : []; renderWebsites(); })
  .catch((error) => {
    console.error('Could not load websites:', error);
    container.innerHTML = '<div class="empty-state glass-panel"><h2>Websites unavailable</h2><p>Serve the project through a local web server or GitHub Pages so JSON files can be loaded.</p></div>';
  });

document.getElementById('modal-close')?.addEventListener('click', closeModal);
modal?.addEventListener('click', (event) => { if (event.target === modal) closeModal(); });
document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !modal?.hidden) closeModal(); });

(() => {
  const DATA_URL = '/data/mods.json';
  const PLACEHOLDER = '/assets/images/mod-placeholder.webp';
  const BASE_TITLE = document.title;
  const state = { mods: [], visible: [], query: '', category: 'All', activeMod: null };

  const els = {
    grid: document.querySelector('#mods-grid'), empty: document.querySelector('#mods-empty'),
    search: document.querySelector('#mods-search'), filters: document.querySelector('#mods-filters'),
    total: document.querySelector('#mods-total'), count: document.querySelector('#mods-result-count'),
    dialog: document.querySelector('#mod-dialog'), mainImage: document.querySelector('#mod-main-image'),
    thumbs: document.querySelector('#mod-thumbnails'), title: document.querySelector('#mod-dialog-title'),
    category: document.querySelector('#mod-dialog-category'), gameVersion: document.querySelector('#mod-dialog-game-version'),
    description: document.querySelector('#mod-dialog-description'), depsSection: document.querySelector('#mod-dependencies-section'),
    deps: document.querySelector('#mod-dependencies'), versions: document.querySelector('#mod-versions')
  };

  const escapeHtml = (value = '') => String(value).replace(/[&<>'"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
  const asset = (url = '') => !url ? PLACEHOLDER : (/^(https?:|data:|\/)/.test(url) ? url : `/${url.replace(/^\.\//, '')}`);
  const validMods = mods => mods.filter(mod => mod && mod.title && mod.image && mod.image.trim());

  async function init() {
    try {
      const response = await fetch(DATA_URL, { cache: 'no-cache' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      state.mods = validMods(await response.json());
      if (els.total) els.total.textContent = state.mods.length;
      renderFilters();
      update();
      openFromUrl();
    } catch (error) {
      console.error('Could not load mods:', error);
      els.count.textContent = 'Could not load projects.';
      els.empty.hidden = false;
      els.empty.querySelector('h2').textContent = 'Projects could not be loaded';
      els.empty.querySelector('p').textContent = 'Make sure the page is opened through a web server and data/mods.json exists.';
    }
  }

  function renderFilters() {
    const categories = ['All', ...new Set(state.mods.map(mod => mod.category || 'Other'))];
    els.filters.innerHTML = categories.map(category => `<button type="button" class="mods-filter${category === 'All' ? ' is-active' : ''}" data-category="${escapeHtml(category)}">${escapeHtml(category)}</button>`).join('');
  }

  function update() {
    const q = state.query.trim().toLowerCase();
    state.visible = state.mods.filter(mod => {
      const category = mod.category || 'Other';
      const matchCategory = state.category === 'All' || category === state.category;
      const matchQuery = !q || `${mod.title} ${mod.description || ''}`.toLowerCase().includes(q);
      return matchCategory && matchQuery;
    });
    renderCards();
  }

  function renderCards() {
    els.grid.innerHTML = state.visible.map((mod, index) => {
      const globalIndex = state.mods.indexOf(mod);
      const category = mod.category || 'Other';
      const version = mod.gameVersion && mod.gameVersion !== 'N/A' ? mod.gameVersion : '';
      return `<article class="mod-card reveal" style="--reveal-delay:${Math.min(index * 35, 350)}ms">
        <button class="mod-card-button" type="button" data-mod-index="${globalIndex}" aria-label="Open ${escapeHtml(mod.title)} details">
          <div class="mod-card-image"><img src="${escapeHtml(asset(mod.image))}" alt="" loading="lazy" decoding="async" onload="this.classList.add('loaded')" onerror="this.onerror=null;this.src='${PLACEHOLDER}'"><span class="mod-card-category">${escapeHtml(category)}</span></div>
          <div class="mod-card-copy"><h2>${escapeHtml(mod.title)}</h2><div class="mod-card-meta"><span>${version ? `ETS2 ${escapeHtml(version)}` : 'Euro Truck Simulator 2'}</span><span class="mod-card-open">View project <b aria-hidden="true">↗</b></span></div></div>
        </button>
      </article>`;
    }).join('');
    els.empty.hidden = state.visible.length !== 0;
    els.count.textContent = `${state.visible.length} ${state.visible.length === 1 ? 'project' : 'projects'}`;
    requestAnimationFrame(() => document.querySelectorAll('.mod-card.reveal').forEach(el => el.classList.add('is-visible')));
  }

  function openDialog(index, updateUrl = true) {
    const mod = state.mods[index];
    if (!mod) return;
    state.activeMod = mod;
    els.category.textContent = mod.category || 'Other';
    els.title.textContent = mod.title;
    const gameVersion = mod.gameVersion && mod.gameVersion !== 'N/A' ? `ETS2 ${mod.gameVersion}` : '';
    els.gameVersion.textContent = gameVersion;
    els.gameVersion.hidden = !gameVersion;
    els.description.innerHTML = mod.description || '<p>No description is available for this project.</p>';

    const images = (Array.isArray(mod.images) && mod.images.length ? mod.images : [mod.image]).filter(Boolean);
    setMainImage(images[0], mod.title);
    els.thumbs.innerHTML = images.map((image, i) => `<button type="button" class="mod-thumb${i === 0 ? ' is-active' : ''}" data-image="${escapeHtml(asset(image))}" aria-label="Show screenshot ${i + 1}"><img src="${escapeHtml(asset(image))}" alt="" loading="lazy" onload="this.classList.add('loaded')" onerror="this.onerror=null;this.src='${PLACEHOLDER}'"></button>`).join('');
    els.thumbs.hidden = images.length < 2;

    const dependencies = Array.isArray(mod.dependencies) ? mod.dependencies : [];
    els.depsSection.hidden = dependencies.length === 0;
    els.deps.innerHTML = dependencies.map(dep => `<a class="mod-resource-link" href="${escapeHtml(dep.url || '#')}" target="_blank" rel="noopener noreferrer"><span>${escapeHtml(dep.title || 'Dependency')}</span><b>Open ↗</b></a>`).join('');

    let versions = Array.isArray(mod.versions) ? mod.versions : [];
    if (!versions.length && mod.url) versions = [{ label: mod.version || 'Latest version', gameVersion: mod.gameVersion, url: mod.url }];
    els.versions.innerHTML = versions.map((version, i) => `<div class="mod-version-row"><div><strong>${escapeHtml(version.label || 'Latest version')}</strong>${version.gameVersion && version.gameVersion !== 'N/A' ? `<span>Compatible with ETS2 ${escapeHtml(version.gameVersion)}</span>` : ''}${version.changelog ? `<p>${version.changelog}</p>` : ''}</div><a class="${i === 0 ? 'mod-download-primary' : 'mod-download-secondary'}" href="${escapeHtml(version.url || '#')}" target="_blank" rel="noopener noreferrer">Download</a></div>`).join('') || '<p class="mod-no-download">No download is currently available.</p>';

    els.dialog.hidden = false;
    requestAnimationFrame(() => els.dialog.classList.add('is-open'));
    document.body.classList.add('dialog-open');
    document.title = mod.title;
    if (updateUrl) {
      const url = new URL(location.href); url.searchParams.set('mod', mod.title); history.pushState({ mod: mod.title }, '', url);
    }
  }

  function closeDialog(updateUrl = true) {
    if (els.dialog.hidden) return;
    els.dialog.classList.remove('is-open');
    document.body.classList.remove('dialog-open');
    document.title = BASE_TITLE;
    setTimeout(() => { els.dialog.hidden = true; state.activeMod = null; }, 260);
    if (updateUrl) {
      const url = new URL(location.href); url.searchParams.delete('mod'); history.pushState({}, '', url);
    }
  }

  function setMainImage(src, title = '') { els.mainImage.src = asset(src); els.mainImage.alt = title ? `${title} screenshot` : 'Mod screenshot'; }
  function openFromUrl() { const title = new URLSearchParams(location.search).get('mod'); if (!title) return; const index = state.mods.findIndex(mod => mod.title === title); if (index >= 0) openDialog(index, false); }

  els.search?.addEventListener('input', event => { state.query = event.target.value; update(); });
  els.filters?.addEventListener('click', event => { const button = event.target.closest('[data-category]'); if (!button) return; state.category = button.dataset.category; els.filters.querySelectorAll('.mods-filter').forEach(el => el.classList.toggle('is-active', el === button)); update(); });
  els.grid?.addEventListener('click', event => { const button = event.target.closest('[data-mod-index]'); if (button) openDialog(Number(button.dataset.modIndex)); });
  els.dialog?.addEventListener('click', event => { if (event.target.closest('[data-close-dialog]')) closeDialog(); const thumb = event.target.closest('[data-image]'); if (thumb) { setMainImage(thumb.dataset.image, state.activeMod?.title); els.thumbs.querySelectorAll('.mod-thumb').forEach(el => el.classList.toggle('is-active', el === thumb)); } });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') closeDialog(); });
  window.addEventListener('popstate', () => { const title = new URLSearchParams(location.search).get('mod'); if (!title) closeDialog(false); else { const index = state.mods.findIndex(mod => mod.title === title); if (index >= 0) openDialog(index, false); } });
  init();
})();
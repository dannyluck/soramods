// Mods page specific logic
let allMods = [];
let currentCategory = 'all';
let searchQuery = '';
let currentImageIndex = 0;
let currentImages = [];
let imageAutoAdvanceInterval = null;

// Fetch mod data
fetch('data/mods.json')
  .then(r => r.json())
  .then(data => {
    // Filter out mods without images globally if that is the desired default behavior
    allMods = data.filter(mod => mod.image && mod.image.trim() !== "");
    updateDisplay();

    // Check for deep link on load
    const urlParams = new URLSearchParams(window.location.search);
    const modTitle = urlParams.get('mod');
    if (modTitle) {
      const index = allMods.findIndex(m => m.title === modTitle);
      if (index !== -1) {
        setTimeout(() => openPanel(index, false), 100);
      }
    }
  });

function filterMods(btn, category) {
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  currentCategory = category;
  updateDisplay();
}

function handleSearch(e) {
  searchQuery = e.target.value.toLowerCase();
  updateDisplay();
}

function updateDisplay() {
  const filtered = allMods.filter(m => {
    const matchesCategory = currentCategory === 'all' || m.category === currentCategory;
    const matchesSearch = m.title.toLowerCase().includes(searchQuery);
    return matchesCategory && matchesSearch;
  });
  renderMods(filtered);
}

function getWebpSrc(src) {
  if (!src || src.startsWith('http')) return null; // zewnętrzne URL bez WebP
  return src.replace(/\.(png|jpg|jpeg)$/i, '.webp');
}

function renderMods(mods) {
  const placeholder = 'https://placehold.co/600x400/11141b/6b7280?text=No+Image';
  const grid = document.getElementById('mods-grid');

  if (mods.length === 0) {
    grid.innerHTML = `<div class="col-span-full py-20 text-center text-gray-500 italic">No mods found matching your criteria...</div>`;
    return;
  }

  grid.innerHTML = mods
    .map(mod => {
    const globalIndex = allMods.indexOf(mod);
    const modImg = (mod.image && mod.image.trim() !== "") ? mod.image : placeholder;
    const modImgWebp = getWebpSrc(modImg);
    return `
    <div onclick="openPanel(${globalIndex})" class="bg-surface border border-gray-800 rounded-lg overflow-hidden hover:border-accent transition group cursor-pointer">
      <div class="relative">
        <picture>
          ${modImgWebp ? `<source srcset="${modImgWebp}" type="image/webp">` : ''}
          <img src="${modImg}" alt="${mod.title || 'Mod'}" class="w-full h-52 object-cover" decoding="async" loading="lazy" width="600" height="208" onerror="this.onerror=null;this.src='${placeholder}';this.classList.add('loaded');" onload="this.classList.add('loaded')">
        </picture>
        <span class="absolute top-2 left-2 bg-black bg-opacity-70 text-accent text-xs font-semibold tracking-widest uppercase px-2 py-1 rounded">
          ${mod.category || 'Uncategorized'}
        </span>
      </div>
      <div class="p-4">
        <h2 class="text-white font-semibold text-sm leading-snug mb-3 group-hover:text-accent transition">${mod.title || 'Untitled Mod'}</h2>
        <div class="flex justify-end text-sm">
          <span class="text-accent font-semibold tracking-wider">${mod.gameVersion && mod.gameVersion !== 'N/A' ? mod.gameVersion : ''}</span>
        </div>
      </div>
    </div>
  `;
  }).join('');
}

function openPanel(index, updateHistory = true) {
  const mod = allMods[index];
  if (!mod) return;

  const panel = document.getElementById('mod-panel');
  const placeholder = 'https://placehold.co/600x400/11141b/6b7280?text=No+Image';
  
  // Update URL parameter for deep linking
  if (updateHistory) {
    const url = new URL(window.location);
    url.searchParams.set('mod', mod.title);
    window.history.pushState({ modTitle: mod.title }, '', url);
  }

  // Populate content
  document.getElementById('panel-category').textContent = mod.category || 'Uncategorized';
  document.getElementById('panel-title').textContent = mod.title || 'Untitled Mod';
  document.getElementById('panel-description').innerHTML = mod.description || '';

  const mainImg = document.getElementById('panel-main-img');
  const imgs = (mod.images && mod.images.length > 0) ? mod.images : [(mod.image && mod.image.trim() !== "") ? mod.image : placeholder];
  currentImages = imgs;
  currentImageIndex = 0;
  mainImg.onerror = function() { this.onerror = null; this.src = placeholder; };
  mainImg.src = imgs[0];

  document.getElementById('panel-thumbs').innerHTML = imgs.map((src, i) => {
    const webp = getWebpSrc(src);
    return `
    <picture>
      ${webp ? `<source srcset="${(webp && webp.trim() !== "") ? webp : ''}" type="image/webp">` : ''}
      <img src="${(src && src.trim() !== "") ? src : placeholder}" class="panel-thumb ${i === 0 ? 'active' : ''}"
        onclick="setMainImg(this, '${src}')"
        onerror="this.onerror=null;this.src='${placeholder}';">
    </picture>`;
  }).join('');

  // Handle Dependencies
  const depSection = document.getElementById('panel-dependencies-section');
  const depList = document.getElementById('panel-dependencies');
  if (mod.dependencies && mod.dependencies.length > 0) {
    depSection.style.display = 'block';
    depList.innerHTML = mod.dependencies.map(dep => `
      <div class="flex flex-col sm:flex-row sm:items-center justify-between p-3 sm:px-4 sm:py-2.5 rounded-lg bg-red-500/5 border border-dashed border-red-500/30 gap-2 sm:gap-4">
        <span class="text-[13px] font-semibold text-gray-200 break-words">${dep.title}</span>
        <a href="${dep.url}" target="_blank" class="text-accent hover:underline text-xs font-bold uppercase tracking-widest self-start sm:self-auto">Download</a>
      </div>
    `).join('');
  } else {
    depSection.style.display = 'none';
  }

  let versions = mod.versions && mod.versions.length ? mod.versions : [];
  if (versions.length === 0 && mod.url) {
    versions = [{ 
      label: (mod.version && mod.version !== 'N/A' ? `v${mod.version}` : 'Latest Version'), 
      url: mod.url,
      gameVersion: mod.gameVersion 
    }];
  }

  document.getElementById('panel-versions').innerHTML = versions.map((v, i) => `
    <div class="flex flex-col p-3 sm:px-4 sm:py-2.5 rounded-lg bg-[#0d0f14] border border-[#2a2f3d] gap-2">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
            <div class="flex-1">
              <span class="text-[13px] font-semibold text-gray-200">${v.label || 'Latest Version'}</span>
              ${v.gameVersion && v.gameVersion !== 'N/A' ? `<span class="block text-[10px] text-gray-500 font-medium uppercase tracking-wider mt-0.5">Compatible with ${v.gameVersion}</span>` : ''}
            </div>
            <a href="${v.url || '#'}" target="_blank" class="${i === 0 ? 'version-btn-primary' : 'version-btn-secondary'} ${v.url ? '' : 'pointer-events-none opacity-50'} text-center" style="white-space: nowrap; padding: 7px 14px; border-radius: 6px; text-decoration: none; font-size: 13px; font-weight: 600;">
            Download
            </a>
        </div>
        ${v.changelog ? `
          <div class="mt-1 text-[11px] text-gray-400 border-t border-white/5 pt-2 italic">
            <span class="text-accent not-italic font-bold mr-1">Changelog:</span> ${v.changelog}
          </div>` : ''}
    </div>
  `).join('');

  // Start animation
  panel.style.display = 'flex';
  void panel.offsetWidth; // Force reflow
  panel.classList.add('open');
  
  document.body.style.overflow = 'hidden';
  startImageAutoAdvance();
}

function setMainImg(thumb, src) {
  if (thumb.classList.contains('active')) return;
  const img = document.getElementById('panel-main-img');
  img.style.opacity = '0';
  setTimeout(() => { img.src = src; img.style.opacity = '1'; }, 150);
  document.querySelectorAll('.panel-thumb').forEach(t => t.classList.remove('active'));
  thumb.classList.add('active');
  currentImageIndex = Array.from(document.querySelectorAll('.panel-thumb')).indexOf(thumb);
  clearInterval(imageAutoAdvanceInterval);
  startImageAutoAdvance();
}

function startImageAutoAdvance() {
  if (currentImages.length <= 1) return;
  imageAutoAdvanceInterval = setInterval(() => {
    currentImageIndex = (currentImageIndex + 1) % currentImages.length;
    const thumbs = document.querySelectorAll('.panel-thumb');
    if (thumbs[currentImageIndex]) thumbs[currentImageIndex].click();
  }, 5000);
}

function closePanel(updateHistory = true) {
  clearInterval(imageAutoAdvanceInterval);
  const panel = document.getElementById('mod-panel');
  panel.classList.remove('open');

  // Remove URL parameter
  if (updateHistory) {
    const url = new URL(window.location);
    url.searchParams.delete('mod');
    window.history.pushState({}, '', url);
  }

  setTimeout(() => { panel.style.display = 'none'; }, 400);
  document.body.style.overflow = '';
}

function closePanelOnBackdrop(e) {
  if (e.target === document.getElementById('mod-panel')) closePanel();
}

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closePanel();
});

// Handle back/forward buttons to sync UI with URL state
window.addEventListener('popstate', () => {
  const urlParams = new URLSearchParams(window.location.search);
  const modTitle = urlParams.get('mod');
  if (modTitle) {
    const index = allMods.findIndex(m => m.title === modTitle);
    if (index !== -1) openPanel(index, false);
  } else {
    closePanel(false);
  }
});
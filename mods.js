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
    return `
    <div onclick="openPanel(${globalIndex})" class="bg-surface border border-gray-800 rounded-lg overflow-hidden hover:border-accent transition group cursor-pointer">
      <div class="relative">
        <img src="${modImg}" alt="${mod.title || 'Mod'}" class="w-full h-52 object-cover" decoding="async" loading="lazy" onerror="this.onerror=null;this.src='${placeholder}';this.classList.add('loaded');" onload="this.classList.add('loaded')">
        <span class="absolute top-2 left-2 bg-black bg-opacity-70 text-accent text-xs font-semibold tracking-widest uppercase px-2 py-1 rounded">
          ${mod.category || 'Uncategorized'}
        </span>
      </div>
      <div class="p-4">
        <h2 class="text-white font-semibold text-sm leading-snug mb-3 group-hover:text-accent transition">${mod.title || 'Untitled Mod'}</h2>
        <div class="flex justify-between text-sm text-gray-400">
          <span>${mod.version || ''}</span>
          <span class="text-yellow-600">${mod.gameVersion || ''}</span>
        </div>
      </div>
    </div>
  `;
  }).join('');
}

function openPanel(index) {
  const mod = allMods[index];
  if (!mod) return;

  const panel = document.getElementById('mod-panel');
  const placeholder = 'https://placehold.co/600x400/11141b/6b7280?text=No+Image';
  
  // Populate content
  document.getElementById('panel-category').textContent = mod.category || 'Uncategorized';
  document.getElementById('panel-title').textContent = mod.title || 'Untitled Mod';
  document.getElementById('panel-description').textContent = mod.description || '';
  document.getElementById('panel-version').textContent = mod.version || 'N/A';
  document.getElementById('panel-game').textContent = mod.gameVersion ? 'for ETS2 ' + mod.gameVersion : '';

  const mainImg = document.getElementById('panel-main-img');
  const imgs = (mod.images && mod.images.length > 0) ? mod.images : [(mod.image && mod.image.trim() !== "") ? mod.image : placeholder];
  currentImages = imgs;
  currentImageIndex = 0;
  mainImg.onerror = function() { this.onerror = null; this.src = placeholder; };
  mainImg.src = imgs[0];

  document.getElementById('panel-thumbs').innerHTML = imgs.map((src, i) => `
    <img src="${(src && src.trim() !== "") ? src : placeholder}" class="panel-thumb ${i === 0 ? 'active' : ''}"
      onclick="setMainImg(this, '${src}')"
      onerror="this.onerror=null;this.src='${placeholder}';">
  `).join('');

  // Handle Dependencies
  const depSection = document.getElementById('panel-dependencies-section');
  const depList = document.getElementById('panel-dependencies');
  if (mod.dependencies && mod.dependencies.length > 0) {
    depSection.style.display = 'block';
    depList.innerHTML = mod.dependencies.map(dep => `
      <div style="display: flex; align-items: center; justify-content: space-between; padding: 10px 14px; border-radius: 6px; background: rgba(248, 113, 113, 0.05); border: 1px dashed rgba(248, 113, 113, 0.3); gap: 16px;">
        <span style="font-size: 13px; font-weight: 600; color: #e5e7eb;">${dep.title}</span>
        <a href="${dep.url}" target="_blank" class="text-accent hover:underline text-xs font-bold uppercase tracking-widest">Download</a>
      </div>
    `).join('');
  } else {
    depSection.style.display = 'none';
  }

  let versions = mod.versions && mod.versions.length ? mod.versions : [];
  if (versions.length === 0 && mod.url) {
    versions = [{ label: (mod.version || '1.59') + ' (latest)', url: mod.url }];
  }

  document.getElementById('panel-versions').innerHTML = versions.map((v, i) => `
    <div style="display: flex; align-items: center; justify-content: space-between; padding: 10px 14px; border-radius: 6px; background: #0d0f14; border: 1px solid #2a2f3d; gap: 16px;">
        <div>
        <span style="font-size: 13px; font-weight: 600; color: #e5e7eb;">${v.label || 'Version ' + (v.gameVersion || '1.59')}</span>
        ${(v.gameVersion || mod.gameVersion) && v.label !== 'pre-1.59' ? `<span style="font-size: 12px; color: #6b7280; margin-left: 10px;"> ${v.gameVersion || mod.gameVersion}</span>` : ''}
        </div>
        <a href="${v.url || '#'}" target="_blank" class="${i === 0 ? 'version-btn-primary' : 'version-btn-secondary'} ${v.url ? '' : 'pointer-events-none opacity-50'}" style="white-space: nowrap; padding: 7px 14px; border-radius: 6px; text-decoration: none; font-size: 13px; font-weight: 600;">
        Download
        </a>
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

function closePanel() {
  clearInterval(imageAutoAdvanceInterval);
  const panel = document.getElementById('mod-panel');
  panel.classList.remove('open');
  setTimeout(() => { panel.style.display = 'none'; }, 400);
  document.body.style.overflow = '';
}

function closePanelOnBackdrop(e) {
  if (e.target === document.getElementById('mod-panel')) closePanel();
}

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closePanel();
});
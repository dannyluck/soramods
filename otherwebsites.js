// Other Websites page specific logic
let allWebsites = [];

// Fetch website data
fetch('otherwebsites.json')
  .then(r => r.json())
  .then(data => {
    allWebsites = data;
    renderWebsites(allWebsites);
  });

function getWebpSrc(src) {
  if (!src || src.startsWith('http')) return null;
  return src.replace(/\.(png|jpg|jpeg)$/i, '.webp');
}

function renderWebsites(websites) {
  const container = document.getElementById('websites-container');
  const placeholderIcon = 'https://placehold.co/64x64/11141b/6b7280?text=Icon';

  if (!websites || websites.length === 0) {
    container.innerHTML = `<div class="py-20 text-center text-gray-500 italic">No other websites to display.</div>`;
    return;
  }

  const grouped = websites.reduce((acc, site) => {
    const cat = site.category || 'Hosting & Community';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(site);
    return acc;
  }, {});

  container.innerHTML = Object.entries(grouped)
    .map(([category, sites]) => `
      <section>
        <h2 class="text-accent text-xs font-bold tracking-[0.3em] uppercase mb-6 flex items-center gap-4">
          ${category}
          <div class="h-px bg-white/5 flex-1"></div>
        </h2>
        <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          ${sites.map(website => {
            const isModal = website.isModal === true;
            const websiteIcon = (website.icon && website.icon.trim() !== "") ? website.icon : placeholderIcon;
            const iconWebp = getWebpSrc(websiteIcon);
            const clickAction = isModal ? `onclick="event.preventDefault(); openWebsitePanel(${allWebsites.indexOf(website)})"` : "";
            const hrefAttr = isModal ? "#" : website.url;
            
            return `
              <a href="${hrefAttr}" ${clickAction} target="${isModal ? '_self' : '_blank'}" rel="noopener noreferrer" class="block bg-surface border border-gray-800 rounded-lg overflow-hidden hover:border-accent transition group cursor-pointer p-4">
                <div class="flex items-center mb-3 min-w-0">
                  <picture class="flex-shrink-0 mr-3 sm:mr-4">
                    ${iconWebp ? `<source srcset="${iconWebp}" type="image/webp">` : ''}
                    <img src="${websiteIcon}" alt="${website.name || 'Website'} Icon" class="w-10 h-10 sm:w-12 sm:h-12 object-contain rounded" loading="lazy" width="48" height="48" onload="this.classList.add('loaded')" onerror="this.onerror=null;this.src='${placeholderIcon}';this.classList.add('loaded');">
                  </picture>
                  <h2 class="text-white font-semibold text-lg leading-snug group-hover:text-accent transition">${website.name || 'Untitled Website'}</h2>
                </div>
                <p class="text-gray-400 text-sm leading-relaxed">${website.description || 'No description provided.'}</p>
                <span class="mt-3 inline-block text-accent text-xs font-semibold tracking-widest uppercase hover:underline">${isModal ? 'Open List' : 'Visit Site'} &rarr;</span>
              </a>
            `;
          }).join('')}
        </div>
      </section>
    `).join('');
}

function openWebsitePanel(index) {
  const site = allWebsites[index];
  if (!site) return;

  document.getElementById('panel-website-title').textContent = site.name;
  document.getElementById('panel-website-desc').textContent = site.description;
  
  const linksContainer = document.getElementById('panel-website-links');
  linksContainer.innerHTML = (site.links || []).map(link => `
    <a href="${link.url}" target="_blank" class="link-item flex items-center justify-between p-3 sm:p-4 rounded-lg text-white font-medium hover:text-accent group transition-all">
      <span class="text-sm sm:text-base truncate mr-4">${link.title}</span>
      <span class="text-xs opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">&rarr;</span>
    </a>
  `).join('');

  const panel = document.getElementById('website-panel');
  panel.style.display = 'flex';
  void panel.offsetWidth;
  panel.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeWebsitePanel() {
  const panel = document.getElementById('website-panel');
  panel.classList.remove('open');
  setTimeout(() => { panel.style.display = 'none'; }, 400);
  document.body.style.overflow = '';
}

function closeWebsitePanelOnBackdrop(e) {
  if (e.target === document.getElementById('website-panel')) closeWebsitePanel();
}
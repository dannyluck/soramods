'use strict';

(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const transitionDuration = reduceMotion ? 0 : 360;

  // Start hidden before first paint, then reveal after the document is ready.
  if (!reduceMotion) document.body.classList.add('is-page-entering');

  const curtain = document.createElement('div');
  curtain.className = 'page-transition-curtain';
  curtain.setAttribute('aria-hidden', 'true');
  document.body.appendChild(curtain);

  const revealPage = () => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.body.classList.remove('is-page-entering', 'is-page-leaving');
      });
    });
  };

  // pageshow also fires when returning through the browser back-forward cache.
  window.addEventListener('pageshow', revealPage);

  const normalizePath = (value) => {
    const url = new URL(value, window.location.origin);
    let path = url.pathname.replace(/index\.html$/, '');
    if (!path.endsWith('/')) path += '/';
    return path.replace(/\/{2,}/g, '/');
  };

  const shouldTransition = (event, link) => {
    if (event.defaultPrevented || event.button !== 0) return false;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
    if (link.target && link.target !== '_self') return false;
    if (link.hasAttribute('download')) return false;
    if (link.dataset.noTransition !== undefined) return false;

    const href = link.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('javascript:')) return false;

    const destination = new URL(link.href, window.location.href);
    if (destination.origin !== window.location.origin) return false;

    const sameDocument = destination.pathname === window.location.pathname
      && destination.search === window.location.search;
    if (sameDocument && destination.hash) return false;

    return destination.href !== window.location.href;
  };

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href]');
    if (!(link instanceof HTMLAnchorElement) || !shouldTransition(event, link)) return;

    event.preventDefault();
    const destination = link.href;

    if (reduceMotion) {
      window.location.assign(destination);
      return;
    }

    document.body.classList.remove('is-page-entering');
    document.body.classList.add('is-page-leaving');

    window.setTimeout(() => {
      window.location.assign(destination);
    }, transitionDuration - 45);
  });

  document.addEventListener('DOMContentLoaded', () => {
    const content = document.getElementById('content');
    requestAnimationFrame(() => content?.classList.add('loaded'));
    revealPage();

    const currentPath = normalizePath(window.location.href);
    document.querySelectorAll('.nav-link, .mobile-nav-link').forEach((link) => {
      if (!(link instanceof HTMLAnchorElement)) return;
      if (normalizePath(link.href) === currentPath) {
        link.classList.add('nav-link-active');
        link.setAttribute('aria-current', 'page');
      }
    });

    const toggle = document.querySelector('.menu-toggle');
    const menu = document.getElementById('mobile-menu');
    const closeMenu = () => {
      if (!menu || !toggle) return;
      menu.hidden = true;
      toggle.setAttribute('aria-expanded', 'false');
      toggle.classList.remove('is-open');
    };

    toggle?.addEventListener('click', () => {
      if (!menu) return;
      const opening = menu.hidden;
      menu.hidden = !opening;
      toggle.setAttribute('aria-expanded', String(opening));
      toggle.classList.toggle('is-open', opening);
    });

    menu?.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
    window.addEventListener('resize', () => {
      if (window.innerWidth >= 768) closeMenu();
    }, { passive: true });

    document.querySelectorAll('img[loading="lazy"]').forEach((image) => {
      const reveal = () => image.classList.add('loaded');
      if (image.complete) reveal();
      else image.addEventListener('load', reveal, { once: true });
    });

    document.querySelectorAll('[data-hover-src][data-default-src]').forEach((image) => {
      image.addEventListener('mouseenter', () => { image.src = image.dataset.hoverSrc; });
      image.addEventListener('mouseleave', () => { image.src = image.dataset.defaultSrc; });
    });
  });
})();

// Keep footer copyright current.
document.querySelectorAll('[data-current-year]').forEach((node) => { node.textContent = new Date().getFullYear(); });

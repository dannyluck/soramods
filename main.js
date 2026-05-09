// General page transition logic
window.addEventListener('DOMContentLoaded', () => {
    const content = document.getElementById('content');
    if (content) {
        content.classList.add('loaded');
    }

    // Highlight active navbar link
    const currentPath = window.location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('nav a').forEach(link => {
        const href = link.getAttribute('href');
        const isHome = (currentPath === 'index.html' || currentPath === '') && (href === 'index.html' || href === '/');
        
        if (href === currentPath || isHome) {
            link.classList.remove('text-gray-300', 'font-medium');
            link.classList.add('text-accent', 'font-semibold', 'bg-white/5');
            link.classList.remove('hover:text-white', 'hover:font-semibold'); // Remove hover effects from active link
        }
    });

    // Mobile menu toggle logic
    const menuToggle = document.getElementById('menu-toggle');
    const mobileMenu = document.getElementById('mobile-menu');

    if (menuToggle && mobileMenu) {
        menuToggle.addEventListener('click', () => {
            const isOpening = mobileMenu.classList.contains('hidden');
            mobileMenu.classList.toggle('hidden');
            menuToggle.setAttribute('aria-expanded', isOpening);
        });
    }
});

// Automatically close mobile menu if the screen is resized to desktop width
window.addEventListener('resize', () => {
    const mobileMenu = document.getElementById('mobile-menu');
    const menuToggle = document.getElementById('menu-toggle');
    if (window.innerWidth >= 768 && mobileMenu) {
        mobileMenu.classList.add('hidden');
        menuToggle?.setAttribute('aria-expanded', 'false');
    }
});

// Intercept internal links for smooth page transitions
document.querySelectorAll('a').forEach(link => {
    if (link.hostname === window.location.hostname && !link.onclick && link.getAttribute('href') !== '#') {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const href = this.href;
            if (href === window.location.href) return; // Don't reload if clicking current page

            // Ensure mobile menu closes when a link is clicked
            document.getElementById('mobile-menu')?.classList.add('hidden');

            document.getElementById('content')?.classList.remove('loaded');
            setTimeout(() => { window.location.href = href; }, 300);
        });
    }
});
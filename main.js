// General page transition logic
window.addEventListener('DOMContentLoaded', () => {
    const content = document.getElementById('content');
    if (content) {
        content.classList.add('loaded');
    }

    // Highlight active navbar link
    const currentPath = window.location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('nav a').forEach(link => {
        // Handle external links (like Combo) not being highlighted
        const linkPath = link.hostname === window.location.hostname ? link.getAttribute('href') : '';
        if (linkPath === currentPath) {
            link.classList.remove('text-gray-300', 'font-medium');
            link.classList.add('text-accent', 'font-semibold', 'bg-white/5');
            link.classList.remove('hover:text-white', 'hover:font-semibold'); // Remove hover effects from active link
        }
    });
});

// Intercept internal links for smooth page transitions
document.querySelectorAll('a').forEach(link => {
    if (link.hostname === window.location.hostname && !link.onclick && link.getAttribute('href') !== '#') {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const href = this.href;
            if (href === window.location.href) return; // Don't reload if clicking current page
            document.getElementById('content')?.classList.remove('loaded');
            setTimeout(() => { window.location.href = href; }, 300);
        });
    }
});
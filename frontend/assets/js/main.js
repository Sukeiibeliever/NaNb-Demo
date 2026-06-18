document.addEventListener('DOMContentLoaded', function () {
    var navbar = document.querySelector('.navbar-hype');

    if (navbar) {
        window.addEventListener('scroll', function () {
            if (window.scrollY > 80) {
                navbar.classList.add('navbar-scrolled');
            } else {
                navbar.classList.remove('navbar-scrolled');
            }
        });
    }

    document.querySelectorAll('.scroll-nav-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
            var targetId = btn.getAttribute('data-scroll-target');
            var itemSelector = btn.getAttribute('data-scroll-item') || '.product-column-card';
            var scrollEl = document.getElementById(targetId);
            if (!scrollEl) return;
            var card = scrollEl.querySelector(itemSelector);
            var gap = 20;
            var scrollAmount = card ? card.offsetWidth + gap : 260;
            scrollEl.scrollBy({ left: scrollAmount, behavior: 'smooth' });
        });
    });

    document.addEventListener('click', function (e) {
        var btn = e.target.closest('.product-column-wishlist');
        if (!btn || btn.hasAttribute('data-wishlist-id')) return;

        e.preventDefault();
        e.stopPropagation();

        var icon = btn.querySelector('i');
        if (icon) {
            icon.classList.toggle('fa-regular');
            icon.classList.toggle('fa-solid');
            btn.classList.toggle('is-active');
            btn.setAttribute('aria-pressed', btn.classList.contains('is-active') ? 'true' : 'false');
        }
    });

    var revealEls = document.querySelectorAll('.reveal-up');
    if (revealEls.length && 'IntersectionObserver' in window) {
        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

        revealEls.forEach(function (el) { observer.observe(el); });
    } else {
        revealEls.forEach(function (el) { el.classList.add('is-visible'); });
    }
});
document.getElementById("newsletterForm")?.addEventListener("submit", (e) => {
    e.preventDefault();

    const email = e.target.querySelector("input").value;

    let subscribers =
        JSON.parse(localStorage.getItem("newsletterSubscribers")) || [];

    if (!subscribers.includes(email)) {
        subscribers.push(email);
        localStorage.setItem(
            "newsletterSubscribers",
            JSON.stringify(subscribers)
        );

        alert(window.NaNbI18n ? NaNbI18n.t('newsletter.thanks') : "Thanks! You'll be notified about future drops.");
    } else {
        alert(window.NaNbI18n ? NaNbI18n.t('newsletter.exists') : 'This email is already subscribed.');
    }

    e.target.reset();
});
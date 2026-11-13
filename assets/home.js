/* ==========================================================================
   Fiveta — homepage behaviour (index.html only). Loaded after site.js.
   Everything here is progressive enhancement: the page works without it.
   ========================================================================== */
(function () {
    'use strict';

    /* Pause the decorative hero animation while the hero is off-screen */
    var hero = document.querySelector('.hero');
    if (hero && 'IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
            hero.classList.toggle('is-paused', !entries[0].isIntersecting);
        }).observe(hero);
    }

    /* "Surprise me": open a random mood/style category.
       Without JS the link simply jumps to the category list (#genres). */
    var surprise = document.getElementById('surpriseMe');
    if (surprise) {
        surprise.addEventListener('click', function (e) {
            var links = document.querySelectorAll('.mood-grid a[href], .style-grid a[href]');
            if (!links.length) return;
            e.preventDefault();
            var pick = links[Math.floor(Math.random() * links.length)];
            window.location.href = pick.getAttribute('href');
        });
    }
})();

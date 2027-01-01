/* ==========================================================================
   Fiveta Music — shared site behaviour
   Language switching (fa/en), header, mobile menu, reveal-on-scroll,
   stat counters and FAQ accordions. Load at the end of <body>.
   ========================================================================== */
(function () {
    'use strict';

    var root = document.documentElement;
    var STORAGE_KEY = 'language';
    var DEFAULT_LANG = 'fa';

    root.classList.add('js');

    /* ---------- storage (can throw in private mode) ---------- */
    function readLang() {
        var q = /[?&]lang=(fa|en)\b/.exec(location.search);
        if (q) return q[1];                       // shareable links: page.html?lang=en
        try { return localStorage.getItem(STORAGE_KEY) || DEFAULT_LANG; } catch (e) { return DEFAULT_LANG; }
    }
    /* Keep a ?lang= in the address bar in step with the visitor's choice */
    function syncLangParam(lang) {
        if (!/[?&]lang=/.test(location.search) || !window.history.replaceState) return;
        var url = location.href.replace(/([?&]lang=)(fa|en)\b/, '$1' + lang);
        history.replaceState(history.state, '', url);
    }
    function saveLang(lang) {
        try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* ignore */ }
    }

    /* ---------- i18n ----------
       <el data-en="..." data-fa="...">             -> text/HTML content
       <el data-en-label="..." data-fa-label="..."> -> aria-label
       <input data-en-placeholder="..." ...>        -> placeholder          */
    function setLanguage(lang) {
        if (lang !== 'fa' && lang !== 'en') lang = DEFAULT_LANG;
        saveLang(lang);
        root.setAttribute('lang', lang);
        root.setAttribute('dir', lang === 'fa' ? 'rtl' : 'ltr');

        document.querySelectorAll('[data-en]').forEach(function (el) {
            var text = el.getAttribute('data-' + lang);
            if (text == null) return;
            if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') el.placeholder = text;
            else if (el.tagName === 'META') el.setAttribute('content', text);
            else if (el.tagName === 'TITLE') document.title = text;
            else el.innerHTML = text;
        });
        document.querySelectorAll('[data-en-label]').forEach(function (el) {
            var label = el.getAttribute('data-' + lang + '-label');
            if (label) el.setAttribute('aria-label', label);
        });
        document.querySelectorAll('[data-en-placeholder]').forEach(function (el) {
            var ph = el.getAttribute('data-' + lang + '-placeholder');
            if (ph) el.setAttribute('placeholder', ph);
        });
        document.querySelectorAll('[data-lang]').forEach(function (btn) {
            var active = btn.getAttribute('data-lang') === lang;
            btn.setAttribute('aria-pressed', active ? 'true' : 'false');
            btn.classList.toggle('active', active);
        });
        root.classList.remove('i18n-pending');
        syncLangParam(lang);
        document.dispatchEvent(new CustomEvent('languagechange', { detail: { lang: lang } }));
    }
    window.setLanguage = setLanguage;

    document.querySelectorAll('[data-lang]').forEach(function (btn) {
        btn.addEventListener('click', function () { setLanguage(btn.getAttribute('data-lang')); });
    });

    /* ---------- theme: auto (system) / light / dark ----------
       The inline <head> script already applied a saved choice before first paint;
       this wires up the toggle and keeps everything in sync.                     */
    var THEME_KEY = 'theme';
    var MODES = ['auto', 'light', 'dark'];
    var THEME_LABELS = {
        fa: { auto: 'پوسته: خودکار (تنظیمات سیستم)', light: 'پوسته: روشن', dark: 'پوسته: تیره', next: 'تغییر پوسته' },
        en: { auto: 'Theme: automatic (system)', light: 'Theme: light', dark: 'Theme: dark', next: 'Change theme' }
    };
    var darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

    function readTheme() {
        try { var t = localStorage.getItem(THEME_KEY); return MODES.indexOf(t) > -1 ? t : 'auto'; } catch (e) { return 'auto'; }
    }
    function effectiveTheme(mode) {
        return mode === 'auto' ? (darkQuery.matches ? 'dark' : 'light') : mode;
    }
    function currentLang() { return root.getAttribute('lang') === 'en' ? 'en' : 'fa'; }

    function labelThemeToggles(mode) {
        var labels = THEME_LABELS[currentLang()];
        document.querySelectorAll('.theme-toggle').forEach(function (btn) {
            btn.setAttribute('data-mode', mode);
            btn.setAttribute('aria-label', labels[mode] + ' — ' + labels.next);
            btn.setAttribute('title', labels[mode]);
        });
    }

    function applyTheme(mode, animate) {
        if (animate) {
            root.classList.add('theme-transition');
            setTimeout(function () { root.classList.remove('theme-transition'); }, 350);
        }
        if (mode === 'auto') root.removeAttribute('data-theme');
        else root.setAttribute('data-theme', mode);
        var color = effectiveTheme(mode) === 'dark' ? '#0b1020' : '#f6f7fb';
        document.querySelectorAll('meta[name="theme-color"]').forEach(function (m) { m.setAttribute('content', color); });
        labelThemeToggles(mode);
    }

    var toastTimer = null;
    function toast(message) {
        var el = document.getElementById('siteToast');
        if (!el) return;
        el.textContent = message;
        el.classList.add('is-visible');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { el.classList.remove('is-visible'); }, 1800);
    }

    document.querySelectorAll('.theme-toggle').forEach(function (btn) {
        btn.addEventListener('click', function () {
            var next = MODES[(MODES.indexOf(readTheme()) + 1) % MODES.length];
            try {
                if (next === 'auto') localStorage.removeItem(THEME_KEY);
                else localStorage.setItem(THEME_KEY, next);
            } catch (e) { /* ignore */ }
            applyTheme(next, true);
            toast(THEME_LABELS[currentLang()][next]);
        });
    });
    // Follow the OS live while in "auto"
    var onSystemChange = function () { if (readTheme() === 'auto') applyTheme('auto', true); };
    if (darkQuery.addEventListener) darkQuery.addEventListener('change', onSystemChange);
    else if (darkQuery.addListener) darkQuery.addListener(onSystemChange);
    // Re-label when the language changes; sync when another tab changes the theme
    document.addEventListener('languagechange', function () { labelThemeToggles(readTheme()); });
    window.addEventListener('storage', function (e) { if (e.key === THEME_KEY) applyTheme(readTheme(), true); });

    setLanguage(readLang());
    applyTheme(readTheme(), false);

    /* ---------- header: scrolled state ---------- */
    var header = document.getElementById('siteHeader');
    if (header) {
        var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 12); };
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
    }

    /* ---------- active nav link ---------- */
    var here = location.pathname.split('/').pop() || 'index.html';
    if (here.indexOf('.') === -1) here += '.html';
    document.querySelectorAll('.site-nav a').forEach(function (a) {
        var href = (a.getAttribute('href') || '').split('#');
        if (href[1]) return; // in-page anchors are never "current page"
        if (decodeURIComponent(href[0]) === decodeURIComponent(here)) a.setAttribute('aria-current', 'page');
    });

    /* ---------- mobile menu ---------- */
    var menuBtn = document.getElementById('siteMenuBtn');
    var nav = document.getElementById('siteNav');
    var backdrop = document.getElementById('siteNavBackdrop');

    function setMenu(open) {
        if (!menuBtn || !nav) return;
        menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
        nav.classList.toggle('is-open', open);
        document.body.classList.toggle('nav-open', open);
        if (backdrop) {
            if (open) {
                backdrop.hidden = false;
                requestAnimationFrame(function () { backdrop.classList.add('is-visible'); });
            } else {
                backdrop.classList.remove('is-visible');
                setTimeout(function () { if (!nav.classList.contains('is-open')) backdrop.hidden = true; }, 250);
            }
        }
        if (open) {
            var first = nav.querySelector('a');
            if (first) first.focus({ preventScroll: true });
        }
    }
    if (menuBtn && nav) {
        menuBtn.addEventListener('click', function () {
            setMenu(menuBtn.getAttribute('aria-expanded') !== 'true');
        });
        nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
        if (backdrop) backdrop.addEventListener('click', function () { setMenu(false); });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); menuBtn.focus(); }
        });
        window.matchMedia('(min-width: 961px)').addEventListener('change', function (m) { if (m.matches) setMenu(false); });
    }

    /* ---------- reveal on scroll ---------- */
    var reveals = document.querySelectorAll('.reveal');
    if ('IntersectionObserver' in window && reveals.length) {
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) { entry.target.classList.add('is-visible'); io.unobserve(entry.target); }
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
        reveals.forEach(function (el) { io.observe(el); });
    } else {
        reveals.forEach(function (el) { el.classList.add('is-visible'); });
    }

    /* ---------- stat counters: <span data-count="4.9" data-suffix="★"> ---------- */
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function runCounter(el) {
        var target = parseFloat(el.getAttribute('data-count'));
        var suffix = el.getAttribute('data-suffix') || '';
        var decimals = (el.getAttribute('data-count').split('.')[1] || '').length;
        if (isNaN(target)) return;
        if (reduceMotion) { el.textContent = target.toFixed(decimals) + suffix; return; }
        var start = null, duration = 1400;
        function step(ts) {
            if (start === null) start = ts;
            var p = Math.min((ts - start) / duration, 1);
            var eased = 1 - Math.pow(1 - p, 3);
            el.textContent = (target * eased).toFixed(decimals) + suffix;
            if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
    }
    var counters = document.querySelectorAll('[data-count]');
    if ('IntersectionObserver' in window && counters.length) {
        var co = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) { runCounter(entry.target); co.unobserve(entry.target); }
            });
        }, { threshold: 0.6 });
        counters.forEach(function (el) { co.observe(el); });
    }

    /* ---------- FAQ accordion (.faq-item > .faq-question + .faq-answer) ---------- */
    document.querySelectorAll('.faq-item').forEach(function (item, i) {
        var q = item.querySelector('.faq-question');
        var a = item.querySelector('.faq-answer');
        if (!q || !a) return;
        a.id = a.id || 'faq-answer-' + i;
        q.setAttribute('role', 'button');
        q.setAttribute('tabindex', '0');
        q.setAttribute('aria-controls', a.id);
        var sync = function () {
            var open = item.classList.contains('active');
            q.setAttribute('aria-expanded', open ? 'true' : 'false');
            void a.offsetHeight;
            a.style.setProperty('--faq-answer-height', open ? a.scrollHeight + 'px' : '0px');
        };
        var toggle = function () { item.classList.toggle('active'); sync(); };
        q.addEventListener('click', toggle);
        q.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
        });
        sync();
    });
    function resizeOpenFaqs() {
        document.querySelectorAll('.faq-item.active .faq-answer').forEach(function (answer) {
            void answer.offsetHeight;
            answer.style.setProperty('--faq-answer-height', answer.scrollHeight + 'px');
        });
    }
    window.addEventListener('resize', resizeOpenFaqs, { passive: true });
    document.addEventListener('languagechange', resizeOpenFaqs);

    /* ---------- FAQ filter: <input data-faq-search> + <p data-faq-empty> ---------- */
    document.querySelectorAll('[data-faq-search]').forEach(function (input) {
        var scope = input.closest('main') || document;
        var empty = scope.querySelector('[data-faq-empty]');
        var items = Array.prototype.slice.call(scope.querySelectorAll('.faq-item'));
        var groups = Array.prototype.slice.call(scope.querySelectorAll('.faq-group'));
        input.addEventListener('input', function () {
            var q = input.value.trim().toLowerCase();
            var shown = 0;
            items.forEach(function (item) {
                var match = !q || item.textContent.toLowerCase().indexOf(q) !== -1;
                item.hidden = !match;
                if (match) shown++;
                if (q && match) {
                    item.classList.add('active');
                    var btn = item.querySelector('.faq-question');
                    if (btn) btn.setAttribute('aria-expanded', 'true');
                }
            });
            // hide a group heading when none of its questions match
            groups.forEach(function (g) { g.hidden = !g.querySelector('.faq-item:not([hidden])'); });
            if (empty) empty.classList.toggle('is-visible', shown === 0);
        });
    });

    /* ---------- copy to clipboard: <button data-copy="text"> ---------- */
    document.querySelectorAll('[data-copy]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            var text = btn.getAttribute('data-copy');
            var done = function () { toast(currentLang() === 'en' ? 'Copied: ' + text : 'کپی شد: ' + text); };
            if (navigator.clipboard && window.isSecureContext) {
                navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text) && done(); });
            } else if (fallbackCopy(text)) {
                done();
            }
        });
    });
    function fallbackCopy(text) {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
        document.body.removeChild(ta);
        return ok;
    }

    /* ---------- in-page "#id" links: always stay on this page
       (with <base href="/"> on the 404 page they would otherwise go to the home page) */
    document.addEventListener('click', function (e) {
        var a = e.target.closest && e.target.closest('a[href^="#"]');
        if (!a || a.getAttribute('href').length < 2) return;
        var target = document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1)));
        if (!target) return;
        e.preventDefault();
        target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
        if (!target.hasAttribute('tabindex') && !/^(A|BUTTON|INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
        if (history.replaceState) history.replaceState(history.state, '', location.pathname + location.search + '#' + target.id);
    });

    /* ---------- back to top ---------- */
    var toTop = document.getElementById('backToTop');
    if (toTop) {
        var onScrollTop = function () { toTop.classList.toggle('is-visible', window.scrollY > 700); };
        window.addEventListener('scroll', onScrollTop, { passive: true });
        onScrollTop();
        toTop.addEventListener('click', function () {
            window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
            var brand = document.querySelector('.site-header .site-brand');
            if (brand) brand.focus({ preventScroll: true });
        });
    }

    /* ---------- table of contents scroll-spy (.toc a[href^="#"]) ---------- */
    var tocLinks = document.querySelectorAll('.toc a[href^="#"]');
    if ('IntersectionObserver' in window && tocLinks.length) {
        var byId = {};
        tocLinks.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
        var spy = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                tocLinks.forEach(function (a) { a.classList.remove('is-active'); a.removeAttribute('aria-current'); });
                var link = byId[entry.target.id];
                if (link) { link.classList.add('is-active'); link.setAttribute('aria-current', 'true'); }
            });
        }, { rootMargin: '-20% 0px -70% 0px' });
        Object.keys(byId).forEach(function (id) {
            var target = document.getElementById(id);
            if (target) spy.observe(target);
        });
    }
})();

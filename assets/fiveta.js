/* FIVETA: the only script the song and category pages need.
   Part 1: language, theme, header, menu, scroll reveal and back-to-top.
   Part 2: search, lyrics, grid/list and the player.
   jQuery, jPlayer (+ playlist) and pjax are optional; without them a plain <audio> player is used. */

/* ==================== Part 1: page shell ==================== */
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

    /* ---------- back to top ---------- */
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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

})();

/* ==================== Part 2: search, lists and player ==================== */
(function () {
  'use strict';
  var root = document.documentElement, body = document.body;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var store = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };


  var MIN_LEN = 5;
  function searchEls() {
    return {
      form: $('#search-form'), input: $('#searchtext'), btn: $('#searchbutton'),
      clear: $('#ft-search-clear'), hint: $('#ft-search-hint'), bar: $('#ft-pjax-bar'),
      toggle: $('#ft-search-toggle') || $('#search-toggle'),
      container: document.getElementById('pcontent') || document.getElementById('content')
    };
  }
  function setSearchState(state) { /* '' | 'invalid' | 'valid' | 'loading' */
    var e = searchEls(); if (!e.form) return;
    e.form.classList.toggle('is-invalid', state === 'invalid');
    e.form.classList.toggle('is-valid', state === 'valid');
    e.form.setAttribute('aria-busy', String(state === 'loading'));
    if (e.input) e.input.setAttribute('aria-invalid', String(state === 'invalid'));
    if (e.btn) { e.btn.disabled = state === 'loading'; e.btn.classList.toggle('is-loading', state === 'loading'); }
    if (e.bar) e.bar.classList.toggle('is-on', state === 'loading');
  }
  function shakeSearch() {
    var e = searchEls(); if (!e.form) return;
    e.form.classList.remove('shake'); void e.form.offsetWidth; /* restart animation */
    e.form.classList.add('shake');
    setTimeout(function () { e.form.classList.remove('shake'); }, 320);
  }
  function closeSearchPanel() {
    var e = searchEls(), header = $('#siteHeader');
    if (header) header.classList.remove('ft-search-open');
    if (e.toggle) e.toggle.setAttribute('aria-expanded', 'false');
  }
  document.addEventListener('input', function (ev) {
    if (ev.target.id !== 'searchtext') return;
    var e = searchEls(), len = Array.from(ev.target.value.trim()).length;
    if (e.clear) e.clear.hidden = !ev.target.value;
    if (len >= MIN_LEN) setSearchState('valid');
    else if (e.form.classList.contains('is-invalid')) setSearchState('');
  });
  document.addEventListener('click', function (ev) {
    if (!ev.target.closest || !ev.target.closest('#ft-search-clear')) return;
    var e = searchEls(); if (e.input) { e.input.value = ''; e.input.focus(); }
    if (e.clear) e.clear.hidden = true;
    setSearchState('');
  });
  document.addEventListener('submit', function (ev) {
    var form = ev.target.closest && ev.target.closest('#search-form');
    if (!form) return;
    ev.preventDefault(); /* never a full reload from the button */
    var e = searchEls(), query = (e.input.value || '').trim().replace(/\s+/g, ' ');
    if (Array.from(query).length < MIN_LEN) { setSearchState('invalid'); shakeSearch(); e.input.focus(); return; }
    /* the form's action keeps search working when the site is in a subfolder */
    var url = form.getAttribute('action').replace(/\/+$/, '') + '/' + encodeURIComponent(query);
    setSearchState('loading');
    var done = function () { setSearchState(''); closeSearchPanel(); };
    var fallback = function () { window.location.href = url; };
    /* PJAX when available (jQuery + jquery.pjax), container resolved dynamically */
    if (window.jQuery && window.jQuery.pjax && e.container) {
      try {
        window.jQuery(document).one('pjax:end', function () {
          done();
          var main = e.container; /* refetch: PJAX may have replaced it */
          var c = document.getElementById('pcontent') || document.getElementById('content');
          if (c) { c.focus({ preventScroll: true }); window.scrollTo({ top: 0, behavior: 'smooth' }); }
        }).one('pjax:error pjax:timeout', function () { fallback(); });
        window.jQuery.pjax({ url: url, container: '#' + e.container.id, timeout: 5678 });
        return;
      } catch (err) { /* fall through to normal navigation */ }
    }
    fallback(); /* PJAX missing/failed: the button still works */
  });

  document.addEventListener('click', function (e) {
    var s = e.target.closest('#ft-search-toggle');
    if (s) {
      var open = $('#siteHeader').classList.toggle('ft-search-open');
      s.setAttribute('aria-expanded', String(open)); if (open) $('#searchtext').focus();
    }
  });

  function closeSearch() { closeSearchPanel(); }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && $('#siteHeader') && $('#siteHeader').classList.contains('ft-search-open')) { closeSearch(); $('#ft-search-toggle').focus(); }
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('#siteHeader')) closeSearch(); });

  /* Singer page: grid/list and filter */
  function setView(v) {
    var g = $('#ft-song-grid'); if (!g) return;
    g.classList.toggle('is-list', v === 'list');
    $$('.ft-view button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.view === v)); });
  }
  var norm = function (s) { return s.replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/\u200c/g, ' ').toLowerCase().trim(); };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.ft-view button'); if (b) { setView(b.dataset.view); store('ft-view', b.dataset.view); }
  });
  document.addEventListener('input', function (e) {
    if (e.target.id !== 'ft-filter') return;
    var q = norm(e.target.value), shown = 0;
    $$('.ft-item').forEach(function (i) { var ok = norm($('.ft-item-title', i).textContent).indexOf(q) > -1; i.hidden = !ok; if (ok) shown++; });
    $('#ft-empty').hidden = shown > 0;
  });

  /* Lyrics */
  function initLyrics() {
    var ly = $('#ft-lyrics'), more = $('#ft-lyrics-toggle');
    if (ly && more && more.hidden && ly.scrollHeight > 420) { ly.classList.add('is-clamped'); more.hidden = false; }
  }
  document.addEventListener('click', function (e) {
    var more = e.target.closest('#ft-lyrics-toggle'), copy = e.target.closest('#ft-lyrics-copy'), ly = $('#ft-lyrics');
    if (more && ly) {
      var clamped = ly.classList.toggle('is-clamped'), t = more.firstElementChild;
      t.setAttribute('data-fa', clamped ? 'نمایش بیشتر' : 'نمایش کمتر');
      t.setAttribute('data-en', clamped ? 'Show more' : 'Show less');
      t.textContent = t.getAttribute('data-' + root.lang);
      more.setAttribute('aria-expanded', String(!clamped));
    }
    if (copy && ly) {
      var label = $('span', copy);
      var done = function (ok) {
        label.textContent = ok ? (root.lang === 'en' ? 'Copied' : 'کپی شد') : (root.lang === 'en' ? 'Copy failed' : 'کپی نشد');
        setTimeout(function () { label.textContent = label.getAttribute('data-' + root.lang); }, 1800);
      };
      if (navigator.clipboard) navigator.clipboard.writeText(ly.innerText).then(function () { done(true); }, function () { done(false); });
      else done(false);
    }
  });

  /* Suggestions have no audio address in the page. Read it from the song's own page on first use.
     If the server prints data-music on these buttons, this step is skipped. */
  var lookups = {}, wanted = null;
  function lookup(btn) {
    var u = new URL(btn.dataset.song, location.href), path = u.pathname + u.search; /* same origin, so test domains work */
    if (!lookups[path]) {
      lookups[path] = fetch(path).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }).then(function (html) {
        var src = new DOMParser().parseFromString(html, 'text/html').querySelector('.play-now[data-id="' + btn.dataset.id + '"][data-music]');
        if (!src) throw new Error('no audio');
        return { music: src.getAttribute('data-music'), photo: src.getAttribute('data-photo') };
      });
      lookups[path].catch(function () { delete lookups[path]; });
    }
    return lookups[path];
  }
  /* window capture runs first, so the site player only ever sees a button that has its audio address */
  window.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('.play-now');
    if (!btn) return;
    wanted = btn;
    if (btn.dataset.music || !btn.dataset.song) return;
    e.preventDefault(); e.stopImmediatePropagation();
    btn.setAttribute('aria-busy', 'true');
    lookup(btn).then(function (d) {
      btn.removeAttribute('aria-busy');
      btn.setAttribute('data-music', d.music);
      if (d.photo) btn.setAttribute('data-photo', d.photo);
      if (wanted === btn) btn.click(); /* ignore it if another song was chosen meanwhile */
    }).catch(function () {
      btn.removeAttribute('aria-busy');
      if (wanted === btn) location.href = btn.dataset.song; /* could not read it: open the song page */
    });
  }, true);

  /* ===== Site features (from the previous player script) ===== */
  function musicPlaye(dataset) {

      var info={

          // timeOpened:new Date(),
          // timezone:(new Date()).getTimezoneOffset()/60,

          pageon(){return window.location.pathname},
          referrer(){return document.referrer},
          previousSites(){return history.length},

          browserName(){return navigator.appName},
          browserEngine(){return navigator.product},
          browserVersion1a(){return navigator.appVersion},
          browserVersion1b(){return navigator.userAgent},
          browserLanguage(){return navigator.language},
          browserOnline(){return navigator.onLine},
          browserPlatform(){return navigator.platform},
          javaEnabled(){return navigator.javaEnabled()},
          dataCookiesEnabled(){return navigator.cookieEnabled},
          // dataCookies1(){return document.cookie},
          // dataCookies2(){return decodeURIComponent(document.cookie.split(";"))},
          //1 dataStorage(){return window.localStorage},

          sizeScreenW(){return screen.width},
          sizeScreenH(){return screen.height},
          sizeDocW(){return document.width},
          sizeDocH(){return document.height},
          sizeInW(){return innerWidth},
          sizeInH(){return innerHeight},
          sizeAvailW(){return screen.availWidth},
          sizeAvailH(){return screen.availHeight},
          scrColorDepth(){return screen.colorDepth},
          scrPixelDepth(){return screen.pixelDepth},


          // latitude(){return position.coords.latitude},
          // longitude(){return position.coords.longitude},
          // accuracy(){return position.coords.accuracy},
          // altitude(){return position.coords.altitude},
          // altitudeAccuracy(){return position.coords.altitudeAccuracy},
          // heading(){return position.coords.heading},
          // speed(){return position.coords.speed},
          // timestamp(){return position.timestamp},


      };



      const data = new FormData();
      data.append('id', dataset.id);
      data.append('title', dataset.title);
      data.append('music', dataset.music);
      data.append('artist', dataset.artist);
      data.append('time', new Date());
      data.append('page', window.location.href);
      data.append('info', info);


      for (var k in info) {
          if (info.hasOwnProperty(k)) {
          //   user[k] = data[k];



              if (typeof info[k] === "function") {
                  data.append(k, info[k].call(info));
              }else{
                  data.append(k, info[k]);
              }


          }
      }


      fetch('https://fiveta.ir/api/musicPlayNow', {method: 'POST', body: data}).then(response => {
           //console.log(response)
          if (!response.ok){
              throw new Error('Network response was not ok.');
          }
      }).catch(err => console.log(err));
  }

  function onError(message, url, lineNumber){
          const data = new FormData();
          data.append('message', message);
          data.append('url', url);
          data.append('ln', lineNumber);
          fetch('https://fiveta.ir/api/PlayedWrong', {method: 'POST', body: data}).then(response => {
           //console.log(response)
          if (!response.ok){
              throw new Error('Network response was not ok.');
          }
      }).catch(err => console.log(err));
  }
  window.musicPlaye = musicPlaye;

  function updateMediaSessionFromDataset(dataset) {
      if (!('mediaSession' in navigator)) return;

      navigator.mediaSession.metadata = new MediaMetadata({
          title: dataset.title,
          artist: dataset.artist || 'Unknown Artist',
          album: 'FiveTa',
          artwork: [
              {
                  src: dataset.photo,
                  sizes: '512x512',
                  type: 'image/jpeg'
              }
          ]
      });
  }

  window.onerror = function(message, url, lineNumber) {
    //save error and send to server for example.
    onError(message, url, lineNumber);
    return true;
  };

  /* ===== Player: the site's jPlayer playlist; a plain <audio> only if jPlayer did not load ===== */
  var $j = window.jQuery;
  var legacy = !!($j && $j.jPlayer && window.jPlayerPlaylist);
  var audio = legacy ? null : new Audio();
  var myPlaylist = null, current = null;

  var isPlaying = false;
  /* shows which song is playing: card highlight, pause icon, equalizer */
  function mark() {
    var pageSong = $('.ft-song .play-now');
    body.classList.toggle('ft-playing', isPlaying);
    body.classList.toggle('ft-is-playing-song', isPlaying && !!pageSong && current === pageSong.dataset.id);
    $$('.play-now').forEach(function (b) {
      var mine = b.dataset.id === current;
      b.classList.toggle('is-playing', mine && isPlaying);
      var card = b.closest('.ft-item, .ft-sug-item'); if (card) card.classList.toggle('is-current', mine);
    });
  }
  function playing(on) {
    isPlaying = on; mark();
    if (!audio) return;
    $('.jp-play').style.display = on ? 'none' : 'inline-block';
    $('.jp-pause').style.display = on ? 'inline-block' : 'none';
  }
  function showNowPlaying(d) {
    current = d.id;
    body.classList.add('ft-player-open');
    $('#ft-np-title').textContent = d.title || ''; $('#ft-np-artist').textContent = d.artist || '';
    var th = $('#ft-player-thumb'); if (d.photo) th.src = d.photo; th.hidden = !d.photo;
    document.title = 'FiveTa | ' + d.title;
    updateMediaSessionFromDataset(d);
    mark();
  }
  /* ----- Playlist: previously played songs stay, also after moving to another page ----- */
  var KEY = 'ft-playlist', MAX = 50, list = []; /* list is used only without jPlayer */
  function songs() { return myPlaylist ? myPlaylist.playlist : list; }
  function indexInPlaylist(src) {
    for (var i = 0; i < songs().length; i++) if (songs()[i].src === src) return i;
    return -1;
  }
  function toItem(d) {
    /* jPlayer writes title and artist into the list as HTML, so angle brackets are removed */
    var clean = function (t) { return String(t || '').replace(/[<>]/g, ''); };
    var src = d.src || d.music;
    var item = { id: String(d.id), title: clean(d.title), artist: clean(d.artist), photo: d.photo, poster: d.photo, src: src };
    item[/\.m4a(\?|$)/i.test(src) ? 'm4a' : 'mp3'] = src;
    return item;
  }
  function save() {
    var items = songs().slice(-MAX).map(function (m) { return { id: m.id, title: m.title, artist: m.artist, photo: m.photo, src: m.src }; });
    store(KEY, JSON.stringify({ current: current, items: items }));
  }
  function restore() {
    try {
      var saved = JSON.parse(store(KEY)) || {};
      return { current: saved.current, items: (saved.items || []).filter(function (m) { return m && m.src; }).map(toItem) };
    } catch (e) { return { items: [] }; }
  }
  /* without jPlayer: same list markup as jPlayerPlaylist */
  function renderList() {
    var ul = $('#playlist ul'); if (!audio || !ul) return;
    ul.textContent = '';
    list.forEach(function (m, i) {
      var on = m.id === current ? ' jp-playlist-current' : '';
      var li = document.createElement('li'); li.className = on.trim();
      li.innerHTML = '<div><a href="#" class="jp-playlist-item-remove" aria-label="حذف">×</a><a href="#" class="jp-playlist-item' + on + '"></a></div>';
      var a = li.querySelector('.jp-playlist-item'), by = document.createElement('span');
      by.className = 'jp-artist'; by.textContent = m.artist;
      a.textContent = m.title + ' '; a.appendChild(by); li.dataset.index = i; ul.appendChild(li);
    });
  }
  function playAt(i) {
    var m = list[i]; if (!m) return;
    showNowPlaying(m); audio.src = m.src; audio.play().catch(function () { playing(false); });
    renderList(); save();
  }

  function load(btn) {
    var d = btn.dataset, i = indexInPlaylist(d.music);
    store('ft-player-closed', '0');
    /* the button of the current song works as pause / resume */
    if (i >= 0 && current === d.id && body.classList.contains('ft-player-open')) {
      if (myPlaylist) { if (isPlaying) $j('#jplayer_N').jPlayer('pause'); else myPlaylist.play(i); return; }
      if (audio.getAttribute('src')) { if (audio.paused) audio.play(); else audio.pause(); return; }
    }
    if (i < 0) {
      if (myPlaylist) myPlaylist.add(toItem(d)); else list.push(toItem(d));
      i = songs().length - 1;
    }
    if (myPlaylist) { showNowPlaying(songs()[i]); myPlaylist.play(i); save(); } else playAt(i);
    var info = { id: d.id, title: d.title, music: d.music, artist: d.artist };
    setTimeout(function () { musicPlaye(info); }, 987);
  }

  var saved = restore(), last = 0;
  saved.items.forEach(function (m, i) { if (m.id === saved.current) last = i; });
  if (legacy) {
    myPlaylist = new window.jPlayerPlaylist(
      { jPlayer: '#jplayer_N', cssSelectorAncestor: '#jp_container_N' }, saved.items,
      { playlistOptions: { enableRemoveControls: true, autoPlay: false }, /* never start sound on page load */ swfPath: 'js/jPlayer',
        supplied: 'mp3, m4a', smoothPlayBar: true, keyEnabled: true, audioFullScreen: false }
    );
    $j('#jplayer_N')
      .on($j.jPlayer.event.play, function () {
        /* keeps the bar correct after next / previous / auto-advance / playlist click */
        var item = myPlaylist.playlist[myPlaylist.current];
        if (item && item.id !== current) { showNowPlaying(item); save(); }
        playing(true);
      })
      .on($j.jPlayer.event.pause + ' ' + $j.jPlayer.event.ended, function () { playing(false); });
    myPlaylist.current = last; /* jPlayer selects this song when ready, without playing it */
  } else {
    list = saved.items;
    if (list[last]) audio.src = list[last].src;
    audio.preload = 'none';
  }

  /* show the last song (paused) so the previous songs can be reached, unless the user closed the player */
  if (saved.items.length && store('ft-player-closed') !== '1') {
    var m = saved.items[last]; current = m.id;
    body.classList.add('ft-player-open');
    $('#ft-np-title').textContent = m.title; $('#ft-np-artist').textContent = m.artist;
    var thumb = $('#ft-player-thumb'); if (m.photo) { thumb.src = m.photo; thumb.hidden = false; }
  }
  renderList();
  window.addEventListener('pagehide', save);

  document.addEventListener('click', function (e) {
    var remove = e.target.closest('.jp-playlist-item-remove');
    if (myPlaylist) { if (remove) setTimeout(save, 600); return; } /* jPlayer removes after its animation */
    var item = e.target.closest('.jp-playlist-item');
    if (!remove && !item) return;
    e.preventDefault(); e.stopPropagation();
    var i = Number(e.target.closest('li').dataset.index);
    if (item) return playAt(i);
    var gone = list.splice(i, 1)[0];
    if (gone.id === current) { audio.pause(); audio.removeAttribute('src'); }
    renderList(); save();
  }, true);

  /* clicking elsewhere closes the list */
  document.addEventListener('click', function (e) {
    var box = $('#playlist');
    if (box && document.contains(e.target) && !e.target.closest('#playlist, .ft-queue')) box.classList.remove('open'); /* a removed row is not "outside" */
  }, true);

  /* The playlist button is handled here only. Left marked as a Bootstrap dropdown, the site's
     own script toggles the list a second time and it closes at once. */
  $$('.ft-queue, [data-target="#playlist"]').forEach(function (b) {
    b.classList.add('ft-queue'); b.removeAttribute('data-toggle'); b.removeAttribute('data-target');
  });

  document.addEventListener('click', function (e) {
    var p = e.target.closest('.play-now'); if (p && p.dataset.music) load(p);
    if (e.target.closest('.ft-queue')) { e.preventDefault(); $('#playlist').classList.toggle('open'); }
    if (e.target.closest('#ft-player-close')) {
      if (audio) audio.pause(); else $j('#jplayer_N').jPlayer('pause');
      body.classList.remove('ft-player-open');
      store('ft-player-closed', '1');
    }
  }, true);
  document.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.jp-controls a')) { e.preventDefault(); e.target.click(); }
  });

  if (audio && $('.jp-seek-bar')) {
    var shuffle = false, repeat = false;
    var step = function (n) {
      if (!list.length) return;
      var i = list.findIndex(function (m) { return m.id === current; });
      if (shuffle && list.length > 1) {
        var r; do { r = Math.floor(Math.random() * list.length); } while (r === i);
        return playAt(r);
      }
      playAt((i + n + list.length) % list.length);
    };
    var fmt = function (s) { s = Math.floor(s || 0); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); };
    var pair = function (a, b, on) { $(a).style.display = on ? 'none' : 'inline-block'; $(b).style.display = on ? 'inline-block' : 'none'; };
    var click = function (s, fn) { $(s).addEventListener('click', fn); };
    audio.addEventListener('play', function () { playing(true); });
    audio.addEventListener('pause', function () { playing(false); });
    audio.addEventListener('ended', function () { if (repeat) audio.play(); else step(1); });
    audio.addEventListener('timeupdate', function () {
      $('.jp-play-bar').style.width = (audio.duration ? audio.currentTime / audio.duration * 100 : 0) + '%';
      $('.jp-current-time').textContent = fmt(audio.currentTime); $('.jp-duration').textContent = fmt(audio.duration);
    });
    $('.jp-seek-bar').style.width = '100%';
    click('.jp-seek-bar', function (e) { var r = this.getBoundingClientRect(); if (audio.duration) audio.currentTime = (e.clientX - r.left) / r.width * audio.duration; });
    click('.jp-play', function () { if (audio.getAttribute('src')) audio.play(); else playAt(0); });
    click('.jp-pause', function () { audio.pause(); });
    click('.jp-previous', function () { step(-1); });
    click('.jp-next', function () { step(1); });
    click('.jp-shuffle', function () { shuffle = true; pair('.jp-shuffle', '.jp-shuffle-off', true); });
    click('.jp-shuffle-off', function () { shuffle = false; pair('.jp-shuffle', '.jp-shuffle-off', false); });
    click('.jp-repeat', function () { repeat = true; pair('.jp-repeat', '.jp-repeat-off', true); });
    click('.jp-repeat-off', function () { repeat = false; pair('.jp-repeat', '.jp-repeat-off', false); });
    click('.jp-mute', function () { audio.muted = true; pair('.jp-mute', '.jp-unmute', true); });
    click('.jp-unmute', function () { audio.muted = false; pair('.jp-mute', '.jp-unmute', false); });
    var bar = $('.jp-volume-bar-value'); bar.style.width = '100%';
    click('.jp-volume-bar', function (e) {
      var r = this.getBoundingClientRect(), v = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      audio.volume = v; bar.style.width = v * 100 + '%';
    });
  }

  /* category page: start from the first visible song */
  document.addEventListener('click', function (e) {
    if (!e.target.closest('#ft-play-first')) return;
    var first = $$('.ft-item:not([hidden]) .play-now')[0];
    if (first && !first.classList.contains('is-playing')) first.click();
  });

  /* keep page content, toast and back-to-top above the player, whatever its height */
  var player = $('.ft-player');
  if (player && window.ResizeObserver) {
    new ResizeObserver(function () { root.style.setProperty('--ft-player-h', player.offsetHeight + 'px'); }).observe(player);
  }

  /* ===== Run on load, and again after pjax swaps the page content ===== */
  /* large screens: move keyboard focus into the side menu when it opens (site.js focuses the top bar) */
  var menuButton = $('#siteMenuBtn');
  if (menuButton) menuButton.addEventListener('click', function () {
    setTimeout(function () {
      var first = $('.site-nav.is-open .site-nav__extra a');
      if (first && window.matchMedia('(min-width: 961px)').matches) first.focus({ preventScroll: true });
    }, 60);
  });

  function initPage(event) {
    setView(store('ft-view') || 'grid');
    /* after pjax, translate and reveal the new content (site.js only does this on first load) */
    if (event) {
      if (window.setLanguage) window.setLanguage(root.lang);
      $$('.reveal').forEach(function (el) { el.classList.add('is-visible'); });
    }
    initLyrics();
    mark();
  }
  initPage();
  if ($j) $j(document).on('pjax:end', initPage);
})();
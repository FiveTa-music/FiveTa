/* FIVETA: one script for the song, singer and category pages.
   Load after jQuery, jPlayer (+ playlist) and pjax. It replaces demo.js on these pages. */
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
    var url = '/search/' + encodeURIComponent(query);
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

  function applyLang(l) {
    root.lang = l; root.dir = l === 'en' ? 'ltr' : 'rtl';
    $$('[data-' + l + ']').forEach(function (el) { if (el.tagName !== 'BUTTON') el.textContent = el.getAttribute('data-' + l); });
    $$('[data-' + l + '-placeholder]').forEach(function (el) { el.placeholder = el.getAttribute('data-' + l + '-placeholder'); });
    $$('[data-' + l + '-label]').forEach(function (el) { el.setAttribute('aria-label', el.getAttribute('data-' + l + '-label')); });
    $$('.lang-toggle button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.lang === l)); });
    root.classList.remove('i18n-pending');
  }

  /* Header controls: site.js may already handle these. Act only if it did not. */
  function fallback(selector, read, act) {
    document.addEventListener('click', function (e) {
      var el = e.target.closest(selector); if (!el) return;
      var before = read(el);
      setTimeout(function () { if (read(el) === before) act(el); }, 0);
    }, true);
  }
  fallback('.theme-toggle', function () { return root.getAttribute('data-theme'); }, function (b) {
    var next = { auto: 'light', light: 'dark', dark: 'auto' }[root.getAttribute('data-theme') || 'auto'];
    if (next === 'auto') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', next);
    store('theme', next); b.dataset.mode = next;
  });
  var tb = $('.theme-toggle'); if (tb) tb.dataset.mode = root.getAttribute('data-theme') || 'auto';
  fallback('.lang-toggle button', function () { return root.lang; }, function (b) {
    if (b.dataset.lang !== root.lang) { store('language', b.dataset.lang); applyLang(b.dataset.lang); }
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

  /* Category drawer: a native modal dialog (focus stays inside, Esc closes) */
  document.addEventListener('click', function (e) {
    var drawer = $('#ft-drawer'); if (!drawer) return;
    var menu = e.target.closest('#ft-menu-btn');
    if (menu) { closeSearch(); drawer.showModal(); menu.setAttribute('aria-expanded', 'true'); return; }
    if (drawer.open && (e.target === drawer || e.target.closest('#ft-drawer-close, .ft-drawer a'))) {
      drawer.close();
      var btn = $('#ft-menu-btn'); if (btn) btn.setAttribute('aria-expanded', 'false');
    }
  });
  document.addEventListener('close', function (e) {
    var btn = $('#ft-menu-btn'); if (btn && e.target.id === 'ft-drawer') btn.setAttribute('aria-expanded', 'false');
  }, true);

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

  function playing(on) {
    var pageSong = $('.ft-song .play-now');
    body.classList.toggle('ft-is-playing-song', on && !!pageSong && current === pageSong.dataset.id);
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
    var step = function (n) {
      var i = list.findIndex(function (m) { return m.id === current; });
      if (list.length) playAt((i + n + list.length) % list.length);
    };
    var fmt = function (s) { s = Math.floor(s || 0); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); };
    audio.addEventListener('play', function () { playing(true); });
    audio.addEventListener('pause', function () { playing(false); });
    audio.addEventListener('ended', function () { step(1); });
    audio.addEventListener('timeupdate', function () {
      $('.jp-play-bar').style.width = (audio.duration ? audio.currentTime / audio.duration * 100 : 0) + '%';
      $('.jp-current-time').textContent = fmt(audio.currentTime); $('.jp-duration').textContent = fmt(audio.duration);
    });
    $('.jp-seek-bar').style.width = '100%';
    $('.jp-seek-bar').addEventListener('click', function (e) { var r = this.getBoundingClientRect(); if (audio.duration) audio.currentTime = (e.clientX - r.left) / r.width * audio.duration; });
    $('.jp-play').addEventListener('click', function () { if (audio.getAttribute('src')) audio.play(); else playAt(0); });
    $('.jp-pause').addEventListener('click', function () { audio.pause(); });
    $('.jp-previous').addEventListener('click', function () { step(-1); });
    $('.jp-next').addEventListener('click', function () { step(1); });
    /* features that need the site player */
    $$('.jp-shuffle,.jp-repeat,.jp-mute,.jp-volume').forEach(function (el) { el.style.display = 'none'; });
  }

  /* ===== Run on load, and again after pjax swaps the page content ===== */
  function initPage() {
    setView(store('ft-view') || 'grid');
    if (root.lang === 'en') applyLang('en');
    initLyrics();
    var tb = $('.theme-toggle'); if (tb) tb.dataset.mode = root.getAttribute('data-theme') || 'auto';
  }
  initPage();
  if ($j) $j(document).on('pjax:end', initPage);
})();
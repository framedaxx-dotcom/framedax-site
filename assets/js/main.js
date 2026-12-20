/* ==========================================================================
   framedax — shared behaviour (every page)
   1. Scroll reveal (fade + blur, 1.2s)
   2. Page-transition loader (0.1s logo animation) on links to other pages
   3. Small helpers (footer year, escaping)
   ========================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var APPEAR_MS = 1200;
  var LOADER_MS = 100;

  /* ---------- 1. Scroll reveal ---------- */
  function finish(el) {
    // After the entrance is done, drop the attribute so the element's own
    // hover transitions take over again. The .is-in class stays.
    var delay = parseInt(getComputedStyle(el).getPropertyValue('--d'), 10) || 0;
    setTimeout(function () { el.removeAttribute('data-reveal'); }, APPEAR_MS * 1.15 + delay + 80);
  }

  function show(el) {
    if (el.classList.contains('is-in')) return;
    el.classList.add('is-in');
    finish(el);
  }

  var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) { show(entry.target); io.unobserve(entry.target); }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -4% 0px' }) : null;
  // video tiles start appearing a bit before they scroll in, so they're already there when you reach them
  var ioEarly = ('IntersectionObserver' in window) ? new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) { show(entry.target); ioEarly.unobserve(entry.target); }
    });
  }, { threshold: 0, rootMargin: '0px 0px 12% 0px' }) : null;

  function reveal(scope) {
    var els = (scope || document).querySelectorAll('[data-reveal]:not(.is-in)');
    Array.prototype.forEach.call(els, function (el) {
      if (io && !reduceMotion) (el.matches('.tile, .acc') && ioEarly ? ioEarly : io).observe(el); else show(el);
    });
  }

  /* ---------- 2. Page-transition loader ---------- */
  function normalise(path) {
    return path.replace(/index\.html$/, '').replace(/\.html$/, '').replace(/\/$/, '') || '/';
  }

  function isPageLink(a, e) {
    if (!a || !a.href) return false;
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
    if (a.target && a.target !== '_self') return false;
    if (a.hasAttribute('download')) return false;
    var url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return false;               // external, mailto:, tel:
    if (normalise(url.pathname) === normalise(location.pathname)) return false; // same page (#anchors)
    return url;
  }

  function playLoader() {
    var loader = document.querySelector('.loader');
    if (!loader) return;
    loader.classList.remove('is-on');
    void loader.offsetWidth;            // restart the logo animation
    loader.classList.add('is-on');
  }

  // Prefetch a page as soon as the pointer heads toward its link
  var prefetched = {};
  function prefetch(e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var url = new URL(a.href, location.href);
    if (url.origin !== location.origin || normalise(url.pathname) === normalise(location.pathname)) return;
    var key = url.pathname;
    if (prefetched[key]) return;
    prefetched[key] = true;
    var l = document.createElement('link');
    l.rel = 'prefetch'; l.href = url.pathname;
    document.head.appendChild(l);
  }
  // Veil behind the navbar: blurs the page while the nav is hovered (styled in base.css)
  var navbar = document.querySelector('.navbar');
  if (navbar) {
    var veil = document.createElement('div');
    veil.className = 'nav-veil';
    veil.setAttribute('aria-hidden', 'true');
    navbar.parentNode.insertBefore(veil, navbar);   // same stacking context, just under the nav
  }

  /* ---------- Light / dark theme ----------
     First visit follows the device setting; once someone picks, it's saved.
     The switch wipes across the page in a circle from the button (where the
     browser supports it), otherwise it simply cross-fades. */
  var SUN = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/></svg>';
  var MOON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14.6A8.6 8.6 0 0 1 9.4 3.5a8.6 8.6 0 1 0 11.1 11.1z"/></svg>';
  function isDark() { return root.classList.contains('dark'); }
  function syncThemeUI() {
    var dark = isDark();
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#000000' : '#fafafa');
    Array.prototype.forEach.call(document.querySelectorAll('[data-theme-toggle]'), function (b) {
      b.setAttribute('aria-pressed', String(dark));
      b.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
      var tx = b.querySelector('.tt-tx');
      if (tx) tx.textContent = dark ? 'Light mode' : 'Dark mode';
    });
  }
  function setTheme(dark, fromEl) {
    var apply = function () {
      root.classList.toggle('dark', dark);
      try { localStorage.setItem('fx-theme', dark ? 'dark' : 'light'); } catch (e) {}
      syncThemeUI();
      window.dispatchEvent(new CustomEvent('fx:theme', { detail: { dark: dark } }));
    };
    if (!document.startViewTransition || reduceMotion) {
      root.classList.add('theme-fade');
      apply();
      setTimeout(function () { root.classList.remove('theme-fade'); }, 600);
      return;
    }
    var r = fromEl ? fromEl.getBoundingClientRect() : null;
    var x = r ? r.left + r.width / 2 : window.innerWidth / 2;
    var y = r ? r.top + r.height / 2 : 0;
    var end = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    var t = document.startViewTransition(apply);
    t.ready.then(function () {
      root.animate(
        { clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + end + 'px at ' + x + 'px ' + y + 'px)'] },
        { duration: 750, easing: 'cubic-bezier(.16, 1, .3, 1)', pseudoElement: '::view-transition-new(root)' }
      );
    }).catch(function () {});
  }
  function themeButton(cls, withText) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = cls;
    b.setAttribute('data-theme-toggle', '');
    b.innerHTML = '<span class="tt-ic tt-sun">' + SUN + '</span><span class="tt-ic tt-moon">' + MOON + '</span>' +
      (withText ? '<span class="tt-tx"></span>' : '');
    b.addEventListener('click', function () { setTheme(!isDark(), b); });
    return b;
  }
  function buildThemeToggle() {
    // desktop: its own round button in the top-left corner (mirrors the "Taking projects" chip on the right)
    var chip = document.querySelector('.chip');
    var host = chip ? chip.parentNode : document.querySelector('.page');
    if (host) {
      var tb = themeButton('tt-btn tt-float');
      if (chip) host.insertBefore(tb, chip); else host.appendChild(tb);
    }
    // until someone picks, keep following the device if it changes
    if (window.matchMedia) {
      var mq = window.matchMedia('(prefers-color-scheme: dark)');
      var onChange = function (e) {
        var saved = null; try { saved = localStorage.getItem('fx-theme'); } catch (err) {}
        if (!saved) { root.classList.toggle('dark', e.matches); syncThemeUI(); window.dispatchEvent(new CustomEvent('fx:theme')); }
      };
      if (mq.addEventListener) mq.addEventListener('change', onChange); else if (mq.addListener) mq.addListener(onChange);
    }
    syncThemeUI();
  }

  /* ---------- Mobile: floating buttons hide while scrolling down, return on scroll up ---------- */
  /* ---------- Work popup closes as soon as a category is picked ----------
     (it opens on hover, so without this it stays open under the cursor) */
  function closeWorkPopupOnPick() {
    Array.prototype.forEach.call(document.querySelectorAll('.nav-work'), function (nw) {
      nw.addEventListener('click', function (e) {
        if (!e.target.closest('.nd-opt')) return;
        nw.classList.add('nd-closed');
        if (document.activeElement && nw.contains(document.activeElement)) document.activeElement.blur();
      }, true);   // capture: the Work page's own handler stops the click from bubbling
      // ready to open again once the cursor leaves the Work link + popup
      nw.addEventListener('mouseleave', function () { nw.classList.remove('nd-closed'); });
    });
  }

  function autoHideMobileNav() {
    var lastY = window.scrollY, acc = 0;
    window.addEventListener('scroll', function () {
      var y = window.scrollY, dy = y - lastY;
      lastY = y;
      if (window.innerWidth > 760 || root.classList.contains('m-open')) { root.classList.remove('nav-hidden'); return; }
      if (y < 80) { root.classList.remove('nav-hidden'); acc = 0; return; }
      acc = (dy > 0) === (acc > 0) ? acc + dy : dy;          // build up distance in one direction
      if (acc > 24) root.classList.add('nav-hidden');
      else if (acc < -12) root.classList.remove('nav-hidden');
    }, { passive: true });
  }


  /* ---------- Mobile only: full-screen menu ----------
     Phones hide the nav links, so the pill gets a Menu button that opens a
     full-screen menu (links rise in one by one). Hidden on larger screens. */
  function buildMobileMenu() {
    var pill = document.querySelector('.pill');
    if (!pill) return;
    var links = Array.prototype.filter.call(pill.querySelectorAll('a.lk, a.cta'), function (a) { return !a.closest('.nav-drop'); });
    var cur = function (a) { return a.getAttribute('aria-current') === 'page' ? ' aria-current="page"' : ''; };

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'm-burger';
    btn.setAttribute('aria-label', 'Open menu');
    btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = '<i></i><i></i>';
    var cta = pill.querySelector('.cta');
    pill.insertBefore(btn, cta);

    var m = document.createElement('div');
    m.className = 'm-menu';
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    m.setAttribute('aria-label', 'Menu');
    m.setAttribute('data-lenis-prevent', '');
    m.innerHTML =
      '<div class="m-top"><span class="m-label">Menu</span><span class="m-tools">' +
      '<button type="button" class="m-close" aria-label="Close menu"><i></i><i></i></button></span></div>' +
      '<nav class="m-links">' + links.map(function (a, i) {
        return '<a href="' + a.getAttribute('href') + '"' + cur(a) + ' style="--i:' + i + '">' +
          '<span class="m-n">0' + (i + 1) + '</span><span class="m-t">' + esc(a.textContent.trim()) + '</span></a>';
      }).join('') + '</nav>' +
      '<div class="m-foot" style="--i:' + links.length + '">' +
        '<div class="m-soc"><a href="https://instagram.com/framedax_" target="_blank" rel="noopener">Instagram</a>' +
        '<a href="https://www.youtube.com/@framedax" target="_blank" rel="noopener">YouTube</a></div>' +
        '<a class="m-mail" href="mailto:framedaxx@gmail.com">framedaxx@gmail.com</a>' +
        '<span class="m-loc">Based in Chhattisgarh, India</span>' +
      '</div>';
    document.body.appendChild(m);
    var tools = m.querySelector('.m-tools');
    tools.insertBefore(themeButton('tt-pill', true), tools.firstChild);   // Dark / Light switch in the phone menu
    syncThemeUI();

    var lastFocus = null;
    function open() {
      lastFocus = document.activeElement;
      root.classList.add('m-open');
      btn.setAttribute('aria-expanded', 'true');
      if (lenis) lenis.stop();
      setTimeout(function () { var c = m.querySelector('.m-close'); if (c) c.focus({ preventScroll: true }); }, 50);
    }
    function close() {
      root.classList.remove('m-open');
      btn.setAttribute('aria-expanded', 'false');
      if (lenis) lenis.start();
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    }
    btn.addEventListener('click', open);
    m.querySelector('.m-close').addEventListener('click', close);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && root.classList.contains('m-open')) close(); });
    // same-page links (#services etc.) close the menu first, then scroll
    Array.prototype.forEach.call(m.querySelectorAll('.m-links a'), function (a) {
      a.addEventListener('click', function () {
        var url = new URL(a.href, location.href);
        if (normalise(url.pathname) === normalise(location.pathname)) close();
      });
    });
    window.addEventListener('resize', function () { if (window.innerWidth > 760 && root.classList.contains('m-open')) close(); });
  }

  /* ---------- Work clips: always playing (while on screen) + sound toggle ----------
     Clips loop muted and play whenever they're on screen (paused off screen to
     save data/battery). The small speaker button turns sound on for that clip;
     only one video has sound at a time (showreel included). */
  function autoplayInView() {
    var seen = typeof WeakSet === 'function' ? new WeakSet() : null;
    var io2 = ('IntersectionObserver' in window) ? new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) { v.preload = 'auto'; v.play().catch(function () {}); }
        else v.pause();
      });
    }, { threshold: 0, rootMargin: '300px 0px' }) : null;   // start loading/playing before it's on screen
    function scan() {
      Array.prototype.forEach.call(document.querySelectorAll('video[data-autoplay]'), function (v) {
        if (seen && seen.has(v)) return;
        if (seen) seen.add(v);
        v.muted = true;
        if (io2) io2.observe(v); else v.play().catch(function () {});
      });
    }
    scan();
    var grid = document.getElementById('wgrid');
    if (grid && 'MutationObserver' in window) new MutationObserver(scan).observe(grid, { childList: true });
  }

  function sndBtnFor(v) {
    var box = v.parentNode;
    return box ? box.querySelector('[data-snd]') : null;
  }
  function syncSnd(v) {
    var b = sndBtnFor(v);
    if (b) {
      b.setAttribute('aria-pressed', String(!v.muted));
      b.setAttribute('aria-label', v.muted ? 'Turn sound on' : 'Turn sound off');
    }
    var reel = v.closest && v.closest('.reel');
    if (reel) {
      reel.classList.toggle('unmuted', !v.muted);
      var mb = reel.querySelector('[data-mute]');
      if (mb) { mb.setAttribute('aria-pressed', String(!v.muted)); mb.setAttribute('aria-label', v.muted ? 'Turn sound on' : 'Turn sound off'); }
    }
  }
  // one video with sound at a time
  document.addEventListener('volumechange', function (e) {
    var v = e.target;
    if (!v || v.tagName !== 'VIDEO') return;
    syncSnd(v);
    if (!v.muted && !(v.closest && v.closest('.tbtn'))) soundFollow = false;
    if (!v.muted) {
      Array.prototype.forEach.call(document.querySelectorAll('video'), function (o) {
        if (o !== v && !o.muted) o.muted = true;
      });
    }
  }, true);
  // Once sound is on for one clip, it follows you: hover (or on phones, scroll to)
  // another clip and that one plays with sound. Turning it off stops following.
  var soundFollow = false;
  function giveSound(v) {
    if (!v || !v.muted) return;
    v.muted = false;
    v.volume = volLevel;
    v.play().catch(function () {});
  }
  // A full player (e.g. the Work viewer) starting playback takes over completely:
  // every other clip pauses and goes quiet, and the follow-the-hover sound stops.
  document.addEventListener('play', function (e) {
    var v = e.target;
    if (!v || v.tagName !== 'VIDEO' || !(v.closest && v.closest('.modal'))) return;
    soundFollow = false;
    Array.prototype.forEach.call(document.querySelectorAll('video'), function (o) {
      if (o === v) return;
      o.muted = true;
      if (!o.paused) o.pause();
    });
  }, true);

  function toggleSnd(btn) {
    var v = btn.parentNode && btn.parentNode.querySelector('video');
    if (!v) return;
    v.muted = !v.muted;
    soundFollow = !v.muted;
    if (!v.muted) { v.volume = volLevel; v.play().catch(function () {}); }
  }
  document.addEventListener('mouseover', function (e) {
    if (!soundFollow) return;
    var card = e.target.closest && e.target.closest('.tbtn');
    if (card) giveSound(card.querySelector('video[data-autoplay]'));
  });
  var followTick = false;
  window.addEventListener('scroll', function () {
    if (!soundFollow || followTick || !window.matchMedia('(hover: none)').matches) return;
    followTick = true;
    setTimeout(function () {
      followTick = false;
      var mid = window.innerHeight / 2, best = null, d = Infinity;
      Array.prototype.forEach.call(document.querySelectorAll('.tbtn video[data-autoplay]'), function (v) {
        var r = v.getBoundingClientRect();
        var c = Math.abs(r.top + r.height / 2 - mid);
        if (r.bottom > 0 && r.top < window.innerHeight && c < d) { d = c; best = v; }
      });
      giveSound(best);
    }, 150);
  }, { passive: true });
  // capture phase: the button sits inside a card link/button, so stop that from opening
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-snd]');
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    toggleSnd(b);
  }, true);
  document.addEventListener('keydown', function (e) {
    var b = e.target.closest && e.target.closest('[data-snd]');
    if (!b || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    e.stopPropagation();
    toggleSnd(b);
  }, true);

  document.addEventListener('pointerover', prefetch, { passive: true });
  document.addEventListener('touchstart', prefetch, { passive: true });

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    var url = isPageLink(a, e);
    if (!url) return;
    if (reduceMotion) return;           // just navigate normally
    e.preventDefault();
    playLoader();
    setTimeout(function () { location.href = url.href; }, LOADER_MS);
    // Safety net: if the next page stalls (slow network, cancelled load), never leave the loader stuck on screen
    setTimeout(function () {
      var loader = document.querySelector('.loader');
      if (loader) loader.classList.remove('is-on');
    }, 3000);
  });

  // Arriving from another page: the loader is already showing (see the
  // inline script in <head>). Fade it out as soon as the page is ready.
  function settle() {
    root.classList.remove('arriving');
  }

  // Back/forward cache: never come back to a stuck loader.
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) {
      var loader = document.querySelector('.loader');
      if (loader) loader.classList.remove('is-on');
      root.classList.remove('arriving');
    }
  });

  /* ---------- Smooth scrolling (Lenis) ----------
     Inertia scrolling like premium studio sites. Falls back to normal
     scrolling if the library can't load or the visitor prefers reduced motion. */
  var lenis = null;
  var scrollSubs = [];
  function onScroll(fn) { scrollSubs.push(fn); }
  function emitScroll() { var y = window.scrollY; for (var i = 0; i < scrollSubs.length; i++) scrollSubs[i](y); }

  // Lenis is loaded in the background (async) so a slow CDN can never hold up
  // the page. Until it arrives — or if it never does — scrolling is native.
  var LENIS_URL = 'https://unpkg.com/lenis@1.1.13/dist/lenis.min.js';
  var scrollTicking = false;
  function startLenis() {
    window.addEventListener('scroll', function () {
      if (scrollTicking) return;
      scrollTicking = true;
      requestAnimationFrame(function () { scrollTicking = false; emitScroll(); });
    }, { passive: true });
    if (reduceMotion) return;
    if (typeof window.Lenis === 'function') { initLenis(); return; }
    var s = document.createElement('script');
    s.src = LENIS_URL;
    s.async = true;
    s.onload = function () { if (typeof window.Lenis === 'function') initLenis(); };
    document.head.appendChild(s);
  }

  function initLenis() {
    if (lenis) return;
    lenis = new window.Lenis({
      duration: 1.15,
      easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 1.4
    });
    (function raf(time) { lenis.raf(time); requestAnimationFrame(raf); })(performance.now());

  }

  /* ---------- Section links without "#" in the address bar ----------
     Clicking Process / FAQ etc. glides to the section and keeps the URL clean
     (framedax.com, not framedax.com/#process). Works with or without Lenis. */
  function scrollToEl(t, instant) {
    if (lenis) { lenis.scrollTo(t, { offset: -96, duration: 1.4, immediate: !!instant }); return; }
    var y = t === 0 ? 0 : t.getBoundingClientRect().top + window.pageYOffset - 96;
    window.scrollTo({ top: y, behavior: instant ? 'auto' : 'smooth' });
  }
  function cleanUrl() {
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="#"]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    var url = new URL(a.href, location.href);
    if (normalise(url.pathname) !== normalise(location.pathname) || !url.hash) return;
    var target = url.hash === '#top' ? 0 : document.querySelector(url.hash);
    if (target === null) return;
    e.preventDefault();
    scrollToEl(target);
    cleanUrl();
  });
  // Arriving from another page (e.g. /work → home#faq): scroll there, then drop the "#faq"
  window.addEventListener('load', function () {
    if (!location.hash || location.hash.length < 2) return;
    var t = null;
    try { t = document.querySelector(location.hash); } catch (err) {}
    if (t) setTimeout(function () { scrollToEl(t, true); cleanUrl(); }, 80);
    else cleanUrl();
  });

  /* Light preview version of a clip for grids/cards (assets/video/preview/…);
     the full-quality file plays in the viewer and showreel. If a preview is
     missing, the video falls back to the full file by itself. */
  function previewSrc(p) {
    if (!p || !p.video) return '';
    return p.preview || p.video;   // originals everywhere (set p.preview in projects.js to use a lighter grid copy)
  }
  document.addEventListener('error', function (e) {
    var v = e.target;
    if (!v || v.tagName !== 'VIDEO' || !v.dataset || !v.dataset.full) return;
    if (v.getAttribute('src') !== v.dataset.full) { v.setAttribute('src', v.dataset.full); v.load(); }
  }, true);

  /* ---------- 3. Helpers ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- Footer wordmark: size it to fill the footer width ---------- */
  function fitWordmark() {
    var box = document.querySelector('.wordmark');
    var word = box && box.querySelector('.word');
    if (!word) return;
    box.style.removeProperty('--size');
    var cur = parseFloat(getComputedStyle(word).fontSize) || 1;
    var target = box.clientWidth * 0.98;
    if (!word.offsetWidth || !target) return;
    box.style.setProperty('--size', (cur * target / word.offsetWidth).toFixed(2) + 'px');
  }
  window.addEventListener('resize', fitWordmark);
  window.addEventListener('load', fitWordmark);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitWordmark);


  /* ---------- One volume for every video ----------
     Hover any sound button (clip speaker, showreel, viewer, "Sound on" switch)
     and a small slider pops up above it. The level is shared by every video on
     the site and remembered between visits. */
  var VOL_KEY = 'fx-vol';
  var volLevel = 0.8;
  try { var sv = parseFloat(localStorage.getItem(VOL_KEY)); if (sv >= 0 && sv <= 1) volLevel = sv; } catch (e) {}
  function getVol() { return volLevel; }
  // whenever a video becomes audible (or someone sets volume 1), snap it to the shared level
  document.addEventListener('volumechange', function (e) {
    var v = e.target;
    if (v && v.tagName === 'VIDEO' && !v.muted && Math.abs(v.volume - volLevel) > 0.005) v.volume = volLevel;
  }, true);
  document.addEventListener('play', function (e) {
    var v = e.target;
    if (v && v.tagName === 'VIDEO' && Math.abs(v.volume - volLevel) > 0.005) v.volume = volLevel;
  }, true);

  var VOL_BTNS = '[data-snd], [data-mute], [data-vp="mute"], #acc-snd';
  function buildVolumePop() {
    // phones/tablets: no hover, and iPhones ignore web volume anyway → no slider
    if (window.matchMedia('(hover: none), (pointer: coarse)').matches) return;
    var pop = document.createElement('div');
    pop.className = 'vpop';
    pop.setAttribute('role', 'group');
    pop.innerHTML = '<input type="range" min="0" max="1" step="0.01" aria-label="Volume"><span class="vpct"></span>';
    var input = pop.querySelector('input'), pct = pop.querySelector('.vpct');
    var anchor = null, hideT = null, showT = null;
    function paint() {
      input.value = volLevel;
      pop.style.setProperty('--v', Math.round(volLevel * 100) + '%');
      pct.textContent = Math.round(volLevel * 100);
    }
    function place() {
      if (!anchor) return;
      var host = document.fullscreenElement || document.webkitFullscreenElement || document.body;
      if (pop.parentNode !== host) host.appendChild(pop);
      var r = anchor.getBoundingClientRect();
      var w = pop.offsetWidth, h = pop.offsetHeight;
      // clip speakers sit in a tile corner: slide out to the left, inside the tile
      if (anchor.hasAttribute('data-snd') && r.left > w + 16) {
        pop.style.left = (r.left - w - 8) + 'px';
        pop.style.top = (r.top + r.height / 2 - h / 2) + 'px';
        pop.classList.remove('below'); pop.classList.add('side');
        return;
      }
      pop.classList.remove('side');
      var above = r.top > h + 16;
      var x = Math.min(window.innerWidth - w - 8, Math.max(8, r.left + r.width / 2 - w / 2));
      pop.style.left = x + 'px';
      pop.style.top = (above ? r.top - h - 8 : r.bottom + 8) + 'px';
      pop.classList.toggle('below', !above);
    }
    function show(btn) {
      if (window.innerWidth <= 760) return;   // never on phone-sized screens
      clearTimeout(hideT);
      anchor = btn;
      paint();
      place();
      pop.classList.add('on');
    }
    function hideSoon(ms) {
      clearTimeout(showT);
      clearTimeout(hideT);
      hideT = setTimeout(function () { pop.classList.remove('on'); anchor = null; }, ms || 220);
    }
    // appears after resting on the button for 0.15s
    document.addEventListener('mouseover', function (e) {
      var b = e.target.closest && e.target.closest(VOL_BTNS);
      if (!b) return;
      clearTimeout(hideT);
      if (anchor === b && pop.classList.contains('on')) return;
      clearTimeout(showT);
      showT = setTimeout(function () { show(b); }, 150);
    });
    document.addEventListener('mouseout', function (e) {
      var b = e.target.closest && e.target.closest(VOL_BTNS);
      if (b && !(e.relatedTarget && (b.contains(e.relatedTarget) || pop.contains(e.relatedTarget)))) hideSoon(120);
    });
    pop.addEventListener('mouseenter', function () { clearTimeout(hideT); });
    pop.addEventListener('mouseleave', function () { hideSoon(120); });
    // keyboard: focusing a sound button shows it too
    document.addEventListener('focusin', function (e) {
      var b = e.target.closest && e.target.closest(VOL_BTNS);
      if (b && b.matches(':focus-visible')) show(b);
    });
    // phones: tapping a sound button shows the slider for a few seconds
    document.addEventListener('pointerup', function (e) {
      if (e.pointerType === 'mouse') return;
      var b = e.target.closest && e.target.closest(VOL_BTNS);
      if (b) { show(b); hideSoon(3000); }
      else if (!pop.contains(e.target)) hideSoon(0);
    });
    pop.addEventListener('pointerdown', function () { clearTimeout(hideT); });
    pop.addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') hideSoon(2500); });
    ['click', 'mousedown', 'touchstart'].forEach(function (ev) {
      pop.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true });
    });
    input.addEventListener('input', function () {
      volLevel = parseFloat(input.value);
      try { localStorage.setItem(VOL_KEY, String(volLevel)); } catch (e) {}
      paint();
      Array.prototype.forEach.call(document.querySelectorAll('video'), function (v) { v.volume = volLevel; });
    });
    window.addEventListener('scroll', function () { if (anchor) place(); }, { passive: true });
    window.addEventListener('resize', function () { if (anchor) place(); });
    paint();
    document.body.appendChild(pop);
  }

  document.addEventListener('DOMContentLoaded', function () {
    Array.prototype.forEach.call(document.querySelectorAll('[data-year]'), function (el) {
      el.textContent = new Date().getFullYear();
    });
    root.classList.add('fx-ready');
    buildThemeToggle();
    buildVolumePop();
    closeWorkPopupOnPick();
    buildMobileMenu();
    autoHideMobileNav();
    reveal(document);
    settle();
    fitWordmark();
    startLenis();
    emitScroll();
  });

  window.addEventListener('load', autoplayInView);

  window.framedax = {
    setTheme: setTheme,
    previewSrc: previewSrc,
    getVol: getVol,
    isDark: isDark,
    reveal: reveal, esc: esc, reduceMotion: reduceMotion, onScroll: onScroll,
    stopScroll: function () { if (lenis) lenis.stop(); },
    startScroll: function () { if (lenis) lenis.start(); }
  };
})();

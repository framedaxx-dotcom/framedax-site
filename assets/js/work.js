/* ==========================================================================
   framedax — work page
   - Filters (built from FRAMEDAX_CATEGORIES)
   - Project grid (featured first, then alternating wide / narrow)
   - Project viewer with video, "next project" and Esc to close
   ========================================================================== */
(function () {
  'use strict';

  var fx = window.framedax;
  var ART = ['a1', 'a2', 'a3', 'a4', 'a5'];
  var SND = '<span class="snd" role="button" tabindex="0" data-snd aria-label="Turn sound on" aria-pressed="false"><svg class="i-off" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M22 9l-6 6M16 9l6 6"/></svg><svg class="i-on" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg></span>';
  var PLAY = '<svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>';

  var all = (window.FRAMEDAX_PROJECTS || []).map(function (p, i) {
    return Object.assign({}, p, { idx: i, no: (i < 9 ? '0' : '') + (i + 1), art: ART[i % ART.length] });
  });
  var cats = ['All'].concat(window.FRAMEDAX_CATEGORIES || []);
  var state = { filter: 'All', open: -1 };

  var els = {};

  function visible() {
    return state.filter === 'All' ? all : all.filter(function (p) { return inCat(p, state.filter); });
  }


  function mediaHtml(p, autoplayOnHover) {
    if (p.video) {
      var src = autoplayOnHover ? fx.previewSrc(p) : p.video;
      return '<video src="' + fx.esc(src) + '" data-full="' + fx.esc(p.video) + '"' + (p.poster ? ' poster="' + fx.esc(p.poster) + '"' : '') +
        ' muted loop playsinline preload="metadata"' + (autoplayOnHover ? ' data-autoplay' : '') + '></video>' +
        (autoplayOnHover ? SND : '');
    }
    return '<div class="art ' + p.art + '"></div><div class="ph">[ Clip ' + p.no + ' ]</div>';
  }

  function inCat(p, c) {
    return [].concat(p.category || []).indexOf(c) > -1;
  }

  /* ---------- Filters ---------- */
  function renderFilters() {
    // categories with no projects yet (e.g. Flow edits) stay hidden until you add one
    els.filters.innerHTML = cats.filter(function (c) { return c === 'All' || all.some(function (p) { return inCat(p, c); }); }).map(function (c) {
      var count = c === 'All' ? all.length : all.filter(function (p) { return inCat(p, c); }).length;
      return '<button class="fchip" type="button" data-filter="' + fx.esc(c) + '" aria-pressed="' + (state.filter === c) + '">' +
        fx.esc(c) + ' <sup>' + count + '</sup></button>';
    }).join('');
  }

  /* ---------- Grid: Pinterest-style masonry ----------
     Clips keep their real shape (16:9 / square). Wide and square clips are
     mixed, then dropped into whichever column is shortest. */
  function ratioNum(r) {
    var m = String(r || '16 / 9').split('/');
    var w = parseFloat(m[0]), h = parseFloat(m[1]);
    return (w > 0 && h > 0) ? h / w : 9 / 16;
  }
  function colCount() {
    var w = els.grid.clientWidth || window.innerWidth;
    return w >= 1500 ? 4 : (w >= 1000 ? 3 : (w >= 600 ? 2 : 1));
  }
  function mixShapes(list) {
    var wide = list.filter(function (p) { return ratioNum(p.ratio) < 0.8; });
    var tall = list.filter(function (p) { return ratioNum(p.ratio) >= 0.8; });
    var out = [];
    while (wide.length || tall.length) {
      if (wide.length) out.push(wide.shift());
      if (tall.length) out.push(tall.shift());
    }
    return out;
  }
  function tileHtml(p, i) {
    return '<article class="tile" data-reveal style="--d:' + ((i % 3) * 40) + 'ms">' +
      '<button class="tbtn" type="button" data-open="' + p.idx + '" aria-label="Open ' + fx.esc(p.title) + '">' +
      '<div class="media" style="aspect-ratio:' + fx.esc(p.ratio || '16 / 9') + '">' + mediaHtml(p, true) +
      '<span class="len">' + fx.esc(p.length) + '</span>' +
      '</div>' +
      '<div class="tmeta"><h3>' + fx.esc(p.title) + '</h3><span>' + fx.esc(p.type) + '</span></div>' +
      '</button></article>';
  }
  function updateCatNote() {
    var top = document.getElementById('cat-note');
    var bottom = document.getElementById('cat-note-all');
    if (top) top.hidden = state.filter !== 'Flow edits';     // above the grid on Flow edits
    if (bottom) bottom.hidden = state.filter !== 'All';      // at the end of the All tab
  }
  var lastCols = 0;
  function renderGrid() {
    updateCatNote();
    var list = mixShapes(visible());
    els.count.textContent = 'Showing ' + list.length + ' of ' + all.length;
    var n = lastCols = colCount();
    var cols = [], heights = [];
    for (var c = 0; c < n; c++) { cols.push([]); heights.push(0); }
    list.forEach(function (p, i) {
      var best = 0;
      for (var c = 1; c < n; c++) if (heights[c] < heights[best] - 0.01) best = c;
      cols[best].push(tileHtml(p, i));
      heights[best] += ratioNum(p.ratio) + 0.12;   // + caption/gap
    });
    els.grid.style.setProperty('--cols', n);
    els.grid.innerHTML = cols.map(function (c) { return '<div class="wcol">' + c.join('') + '</div>'; }).join('');
    fx.reveal(els.grid);
  }
  window.addEventListener('resize', function () {
    if (els && els.grid && colCount() !== lastCols) renderGrid();
  });

  /* ---------- Viewer player: same controls as the home showreel ---------- */
  var I_PAUSE = '<svg class="i-pause" width="14" height="14" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
  var I_PLAY = '<svg class="i-play" width="14" height="14" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
  var I_MUTED = '<svg class="i-muted" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M22 9l-6 6M16 9l6 6"/></svg>';
  var I_SOUND = '<svg class="i-sound" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg>';
  var I_FS = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
  var PLAYER_UI =
    '<div class="vp-ctrl">' +
      '<button type="button" class="vp-btn" data-vp="toggle" aria-label="Pause">' + I_PAUSE + I_PLAY + '</button>' +
      '<div class="vp-bar" role="slider" tabindex="0" aria-label="Seek" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span class="vp-seek"><i></i></span><b class="vp-knob"></b></div>' +
      '<div class="vp-t">00:00 / 00:00</div>' +
      '<button type="button" class="vp-btn" data-vp="mute" aria-label="Turn sound off">' + I_MUTED + I_SOUND + '</button>' +
      '<button type="button" class="vp-btn" data-vp="fs" aria-label="Fullscreen">' + I_FS + '</button>' +
    '</div>';
  function fmt(t) {
    t = Math.max(0, Math.floor(t || 0));
    return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');
  }
  function wirePlayer(box) {
    var v = box.querySelector('video');
    if (!v) return;
    var bar = box.querySelector('.vp-bar'), time = box.querySelector('.vp-t');
    var tBtn = box.querySelector('[data-vp="toggle"]'), mBtn = box.querySelector('[data-vp="mute"]'), fBtn = box.querySelector('[data-vp="fs"]');
    function sync() {
      box.classList.toggle('vp-paused', v.paused);
      box.classList.toggle('vp-muted', v.muted);
      tBtn.setAttribute('aria-label', v.paused ? 'Play' : 'Pause');
      mBtn.setAttribute('aria-label', v.muted ? 'Turn sound on' : 'Turn sound off');
    }
    function prog() {
      if (!v.duration) return;
      var p = v.currentTime / v.duration;
      box.style.setProperty('--p', p.toFixed(4));
      bar.setAttribute('aria-valuenow', Math.round(p * 100));
      time.textContent = fmt(v.currentTime) + ' / ' + fmt(v.duration);
    }
    ['play', 'pause', 'volumechange'].forEach(function (ev) { v.addEventListener(ev, sync); });
    v.addEventListener('timeupdate', prog);
    v.addEventListener('loadedmetadata', prog);
    var toggle = function () { if (v.paused) v.play().catch(function () {}); else v.pause(); };
    tBtn.addEventListener('click', toggle);
    v.addEventListener('click', toggle);
    mBtn.addEventListener('click', function () { v.muted = !v.muted; });
    fBtn.addEventListener('click', function () {
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        (document.exitFullscreen || document.webkitExitFullscreen).call(document);
        return;
      }
      var req = box.requestFullscreen || box.webkitRequestFullscreen;
      if (req) req.call(box); else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen();   // iPhone
    });
    // scrubber: click, drag the white dot, arrow keys
    var dragging = false, wasPlaying = false;
    function seekTo(x) {
      if (!v.duration) return;
      var r = bar.getBoundingClientRect();
      var ratio = Math.min(1, Math.max(0, (x - r.left) / r.width));
      v.currentTime = ratio * v.duration;
      box.style.setProperty('--p', ratio.toFixed(4));
      time.textContent = fmt(v.currentTime) + ' / ' + fmt(v.duration);
    }
    bar.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      dragging = true; wasPlaying = !v.paused; v.pause();
      bar.classList.add('dragging');
      bar.setPointerCapture(e.pointerId);
      seekTo(e.clientX);
    });
    bar.addEventListener('pointermove', function (e) { if (dragging) seekTo(e.clientX); });
    var end = function () { if (!dragging) return; dragging = false; bar.classList.remove('dragging'); if (wasPlaying) v.play().catch(function () {}); };
    bar.addEventListener('pointerup', end);
    bar.addEventListener('pointercancel', end);
    bar.addEventListener('keydown', function (e) {
      if (!v.duration) return;
      var step = e.shiftKey ? 10 : 5;
      if (e.key === 'ArrowRight') v.currentTime = Math.min(v.duration, v.currentTime + step);
      else if (e.key === 'ArrowLeft') v.currentTime = Math.max(0, v.currentTime - step);
      else return;
      e.preventDefault();
    });
    sync();
  }

  /* ---------- Viewer ---------- */
  function openProject(idx) {
    var p = all[idx];
    if (!p) return;
    state.open = idx;
    var list = visible();
    var pos = list.findIndex(function (x) { return x.idx === idx; });
    var next = list.length ? list[(pos + 1) % list.length] : null;

    els.mKicker.textContent = p.type;
    els.mTitle.textContent = p.title;
    // viewer takes the clip's real shape (square stays square), sized to fit the screen
    var r = 1 / ratioNum(p.ratio);
    els.mVid.style.aspectRatio = String(p.ratio || '16 / 9');
    els.mVid.style.setProperty('--r', r.toFixed(4));
    // the whole viewer (kicker, close, info) takes the video's width so the text lines up under it
    var box = els.mVid.closest('.mbox'); if (box) { box.style.setProperty('--r', r.toFixed(4)); box.classList.toggle('is-wide', r > 1.25); }   // wide (16:9) vs square/4:3 info layout
    els.mType.textContent = p.type;
    els.mTools.textContent = p.tools + (p.mark ? ' · ' + p.mark : '');
    els.mLen.textContent = p.length;
    var prev = els.mVid.querySelector('video');
    if (prev) prev.pause();
    els.mVid.innerHTML = p.video
      ? '<video src="' + fx.esc(p.video) + '"' + (p.poster ? ' poster="' + fx.esc(p.poster) + '"' : '') + ' autoplay loop playsinline></video>' + PLAYER_UI
      : '<div class="art ' + p.art + '"></div><div class="ph">[ Clip ' + p.no + ' — full video plays here, 16:9 ]</div>';
    wirePlayer(els.mVid);
    els.mNext.hidden = !next || next.idx === idx;
    if (next) els.mNext.textContent = 'Next project — ' + next.title + ' →';
    els.mNext.dataset.next = next ? next.idx : '';

    els.modal.classList.add('is-open');
    els.modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
    fx.stopScroll();
    els.mClose.focus();
  }

  function closeProject() {
    if (state.open < 0) return;
    var returnTo = els.grid.querySelector('[data-open="' + state.open + '"]');
    state.open = -1;
    els.modal.classList.remove('is-open');
    els.modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('no-scroll');
    fx.startScroll();
    // stop the viewer's video right away (no audio during the fade-out)
    var mv = els.mVid.querySelector('video');
    if (mv) { mv.pause(); mv.muted = true; }
    setTimeout(function () { if (state.open < 0) els.mVid.innerHTML = ''; }, 400);
    // clips on screen start looping again (muted)
    Array.prototype.forEach.call(els.grid.querySelectorAll('video[data-autoplay]'), function (v) {
      var r = v.getBoundingClientRect();
      if (r.bottom > 0 && r.top < window.innerHeight) v.play().catch(function () {});
    });
    if (returnTo) returnTo.focus();
  }

  document.addEventListener('DOMContentLoaded', function () {
    els = {
      filters: document.getElementById('filters'),
      count: document.getElementById('fcount'),
      grid: document.getElementById('wgrid'),
      modal: document.getElementById('viewer'),
      mKicker: document.getElementById('m-kicker'),
      mTitle: document.getElementById('m-title'),
      mType: document.getElementById('m-type'),
      mTools: document.getElementById('m-tools'),
      mLen: document.getElementById('m-len'),
      mVid: document.getElementById('m-vid'),
      mNext: document.getElementById('m-next'),
      mClose: document.getElementById('m-close')
    };
    if (!els.grid) return;

    // ?cat=Motion etc. (from the nav's Work popup) picks the filter on arrival
    var setFilter = function (c) {
      state.filter = cats.indexOf(c) > -1 ? c : 'All';
      Array.prototype.forEach.call(document.querySelectorAll('.nd-opt'), function (o) {
        var oc = new URL(o.href, location.href).searchParams.get('cat') || 'All';
        o.classList.toggle('active', oc === state.filter);
      });
    };
    try { setFilter(new URLSearchParams(location.search).get('cat') || 'All'); } catch (err) {}
    renderFilters();
    renderGrid();

    // Already on Work: the popup just switches the filter, no reload
    Array.prototype.forEach.call(document.querySelectorAll('.nd-opt'), function (o) {
      o.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var url = new URL(o.href, location.href);
        setFilter(url.searchParams.get('cat') || 'All');
        try { history.replaceState(null, '', url.pathname.split('/').pop() + url.search); } catch (err) {}
        renderFilters();
        renderGrid();
        if (document.activeElement) document.activeElement.blur();
        var f = document.getElementById('filters');
        if (f && f.getBoundingClientRect().top < 0) f.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    });

    els.filters.addEventListener('click', function (e) {
      var b = e.target.closest('[data-filter]');
      if (!b) return;
      setFilter(b.getAttribute('data-filter'));
      try { history.replaceState(null, '', location.pathname.split('/').pop() + (state.filter === 'All' ? '' : '?cat=' + encodeURIComponent(state.filter))); } catch (err) {}
      renderFilters();
      renderGrid();
    });

    els.grid.addEventListener('click', function (e) {
      var b = e.target.closest('[data-open]');
      if (b) openProject(parseInt(b.getAttribute('data-open'), 10));
    });

    els.mClose.addEventListener('click', closeProject);
    // tap/click anywhere that isn't the video or a button/link closes the viewer
    els.modal.addEventListener('click', function (e) {
      if (state.open < 0) return;
      if (e.target.closest('.mvid, button, a')) return;
      closeProject();
    });
    els.mNext.addEventListener('click', function () {
      var n = parseInt(els.mNext.dataset.next, 10);
      if (!isNaN(n)) openProject(n);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && state.open >= 0) closeProject();
    });
  });
})();

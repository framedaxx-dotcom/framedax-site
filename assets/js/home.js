/* ==========================================================================
   framedax — home page
   - Work accordion (built from projects.js)
   - Showreel player (play/pause, progress, sound, fullscreen)
   - FAQ tap-to-open on touch screens
   ========================================================================== */
(function () {
  'use strict';

  var fx = window.framedax;
  var ART = ['a1', 'a2', 'a3', 'a4', 'a5'];
  var ARROW = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg>';

  /* ---------- Work accordion ---------- */
  function buildWork() {
    var box = document.getElementById('home-work');
    var list = (window.FRAMEDAX_PROJECTS || []).filter(function (p) { return p.home !== false; }).slice(0, 5);
    if (!box || !list.length) return;

    box.innerHTML = list.map(function (p, i) {
      var no = (i < 9 ? '0' : '') + (i + 1);
      var media = p.video
        ? '<video src="' + fx.esc(fx.previewSrc(p)) + '" data-full="' + fx.esc(p.video) + '"' + (p.poster ? ' poster="' + fx.esc(p.poster) + '"' : '') + ' muted loop playsinline preload="metadata" data-autoplay></video>'
        : '<div class="art ' + ART[i % ART.length] + '"></div><div class="ph">[ Clip ' + no + ' ]</div>';
      return '<a class="panel" href="work.html" aria-label="' + fx.esc(p.title + ' — ' + p.type) + '">' +
        media + '<div class="shade"></div>' +
        '<span class="vt">' + fx.esc(p.type) + '</span>' +
        '<div class="info"><div><h3>' + fx.esc(p.title) + '</h3><p>' + fx.esc(p.type) + '</p></div>' +
        '<span class="go">' + ARROW + '</span></div></a>';
    }).join('');

    // Clips play on their own while on screen (see main.js) — no hover needed

    // One sound switch for all clips: when on, the open (hovered) clip plays with sound
    var sw = document.getElementById('acc-snd');
    if (!sw) return;
    var panels = Array.prototype.slice.call(box.querySelectorAll('.panel'));
    var soundOn = false, active = null;
    var hover = window.matchMedia('(hover: hover)').matches;
    function pickActive() {
      if (hover) return active;   // desktop: sound only on the clip under the cursor
      // phones: the clip closest to the middle of the screen
      var mid = window.innerHeight / 2, best = panels[0], d = Infinity;
      panels.forEach(function (p) { var r = p.getBoundingClientRect(); var c = Math.abs(r.top + r.height / 2 - mid); if (c < d) { d = c; best = p; } });
      return best;
    }
    function apply() {
      panels.forEach(function (p) {
        var v = p.querySelector('video');
        if (!v) return;
        var on = soundOn && p === pickActive();
        v.muted = !on;
        if (on) { v.volume = fx.getVol ? fx.getVol() : 1; v.play().catch(function () {}); }
      });
      sw.setAttribute('aria-pressed', String(soundOn));
      sw.setAttribute('aria-label', soundOn ? 'Turn sound off for the clips' : 'Turn sound on for the clips');
      sw.querySelector('.tx').textContent = soundOn ? 'Sound on' : 'Sound off';
    }
    sw.addEventListener('click', function () { soundOn = !soundOn; apply(); });
    panels.forEach(function (p) {
      p.addEventListener('mouseenter', function () { active = p; if (soundOn) apply(); });
      p.addEventListener('mouseleave', function () { if (active === p) { active = null; if (soundOn) apply(); } });
    });
    box.addEventListener('mouseleave', function () { active = null; if (soundOn) apply(); });
    if (!hover) fx.onScroll(function () { if (soundOn) apply(); });
    // scroll past the clips (up or down) → sound switches off for good
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (!e.isIntersecting && soundOn) { soundOn = false; apply(); } });
      }, { threshold: 0 }).observe(box);
    }
    // another video (e.g. the showreel) took the sound → switch this one off
    document.addEventListener('volumechange', function (e) {
      var v = e.target;
      if (soundOn && v && v.tagName === 'VIDEO' && !v.muted && !box.contains(v)) { soundOn = false; apply(); }
    }, true);
  }

  /* ---------- Showreel ---------- */
  function fmt(s) {
    s = Math.max(0, Math.floor(s || 0));
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }

  function buildReel() {
    var reel = document.querySelector('.reel');
    if (!reel) return;
    var video = reel.querySelector('.reel-video');
    var status = reel.querySelector('[data-status]');
    var time = reel.querySelector('[data-time]');
    var bar = reel.querySelector('.bar');
    var muteBtn = reel.querySelector('[data-mute]');
    var hasVideo = false;

    function setPaused(paused) {
      reel.classList.toggle('paused', paused);
      if (status) status.textContent = paused ? 'Paused' : 'Playing';
      Array.prototype.forEach.call(reel.querySelectorAll('[data-toggle]'), function (b) {
        b.setAttribute('aria-label', paused ? 'Play showreel' : 'Pause showreel');
      });
    }

    function toggle() {
      if (hasVideo) {
        if (video.paused) video.play().catch(function () {}); else video.pause();
      } else {
        setPaused(!reel.classList.contains('paused'));
      }
    }

    Array.prototype.forEach.call(reel.querySelectorAll('[data-toggle]'), function (b) {
      b.addEventListener('click', function (e) { e.stopPropagation(); toggle(); });
    });

    if (video) {
      var ready = function () {
        if (hasVideo) return;
        hasVideo = true;
        reel.classList.add('has-video');
        video.play().catch(function () { setPaused(true); });
      };
      video.addEventListener('loadeddata', ready);
      if (video.readyState >= 2) ready();   // already loaded before this script ran
      video.addEventListener('play', function () { setPaused(false); });
      video.addEventListener('pause', function () { setPaused(true); });
      video.addEventListener('timeupdate', function () {
        if (!video.duration) return;
        reel.style.setProperty('--p', (video.currentTime / video.duration).toFixed(4));
        if (bar) bar.setAttribute('aria-valuenow', Math.round(video.currentTime / video.duration * 100));
        if (time) time.textContent = fmt(video.currentTime) + ' / ' + fmt(video.duration);
      });
      // Scrubber: click, drag the white dot, or use arrow keys
      if (bar) {
        var dragging = false, wasPlaying = false;
        var seekTo = function (clientX) {
          if (!hasVideo || !video.duration) return;
          var r = bar.getBoundingClientRect();
          var ratio = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
          video.currentTime = ratio * video.duration;
          reel.style.setProperty('--p', ratio.toFixed(4));
          if (time) time.textContent = fmt(video.currentTime) + ' / ' + fmt(video.duration);
        };
        bar.addEventListener('pointerdown', function (e) {
          if (!hasVideo) return;
          e.preventDefault();
          e.stopPropagation();
          dragging = true;
          wasPlaying = !video.paused;
          video.pause();
          bar.classList.add('dragging');
          bar.setPointerCapture(e.pointerId);
          seekTo(e.clientX);
        });
        bar.addEventListener('pointermove', function (e) { if (dragging) seekTo(e.clientX); });
        var endDrag = function () {
          if (!dragging) return;
          dragging = false;
          bar.classList.remove('dragging');
          if (wasPlaying) video.play().catch(function () {});
        };
        bar.addEventListener('pointerup', endDrag);
        bar.addEventListener('pointercancel', endDrag);
        bar.addEventListener('keydown', function (e) {
          if (!hasVideo || !video.duration) return;
          var step = e.shiftKey ? 10 : 5;
          if (e.key === 'ArrowRight') video.currentTime = Math.min(video.duration, video.currentTime + step);
          else if (e.key === 'ArrowLeft') video.currentTime = Math.max(0, video.currentTime - step);
          else if (e.key === 'Home') video.currentTime = 0;
          else if (e.key === 'End') video.currentTime = video.duration - 0.1;
          else return;
          e.preventDefault();
        });
      }
      if (muteBtn) muteBtn.addEventListener('click', function () {
        video.muted = !video.muted;
        reel.classList.toggle('unmuted', !video.muted);
        muteBtn.setAttribute('aria-pressed', String(!video.muted));
        muteBtn.setAttribute('aria-label', video.muted ? 'Turn sound on' : 'Turn sound off');
      });
    }

    // scroll away from the showreel → its sound switches off
    if (video && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          var fs = document.fullscreenElement || document.webkitFullscreenElement;
          if (e.intersectionRatio < 0.25 && !video.muted && !fs) video.muted = true;
        });
      }, { threshold: 0.25 }).observe(reel);
    }

    var fsBtn = reel.querySelector('[data-fullscreen]');
    // Fullscreen the whole player (not the bare <video>) so our own controls stay —
    // same as the Work viewer. iPhone Safari only allows its own player.
    if (fsBtn) fsBtn.addEventListener('click', function () {
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        (document.exitFullscreen || document.webkitExitFullscreen).call(document);
        return;
      }
      var req = reel.requestFullscreen || reel.webkitRequestFullscreen;
      if (req) req.call(reel);
      else if (video && video.webkitEnterFullscreen) video.webkitEnterFullscreen();
    });
  }

  /* ---------- FAQ (tap to open on touch screens) ---------- */
  function buildFaq() {
    Array.prototype.forEach.call(document.querySelectorAll('.q button'), function (btn) {
      btn.addEventListener('click', function () {
        var q = btn.closest('.q');
        var open = !q.classList.contains('open');
        q.classList.toggle('open', open);
        btn.setAttribute('aria-expanded', String(open));
      });
    });
  }


  /* ---------- Circuit board behind the showreel ----------
     Buses fan out of the reel's bottom and side edges, same parts and pulses
     as the "Start a project" board. Rebuilt on resize so it fits the layout. */
  function buildReelBoard() {
    var board = document.querySelector('.reel-board');
    if (!board || getComputedStyle(board).display === 'none') return;
    var svg = board.querySelector('.pcb');
    var reel = board.parentNode.querySelector('.reel');
    var NS = 'http://www.w3.org/2000/svg';
    var reduce = fx.reduceMotion;
    var INK = '#0d0d0d';
    var anims = [], io = null;

    function build() {
      anims.forEach(function (a) { a.cancel(); });
      anims = [];
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      if (getComputedStyle(board).display === 'none') return;
      var chipBg = (getComputedStyle(board).getPropertyValue('--chip-bg') || '#fafafa').trim() || '#fafafa';
      // work in unscaled px (the stage is scaled on scroll)
      var W = board.offsetWidth, H = board.offsetHeight;
      var rl = reel.offsetLeft - board.offsetLeft, rt = reel.offsetTop - board.offsetTop;
      var rw = reel.offsetWidth, rh = reel.offsetHeight, rr = rl + rw, rb = rt + rh;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);

      var seed = 2027;
      var rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      var mk = function (tag, attrs, parent) {
        var n = document.createElementNS(NS, tag);
        for (var k in attrs) n.setAttribute(k, attrs[k]);
        parent.appendChild(n);
        return n;
      };
      var gGhost = mk('g', {}, svg), gTr = mk('g', {}, svg), gPu = mk('g', {}, svg), gVi = mk('g', {}, svg), gCh = mk('g', {}, svg);

      function pad(x, y) {
        if (rnd() < 0.7) {
          var v = mk('circle', { 'class': 'via', cx: x, cy: y, r: 4.5 }, gVi);
          mk('circle', { 'class': 'via-in', cx: x, cy: y, r: 1.4 }, gVi);
          return v;
        }
        return mk('rect', { 'class': 'via', x: x - 4.5, y: y - 4.5, width: 9, height: 9, rx: 1 }, gVi);
      }

      function route(pts) {
        var d = 'M' + pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' L');
        var trace = mk('path', { 'class': 'trace', d: d }, gTr);
        var last = pts[pts.length - 1];
        var v = pad(last[0], last[1]);
        if (reduce || !trace.animate) return;
        var len = trace.getTotalLength();
        var seg = 16 + rnd() * 26;
        var pulse = mk('path', { 'class': 'pulse', d: d }, gPu);
        pulse.style.strokeDasharray = seg + ' ' + (len + seg);
        var travel = len / 0.2;
        var total = travel + 1500 + rnd() * 5500;
        var t = travel / total;
        var opts = { duration: total, iterations: Infinity, delay: -rnd() * total };
        anims.push(pulse.animate([
          { strokeDashoffset: seg, offset: 0 },
          { strokeDashoffset: -len, offset: t },
          { strokeDashoffset: -len, offset: 1 }
        ], opts));
        anims.push(v.animate([
          { fill: 'var(--chip-bg)', offset: 0 },
          { fill: 'var(--chip-bg)', offset: t * 0.97 },
          { fill: 'var(--ink)', offset: t },
          { fill: 'var(--chip-bg)', offset: Math.min(1, t + 450 / total) },
          { fill: 'var(--chip-bg)', offset: 1 }
        ], opts));
      }

      // One bus per edge, in a local frame: u runs along the edge, v points away from the reel.
      // Inner lanes run out further before bending, so the 45° fan never crosses itself.
      function bus(ox, oy, ax, ay, vx, vy, n, gap, L, reach) {
        var M = (n - 1) / 2 * gap;
        var s = Math.min(0.55, Math.max(0.12, (reach * 0.5 - L - 22) / Math.max(M, 1)));   // keep the fan inside the board
        for (var i = 0; i < n; i++) {
          if (rnd() < 0.1) continue;
          var o = (i - (n - 1) / 2) * gap;
          var sg = o < 0 ? -1 : 1;
          var vA = 22 + (M - Math.abs(o)) * s;
          var vEnd = Math.min(reach, vA + L + 24 + rnd() * Math.max(20, reach - vA - L - 24));
          var local = [[o, -12], [o, vA], [o + sg * L, vA + L], [o + sg * L, vEnd]];
          route(local.map(function (p) { return [ox + p[0] * ax + p[1] * vx, oy + p[0] * ay + p[1] * vy]; }));
        }
      }
      var side = rl;                                       // room beside the reel
      var gB = Math.max(12, Math.min(16, rw / 70));
      var nB = Math.floor(rw * 0.62 / gB / 2) * 2;         // even → no lane in dead centre
      bus(rl + rw / 2, rb, 1, 0, 0, 1, nB, gB, Math.min(70, rw * 0.12), H - rb - 18);
      var nS = Math.floor(rh * 0.5 / 14 / 2) * 2;
      bus(rl, rt + rh / 2, 0, 1, -1, 0, nS, 14, Math.min(46, rh * 0.08), side - 16);
      bus(rr, rt + rh / 2, 0, 1, 1, 0, nS, 14, Math.min(46, rh * 0.08), side - 16);

      // little SMD parts tucked under the bottom corners
      [[rl + rw * 0.08, rb + 46, 1], [rr - rw * 0.08, rb + 46, -1], [rl - 40, rb + 30, 1], [rr + 40, rb + 30, -1]].forEach(function (c) {
        var x = c[0], y = c[1], rot = c[2] * 45;
        var g = mk('g', { transform: 'rotate(' + rot + ' ' + x + ' ' + y + ')' }, gCh);
        mk('rect', { 'class': 'smd', x: x - 9, y: y - 4.5, width: 18, height: 9, rx: 1.5 }, g);
        mk('rect', { 'class': 'smd-end', x: x - 9, y: y - 4.5, width: 4, height: 9, rx: 1 }, g);
        mk('rect', { 'class': 'smd-end', x: x + 5, y: y - 4.5, width: 4, height: 9, rx: 1 }, g);
      });

      // faint static "bottom layer" traces in the free space
      var DIRS = [[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]].map(function (v) {
        var m = Math.hypot(v[0], v[1]); return [v[0] / m, v[1] / m];
      });
      for (var n = 0; n < 40; n++) {
        var x, y, tries = 0;
        do { x = rnd() * W; y = rt + rh * 0.3 + rnd() * (H - rt - rh * 0.3); tries++; }
        while (x > rl - 30 && x < rr + 30 && y < rb + 30 && tries < 50);
        var dir = Math.floor(rnd() * 8), dd = 'M' + x.toFixed(1) + ',' + y.toFixed(1);
        for (var k = 0; k < 3; k++) {
          var len = 30 + rnd() * 100;
          x += DIRS[dir][0] * len; y += DIRS[dir][1] * len;
          dd += ' L' + x.toFixed(1) + ',' + y.toFixed(1);
          dir = (dir + (rnd() < .5 ? 1 : 7)) % 8;
        }
        mk('path', { 'class': 'ghost', d: dd }, gGhost);
        mk('circle', { 'class': 'ghost-via', cx: x, cy: y, r: 3 }, gGhost);
      }
    }

    build();
    window.addEventListener('load', build);          // re-fit once fonts/video have settled
    var rt0;
    window.addEventListener('resize', function () { clearTimeout(rt0); rt0 = setTimeout(build, 200); });
    // only animate while on screen
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { anims.forEach(function (a) { if (e.isIntersecting) a.play(); else a.pause(); }); });
      }, { rootMargin: '100px' });
      io.observe(board);
    }
  }


  /* ---------- Circuit-board CTA ("Start a project") ----------
     Traces fan out from the button; light pulses travel along them into
     the pads. Seeded random, so the board looks the same on every load. */
  function buildChipCta() {
    var board = document.querySelector('[data-chip-cta]');
    if (!board) return;
    var svg = board.querySelector('.pcb');
    var btn = board.querySelector('.cta-btn');
    var NS = 'http://www.w3.org/2000/svg';
    var CX = 1000, CY = 350, R = 86;
    var reduce = fx.reduceMotion;
    var chipBg = (getComputedStyle(board).getPropertyValue('--chip-bg') || '#fafafa').trim() || '#fafafa';
    var INK = '#0d0d0d';

    var seed = 2026;
    var rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    var mk = function (tag, attrs, parent) {
      var n = document.createElementNS(NS, tag);
      for (var k in attrs) n.setAttribute(k, attrs[k]);
      parent.appendChild(n);
      return n;
    };
    var gGhost = mk('g', {}, svg), gTr = mk('g', {}, svg), gPu = mk('g', {}, svg),
        gVi = mk('g', {}, svg), gCh = mk('g', {}, svg);

    // local frame per side: +x outward, +y along the side
    var toG = function (x, y, side) {
      return [[CX + x, CY + y], [CX - y, CY + x], [CX - x, CY - y], [CX + y, CY - x]][side];
    };
    var P = function (p, side) { return toG(p[0], p[1], side).join(','); };
    var anims = [];

    function endPad(x, y, side) {
      var g = toG(x, y, side), gx = g[0], gy = g[1];
      var kind = rnd();
      if (kind < 0.62) {
        var v = mk('circle', { 'class': 'via', cx: gx, cy: gy, r: 4.5 }, gVi);
        mk('circle', { 'class': 'via-in', cx: gx, cy: gy, r: 1.4 }, gVi);
        return v;
      }
      if (kind < 0.85) {
        return mk('rect', { 'class': 'via', x: gx - 4.5, y: gy - 4.5, width: 9, height: 9, rx: 1 }, gVi);
      }
      var v2 = mk('circle', { 'class': 'via', cx: gx, cy: gy, r: 4.5 }, gVi);
      var g2 = toG(x + 12, y, side);
      mk('line', { 'class': 'trace', x1: gx + (g2[0] - gx) * .35, y1: gy + (g2[1] - gy) * .35, x2: g2[0], y2: g2[1] }, gTr);
      mk('circle', { 'class': 'via', cx: g2[0], cy: g2[1], r: 3 }, gVi);
      return v2;
    }

    function route(pts, side, padAt) {
      var d = 'M' + pts.map(function (p) { return P(p, side); }).join(' L');
      var trace = mk('path', { 'class': 'trace', d: d }, gTr);
      var pad = endPad(padAt[0], padAt[1], side);
      if (reduce || !trace.animate) return;

      var len = trace.getTotalLength();
      var seg = 16 + rnd() * 26;
      var pulse = mk('path', { 'class': 'pulse', d: d }, gPu);
      pulse.style.strokeDasharray = seg + ' ' + (len + seg);
      var travel = len / 0.2;                       // ~200px per second
      var total = travel + 1500 + rnd() * 5500;
      var t = travel / total;
      var opts = { duration: total, iterations: Infinity, delay: -rnd() * total };
      anims.push(pulse.animate([
        { strokeDashoffset: seg, offset: 0 },
        { strokeDashoffset: -len, offset: t },
        { strokeDashoffset: -len, offset: 1 }
      ], opts));
      anims.push(pad.animate([
        { fill: 'var(--chip-bg)', offset: 0 },
        { fill: 'var(--chip-bg)', offset: t * 0.97 },
        { fill: 'var(--ink)', offset: t },
        { fill: 'var(--chip-bg)', offset: Math.min(1, t + 450 / total) },
        { fill: 'var(--chip-bg)', offset: 1 }
      ], opts));
    }

    // fan-out per side (same bend x per stage + uniform spread = traces never cross)
    var SIDES = {
      h: { n: 15, gap: 14, x0: 140, xs1: 165, f1: 1.7, xs2: 330, f2: 2.55, reach: 960 },
      v: { n: 11, gap: 14, x0: 140, xs1: 168, f1: 1.25, xs2: null, f2: null, reach: 215 }
    };
    for (var side = 0; side < 4; side++) {
      var c = side % 2 === 0 ? SIDES.h : SIDES.v;
      for (var i = 0; i < c.n; i++) {
        var o = (i - (c.n - 1) / 2) * c.gap;
        if (rnd() < 0.08) continue;                   // a few empty lanes
        var k = R / Math.hypot(c.x0, o);
        var pts = [[c.x0 * k, o * k], [c.x0, o], [c.xs1, o]];
        var y1 = o * c.f1;
        var x1 = c.xs1 + Math.abs(y1 - o);
        pts.push([x1, y1]);
        var end;
        var early = c.xs2 && rnd() < 0.3;
        if (!c.xs2) {
          end = x1 + 20 + rnd() * (c.reach - 14 - x1 - 20);
          pts.push([end, y1]);
        } else if (early) {
          end = x1 + 14 + rnd() * (c.xs2 - 22 - x1 - 14);
          pts.push([end, y1]);
        } else {
          var y2 = o * c.f2;
          var x2 = c.xs2 + Math.abs(y2 - y1);
          pts.push([c.xs2, y1], [x2, y2]);
          end = x2 + 30 + rnd() * (c.reach - 14 - x2 - 30);
          pts.push([end, y2]);
        }
        route(pts, side, pts[pts.length - 1]);
      }
    }

    // corner parts: SMD capacitors + a tiny 8-pin chip on each diagonal
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (sxy) {
      var sx = sxy[0], sy = sxy[1];
      var rot = sx * sy * 45;
      var cap = function (x, y) {
        var g = mk('g', { transform: 'rotate(' + rot + ' ' + x + ' ' + y + ')' }, gCh);
        mk('rect', { 'class': 'smd', x: x - 9, y: y - 4.5, width: 18, height: 9, rx: 1.5 }, g);
        mk('rect', { 'class': 'smd-end', x: x - 9, y: y - 4.5, width: 4, height: 9, rx: 1 }, g);
        mk('rect', { 'class': 'smd-end', x: x + 5, y: y - 4.5, width: 4, height: 9, rx: 1 }, g);
      };
      cap(CX + sx * 150, CY + sy * 128);
      cap(CX + sx * 172, CY + sy * 108);
      var ix = CX + sx * 215, iy = CY + sy * 170;
      var g = mk('g', { transform: 'rotate(' + rot + ' ' + ix + ' ' + iy + ')' }, gCh);
      mk('rect', { 'class': 'smd', x: ix - 16, y: iy - 11, width: 32, height: 22, rx: 2 }, g);
      for (var p = 0; p < 4; p++) {
        var px = ix - 12 + p * 8;
        mk('rect', { 'class': 'smd-end', x: px - 1.5, y: iy - 15, width: 3, height: 4 }, g);
        mk('rect', { 'class': 'smd-end', x: px - 1.5, y: iy + 11, width: 3, height: 4 }, g);
      }
      mk('circle', { 'class': 'dot', cx: ix - 11, cy: iy - 6, r: 1.6 }, g);
    });

    // faint static "bottom layer" traces
    var DIRS = [[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]].map(function (v) {
      var m = Math.hypot(v[0], v[1]); return [v[0] / m, v[1] / m];
    });
    for (var n = 0; n < 50; n++) {
      var x, y, tries = 0;
      do { x = 40 + rnd() * 1920; y = 140 + rnd() * 420; tries++; }
      while (Math.hypot((x - CX) / 1.6, y - CY) < 230 && tries < 50);
      var dir = Math.floor(rnd() * 8);
      var dd = 'M' + x.toFixed(1) + ',' + y.toFixed(1);
      for (var sg = 0; sg < 3; sg++) {
        var L = 30 + rnd() * 110;
        x += DIRS[dir][0] * L; y += DIRS[dir][1] * L;
        dd += ' L' + x.toFixed(1) + ',' + y.toFixed(1);
        dir = (dir + (rnd() < .5 ? 1 : 7)) % 8;
      }
      mk('path', { 'class': 'ghost', d: dd }, gGhost);
      mk('circle', { 'class': 'ghost-via', cx: x, cy: y, r: 3 }, gGhost);
    }

    // hover/focus on the button: board powers up, pulses speed up
    var live = function (on) {
      board.classList.toggle('is-live', on);
      anims.forEach(function (a) { a.updatePlaybackRate(on ? 1.4 : 1); });
    };
    btn.addEventListener('pointerenter', function () { live(true); });
    btn.addEventListener('pointerleave', function () { live(false); });
    btn.addEventListener('focus', function () { live(true); });
    btn.addEventListener('blur', function () { live(false); });

    // only animate while the board is on screen
    if ('IntersectionObserver' in window && anims.length) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          anims.forEach(function (a) { if (e.isIntersecting) a.play(); else a.pause(); });
        });
      }, { rootMargin: '100px' }).observe(board);
    }
  }

  /* ---------- Scroll-linked motion (subtle) ----------
     Hero text drifts up and fades as you leave it; the showreel scales
     from 90% to 100% as it scrolls into place. */
  function buildScrollMotion() {
    if (fx.reduceMotion) return;
    if (window.matchMedia('(max-width: 760px), (hover: none)').matches) return;   // phones: skip the scroll-linked scaling (smoother scrolling)
    var row = document.querySelector('.hero-row');
    var stage = document.querySelector('.reel-stage');
    var vh = window.innerHeight;
    window.addEventListener('resize', function () { vh = window.innerHeight; });
    function update(y) {
      if (row) {
        var p = Math.min(1, Math.max(0, y / (vh * 0.9)));
        row.style.setProperty('--hy', (-p * 60).toFixed(1) + 'px');
        row.style.setProperty('--ho', (1 - p * 0.65).toFixed(3));
      }
      if (stage) {
        var top = stage.getBoundingClientRect().top;
        var q = Math.min(1, Math.max(0, (vh - top) / (vh * 1.1)));
        var eased = 1 - Math.pow(1 - q, 3);
        stage.style.setProperty('--rs', (0.9 + 0.1 * eased).toFixed(4));
      }
    }
    fx.onScroll(update);
    update(window.scrollY);
  }

  /* ---------- Process: line grows from Brief to the hovered step ---------- */
  function buildProcessHover() {
    var proc = document.querySelector('.proc');
    if (!proc || !window.matchMedia('(hover: hover)').matches) return;
    var line = proc.querySelector('.proc-line');
    var steps = Array.prototype.slice.call(proc.querySelectorAll('.step'));
    var gap = parseFloat(getComputedStyle(proc).columnGap) || 0;

    steps.forEach(function (step) {
      step.addEventListener('mouseenter', function () {
        if (!line.classList.contains('is-in')) return;      // wait until the line has drawn in
        line.classList.add('drawn');
        var L = line.getBoundingClientRect();
        var S = step.getBoundingClientRect();
        // Line always grows from Brief up to the hovered step (to the next dot; full width on the last)
        var idx = steps.indexOf(step);
        var end = idx === steps.length - 1 ? L.width : (S.right - L.left) + gap;
        line.style.setProperty('--sx', '0px');
        line.style.setProperty('--sw', (Math.min(end, L.width) / L.width).toFixed(4));
        steps.forEach(function (s, i) {
          s.classList.toggle('on', s === step);
          s.classList.toggle('passed', i < idx);
        });
        proc.classList.add('hovering');
      });
    });
    proc.addEventListener('mouseleave', function () {
      proc.classList.remove('hovering');
      steps.forEach(function (s) { s.classList.remove('on', 'passed'); });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    buildWork();
    buildReel();
    buildFaq();
    buildChipCta();
    buildReelBoard();
    buildScrollMotion();
    buildProcessHover();
  });
})();

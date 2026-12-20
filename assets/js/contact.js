/* ==========================================================================
   framedax — contact page
   - "Copy email" button
   - "What do you need?" multi-select (+ "Something else" text box)
   - Send brief: POSTs the form to Web3Forms, which emails it to you.
     The visitor stays on the page and sees a "sent" confirmation.

   Web3Forms setup (one-time, ~1 minute):
   1. Go to https://web3forms.com and enter framedaxx@gmail.com.
   2. They email you an Access Key.
   3. Paste it into WEB3FORMS_KEY below. Done.
   ========================================================================== */
(function () {
  'use strict';

  var fx = window.framedax;
  var EMAIL = 'framedaxx@gmail.com';
  var WEB3FORMS_KEY = '0c1a9fbe-5aff-4520-855d-ca16b926f7da';
  var FORM_URL = 'https://api.web3forms.com/submit';

  document.addEventListener('DOMContentLoaded', function () {
    /* Copy email */
    var copyBtn = document.getElementById('copy-email');
    var copyText = copyBtn && copyBtn.querySelector('span');
    var copyTimer;
    function copied() {
      copyBtn.classList.add('ok');
      copyText.textContent = 'Copied';
      clearTimeout(copyTimer);
      copyTimer = setTimeout(function () { copyBtn.classList.remove('ok'); copyText.textContent = 'Copy email'; }, 1800);
    }
    if (copyBtn) copyBtn.addEventListener('click', function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(EMAIL).then(copied, copied);
      } else {
        var t = document.createElement('textarea');
        t.value = EMAIL; document.body.appendChild(t); t.select();
        try { document.execCommand('copy'); } catch (e) {}
        document.body.removeChild(t); copied();
      }
    });

    /* Needs chips */
    var needs = document.getElementById('needs');
    var other = document.getElementById('f-other');
    var otherWrap = document.getElementById('other-wrap');
    if (needs) needs.addEventListener('click', function (e) {
      var chip = e.target.closest('.chip2');
      if (!chip) return;
      var on = chip.getAttribute('aria-pressed') !== 'true';
      chip.setAttribute('aria-pressed', String(on));
      if (chip.dataset.other !== undefined) {
        otherWrap.classList.toggle('show', on);
        if (on) other.focus();
      }
    });

    /* Country code picker (custom dropdown with search, driven by the hidden <select>) */
    var native = document.getElementById('f-code');
    var picker = null;
    if (native) picker = (function () {
      var CHEV = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
      var TICK = '<svg class="tick" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>';
      var SEARCH = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';

      // Read countries from the <select>'s two groups
      var groups = Array.prototype.map.call(native.querySelectorAll('optgroup'), function (g) {
        return { label: g.label, items: Array.prototype.map.call(g.querySelectorAll('option'), function (o) {
          return { code: o.value, name: o.getAttribute('data-country'), opt: o };
        }) };
      });
      var all = groups.length > 1 ? groups[1].items : groups[0].items;

      var wrap = document.createElement('div');
      wrap.className = 'cc';
      wrap.innerHTML =
        '<button type="button" class="cc-btn" aria-haspopup="listbox" aria-expanded="false" aria-label="Country code">' +
          '<span class="cc-code"></span><span class="cc-name"></span>' + CHEV + '</button>' +
        '<div class="cc-pop">' +
          '<label class="cc-search">' + SEARCH + '<input type="text" placeholder="Search country or code" aria-label="Search countries" autocomplete="off" spellcheck="false"></label>' +
          '<ul class="cc-list" role="listbox" aria-label="Countries" data-lenis-prevent></ul>' +
          '<div class="cc-empty">No matching country</div>' +
        '</div>';
      native.parentNode.insertBefore(wrap, native);

      var btn = wrap.querySelector('.cc-btn');
      var input = wrap.querySelector('.cc-search input');
      var list = wrap.querySelector('.cc-list');
      var empty = wrap.querySelector('.cc-empty');
      var rows = [], active = -1;

      function current() { return native.options[native.selectedIndex]; }
      function syncButton() {
        var o = current();
        btn.querySelector('.cc-code').textContent = o.value;
        btn.querySelector('.cc-name').textContent = o.getAttribute('data-country');
      }
      function norm(t) { return t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }

      function render(q) {
        var cur = current();
        var html = '';
        rows = [];
        function row(it) {
          var sel = it.opt === cur || (it.code === cur.value && it.name === cur.getAttribute('data-country'));
          rows.push(it);
          return '<li class="cc-opt" role="option" data-i="' + (rows.length - 1) + '" aria-selected="' + sel + '">' +
            TICK + '<span class="n">' + fx.esc(it.name) + '</span><span class="c">' + fx.esc(it.code) + '</span></li>';
        }
        if (!q) {
          groups.forEach(function (g) {
            if (groups.length > 1) html += '<li class="cc-group" role="presentation">' + fx.esc(g.label) + '</li>';
            g.items.forEach(function (it) { html += row(it); });
          });
        } else {
          var nq = norm(q).replace(/^\+/, '');
          var digits = /^\d+$/.test(nq);
          all.filter(function (it) {
            return digits ? it.code.replace('+', '').indexOf(nq) === 0 : norm(it.name).indexOf(nq) !== -1;
          }).sort(function (a, b) {
            if (digits) return a.code.length - b.code.length || a.name.localeCompare(b.name);
            return (norm(a.name).indexOf(nq) === 0 ? 0 : 1) - (norm(b.name).indexOf(nq) === 0 ? 0 : 1) || a.name.localeCompare(b.name);
          }).forEach(function (it) { html += row(it); });
        }
        list.innerHTML = html;
        empty.classList.toggle('show', rows.length === 0);
        setActive(q ? 0 : rows.findIndex(function (r) { return r.opt === cur; }), true);
      }

      function setActive(i, center) {
        var els = list.querySelectorAll('.cc-opt');
        if (active > -1 && els[active]) els[active].classList.remove('active');
        active = Math.max(-1, Math.min(i, rows.length - 1));
        var el = els[active];
        if (!el) return;
        el.classList.add('active');
        if (center) list.scrollTop = el.offsetTop - list.clientHeight / 2 + el.offsetHeight / 2;
        else if (el.offsetTop < list.scrollTop) list.scrollTop = el.offsetTop;
        else if (el.offsetTop + el.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = el.offsetTop + el.offsetHeight - list.clientHeight;
      }

      function choose(i) {
        var it = rows[i];
        if (!it) return;
        native.selectedIndex = Array.prototype.indexOf.call(native.options, it.opt);
        syncButton();
        close();
        btn.focus();
      }

      // Phones: the list opens as a sheet over the page (with a dimmed backdrop)
      // instead of a small dropdown squeezed under the field
      var pop = wrap.querySelector('.cc-pop'), backdrop = null, sheet = false;
      function sheetOn() {
        if (window.innerWidth > 760 || !pop) return;
        if (!backdrop) {
          backdrop = document.createElement('div');
          backdrop.className = 'cc-backdrop';
          backdrop.addEventListener('click', function () { close(); });
          document.body.appendChild(backdrop);
        }
        if (!pop.querySelector('.cc-head')) {
          var head = document.createElement('div');
          head.className = 'cc-head';
          head.innerHTML = '<span class="cc-grab" aria-hidden="true"></span><b>Country code</b>' +
            '<button type="button" class="cc-x" aria-label="Close"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
          head.querySelector('.cc-x').addEventListener('click', function () { close(); btn.focus(); });
          pop.insertBefore(head, pop.firstChild);
        }
        document.body.appendChild(pop);
        pop.classList.add('cc-sheet');
        sheet = true;
        requestAnimationFrame(function () { pop.classList.add('is-open'); backdrop.classList.add('on'); });
        if (fx.stopScroll) fx.stopScroll();
        document.documentElement.style.overflow = 'hidden';
      }
      function sheetOff() {
        if (!sheet) return;
        sheet = false;
        pop.classList.remove('is-open');
        if (backdrop) backdrop.classList.remove('on');
        document.documentElement.style.overflow = '';
        if (fx.startScroll) fx.startScroll();
        setTimeout(function () { if (!sheet) { pop.classList.remove('cc-sheet'); wrap.appendChild(pop); } }, 300);
      }

      function open() {
        sheetOn();
        wrap.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
        input.value = '';
        render('');
        if (!sheet) setTimeout(function () { input.focus(); }, 30);   // phones: don't pop the keyboard over the list straight away
      }
      function close() {
        sheetOff();
        wrap.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
      }

      btn.addEventListener('click', function () { wrap.classList.contains('open') ? close() : open(); });
      input.addEventListener('input', function () { render(input.value.trim()); });
      input.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
        else if (e.key === 'Enter') { e.preventDefault(); choose(active); }
        else if (e.key === 'Escape') { e.preventDefault(); close(); btn.focus(); }
        else if (e.key === 'Tab') { close(); }
      });
      list.addEventListener('mousemove', function (e) {
        var li = e.target.closest('.cc-opt');
        if (li) { var i = +li.getAttribute('data-i'); if (i !== active) setActive(i); }
      });
      list.addEventListener('click', function (e) {
        var li = e.target.closest('.cc-opt');
        if (li) choose(+li.getAttribute('data-i'));
      });
      document.addEventListener('mousedown', function (e) {
        if (wrap.classList.contains('open') && !wrap.contains(e.target) && !(pop && pop.contains(e.target)) && !(backdrop && backdrop.contains(e.target))) close();
      });

      syncButton();
      return { sync: syncButton };
    })();

    /* Send brief */
    var form = document.getElementById('brief');
    var err = document.getElementById('form-err');
    var after = document.getElementById('after');
    var afterText = after && after.querySelector('p');
    var sendBtn = form && form.querySelector('button[type="submit"]');
    var sendLabel = sendBtn && sendBtn.firstChild;
    if (!form) return;

    function setSending(on) {
      if (!sendBtn) return;
      sendBtn.disabled = on;
      sendBtn.style.opacity = on ? '.6' : '';
      if (sendLabel && sendLabel.nodeType === 3) sendLabel.textContent = on ? 'Sending… ' : 'Send brief ';
    }

    function countryName() {
      var sel = document.getElementById('f-code');
      var opt = sel && sel.options[sel.selectedIndex];
      return (opt && opt.getAttribute('data-country')) || '';
    }

    var toast = document.getElementById('toast');
    var toastTimer;
    function showToast() {
      if (!toast) return;
      toast.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 5000);
    }
    if (toast) toast.querySelector('.toast-x').addEventListener('click', function () {
      clearTimeout(toastTimer);
      toast.classList.remove('show');
    });

    // Inline hints right under the field that needs fixing
    function hint(id, msg) {
      var el = document.getElementById(id);
      if (!el) return;
      el.classList.add('bad');
      el.setAttribute('aria-invalid', 'true');
      var p = document.createElement('p');
      p.className = 'fhint';
      p.id = id + '-hint';
      p.textContent = msg;
      el.setAttribute('aria-describedby', p.id);
      (el.closest('.fld') || el.parentNode).appendChild(p);
    }
    function clearHints() {
      Array.prototype.forEach.call(form.querySelectorAll('.fhint'), function (p) { p.remove(); });
      Array.prototype.forEach.call(form.querySelectorAll('.bad'), function (el) {
        el.classList.remove('bad'); el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby');
      });
    }
    if (needs) needs.addEventListener('click', function () {
      if (!needs.classList.contains('bad')) return;
      needs.classList.remove('bad'); needs.removeAttribute('aria-invalid');
      var p = document.getElementById('needs-hint'); if (p) p.remove();
    });
    ['f-name', 'f-mail', 'f-phone', 'f-other', 'f-time'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener('input', function () {
        if (!el.classList.contains('bad')) return;
        el.classList.remove('bad'); el.removeAttribute('aria-invalid');
        var p = document.getElementById(id + '-hint'); if (p) p.remove();
      });
    });

    function showError(msg) {
      err.textContent = msg;
      err.classList.add('show');
    }

    // Sending failed → popup pointing to Instagram
    var down = document.getElementById('down-pop'), downLast = null;
    function closeDown() {
      if (!down || down.hidden) return;
      down.classList.remove('on');
      setTimeout(function () { down.hidden = true; }, 300);
      if (fx.startScroll) fx.startScroll();
      if (downLast) downLast.focus({ preventScroll: true });
    }
    function showDown() {
      if (!down) { showError('Couldn\'t send right now. Please DM @framedax_ on Instagram.'); return; }
      downLast = document.activeElement;
      down.hidden = false;
      requestAnimationFrame(function () { down.classList.add('on'); });
      if (fx.stopScroll) fx.stopScroll();
      setTimeout(function () { var ig = down.querySelector('.down-ig'); if (ig) ig.focus({ preventScroll: true }); }, 60);
    }
    if (down) {
      down.querySelector('.down-x').addEventListener('click', closeDown);
      down.addEventListener('click', function (e) { if (e.target === down) closeDown(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeDown(); });
      down.querySelector('.down-ig').addEventListener('click', function () { setTimeout(closeDown, 400); });
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = function (id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; };
      var name = v('f-name'), email = v('f-mail');

      clearHints();
      var phoneDigits = v('f-phone').replace(/\D/g, '');
      var pickedChips = needs.querySelectorAll('[aria-pressed="true"]');
      var otherOn = !!needs.querySelector('[data-other][aria-pressed="true"]');
      var bad = [];
      if (!name) { hint('f-name', 'Add your name'); bad.push('f-name'); }
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { hint('f-mail', email ? 'That email doesn\'t look right' : 'Add your email so I can reply'); bad.push('f-mail'); }
      if (phoneDigits.length < 6) { hint('f-phone', phoneDigits ? 'That number looks too short' : 'Add your phone number'); bad.push('f-phone'); }
      if (!pickedChips.length) { hint('needs', 'Pick at least one'); bad.push('needs'); }
      else if (otherOn && !v('f-other')) { hint('f-other', 'Tell me what you need'); bad.push('f-other'); }
      if (!v('f-time')) { hint('f-time', 'Add a deadline — even a rough one'); bad.push('f-time'); }
      if (bad.length) {
        var first = document.getElementById(bad[0]);
        var focusEl = bad[0] === 'needs' ? first.querySelector('.chip2') : first;
        if (focusEl) focusEl.focus({ preventScroll: true });
        first.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      err.classList.remove('show');

      var picked = Array.prototype.map.call(needs.querySelectorAll('[aria-pressed="true"]'), function (c) {
        return c.dataset.other !== undefined && v('f-other') ? 'Other: ' + v('f-other') : c.textContent.trim();
      });
      var phone = v('f-phone');

      if (!WEB3FORMS_KEY || WEB3FORMS_KEY.indexOf('PASTE') === 0) {
        showDown();
        return;
      }

      var payload = {
        access_key: WEB3FORMS_KEY,
        subject: 'New project brief — ' + name,
        from_name: 'framedax website',
        replyto: email,
        botcheck: document.getElementById('f-bot') ? document.getElementById('f-bot').checked : false,
        Name: name,
        Email: email,
        Phone: phone ? v('f-code') + ' ' + phone + ' (' + countryName() + ')' : '-',
        'Brand / company': v('f-co') || '-',
        'What they need': picked.length ? picked.join(', ') : '-',
        Deadline: v('f-time') || '-'
      };

      setSending(true);

      fetch(FORM_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(payload)
      })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, data: j }; }); })
        .then(function (res) {
          setSending(false);
          if (!res.ok || !res.data || res.data.success !== true) {
            throw new Error((res.data && res.data.message) || 'Send failed');
          }
          after.classList.add('sent');
          showToast();
          if (afterText) afterText.innerHTML = '<b>Brief sent.</b> You\'ll hear back within 12 hours — I\'ll reach out to talk through the details and answer any questions about your project.';
          form.reset();
          if (picker) setTimeout(picker.sync, 0);
          Array.prototype.forEach.call(needs.querySelectorAll('[aria-pressed="true"]'), function (c) { c.setAttribute('aria-pressed', 'false'); });
          otherWrap.classList.remove('show');
        })
        .catch(function () {
          setSending(false);
          showDown();
        });
    });
  });
})();

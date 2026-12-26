/* ============================================================
   LinkVerse – application logic
   Static, client-side only. History lives in localStorage.
   ============================================================ 
*/
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var STORE = {
    theme: 'linkverse.theme',
    history: 'linkverse.history'
  };

  // Static module map used by the hero "unfold" mini-QR (declared early: paintMini
  // is called from applyTheme, which runs before the hero section's own setup).
  var MINI_QR = [
    '11101110111', '10001010001', '10101110101', '10001000001', '11101010111',
    '00000110000', '10110101101', '01001010010', '11101110111', '10001011010', '10101110101'
  ];

  function safeGet(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function safeSet(key, val) { try { localStorage.setItem(key, val); } catch (e) { /* ignore */ } }

  /* ---------------------------------------------------------
     Toast
  --------------------------------------------------------- */
  var toastEl = $('#toast');
  var toastTimer = null;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    // force reflow so the transition runs every time
    void toastEl.offsetWidth;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('is-visible');
      setTimeout(function () { toastEl.hidden = true; }, 250);
    }, 2200);
  }

  function setMsg(el, text, state) {
    if (!el) return;
    el.textContent = text || '';
    el.classList.remove('is-error', 'is-ok');
    if (state) el.classList.add(state);
  }

  /* ---------------------------------------------------------
     Theme
  --------------------------------------------------------- */
  var themeBtn = $('#theme-toggle');

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    var dark = theme === 'dark';
    // Sun shows while light is active, moon while dark is active.
    if (themeBtn) {
      themeBtn.classList.toggle('is-dark', dark);
      themeBtn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
      themeBtn.setAttribute('aria-pressed', dark ? 'true' : 'false');
    }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#0E0F13' : '#F5F6F8');
    paintMini();
  }

  applyTheme(document.documentElement.getAttribute('data-theme') || 'light');

  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      safeSet(STORE.theme, next);
      applyTheme(next);
    });
  }

  /* ---------------------------------------------------------
     Navbar: sticky border, hamburger, anchor + tab links
  --------------------------------------------------------- */
  var navbar = $('#navbar');
  var navLinks = $('#nav-links');
  var hamburger = $('#hamburger');

  /* On mobile the theme button lives inside the dropdown menu, leaving only
     the hamburger on the right. The same node is relocated (not cloned) so
     its listener and id stay unique. */
  var navActions = $('#nav-actions');
  var navMobileIcons = $('#nav-mobile-icons');
  var mobileQuery = window.matchMedia('(max-width: 780px)');

  function placeNavIcons(isMobile) {
    if (!navActions || !navMobileIcons || !themeBtn) return;
    if (isMobile) {
      navMobileIcons.appendChild(themeBtn);
    } else {
      navActions.insertBefore(themeBtn, navActions.firstChild);
    }
  }

  placeNavIcons(mobileQuery.matches);
  if (mobileQuery.addEventListener) {
    mobileQuery.addEventListener('change', function (e) { placeNavIcons(e.matches); });
  } else if (mobileQuery.addListener) {
    mobileQuery.addListener(function (e) { placeNavIcons(e.matches); });
  }

  window.addEventListener('scroll', function () {
    if (navbar) navbar.classList.toggle('is-stuck', window.scrollY > 8);
  }, { passive: true });

  /* The icon element is reused rather than replaced via innerHTML: swapping the
     node would restart the element's transition, so the rotation would never
     actually play. Only its class changes. */
  var hamburgerIcon = hamburger ? hamburger.querySelector('i') : null;

  function setMenu(open) {
    if (!navLinks || !hamburger) return;
    navLinks.classList.toggle('is-open', open);
    hamburger.setAttribute('aria-expanded', open ? 'true' : 'false');
    hamburger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (hamburgerIcon) {
      hamburgerIcon.className = open
        ? 'fa-solid fa-xmark'
        : 'fa-solid fa-bars';
    }
  }

  function closeMenu() { setMenu(false); }

  if (hamburger) {
    hamburger.addEventListener('click', function () {
      setMenu(!navLinks.classList.contains('is-open'));
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeMenu();
  });

  // Links that also switch a workspace tab
  $$('[data-tab-link]').forEach(function (link) {
    link.addEventListener('click', function () {
      selectTab(link.getAttribute('data-tab-link'));
      closeMenu();
    });
  });

  $$('#nav-links > a').forEach(function (a) { a.addEventListener('click', closeMenu); });

  $$('[data-focus-hero]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      closeMenu();
      setTimeout(function () {
        var input = $('#hero-input');
        if (input) input.focus({ preventScroll: true });
      }, reduceMotion ? 60 : 550);
    });
  });

  /* ---------------------------------------------------------
     Hero "Unfold" animation
  --------------------------------------------------------- */
  function paintMini() {
    var qrMini = $('#qr-mini');
    if (qrMini) {
      qrMini.innerHTML = '';
      for (var r = 0; r < MINI_QR.length; r++) {
        for (var c = 0; c < MINI_QR[r].length; c++) {
          var cell = document.createElement('i');
          var isEye = (r < 3 && c < 3) || (r < 3 && c > 7) || (r > 7 && c < 3);
          if (MINI_QR[r][c] === '1') cell.className = isEye ? 'on eye' : 'on';
          cell.style.animationDelay = ((r + c) * 14) + 'ms';
          qrMini.appendChild(cell);
        }
      }
    }
    var bars = $('#bars-mini');
    if (bars) {
      bars.innerHTML = '';
      var widths = [3, 1, 2, 1, 1, 4, 1, 2, 3, 1, 1, 2, 1, 4, 2, 1, 3, 1, 1, 2];
      widths.forEach(function (w, i) {
        var s = document.createElement('span');
        s.style.width = w + 'px';
        s.style.transformOrigin = 'bottom';
        s.style.animationDelay = (i * 22) + 'ms';
        bars.appendChild(s);
      });
    }
  }
  paintMini();

  var unfold = $('#unfold');
  var stages = $$('.uf-stage');

  function runUnfold() {
    if (reduceMotion) {
      stages.forEach(function (s) { s.classList.add('is-live'); });
      return;
    }
    stages.forEach(function (s) { s.classList.remove('is-live'); });
    stages.forEach(function (s, i) {
      setTimeout(function () { s.classList.add('is-live'); }, 350 + i * 700);
    });
  }

  if (unfold) {
    if (reduceMotion) {
      runUnfold();
    } else if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            unfold.classList.add('is-scanning');
            runUnfold();
            var loop = setInterval(function () {
              if (document.hidden) return;
              runUnfold();
            }, 8000);
            unfold.dataset.loop = String(loop);
            io.disconnect();
          }
        });
      }, { threshold: 0.25 });
      io.observe(unfold);
    } else {
      runUnfold();
    }
  }

  /* ---------------------------------------------------------
     Tabs
  --------------------------------------------------------- */
  var tabs = $$('.tab');

  function selectTab(name, focusTab) {
    tabs.forEach(function (t) {
      var active = t.getAttribute('data-tab') === name;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', active ? 'true' : 'false');
      t.tabIndex = active ? 0 : -1;
      if (active && focusTab) t.focus();
    });
    ['shortener', 'qr', 'barcode'].forEach(function (n) {
      var panel = document.getElementById('panel-' + n);
      if (!panel) return;
      var active = n === name;
      panel.hidden = !active;
      panel.classList.toggle('is-active', active);
    });
    if (name === 'qr') renderQR();
    if (name === 'barcode') renderBarcode();
  }

  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () { selectTab(tab.getAttribute('data-tab')); });
    tab.addEventListener('keydown', function (e) {
      var i = tabs.indexOf(tab);
      var next = null;
      if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
      if (e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
      if (e.key === 'Home') next = tabs[0];
      if (e.key === 'End') next = tabs[tabs.length - 1];
      if (next) { e.preventDefault(); selectTab(next.getAttribute('data-tab'), true); }
    });
  });

  /* ---------------------------------------------------------
     URL helpers + shortening services
  --------------------------------------------------------- */
  function normalizeUrl(raw) {
    var value = (raw || '').trim();
    if (!value) return null;
    if (!/^https?:\/\//i.test(value)) value = 'https://' + value;
    try {
      var u = new URL(value);
      if (!u.hostname || u.hostname.indexOf('.') === -1) return null;
      return u.href;
    } catch (e) { return null; }
  }

  function withTimeout(promise, ms) {
    return new Promise(function (resolve, reject) {
      var t = setTimeout(function () { reject(new Error('timeout')); }, ms);
      promise.then(function (v) { clearTimeout(t); resolve(v); },
                   function (e) { clearTimeout(t); reject(e); });
    });
  }

  /* Errors carry a machine-readable `code` so the UI can explain the real cause
     instead of always guessing "alias taken":
       alias_taken | alias_invalid | network | timeout | service        */
  function shortError(code, message) {
    var e = new Error(message || code);
    e.code = code;
    return e;
  }

  // TinyURL – primary provider. Its api-create endpoint also accepts &alias=,
  // which is what makes custom aliases work (verified live: fresh alias -> 200,
  // taken alias -> 422, malformed alias/url -> 400).
  function shortenTinyUrl(url, alias) {
    var api = 'https://tinyurl.com/api-create.php?url=' + encodeURIComponent(url);
    if (alias) api += '&alias=' + encodeURIComponent(alias);
    return withTimeout(fetch(api).then(function (r) {
      return r.text().then(function (text) {
        var out = (text || '').trim();
        if (r.ok && /^https?:\/\//i.test(out)) return { url: out, service: 'TinyURL' };
        // 422 means the requested keyword is already in use.
        if (r.status === 422) throw shortError(alias ? 'alias_taken' : 'service', 'tinyurl 422');
        if (r.status === 400) throw shortError(alias ? 'alias_invalid' : 'service', 'tinyurl 400');
        throw shortError('service', 'tinyurl http ' + r.status);
      });
    }, function () {
      // fetch() itself rejected: offline, DNS, or a CORS wall
      throw shortError('network', 'tinyurl unreachable');
    }), 9000);
  }

  // da.gd – secondary provider. Alias-capable via &shorturl=; returns the short
  // URL as plain text, and HTTP 400 + "already taken" when the alias is in use.
  function shortenDaGd(url, alias) {
    var api = 'https://da.gd/shorten?url=' + encodeURIComponent(url);
    if (alias) api += '&shorturl=' + encodeURIComponent(alias);
    return withTimeout(fetch(api).then(function (r) {
      return r.text().then(function (text) {
        var out = (text || '').trim();
        if (r.ok && /^https?:\/\//i.test(out)) return { url: out, service: 'da.gd' };
        if (alias && /taken|exist|use/i.test(out)) throw shortError('alias_taken', out);
        if (alias && r.status === 400) throw shortError('alias_invalid', out || 'da.gd 400');
        throw shortError('service', 'da.gd http ' + r.status);
      });
    }, function () {
      throw shortError('network', 'da.gd unreachable');
    }), 9000);
  }

  // is.gd – tertiary provider, also alias-capable via &shorturl=.
  // Kept as a genuine fallback: some networks block it (CORS), so its failures
  // must never be reported to the user as "alias already taken".
  function shortenIsGd(url, alias) {
    var api = 'https://is.gd/create.php?format=json&url=' + encodeURIComponent(url);
    if (alias) api += '&shorturl=' + encodeURIComponent(alias);
    return withTimeout(fetch(api).then(function (r) {
      return r.json().catch(function () { throw shortError('service', 'is.gd bad json'); })
        .then(function (data) {
          if (data && data.shorturl) return { url: data.shorturl, service: 'is.gd' };
          // errorcode 2 == requested short URL already exists / is invalid
          if (data && data.errorcode === 2) {
            throw shortError('alias_taken', (data.errormessage || 'is.gd alias rejected'));
          }
          throw shortError('service', (data && data.errormessage) || 'is.gd failed');
        });
    }, function () {
      throw shortError('network', 'is.gd unreachable');
    }), 9000);
  }

  // clck.ru – last-resort plain shortener (no alias support).
  function shortenClck(url) {
    var api = 'https://clck.ru/--?url=' + encodeURIComponent(url);
    return withTimeout(fetch(api).then(function (r) {
      return r.text().then(function (text) {
        var out = (text || '').trim();
        if (r.ok && /^https?:\/\//i.test(out)) return { url: out, service: 'clck.ru' };
        throw shortError('service', 'clck.ru http ' + r.status);
      });
    }, function () {
      throw shortError('network', 'clck.ru unreachable');
    }), 9000);
  }

  /* Try providers in order. A definitive answer (success, or "this alias is
     taken/invalid") stops the chain; only transport-level problems fall through
     to the next provider, so we never silently drop the user's alias.
     A single flaky request is retried once against the same provider, because
     these free endpoints occasionally drop a connection. */
  function shortenLink(url, alias) {
    // Alias-capable providers only when an alias was requested – otherwise the
    // chain would quietly hand back a link without the keyword the user asked for.
    var providers = alias
      ? [shortenTinyUrl, shortenDaGd, shortenIsGd]
      : [shortenTinyUrl, shortenDaGd, shortenClck, shortenIsGd];
    var firstErr = null;

    function tryOnce(fn, allowRetry) {
      return fn(url, alias).catch(function (err) {
        var code = (err && err.code) || 'service';
        if (allowRetry && code === 'network') {
          // brief backoff, then one more shot at the same provider
          return new Promise(function (resolve) { setTimeout(resolve, 700); })
            .then(function () { return fn(url, alias); });
        }
        throw err;
      });
    }

    function attempt(i) {
      if (i >= providers.length) {
        return Promise.reject(firstErr || shortError('service', 'all providers failed'));
      }
      return tryOnce(providers[i], i === 0).catch(function (err) {
        var code = (err && err.code) || 'service';
        // Definitive alias verdicts are the same everywhere – don't retry them.
        if (code === 'alias_taken' || code === 'alias_invalid') throw err;
        if (!firstErr || firstErr.code === 'service') firstErr = err;
        return attempt(i + 1);
      });
    }
    return attempt(0);
  }

  /* ---------------------------------------------------------
     History (localStorage)
  --------------------------------------------------------- */
  var historyList = $('#history-list');
  var MAX_HISTORY = 15;

  function loadHistory() {
    try {
      var raw = safeGet(STORE.history);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }

  function saveHistory(items) { safeSet(STORE.history, JSON.stringify(items.slice(0, MAX_HISTORY))); }

  function addHistory(type, text, extra) {
    var items = loadHistory();
    items = items.filter(function (it) { return !(it.type === type && it.text === text); });
    items.unshift({ id: 'h' + Date.now() + Math.random().toString(36).slice(2, 7), type: type, text: text, extra: extra || '', at: Date.now() });
    saveHistory(items);
    renderHistory();
  }

  function renderHistory() {
    if (!historyList) return;
    var items = loadHistory();
    historyList.innerHTML = '';
    if (!items.length) {
      var empty = document.createElement('li');
      empty.className = 'history-empty';
      empty.textContent = 'Nothing yet – shorten a link or generate a code and it will show up here.';
      historyList.appendChild(empty);
      return;
    }
    items.forEach(function (item) {
      var li = document.createElement('li');
      li.className = 'history-item' + (item.type === 'barcode' ? ' is-bar' : '');

      var type = document.createElement('span');
      type.className = 'hi-type' + (item.type === 'barcode' ? ' bar' : '');
      type.textContent = item.type === 'short' ? 'link' : (item.type === 'qr' ? 'qr' : 'bar');

      var text = document.createElement('span');
      text.className = 'hi-text';
      text.textContent = item.text;
      text.title = item.extra ? item.text + '  →  ' + item.extra : item.text;

      var copy = document.createElement('button');
      copy.className = 'icon-btn';
      copy.type = 'button';
      copy.setAttribute('aria-label', 'Copy ' + item.text);
      copy.innerHTML = '<i class="fa-regular fa-copy" aria-hidden="true"></i>';
      copy.addEventListener('click', function () { copyText(item.text); });

      var reuse = document.createElement('button');
      reuse.className = 'icon-btn';
      reuse.type = 'button';
      reuse.setAttribute('aria-label', 'Reuse ' + item.text);
      reuse.innerHTML = '<i class="fa-solid fa-rotate-left" aria-hidden="true"></i>';
      reuse.addEventListener('click', function () {
        if (item.type === 'barcode') {
          $('#bar-data').value = item.text;
          selectTab('barcode');
          renderBarcode();
        } else {
          $('#qr-data').value = item.text;
          selectTab('qr');
          renderQR();
        }
        toast('Loaded into the editor');
      });

      li.appendChild(type);
      li.appendChild(text);
      li.appendChild(copy);
      li.appendChild(reuse);
      historyList.appendChild(li);
    });
  }

  var histClear = $('#history-clear');
  if (histClear) {
    histClear.addEventListener('click', function () {
      saveHistory([]);
      renderHistory();
      toast('History cleared');
    });
  }

  /* Export history. CSV fields are quoted and internal quotes doubled, and a
     leading =,+,- or @ is prefixed with an apostrophe so spreadsheets don't
     interpret a pasted link as a formula. */
  function csvCell(value) {
    var s = value === null || value === undefined ? '' : String(value);
    if (/^[=+\-@]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }

  function exportHistory(format) {
    var items = loadHistory();
    if (!items.length) { toast('History is empty'); return; }
    var stamp = new Date().toISOString().slice(0, 10);
    if (format === 'json') {
      var json = JSON.stringify({
        exported_at: new Date().toISOString(),
        source: 'LinkVerse',
        count: items.length,
        items: items
      }, null, 2);
      downloadBlob(new Blob([json], { type: 'application/json' }), 'linkverse-history-' + stamp + '.json');
      toast('History exported as JSON');
      return;
    }
    var rows = [['type', 'value', 'detail', 'created_at'].map(csvCell).join(',')];
    items.forEach(function (it) {
      rows.push([
        it.type,
        it.text,
        it.extra || '',
        new Date(it.at).toISOString()
      ].map(csvCell).join(','));
    });
    // BOM keeps Excel happy with UTF-8
    var csv = '\ufeff' + rows.join('\r\n');
    downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'linkverse-history-' + stamp + '.csv');
    toast('History exported as CSV');
  }

  var histCsv = $('#history-csv');
  var histJson = $('#history-json');
  if (histCsv) histCsv.addEventListener('click', function () { exportHistory('csv'); });
  if (histJson) histJson.addEventListener('click', function () { exportHistory('json'); });

  renderHistory();

  /* ---------------------------------------------------------
     Clipboard
  --------------------------------------------------------- */
  function copyText(text) {
    function done() { toast('Copied to clipboard'); }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else { fallback(); }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { toast('Copy failed – select it manually'); }
      document.body.removeChild(ta);
    }
  }

  /* ---------------------------------------------------------
     Shortener tab
  --------------------------------------------------------- */
  var shortUrl = $('#short-url');
  var shortAlias = $('#short-alias');
  var shortGo = $('#short-go');
  var shortMsg = $('#short-msg');
  var shortResult = $('#short-result');
  var shortEmpty = $('#short-empty');
  var shortLinkEl = $('#short-link');
  var shortDestEl = $('#short-dest');
  var shortServiceEl = $('#short-service');
  var lastShort = '';

  function showShortResult(shortLink, dest, service) {
    lastShort = shortLink;
    shortLinkEl.textContent = shortLink;
    shortLinkEl.href = shortLink;
    shortDestEl.textContent = dest;
    shortServiceEl.textContent = service;
    shortEmpty.hidden = true;
    shortResult.hidden = false;
    // restart the pop-in animation
    shortResult.style.animation = 'none';
    void shortResult.offsetWidth;
    shortResult.style.animation = '';
  }

  function runShorten(rawUrl, alias, msgEl, btn) {
    var url = normalizeUrl(rawUrl);
    if (!url) {
      setMsg(msgEl, 'That doesn\u2019t look like a valid URL. Try something like example.com/page', 'is-error');
      return Promise.reject(new Error('invalid'));
    }
    if (alias && !/^[A-Za-z0-9_-]{5,30}$/.test(alias)) {
      setMsg(msgEl, 'Aliases must be 5\u201330 characters: letters, numbers, hyphens or underscores.', 'is-error');
      return Promise.reject(shortError('alias_invalid', 'alias format'));
    }
    var original = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin" aria-hidden="true"></i> Shortening…'; }
    setMsg(msgEl, 'Contacting the shortening service…');

    return shortenLink(url, alias).then(function (res) {
      showShortResult(res.url, url, res.service);
      addHistory('short', res.url, url);
      setMsg(msgEl, 'Done – shortened via ' + res.service + '.', 'is-ok');
      return res;
    }).catch(function (err) {
      var code = (err && err.code) || ((err && err.message) === 'timeout' ? 'timeout' : 'service');
      var text;
      if (code === 'alias_taken') {
        text = '\u201C' + alias + '\u201D is already taken. Try a different alias.';
      } else if (code === 'alias_invalid') {
        text = 'That alias was rejected – use 5\u201330 letters, numbers, hyphens or underscores.';
      } else if (code === 'timeout') {
        text = 'The shortening service timed out. Please try again.';
      } else if (code === 'network') {
        text = 'Couldn\u2019t reach a shortening service. Check your connection and try again.';
      } else {
        text = 'Shortening failed – the service is unavailable right now. Please try again.';
      }
      setMsg(msgEl, text, 'is-error');
      throw err;
    }).finally(function () {
      if (btn) { btn.disabled = false; btn.innerHTML = original; }
    });
  }

  if (shortGo) {
    shortGo.addEventListener('click', function () {
      runShorten(shortUrl.value, shortAlias.value.trim(), shortMsg, shortGo).catch(function () {});
    });
  }
  if (shortUrl) {
    shortUrl.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); shortGo.click(); }
    });
  }

  var shortCopy = $('#short-copy');
  if (shortCopy) shortCopy.addEventListener('click', function () { if (lastShort) copyText(lastShort); });

  var toQr = $('#short-to-qr');
  if (toQr) {
    toQr.addEventListener('click', function () {
      $('#qr-data').value = lastShort || shortUrl.value;
      selectTab('qr');
      renderQR();
      toast('Sent to the QR generator');
    });
  }
  var toBar = $('#short-to-bar');
  if (toBar) {
    toBar.addEventListener('click', function () {
      $('#bar-format').value = 'CODE128';
      updateBarHint();
      $('#bar-data').value = lastShort || shortUrl.value;
      selectTab('barcode');
      renderBarcode();
      toast('Sent to the barcode generator');
    });
  }

  /* ---------------------------------------------------------
     Hero form → shortener
  --------------------------------------------------------- */
  var heroForm = $('#hero-form');
  var heroInput = $('#hero-input');
  var heroNote = $('#hero-note');
  var heroSubmit = $('#hero-submit');
  var HERO_DEFAULT = 'Nothing is stored on a server – your history lives in this browser only.';

  if (heroForm) {
    heroForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var val = heroInput.value.trim();
      if (!val) {
        setMsg(heroNote, 'Paste a link first – anything like example.com/page works.', 'is-error');
        heroInput.focus();
        return;
      }
      shortUrl.value = val;
      runShorten(val, '', heroNote, heroSubmit).then(function () {
        selectTab('shortener');
        document.getElementById('workspace-section').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
        setTimeout(function () { setMsg(heroNote, HERO_DEFAULT); }, 4000);
      }).catch(function () {});
    });
  }

  /* ---------------------------------------------------------
     QR code generator (qr-code-styling)
  --------------------------------------------------------- */
  var qrHolder = $('#qr-holder');
  var qrData = $('#qr-data');
  var qrFg = $('#qr-fg');
  var qrBg = $('#qr-bg');
  var qrCorner = $('#qr-corner');
  var qrDotStyle = $('#qr-dot-style');
  var qrEcc = $('#qr-ecc');
  var qrSize = $('#qr-size');
  var qrSizeOut = $('#qr-size-out');
  var qrMsg = $('#qr-msg');
  var qrLogoInput = $('#qr-logo');
  var qrLogoClear = $('#qr-logo-clear');
  var qrLogoData = '';
  var qrInstance = null;
  var qrRenderTimer = null;

  // Gradient + frame controls
  var qrFill = $('#qr-fill');
  var qrGradRow = $('#qr-gradient-row');
  var qrGrad2 = $('#qr-grad-2');
  var qrGradRot = $('#qr-grad-rot');
  var qrGradRotOut = $('#qr-grad-rot-out');
  var qrGradCorners = $('#qr-grad-corners');
  var qrFrame = $('#qr-frame');
  var qrFrameColor = $('#qr-frame-color');
  var qrFrameLabelRow = $('#qr-frame-label-row');
  var qrFrameLabel = $('#qr-frame-label');

  function previewSize() {
    var wanted = parseInt(qrSize.value, 10) || 320;
    // Keep the on-screen preview sane; exports still use the chosen size.
    return Math.min(wanted, 380);
  }

  // qr-code-styling expects rotation in radians and a colorStops array.
  function gradientSpec() {
    if (!qrFill || qrFill.value === 'solid') return null;
    return {
      type: qrFill.value === 'radial' ? 'radial' : 'linear',
      rotation: (parseInt(qrGradRot.value, 10) || 0) * Math.PI / 180,
      colorStops: [
        { offset: 0, color: qrFg.value },
        { offset: 1, color: qrGrad2.value }
      ]
    };
  }

  function qrOptions(forExport) {
    var size = forExport ? (parseInt(qrSize.value, 10) || 320) : previewSize();
    var grad = gradientSpec();
    var dots = { color: qrFg.value, type: qrDotStyle.value };
    var cornerSq = { color: qrCorner.value, type: qrDotStyle.value === 'dots' ? 'dot' : 'extra-rounded' };
    var cornerDot = { color: qrCorner.value, type: qrDotStyle.value === 'dots' ? 'dot' : 'square' };
    if (grad) {
      dots.gradient = grad;
      if (qrGradCorners && qrGradCorners.checked) {
        // Corner gradient uses the same stops but reversed, so the markers
        // stay legible against the body of the code.
        var cornerGrad = {
          type: grad.type,
          rotation: grad.rotation,
          colorStops: [
            { offset: 0, color: qrCorner.value },
            { offset: 1, color: qrGrad2.value }
          ]
        };
        cornerSq.gradient = cornerGrad;
        cornerDot.gradient = cornerGrad;
      }
    }
    var opts = {
      width: size,
      height: size,
      type: 'canvas',
      data: qrData.value.trim() || 'https://linkverse.app',
      margin: Math.round(size * 0.04),
      qrOptions: { errorCorrectionLevel: qrEcc.value },
      dotsOptions: dots,
      backgroundOptions: { color: qrBg.value },
      cornersSquareOptions: cornerSq,
      cornersDotOptions: cornerDot,
      imageOptions: { crossOrigin: 'anonymous', margin: 6, imageSize: 0.4, hideBackgroundDots: true }
    };
    if (qrLogoData) opts.image = qrLogoData;
    return opts;
  }

  /* Frames are drawn around the code rather than by the QR library, so the
     preview (CSS) and the export (canvas) both derive from the same settings. */
  function applyPreviewFrame() {
    if (!qrHolder) return;
    var mode = qrFrame ? qrFrame.value : 'none';
    qrHolder.className = 'qr-canvas-holder';
    qrHolder.style.removeProperty('--frame-color');
    var oldCaption = qrHolder.querySelector('.qr-frame-caption');
    if (oldCaption) oldCaption.remove();
    if (mode === 'none') return;
    qrHolder.classList.add('qr-framed', 'frame-' + mode);
    qrHolder.style.setProperty('--frame-color', qrFrameColor.value);
    if (mode === 'label') {
      var cap = document.createElement('span');
      cap.className = 'qr-frame-caption';
      cap.textContent = (qrFrameLabel.value || 'SCAN ME').trim();
      qrHolder.appendChild(cap);
    }
  }

  // Compose the QR onto a padded canvas with the chosen frame, for export.
  function composeFramedCanvas(qrPngDataUrl, size) {
    return new Promise(function (resolve, reject) {
      var mode = qrFrame ? qrFrame.value : 'none';
      var img = new Image();
      img.onload = function () {
        if (mode === 'none') { resolve(img); return; }
        var pad = Math.round(size * 0.09);
        var stroke = Math.max(4, Math.round(size * 0.022));
        var capH = mode === 'label' ? Math.round(size * 0.16) : 0;
        var w = size + pad * 2;
        var h = size + pad * 2 + capH;
        var c = document.createElement('canvas');
        c.width = w; c.height = h;
        var ctx = c.getContext('2d');
        var color = qrFrameColor.value;
        var radius = Math.round(size * 0.05);

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);

        function roundRect(x, y, rw, rh, r) {
          ctx.beginPath();
          ctx.moveTo(x + r, y);
          ctx.arcTo(x + rw, y, x + rw, y + rh, r);
          ctx.arcTo(x + rw, y + rh, x, y + rh, r);
          ctx.arcTo(x, y + rh, x, y, r);
          ctx.arcTo(x, y, x + rw, y, r);
          ctx.closePath();
        }

        if (mode === 'border' || mode === 'label') {
          ctx.strokeStyle = color;
          ctx.lineWidth = stroke;
          roundRect(stroke / 2, stroke / 2, w - stroke, h - stroke, radius);
          ctx.stroke();
        }

        if (mode === 'brackets') {
          var len = Math.round(size * 0.16);
          ctx.strokeStyle = color;
          ctx.lineWidth = stroke;
          ctx.lineCap = 'round';
          var m = stroke;
          [[m, m, 1, 1], [w - m, m, -1, 1], [m, h - m, 1, -1], [w - m, h - m, -1, -1]]
            .forEach(function (p) {
              ctx.beginPath();
              ctx.moveTo(p[0] + len * p[2], p[1]);
              ctx.lineTo(p[0], p[1]);
              ctx.lineTo(p[0], p[1] + len * p[3]);
              ctx.stroke();
            });
        }

        ctx.drawImage(img, pad, pad, size, size);

        if (mode === 'label') {
          var capY = h - capH - stroke / 2;
          ctx.save();
          roundRect(stroke / 2, stroke / 2, w - stroke, h - stroke, radius);
          ctx.clip();
          ctx.fillStyle = color;
          ctx.fillRect(0, capY, w, capH);
          ctx.restore();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 ' + Math.round(capH * 0.42) + 'px "Space Grotesk", Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          var text = (qrFrameLabel.value || 'SCAN ME').trim().toUpperCase();
          ctx.fillText(text, w / 2, capY + capH / 2);
        }
        resolve(c);
      };
      img.onerror = function () { reject(new Error('could not load the QR image')); };
      img.src = qrPngDataUrl;
    });
  }

  function renderQR() {
    if (!qrHolder || typeof window.QRCodeStyling === 'undefined') {
      setMsg(qrMsg, 'QR library could not be loaded – check your connection.', 'is-error');
      return;
    }
    var value = qrData.value.trim();
    if (!value) {
      setMsg(qrMsg, 'Enter a link or some text to encode.', 'is-error');
      return;
    }
    try {
      if (!qrInstance) {
        qrInstance = new window.QRCodeStyling(qrOptions(false));
        qrHolder.innerHTML = '';
        qrInstance.append(qrHolder);
      } else {
        qrInstance.update(qrOptions(false));
      }
      applyPreviewFrame();
      qrHolder.style.animation = 'none';
      void qrHolder.offsetWidth;
      qrHolder.style.animation = '';
      setMsg(qrMsg, 'Preview updated · exports render at ' + (parseInt(qrSize.value, 10) || 320) + ' px.', 'is-ok');
    } catch (err) {
      setMsg(qrMsg, 'Could not render that QR code: ' + err.message, 'is-error');
    }
  }

  function queueQR() {
    clearTimeout(qrRenderTimer);
    qrRenderTimer = setTimeout(renderQR, 180);
  }

  [qrData, qrFg, qrBg, qrCorner, qrDotStyle, qrEcc,
   qrGrad2, qrGradCorners, qrFrameColor, qrFrameLabel].forEach(function (el) {
    if (!el) return;
    el.addEventListener('input', queueQR);
    el.addEventListener('change', queueQR);
  });

  if (qrFill) {
    qrFill.addEventListener('change', function () {
      qrGradRow.hidden = qrFill.value === 'solid';
      queueQR();
    });
  }
  if (qrGradRot) {
    qrGradRot.addEventListener('input', function () {
      qrGradRotOut.textContent = qrGradRot.value + '\u00b0';
      queueQR();
    });
  }
  if (qrFrame) {
    qrFrame.addEventListener('change', function () {
      qrFrameLabelRow.hidden = qrFrame.value !== 'label';
      queueQR();
    });
  }

  if (qrSize) {
    qrSize.addEventListener('input', function () {
      qrSizeOut.textContent = qrSize.value + ' px';
      queueQR();
    });
  }

  if (qrLogoInput) {
    qrLogoInput.addEventListener('change', function () {
      var file = qrLogoInput.files && qrLogoInput.files[0];
      if (!file) return;
      if (file.size > 2 * 1024 * 1024) {
        setMsg(qrMsg, 'Logo is larger than 2 MB – pick a smaller image.', 'is-error');
        qrLogoInput.value = '';
        return;
      }
      var reader = new FileReader();
      reader.onload = function () {
        qrLogoData = String(reader.result);
        if (qrEcc.value !== 'H') { qrEcc.value = 'H'; }
        qrLogoClear.hidden = false;
        renderQR();
        setMsg(qrMsg, 'Logo added – error correction raised to H so the code stays scannable.', 'is-ok');
      };
      reader.readAsDataURL(file);
    });
  }

  if (qrLogoClear) {
    qrLogoClear.addEventListener('click', function () {
      qrLogoData = '';
      qrLogoInput.value = '';
      qrLogoClear.hidden = true;
      qrInstance = null;
      qrHolder.innerHTML = '';
      renderQR();
      setMsg(qrMsg, 'Logo removed.', 'is-ok');
    });
  }

  function exportQR(kind) {
    if (typeof window.QRCodeStyling === 'undefined') { toast('QR library not available'); return; }
    var value = qrData.value.trim();
    if (!value) { setMsg(qrMsg, 'Nothing to export – add a link first.', 'is-error'); return; }
    var name = 'linkverse-qr';
    var exporter = new window.QRCodeStyling(qrOptions(true));

    var framed = qrFrame && qrFrame.value !== 'none';

    if (kind === 'svg') {
      // SVG keeps the raw vector code; frames are a raster composition only.
      var svgOpts = qrOptions(true);
      svgOpts.type = 'svg';
      new window.QRCodeStyling(svgOpts).download({ name: name, extension: 'svg' }).then(function () {
        toast(framed ? 'SVG exported (frames apply to PNG/PDF)' : 'QR exported as SVG');
      }).catch(function (e) {
        setMsg(qrMsg, 'Export failed: ' + e.message, 'is-error');
      });
      addHistory('qr', value, 'SVG');
      return;
    }

    if (kind === 'png') {
      if (!framed) {
        var opts = qrOptions(true);
        opts.type = 'canvas';
        new window.QRCodeStyling(opts).download({ name: name, extension: 'png' }).then(function () {
          toast('QR exported as PNG');
        }).catch(function (e) {
          setMsg(qrMsg, 'Export failed: ' + e.message, 'is-error');
        });
        addHistory('qr', value, 'PNG');
        return;
      }
      qrPngDataUrl(qrOptions(true)).then(function (dataUrl) {
        return composeFramedCanvas(dataUrl, parseInt(qrSize.value, 10) || 320);
      }).then(function (canvas) {
        downloadBlob(dataUrlToBlob(canvas.toDataURL('image/png')), name + '.png');
        toast('QR exported as PNG');
        addHistory('qr', value, 'PNG');
      }).catch(function (e) {
        setMsg(qrMsg, 'Export failed: ' + e.message, 'is-error');
      });
      return;
    }

    if (kind === 'pdf') {
      if (!window.jspdf || !window.jspdf.jsPDF) { toast('PDF library not available'); return; }
      buildQrImage().then(function (info) {
        try {
          var pdf = new window.jspdf.jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
          var pageW = pdf.internal.pageSize.getWidth();
          var pageH = pdf.internal.pageSize.getHeight();
          // Fit the composed image inside the page while keeping its aspect ratio
          var maxW = Math.min(pageW - 120, 380);
          var maxH = pageH - 260;
          var ratio = info.h / info.w;
          var drawW = maxW;
          var drawH = drawW * ratio;
          if (drawH > maxH) { drawH = maxH; drawW = drawH / ratio; }

          pdf.setFillColor(245, 246, 248);
          pdf.rect(0, 0, pageW, pageH, 'F');
          pdf.setTextColor(20, 22, 28);
          pdf.setFontSize(20);
          pdf.text('LinkVerse QR code', 60, 80);
          pdf.setFontSize(10);
          pdf.setTextColor(90, 95, 105);
          pdf.text(pdf.splitTextToSize(value, pageW - 120), 60, 104);
          pdf.addImage(info.url, 'PNG', (pageW - drawW) / 2, 150, drawW, drawH);
          pdf.setFontSize(9);
          pdf.text('Generated with LinkVerse \u00b7 one link, every shape', 60, pageH - 50);
          pdf.save(name + '.pdf');
          toast('QR exported as PDF');
          addHistory('qr', value, 'PDF');
        } catch (e) {
          setMsg(qrMsg, 'PDF export failed: ' + e.message, 'is-error');
        }
      }).catch(function (e) {
        setMsg(qrMsg, 'PDF export failed: ' + e.message, 'is-error');
      });
    }
  }

  /* Render the current QR (with frame if set) and report its pixel dimensions. */
  function buildQrImage(optsOverride, frameOverride) {
    var useFrame = frameOverride !== undefined
      ? frameOverride
      : (qrFrame && qrFrame.value !== 'none');
    var opts = optsOverride || qrOptions(true);
    var size = opts.width || 320;
    return qrPngDataUrl(opts).then(function (dataUrl) {
      if (!useFrame) {
        return new Promise(function (resolve) {
          var probe = new Image();
          probe.onload = function () { resolve({ url: dataUrl, w: probe.width, h: probe.height }); };
          probe.src = dataUrl;
        });
      }
      return composeFramedCanvas(dataUrl, size).then(function (c) {
        return { url: c.toDataURL('image/png'), w: c.width, h: c.height };
      });
    });
  }

  /* qr-code-styling returns a Blob; convert to a data URL we can compose/embed. */
  function qrPngDataUrl(opts) {
    var o = {};
    Object.keys(opts).forEach(function (k) { o[k] = opts[k]; });
    o.type = 'canvas';
    return new window.QRCodeStyling(o).getRawData('png').then(function (blob) {
      return new Promise(function (resolve, reject) {
        var reader = new FileReader();
        reader.onload = function () { resolve(String(reader.result)); };
        reader.onerror = function () { reject(new Error('could not read the QR image')); };
        reader.readAsDataURL(blob);
      });
    });
  }

  $$('[data-qr-export]').forEach(function (btn) {
    btn.addEventListener('click', function () { exportQR(btn.getAttribute('data-qr-export')); });
  });

  /* ---------------------------------------------------------
     Scan-back: decode an uploaded QR image (jsQR)
  --------------------------------------------------------- */
  var decodeFile = $('#qr-decode-file');
  var decodeResult = $('#qr-decode-result');
  var decodeText = $('#qr-decode-text');
  var decodeMsg = $('#qr-decode-msg');
  var decodeCopy = $('#qr-decode-copy');
  var decodeUse = $('#qr-decode-use');
  var lastDecoded = '';

  if (decodeFile) {
    decodeFile.addEventListener('change', function () {
      var file = decodeFile.files && decodeFile.files[0];
      if (!file) return;
      if (typeof window.jsQR === 'undefined') {
        setMsg(decodeMsg, 'Decoder library could not be loaded \u2014 check your connection.', 'is-error');
        return;
      }
      setMsg(decodeMsg, 'Reading image\u2026');
      var reader = new FileReader();
      reader.onload = function () {
        var img = new Image();
        img.onload = function () {
          // Downscale very large photos: jsQR gets slower and no more accurate.
          var maxDim = 1000;
          var scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          var w = Math.max(1, Math.round(img.width * scale));
          var h = Math.max(1, Math.round(img.height * scale));
          var canvas = document.createElement('canvas');
          canvas.width = w; canvas.height = h;
          var ctx = canvas.getContext('2d', { willReadFrequently: true });
          ctx.drawImage(img, 0, 0, w, h);
          var pixels;
          try {
            pixels = ctx.getImageData(0, 0, w, h);
          } catch (e) {
            setMsg(decodeMsg, 'Could not read that image\u2019s pixels.', 'is-error');
            return;
          }
          var found = window.jsQR(pixels.data, w, h, { inversionAttempts: 'attemptBoth' });
          if (found && found.data) {
            lastDecoded = found.data;
            decodeText.textContent = found.data;
            decodeResult.hidden = false;
            setMsg(decodeMsg, 'QR decoded successfully.', 'is-ok');
          } else {
            decodeResult.hidden = true;
            setMsg(decodeMsg, 'No QR code found in that image. Try a sharper or less cropped photo.', 'is-error');
          }
        };
        img.onerror = function () { setMsg(decodeMsg, 'That file could not be opened as an image.', 'is-error'); };
        img.src = String(reader.result);
      };
      reader.onerror = function () { setMsg(decodeMsg, 'Could not read that file.', 'is-error'); };
      reader.readAsDataURL(file);
      decodeFile.value = '';
    });
  }

  if (decodeCopy) decodeCopy.addEventListener('click', function () { if (lastDecoded) copyText(lastDecoded); });
  if (decodeUse) {
    decodeUse.addEventListener('click', function () {
      if (!lastDecoded) return;
      qrData.value = lastDecoded;
      renderQR();
      toast('Loaded into the QR editor');
    });
  }

  /* ---------------------------------------------------------
     Style presets + shareable style links
  --------------------------------------------------------- */
  var PRESET_KEY = 'linkverse.presets';
  var qrPresetSel = $('#qr-preset');
  var qrPresetSave = $('#qr-preset-save');
  var qrPresetDelete = $('#qr-preset-delete');
  var qrShare = $('#qr-share');

  var BUILTIN_PRESETS = {
    'Signal (default)': { fg: '#14161C', bg: '#FFFFFF', corner: '#3654FF', dot: 'rounded', ecc: 'Q', fill: 'solid', g2: '#FFB020', rot: 45, gc: true, frame: 'none', fc: '#3654FF', fl: 'SCAN ME' },
    'Blue \u2192 Amber': { fg: '#3654FF', bg: '#FFFFFF', corner: '#FFB020', dot: 'extra-rounded', ecc: 'Q', fill: 'linear', g2: '#FFB020', rot: 45, gc: true, frame: 'label', fc: '#3654FF', fl: 'SCAN ME' },
    'Midnight': { fg: '#F2F3F5', bg: '#0E0F13', corner: '#3654FF', dot: 'dots', ecc: 'H', fill: 'radial', g2: '#3654FF', rot: 0, gc: false, frame: 'border', fc: '#3654FF', fl: 'SCAN ME' },
    'Retail tag': { fg: '#14161C', bg: '#FFFFFF', corner: '#14161C', dot: 'square', ecc: 'M', fill: 'solid', g2: '#FFB020', rot: 0, gc: false, frame: 'brackets', fc: '#14161C', fl: 'SCAN ME' }
  };

  function currentStyle() {
    return {
      fg: qrFg.value, bg: qrBg.value, corner: qrCorner.value,
      dot: qrDotStyle.value, ecc: qrEcc.value,
      fill: qrFill.value, g2: qrGrad2.value,
      rot: parseInt(qrGradRot.value, 10) || 0,
      gc: !!qrGradCorners.checked,
      frame: qrFrame.value, fc: qrFrameColor.value,
      fl: qrFrameLabel.value
    };
  }

  function applyStyle(s) {
    if (!s) return;
    if (s.fg) qrFg.value = s.fg;
    if (s.bg) qrBg.value = s.bg;
    if (s.corner) qrCorner.value = s.corner;
    if (s.dot) qrDotStyle.value = s.dot;
    if (s.ecc) qrEcc.value = s.ecc;
    if (s.fill) qrFill.value = s.fill;
    if (s.g2) qrGrad2.value = s.g2;
    if (typeof s.rot === 'number') {
      qrGradRot.value = s.rot;
      qrGradRotOut.textContent = s.rot + '\u00b0';
    }
    if (typeof s.gc === 'boolean') qrGradCorners.checked = s.gc;
    if (s.frame) qrFrame.value = s.frame;
    if (s.fc) qrFrameColor.value = s.fc;
    if (s.fl) qrFrameLabel.value = s.fl;
    qrGradRow.hidden = qrFill.value === 'solid';
    qrFrameLabelRow.hidden = qrFrame.value !== 'label';
    renderQR();
  }

  function loadPresets() {
    try {
      var raw = safeGet(PRESET_KEY);
      var obj = raw ? JSON.parse(raw) : {};
      return (obj && typeof obj === 'object' && !Array.isArray(obj)) ? obj : {};
    } catch (e) { return {}; }
  }
  function savePresets(obj) { safeSet(PRESET_KEY, JSON.stringify(obj)); }

  function refreshPresetList(selected) {
    if (!qrPresetSel) return;
    var saved = loadPresets();
    qrPresetSel.innerHTML = '';
    var ph = document.createElement('option');
    ph.value = '';
    ph.textContent = 'Choose a preset\u2026';
    qrPresetSel.appendChild(ph);

    var gBuilt = document.createElement('optgroup');
    gBuilt.label = 'Built in';
    Object.keys(BUILTIN_PRESETS).forEach(function (n) {
      var o = document.createElement('option');
      o.value = 'b:' + n; o.textContent = n;
      gBuilt.appendChild(o);
    });
    qrPresetSel.appendChild(gBuilt);

    var names = Object.keys(saved);
    if (names.length) {
      var gSaved = document.createElement('optgroup');
      gSaved.label = 'Saved by you';
      names.forEach(function (n) {
        var o = document.createElement('option');
        o.value = 'u:' + n; o.textContent = n;
        gSaved.appendChild(o);
      });
      qrPresetSel.appendChild(gSaved);
    }
    if (selected) qrPresetSel.value = selected;
  }

  if (qrPresetSel) {
    refreshPresetList();
    qrPresetSel.addEventListener('change', function () {
      var v = qrPresetSel.value;
      if (!v) return;
      var style = v.slice(0, 2) === 'b:'
        ? BUILTIN_PRESETS[v.slice(2)]
        : loadPresets()[v.slice(2)];
      applyStyle(style);
      setMsg(qrMsg, 'Preset \u201c' + v.slice(2) + '\u201d applied.', 'is-ok');
    });
  }

  if (qrPresetSave) {
    qrPresetSave.addEventListener('click', function () {
      var name = window.prompt('Name this preset:', 'My style');
      if (!name) return;
      name = name.trim().slice(0, 40);
      if (!name) return;
      var saved = loadPresets();
      saved[name] = currentStyle();
      savePresets(saved);
      refreshPresetList('u:' + name);
      toast('Preset saved');
    });
  }

  if (qrPresetDelete) {
    qrPresetDelete.addEventListener('click', function () {
      var v = qrPresetSel.value;
      if (!v || v.slice(0, 2) !== 'u:') {
        setMsg(qrMsg, 'Pick one of your own saved presets to delete.', 'is-error');
        return;
      }
      var saved = loadPresets();
      delete saved[v.slice(2)];
      savePresets(saved);
      refreshPresetList();
      toast('Preset deleted');
    });
  }

  /* Style is encoded into the URL hash so a link reproduces the exact look. */
  function encodeStyleHash() {
    var payload = currentStyle();
    payload.d = qrData.value.trim();
    var json = JSON.stringify(payload);
    // encodeURIComponent first so non-ASCII survives btoa
    return 'qr=' + btoa(unescape(encodeURIComponent(json))).replace(/=+$/, '');
  }

  function readStyleHash() {
    var hash = window.location.hash.replace(/^#/, '');
    if (hash.indexOf('qr=') !== 0) return null;
    try {
      var b64 = hash.slice(3);
      // restore stripped padding
      while (b64.length % 4) b64 += '=';
      return JSON.parse(decodeURIComponent(escape(atob(b64))));
    } catch (e) { return null; }
  }

  if (qrShare) {
    qrShare.addEventListener('click', function () {
      var url = window.location.origin + window.location.pathname + '#' + encodeStyleHash();
      copyText(url);
      setMsg(qrMsg, 'Shareable style link copied \u2014 it reproduces these exact settings.', 'is-ok');
    });
  }

  /* ---------------------------------------------------------
     Barcode generator (JsBarcode)
  --------------------------------------------------------- */
  var barSvg = $('#bar-svg');
  var barFormat = $('#bar-format');
  var barData = $('#bar-data');
  var barFg = $('#bar-fg');
  var barBg = $('#bar-bg');
  var barWidth = $('#bar-width');
  var barHeight = $('#bar-height');
  var barWidthOut = $('#bar-width-out');
  var barHeightOut = $('#bar-height-out');
  var barText = $('#bar-text');
  var barMsg = $('#bar-msg');

  var FORMAT_INFO = {
    CODE128: { hint: 'Code128 encodes any ASCII text, including full URLs.', sample: 'LINKVERSE-2026' },
    CODE39: { hint: 'Code39 accepts A–Z, 0–9, space and - . $ / + %', sample: 'LINKVERSE' },
    EAN13: { hint: 'EAN-13 needs exactly 12 digits (the 13th check digit is added) or 13 digits.', sample: '590123412345' },
    EAN8: { hint: 'EAN-8 needs exactly 7 digits (check digit added) or 8 digits.', sample: '9638507' },
    UPC: { hint: 'UPC-A needs exactly 11 digits (check digit added) or 12 digits.', sample: '01234567890' },
    ITF: { hint: 'ITF needs an even number of digits.', sample: '12345678' },
    codabar: { hint: 'Codabar starts and ends with A, B, C or D – e.g. A1234B.', sample: 'A12345B' }
  };

  function updateBarHint() {
    var info = FORMAT_INFO[barFormat.value];
    if (info) $('#bar-hint').textContent = info.hint;
  }

  function renderBarcode() {
    if (!barSvg || typeof window.JsBarcode === 'undefined') {
      setMsg(barMsg, 'Barcode library could not be loaded – check your connection.', 'is-error');
      return;
    }
    var value = barData.value.trim();
    if (!value) {
      setMsg(barMsg, 'Enter a value to encode.', 'is-error');
      return;
    }
    var moduleW = parseFloat(barWidth.value) || 2;
    var ok = true;
    try {
      window.JsBarcode(barSvg, value, {
        format: barFormat.value,
        lineColor: barFg.value,
        background: barBg.value,
        width: moduleW,
        height: parseInt(barHeight.value, 10) || 100,
        displayValue: barText.checked,
        fontOptions: 'bold',
        font: 'JetBrains Mono, monospace',
        fontSize: 15,
        textMargin: 8,
        /* 10 modules of quiet zone on every side keeps the code scannable */
        margin: Math.round(moduleW * 10),
        valid: function (isValid) { ok = isValid; }
      });
    } catch (e) {
      ok = false;
    }
    if (!ok) {
      var info = FORMAT_INFO[barFormat.value];
      setMsg(barMsg, 'That value isn\u2019t valid for ' + barFormat.value + '. ' + (info ? info.hint : ''), 'is-error');
      return;
    }
    barSvg.setAttribute('aria-label', barFormat.value + ' barcode for ' + value);
    barSvg.setAttribute('shape-rendering', 'crispEdges');
    var barLabel = barSvg.querySelector('text');
    if (barLabel) {
      barLabel.style.fontWeight = '600';
      barLabel.style.letterSpacing = '1px';
    }
    var wide = fitBarcode();
    var holder = $('#bar-holder');
    holder.style.animation = 'none';
    void holder.offsetWidth;
    holder.style.animation = '';
    setMsg(barMsg, barStatus(wide), 'is-ok');
  }

  function barStatus(wide) {
    return 'Valid ' + barFormat.value + ' barcode.' + (wide ? ' Scroll sideways to see the full bar.' : '');
  }

  /* Fit the barcode to the preview. Very long values keep a minimum size so
     the bars stay readable, and the holder scrolls sideways instead of
     squashing the whole code into a thin grey line. */
  function fitBarcode() {
    if (!barSvg || !barSvg.childNodes.length) return false;
    var holder = $('#bar-holder');
    if (!holder) return false;
    var vb = barSvg.viewBox && barSvg.viewBox.baseVal;
    var natW = (vb && vb.width) || parseFloat(barSvg.getAttribute('width')) || 0;
    var natH = (vb && vb.height) || parseFloat(barSvg.getAttribute('height')) || 0;
    if (!natW || !natH) return false;
    var cs = window.getComputedStyle(holder);
    var avail = holder.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
      - parseFloat(cs.borderLeftWidth) - parseFloat(cs.borderRightWidth);
    if (avail <= 0) return false;
    var scale = Math.min(1, avail / natW);
    var wide = scale < 0.65;
    if (wide) scale = 0.65;
    barSvg.style.width = Math.round(natW * scale) + 'px';
    barSvg.style.height = Math.round(natH * scale) + 'px';
    return wide;
  }

  var barResizeTimer = null;
  window.addEventListener('resize', function () {
    clearTimeout(barResizeTimer);
    barResizeTimer = setTimeout(function () {
      if (!barSvg || !barSvg.childNodes.length) return;
      var wide = fitBarcode();
      if (barMsg && barMsg.classList.contains('is-ok')) setMsg(barMsg, barStatus(wide), 'is-ok');
    }, 150);
  });

  [barData, barFg, barBg, barWidth, barHeight].forEach(function (el) {
    if (el) el.addEventListener('input', renderBarcode);
  });
  if (barText) barText.addEventListener('change', renderBarcode);
  if (barFormat) {
    barFormat.addEventListener('change', function () {
      updateBarHint();
      var info = FORMAT_INFO[barFormat.value];
      // Swap in a valid sample if the current value doesn't fit the new format.
      var probe = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      var valid = false;
      try {
        window.JsBarcode(probe, barData.value.trim(), {
          format: barFormat.value, valid: function (v) { valid = v; }
        });
      } catch (e) { valid = false; }
      if (!valid && info) barData.value = info.sample;
      renderBarcode();
    });
  }
  if (barWidth) barWidth.addEventListener('input', function () { barWidthOut.textContent = barWidth.value; });
  if (barHeight) barHeight.addEventListener('input', function () { barHeightOut.textContent = barHeight.value; });

  function barcodeSvgString() {
    var clone = barSvg.cloneNode(true);
    // Drop the preview-only sizing so exports keep the full barcode size.
    clone.removeAttribute('style');
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    return new XMLSerializer().serializeToString(clone);
  }

  function downloadBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  function svgToPngDataUrl(svgString, scale) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      var blobUrl = URL.createObjectURL(new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' }));
      img.onload = function () {
        var w = img.naturalWidth || img.width || 400;
        var h = img.naturalHeight || img.height || 150;
        var canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(w * (scale || 2)));
        canvas.height = Math.max(1, Math.round(h * (scale || 2)));
        var ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(blobUrl);
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = function () { URL.revokeObjectURL(blobUrl); reject(new Error('render failed')); };
      img.src = blobUrl;
    });
  }

  function dataUrlToBlob(dataUrl) {
    var parts = dataUrl.split(',');
    var bin = atob(parts[1]);
    var arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: 'image/png' });
  }

  $$('[data-bar-export]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var kind = btn.getAttribute('data-bar-export');
      if (!barSvg.childNodes.length) { setMsg(barMsg, 'Generate a valid barcode first.', 'is-error'); return; }
      var value = barData.value.trim();
      var svgString = barcodeSvgString();
      if (kind === 'svg') {
        downloadBlob(new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' }), 'linkverse-barcode.svg');
        toast('Barcode exported as SVG');
        addHistory('barcode', value, 'SVG');
      } else {
        svgToPngDataUrl(svgString, 3).then(function (dataUrl) {
          downloadBlob(dataUrlToBlob(dataUrl), 'linkverse-barcode.png');
          toast('Barcode exported as PNG');
          addHistory('barcode', value, 'PNG');
        }).catch(function (e) {
          setMsg(barMsg, 'PNG export failed: ' + e.message, 'is-error');
        });
      }
    });
  });

  updateBarHint();

  /* ---------------------------------------------------------
     Batch mode
  --------------------------------------------------------- */
  var batchToggle = $('#batch-toggle');
  var batchPanel = $('#batch-panel');
  var batchInput = $('#batch-input');
  var batchMode = $('#batch-mode');
  var batchRun = $('#batch-run');
  var batchCopy = $('#batch-copy');
  var batchMsg = $('#batch-msg');
  var batchResults = $('#batch-results');
  var batchFormat = $('#batch-format');
  var batchFormatWrap = $('#batch-format-wrap');
  var batchZip = $('#batch-zip');
  var batchOutputs = [];
  var batchFiles = [];

  // The file-format picker only applies to image output, not short links.
  function syncBatchFormatVisibility() {
    if (!batchFormatWrap) return;
    batchFormatWrap.hidden = batchMode.value === 'short';
  }
  if (batchMode) batchMode.addEventListener('change', function () {
    syncBatchFormatVisibility();
    if (batchZip) batchZip.hidden = true;
    batchFiles = [];
  });
  syncBatchFormatVisibility();

  if (batchToggle) {
    batchToggle.addEventListener('click', function () {
      var open = batchPanel.hidden;
      batchPanel.hidden = !open;
      batchToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      batchToggle.classList.toggle('is-on', open);
      if (open) batchInput.focus();
    });
  }

  function batchLines() {
    return batchInput.value.split(/\r?\n/).map(function (l) { return l.trim(); })
      .filter(function (l) { return l.length; }).slice(0, 25);
  }

  function batchRow(source, outputHtmlBuilder) {
    var li = document.createElement('li');
    var src = document.createElement('span');
    src.className = 'br-src';
    src.textContent = source;
    li.appendChild(src);
    outputHtmlBuilder(li);
    batchResults.appendChild(li);
    return li;
  }

  function runBatch() {
    var lines = batchLines();
    batchResults.innerHTML = '';
    batchOutputs = [];
    // Release any object URLs from the previous run before discarding them
    batchFiles.forEach(function (f) {
      if (f.url && f.url.indexOf('blob:') === 0) URL.revokeObjectURL(f.url);
    });
    batchFiles = [];
    if (batchZip) batchZip.hidden = true;
    if (!lines.length) {
      setMsg(batchMsg, 'Add at least one link, one per line.', 'is-error');
      return;
    }
    var mode = batchMode.value;
    batchRun.disabled = true;
    setMsg(batchMsg, 'Processing ' + lines.length + ' item' + (lines.length > 1 ? 's' : '') + '…');

    if (mode === 'short') {
      var index = 0;
      var next = function () {
        if (index >= lines.length) {
          batchRun.disabled = false;
          setMsg(batchMsg, 'Batch complete – ' + batchOutputs.length + ' of ' + lines.length + ' shortened.', 'is-ok');
          return;
        }
        var line = lines[index++];
        var url = normalizeUrl(line);
        if (!url) {
          batchRow(line, function (li) {
            var out = document.createElement('span');
            out.className = 'br-out br-fail';
            out.textContent = 'invalid URL';
            li.appendChild(out);
          });
          next();
          return;
        }
        shortenLink(url, '').then(function (res) {
          batchOutputs.push(res.url);
          addHistory('short', res.url, url);
          batchRow(line, function (li) {
            var a = document.createElement('a');
            a.className = 'br-out';
            a.href = res.url;
            a.target = '_blank';
            a.rel = 'noopener';
            a.textContent = res.url;
            li.appendChild(a);
          });
        }).catch(function () {
          batchRow(line, function (li) {
            var out = document.createElement('span');
            out.className = 'br-out br-fail';
            out.textContent = 'failed';
            li.appendChild(out);
          });
        }).finally(function () {
          setTimeout(next, 350); // be polite to the free API
        });
      };
      next();
      return;
    }

    var fmt = batchFormat ? batchFormat.value : 'png';

    if (mode === 'qr') {
      if (typeof window.QRCodeStyling === 'undefined') {
        setMsg(batchMsg, 'QR library not available.', 'is-error');
        batchRun.disabled = false;
        return;
      }
      var jobs = lines.map(function (line) {
        var opts = qrOptions(true);
        opts.data = line;
        opts.width = 512;
        opts.height = 512;
        opts.margin = 20;
        if (fmt === 'svg') {
          opts.type = 'svg';
          return new window.QRCodeStyling(opts).getRawData('svg').then(function (blob) {
            return blob.text().then(function (txt) {
              return { line: line, svg: txt, thumb: null };
            });
          });
        }
        // PNG and PDF both start from a framed raster
        return buildQrImage(opts).then(function (info) {
          return { line: line, dataUrl: info.url, w: info.w, h: info.h };
        });
      });

      Promise.all(jobs).then(function (results) {
        results.forEach(function (r) {
          batchOutputs.push(r.line);
          addHistory('qr', r.line, 'batch ' + fmt.toUpperCase());
          var file = makeBatchFile('linkverse-qr-' + slug(r.line), fmt, r, 'QR code');
          batchFiles.push(file);
          batchRow(r.line, function (li) {
            if (file.thumb) {
              var img = document.createElement('img');
              img.src = file.thumb;
              img.alt = 'QR code for ' + r.line;
              li.insertBefore(img, li.firstChild);
            }
            li.appendChild(fileLink(file));
          });
        });
        finishBatch(results.length, 'QR codes', fmt);
      }).catch(function (e) {
        setMsg(batchMsg, 'Batch failed: ' + e.message, 'is-error');
      }).finally(function () { batchRun.disabled = false; });
      return;
    }

    // barcode batch
    var pending = lines.map(function (line) {
      var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      var valid = true;
      try {
        window.JsBarcode(svg, line, {
          format: 'CODE128',
          lineColor: barFg ? barFg.value : '#14161C',
          background: barBg ? barBg.value : '#FFFFFF',
          width: 2, height: 90, displayValue: true, fontSize: 14, margin: 10,
          valid: function (v) { valid = v; }
        });
      } catch (e) { valid = false; }
      if (!valid) return Promise.resolve({ line: line, fail: true });
      svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      var str = new XMLSerializer().serializeToString(svg);
      if (fmt === 'svg') return Promise.resolve({ line: line, svg: str });
      return svgToPngDataUrl(str, 2).then(function (dataUrl) {
        return new Promise(function (resolve) {
          var probe = new Image();
          probe.onload = function () { resolve({ line: line, dataUrl: dataUrl, w: probe.width, h: probe.height }); };
          probe.onerror = function () { resolve({ line: line, dataUrl: dataUrl, w: 400, h: 150 }); };
          probe.src = dataUrl;
        });
      }).catch(function () { return { line: line, fail: true }; });
    });

    Promise.all(pending).then(function (results) {
      var made = 0;
      results.forEach(function (r) {
        if (r.fail) {
          batchRow(r.line, function (li) {
            var out = document.createElement('span');
            out.className = 'br-out br-fail';
            out.textContent = 'not encodable';
            li.appendChild(out);
          });
          return;
        }
        made++;
        batchOutputs.push(r.line);
        addHistory('barcode', r.line, 'batch ' + fmt.toUpperCase());
        var file = makeBatchFile('linkverse-barcode-' + slug(r.line), fmt, r, 'Barcode');
        batchFiles.push(file);
        batchRow(r.line, function (li) {
          if (file.thumb) {
            var img = document.createElement('img');
            img.src = file.thumb;
            img.alt = 'Barcode for ' + r.line;
            li.insertBefore(img, li.firstChild);
          }
          li.appendChild(fileLink(file));
        });
      });
      finishBatch(made, 'barcodes', fmt);
    }).finally(function () { batchRun.disabled = false; });
  }

  /* Turn one generated result into a downloadable file descriptor.
     PDF wraps the raster on an A4 page; SVG keeps the vector markup. */
  function makeBatchFile(baseName, fmt, r, title) {
    if (fmt === 'svg') {
      var blob = new Blob([r.svg], { type: 'image/svg+xml;charset=utf-8' });
      return { name: baseName + '.svg', blob: blob, url: URL.createObjectURL(blob), thumb: null, ext: 'SVG' };
    }
    if (fmt === 'pdf' && window.jspdf && window.jspdf.jsPDF) {
      var pdf = new window.jspdf.jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
      var pageW = pdf.internal.pageSize.getWidth();
      var pageH = pdf.internal.pageSize.getHeight();
      var maxW = Math.min(pageW - 120, 380);
      var maxH = pageH - 260;
      var ratio = (r.h || 1) / (r.w || 1);
      var dw = maxW, dh = maxW * ratio;
      if (dh > maxH) { dh = maxH; dw = dh / ratio; }
      pdf.setFillColor(245, 246, 248);
      pdf.rect(0, 0, pageW, pageH, 'F');
      pdf.setTextColor(20, 22, 28);
      pdf.setFontSize(18);
      pdf.text('LinkVerse ' + title, 60, 80);
      pdf.setFontSize(10);
      pdf.setTextColor(90, 95, 105);
      pdf.text(pdf.splitTextToSize(r.line, pageW - 120), 60, 104);
      pdf.addImage(r.dataUrl, 'PNG', (pageW - dw) / 2, 150, dw, dh);
      pdf.setFontSize(9);
      pdf.text('Generated with LinkVerse \u00b7 one link, every shape', 60, pageH - 50);
      var pblob = pdf.output('blob');
      return { name: baseName + '.pdf', blob: pblob, url: URL.createObjectURL(pblob), thumb: r.dataUrl, ext: 'PDF' };
    }
    var pngBlob = dataUrlToBlob(r.dataUrl);
    return { name: baseName + '.png', blob: pngBlob, url: r.dataUrl, thumb: r.dataUrl, ext: 'PNG' };
  }

  function fileLink(file) {
    var a = document.createElement('a');
    a.className = 'br-out';
    a.href = file.url;
    a.download = file.name;
    a.textContent = 'Download ' + file.ext;
    return a;
  }

  function finishBatch(count, noun, fmt) {
    if (batchZip) batchZip.hidden = !batchFiles.length;
    if (!count) {
      setMsg(batchMsg, 'Nothing could be generated from those lines.', 'is-error');
      return;
    }
    setMsg(batchMsg, 'Generated ' + count + ' ' + noun + ' as ' + fmt.toUpperCase() +
      ' \u2014 download individually or grab them all as a ZIP.', 'is-ok');
  }

  function slug(text) {
    return text.replace(/^https?:\/\//, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').slice(0, 28).toLowerCase() || 'code';
  }

  if (batchRun) batchRun.addEventListener('click', runBatch);
  if (batchCopy) {
    batchCopy.addEventListener('click', function () {
      if (!batchOutputs.length) { setMsg(batchMsg, 'Run a batch first.', 'is-error'); return; }
      copyText(batchOutputs.join('\n'));
    });
  }

  /* Bundle every generated file from the last run into one archive. */
  if (batchZip) {
    batchZip.addEventListener('click', function () {
      if (!batchFiles.length) { setMsg(batchMsg, 'Run a batch first.', 'is-error'); return; }
      if (typeof window.JSZip === 'undefined') {
        setMsg(batchMsg, 'ZIP library could not be loaded – download the files individually.', 'is-error');
        return;
      }
      var original = batchZip.innerHTML;
      batchZip.disabled = true;
      batchZip.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin" aria-hidden="true"></i> Zipping…';
      var zip = new window.JSZip();
      var folder = zip.folder('linkverse');
      var seen = {};
      batchFiles.forEach(function (f) {
        // Guard against duplicate names from similar links
        var name = f.name;
        if (seen[name]) {
          var dot = name.lastIndexOf('.');
          name = name.slice(0, dot) + '-' + (seen[f.name] + 1) + name.slice(dot);
        }
        seen[f.name] = (seen[f.name] || 0) + 1;
        folder.file(name, f.blob);
      });
      zip.generateAsync({ type: 'blob' }).then(function (blob) {
        downloadBlob(blob, 'linkverse-batch-' + new Date().toISOString().slice(0, 10) + '.zip');
        setMsg(batchMsg, 'Downloaded ' + batchFiles.length + ' files as a ZIP archive.', 'is-ok');
        toast('ZIP downloaded');
      }).catch(function (e) {
        setMsg(batchMsg, 'ZIP failed: ' + e.message, 'is-error');
      }).finally(function () {
        batchZip.disabled = false;
        batchZip.innerHTML = original;
      });
    });
  }

  /* ---------------------------------------------------------
     FAQ accordion
  --------------------------------------------------------- */
  var FAQ = [
    ['Is LinkVerse free to use?', 'Yes – every tool on LinkVerse is free, with no sign-up required.'],
    ['Do the short links expire?', 'Short links stay active as long as the underlying shortening service keeps them live.'],
    ['What\u2019s the difference between a QR code and a barcode?', 'QR codes hold more data and scan from any angle; barcodes are the familiar single-direction stripes used for retail and inventory scanning.'],
    ['Can I customize the QR code with my own colors or logo?', 'Yes – set your own colors or a linear/radial gradient, choose a frame, pick an error-correction level, and drop a logo into the center. You can save the whole look as a preset or copy a shareable style link.'],
    ['Which barcode formats are supported?', 'Code128, EAN-13, EAN-8, UPC-A, Code39, ITF, and Codabar.'],
    ['Do I need an account?', 'No account or email is required for any tool.'],
    ['Can I download what I generate?', 'Yes – export QR codes and barcodes as PNG or SVG (QR also supports PDF). Batch runs can be downloaded as a single ZIP archive, and your history exports as CSV or JSON.'],
    ['Can I read an existing QR code?', 'Yes – upload a QR image in the QR tab and LinkVerse decodes it back to text in your browser. Nothing is uploaded anywhere.'],
    ['Does LinkVerse work offline?', 'After your first visit the page and its libraries are cached by a service worker, so the QR and barcode tools keep working offline. Link shortening still needs a connection.'],
    ['Is my data stored anywhere?', 'Your history is saved locally in your browser only; LinkVerse doesn\u2019t store it on a server.']
  ];

  var accordion = $('#accordion');
  if (accordion) {
    FAQ.forEach(function (pair, i) {
      var item = document.createElement('div');
      item.className = 'acc-item';

      var btn = document.createElement('button');
      btn.className = 'acc-btn';
      btn.type = 'button';
      btn.id = 'acc-btn-' + i;
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-controls', 'acc-body-' + i);

      var label = document.createElement('span');
      label.textContent = pair[0];
      var icon = document.createElement('span');
      icon.className = 'acc-icon';
      icon.innerHTML = '<i class="fa-solid fa-plus" aria-hidden="true"></i>';
      btn.appendChild(label);
      btn.appendChild(icon);

      var body = document.createElement('div');
      body.className = 'acc-body';
      body.id = 'acc-body-' + i;
      body.setAttribute('role', 'region');
      body.setAttribute('aria-labelledby', btn.id);

      var inner = document.createElement('div');
      inner.className = 'acc-body-inner';
      inner.textContent = pair[1];
      body.appendChild(inner);

      btn.addEventListener('click', function () {
        var isOpen = item.classList.contains('is-open');
        $$('.acc-item', accordion).forEach(function (other) {
          other.classList.remove('is-open');
          $('.acc-body', other).style.maxHeight = '';
          $('.acc-btn', other).setAttribute('aria-expanded', 'false');
        });
        if (!isOpen) {
          item.classList.add('is-open');
          body.style.maxHeight = body.scrollHeight + 'px';
          btn.setAttribute('aria-expanded', 'true');
        }
      });

      item.appendChild(btn);
      item.appendChild(body);
      accordion.appendChild(item);
    });
  }

  /* ---------------------------------------------------------
     Misc
  --------------------------------------------------------- */
  var yearEl = $('#year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // First paint of both generators so previews aren't empty when the tabs open.
  window.addEventListener('load', function () {
    if (qrSizeOut) qrSizeOut.textContent = qrSize.value + ' px';

    // A shared style link (#qr=...) overrides the defaults and opens the QR tab.
    var shared = readStyleHash();
    if (shared) {
      if (shared.d) qrData.value = shared.d;
      applyStyle(shared);
      selectTab('qr');
      setMsg(qrMsg, 'Loaded the shared style from this link.', 'is-ok');
      document.getElementById('workspace-section')
        .scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    } else {
      renderQR();
      setMsg(qrMsg, '');
    }
    renderBarcode();
    setMsg(barMsg, '');
  });

  /* ---------------------------------------------------------
     Service worker – offline support for the generators
  --------------------------------------------------------- */
  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {
        // Offline support is a progressive enhancement; ignore failures.
      });
    });
  }
})();

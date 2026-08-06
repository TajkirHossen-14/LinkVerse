/* ============================================================
   LinkVerse — application logic
   Static, client-side only. History lives in localStorage.
   ============================================================ */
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
  var themeIcon = $('#theme-icon');

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    var dark = theme === 'dark';
    // Moon shows while dark is active, sun while light is active.
    if (themeIcon) themeIcon.className = dark ? 'fa-solid fa-moon' : 'fa-solid fa-sun';
    if (themeBtn) {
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

  /* On mobile the theme + GitHub buttons live inside the dropdown menu, leaving
     only the hamburger on the right. The same nodes are relocated (not cloned)
     so their listeners and ids stay unique. */
  var navActions = $('#nav-actions');
  var navMobileIcons = $('#nav-mobile-icons');
  var ghBtn = $('#gh-nav');
  var mobileQuery = window.matchMedia('(max-width: 780px)');

  function placeNavIcons(isMobile) {
    if (!navActions || !navMobileIcons || !ghBtn || !themeBtn) return;
    if (isMobile) {
      navMobileIcons.appendChild(themeBtn);
      navMobileIcons.appendChild(ghBtn);
    } else {
      navActions.insertBefore(ghBtn, navActions.firstChild);
      navActions.insertBefore(themeBtn, ghBtn.nextSibling);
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
  // Keep the menu open when using the theme toggle inside it
  if (ghBtn) ghBtn.addEventListener('click', closeMenu);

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

  // TinyURL — primary
  function shortenTinyUrl(url) {
    var api = 'https://tinyurl.com/api-create.php?url=' + encodeURIComponent(url);
    return withTimeout(fetch(api).then(function (r) {
      if (!r.ok) throw new Error('tinyurl http ' + r.status);
      return r.text();
    }).then(function (text) {
      var out = (text || '').trim();
      if (!/^https?:\/\//i.test(out)) throw new Error('tinyurl bad response');
      return { url: out, service: 'TinyURL' };
    }), 9000);
  }

  // is.gd — fallback, also the only one supporting custom aliases here
  function shortenIsGd(url, alias) {
    var api = 'https://is.gd/create.php?format=json&url=' + encodeURIComponent(url);
    if (alias) api += '&shorturl=' + encodeURIComponent(alias);
    return withTimeout(fetch(api).then(function (r) {
      return r.json();
    }).then(function (data) {
      if (data && data.shorturl) return { url: data.shorturl, service: 'is.gd' };
      throw new Error((data && data.errormessage) || 'is.gd failed');
    }), 9000);
  }

  function shortenLink(url, alias) {
    if (alias) {
      // Custom aliases are only supported by is.gd
      return shortenIsGd(url, alias);
    }
    return shortenTinyUrl(url).catch(function () { return shortenIsGd(url); });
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
      empty.textContent = 'Nothing yet — shorten a link or generate a code and it will show up here.';
      historyList.appendChild(empty);
      return;
    }
    items.forEach(function (item) {
      var li = document.createElement('li');
      li.className = 'history-item';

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
      try { document.execCommand('copy'); done(); } catch (e) { toast('Copy failed — select it manually'); }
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
    if (alias && !/^[A-Za-z0-9_]{5,30}$/.test(alias)) {
      setMsg(msgEl, 'Aliases must be 5\u201330 characters: letters, numbers or underscores.', 'is-error');
      return Promise.reject(new Error('alias'));
    }
    var original = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin" aria-hidden="true"></i> Shortening…'; }
    setMsg(msgEl, 'Contacting the shortening service…');

    return shortenLink(url, alias).then(function (res) {
      showShortResult(res.url, url, res.service);
      addHistory('short', res.url, url);
      setMsg(msgEl, 'Done — shortened via ' + res.service + '.', 'is-ok');
      return res;
    }).catch(function (err) {
      var reason = (err && err.message) || '';
      var text = alias
        ? 'Couldn\u2019t create that alias — it may already be taken. Try another one.'
        : 'Shortening failed (' + (reason === 'timeout' ? 'request timed out' : 'network or service unavailable') + '). Please try again.';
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
  var HERO_DEFAULT = 'Nothing is stored on a server — your history lives in this browser only.';

  if (heroForm) {
    heroForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var val = heroInput.value.trim();
      if (!val) {
        setMsg(heroNote, 'Paste a link first — anything like example.com/page works.', 'is-error');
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

  function previewSize() {
    var wanted = parseInt(qrSize.value, 10) || 320;
    // Keep the on-screen preview sane; exports still use the chosen size.
    return Math.min(wanted, 380);
  }

  function qrOptions(forExport) {
    var size = forExport ? (parseInt(qrSize.value, 10) || 320) : previewSize();
    var opts = {
      width: size,
      height: size,
      type: 'canvas',
      data: qrData.value.trim() || 'https://linkverse.app',
      margin: Math.round(size * 0.04),
      qrOptions: { errorCorrectionLevel: qrEcc.value },
      dotsOptions: { color: qrFg.value, type: qrDotStyle.value },
      backgroundOptions: { color: qrBg.value },
      cornersSquareOptions: { color: qrCorner.value, type: qrDotStyle.value === 'dots' ? 'dot' : 'extra-rounded' },
      cornersDotOptions: { color: qrCorner.value, type: qrDotStyle.value === 'dots' ? 'dot' : 'square' },
      imageOptions: { crossOrigin: 'anonymous', margin: 6, imageSize: 0.4, hideBackgroundDots: true }
    };
    if (qrLogoData) opts.image = qrLogoData;
    return opts;
  }

  function renderQR() {
    if (!qrHolder || typeof window.QRCodeStyling === 'undefined') {
      setMsg(qrMsg, 'QR library could not be loaded — check your connection.', 'is-error');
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

  [qrData, qrFg, qrBg, qrCorner, qrDotStyle, qrEcc].forEach(function (el) {
    if (!el) return;
    el.addEventListener('input', queueQR);
    el.addEventListener('change', queueQR);
  });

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
        setMsg(qrMsg, 'Logo is larger than 2 MB — pick a smaller image.', 'is-error');
        qrLogoInput.value = '';
        return;
      }
      var reader = new FileReader();
      reader.onload = function () {
        qrLogoData = String(reader.result);
        if (qrEcc.value !== 'H') { qrEcc.value = 'H'; }
        qrLogoClear.hidden = false;
        renderQR();
        setMsg(qrMsg, 'Logo added — error correction raised to H so the code stays scannable.', 'is-ok');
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
    if (!value) { setMsg(qrMsg, 'Nothing to export — add a link first.', 'is-error'); return; }
    var name = 'linkverse-qr';
    var exporter = new window.QRCodeStyling(qrOptions(true));

    if (kind === 'png' || kind === 'svg') {
      var opts = qrOptions(true);
      opts.type = kind === 'svg' ? 'svg' : 'canvas';
      exporter = new window.QRCodeStyling(opts);
      exporter.download({ name: name, extension: kind }).then(function () {
        toast('QR exported as ' + kind.toUpperCase());
      }).catch(function (e) {
        setMsg(qrMsg, 'Export failed: ' + e.message, 'is-error');
      });
      addHistory('qr', value, kind.toUpperCase());
      return;
    }

    if (kind === 'pdf') {
      if (!window.jspdf || !window.jspdf.jsPDF) { toast('PDF library not available'); return; }
      exporter.getRawData('png').then(function (blob) {
        var reader = new FileReader();
        reader.onload = function () {
          try {
            var size = parseInt(qrSize.value, 10) || 320;
            var pdf = new window.jspdf.jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
            var pageW = pdf.internal.pageSize.getWidth();
            var pageH = pdf.internal.pageSize.getHeight();
            var side = Math.min(pageW - 120, pageH - 220, 380);
            pdf.setFillColor(245, 246, 248);
            pdf.rect(0, 0, pageW, pageH, 'F');
            pdf.setTextColor(20, 22, 28);
            pdf.setFontSize(20);
            pdf.text('LinkVerse QR code', 60, 80);
            pdf.setFontSize(10);
            pdf.setTextColor(90, 95, 105);
            pdf.text(pdf.splitTextToSize(value, pageW - 120), 60, 104);
            pdf.addImage(String(reader.result), 'PNG', (pageW - side) / 2, 150, side, side);
            pdf.setFontSize(9);
            pdf.text('Generated with LinkVerse · one link, every shape', 60, pageH - 50);
            pdf.save(name + '.pdf');
            toast('QR exported as PDF');
            addHistory('qr', value, 'PDF');
          } catch (e) {
            setMsg(qrMsg, 'PDF export failed: ' + e.message, 'is-error');
          }
        };
        reader.readAsDataURL(blob);
      }).catch(function (e) {
        setMsg(qrMsg, 'PDF export failed: ' + e.message, 'is-error');
      });
    }
  }

  $$('[data-qr-export]').forEach(function (btn) {
    btn.addEventListener('click', function () { exportQR(btn.getAttribute('data-qr-export')); });
  });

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
    codabar: { hint: 'Codabar starts and ends with A, B, C or D — e.g. A1234B.', sample: 'A12345B' }
  };

  function updateBarHint() {
    var info = FORMAT_INFO[barFormat.value];
    if (info) $('#bar-hint').textContent = info.hint;
  }

  function renderBarcode() {
    if (!barSvg || typeof window.JsBarcode === 'undefined') {
      setMsg(barMsg, 'Barcode library could not be loaded — check your connection.', 'is-error');
      return;
    }
    var value = barData.value.trim();
    if (!value) {
      setMsg(barMsg, 'Enter a value to encode.', 'is-error');
      return;
    }
    var ok = true;
    try {
      window.JsBarcode(barSvg, value, {
        format: barFormat.value,
        lineColor: barFg.value,
        background: barBg.value,
        width: parseFloat(barWidth.value) || 2,
        height: parseInt(barHeight.value, 10) || 100,
        displayValue: barText.checked,
        fontOptions: 'bold',
        font: 'JetBrains Mono, monospace',
        fontSize: 16,
        textMargin: 6,
        margin: 12,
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
    var holder = $('#bar-holder');
    holder.style.animation = 'none';
    void holder.offsetWidth;
    holder.style.animation = '';
    setMsg(barMsg, 'Valid ' + barFormat.value + ' barcode.', 'is-ok');
  }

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
  var batchOutputs = [];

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
          setMsg(batchMsg, 'Batch complete — ' + batchOutputs.length + ' of ' + lines.length + ' shortened.', 'is-ok');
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

    if (mode === 'qr') {
      if (typeof window.QRCodeStyling === 'undefined') {
        setMsg(batchMsg, 'QR library not available.', 'is-error');
        batchRun.disabled = false;
        return;
      }
      var jobs = lines.map(function (line) {
        var inst = new window.QRCodeStyling({
          width: 512, height: 512, type: 'canvas', data: line, margin: 20,
          qrOptions: { errorCorrectionLevel: qrEcc ? qrEcc.value : 'Q' },
          dotsOptions: { color: qrFg ? qrFg.value : '#14161C', type: qrDotStyle ? qrDotStyle.value : 'rounded' },
          backgroundOptions: { color: qrBg ? qrBg.value : '#FFFFFF' },
          cornersSquareOptions: { color: qrCorner ? qrCorner.value : '#3654FF', type: 'extra-rounded' }
        });
        return inst.getRawData('png').then(function (blob) {
          return { line: line, blob: blob };
        });
      });
      Promise.all(jobs).then(function (results) {
        results.forEach(function (r) {
          var url = URL.createObjectURL(r.blob);
          batchOutputs.push(r.line);
          addHistory('qr', r.line, 'batch');
          batchRow(r.line, function (li) {
            var img = document.createElement('img');
            img.src = url;
            img.alt = 'QR code for ' + r.line;
            li.insertBefore(img, li.firstChild);
            var a = document.createElement('a');
            a.className = 'br-out';
            a.href = url;
            a.download = 'linkverse-qr-' + slug(r.line) + '.png';
            a.textContent = 'Download PNG';
            li.appendChild(a);
          });
        });
        setMsg(batchMsg, 'Generated ' + results.length + ' QR codes — click each to download.', 'is-ok');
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
      return svgToPngDataUrl(str, 2).then(function (dataUrl) {
        return { line: line, dataUrl: dataUrl };
      }).catch(function () { return { line: line, fail: true }; });
    });

    Promise.all(pending).then(function (results) {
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
        batchOutputs.push(r.line);
        addHistory('barcode', r.line, 'batch');
        batchRow(r.line, function (li) {
          var img = document.createElement('img');
          img.src = r.dataUrl;
          img.alt = 'Barcode for ' + r.line;
          li.insertBefore(img, li.firstChild);
          var a = document.createElement('a');
          a.className = 'br-out';
          a.href = r.dataUrl;
          a.download = 'linkverse-barcode-' + slug(r.line) + '.png';
          a.textContent = 'Download PNG';
          li.appendChild(a);
        });
      });
      setMsg(batchMsg, 'Generated ' + batchOutputs.length + ' barcodes.', 'is-ok');
    }).finally(function () { batchRun.disabled = false; });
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

  /* ---------------------------------------------------------
     FAQ accordion
  --------------------------------------------------------- */
  var FAQ = [
    ['Is LinkVerse free to use?', 'Yes — every tool on LinkVerse is free, with no sign-up required.'],
    ['Do the short links expire?', 'Short links stay active as long as the underlying shortening service keeps them live.'],
    ['What\u2019s the difference between a QR code and a barcode?', 'QR codes hold more data and scan from any angle; barcodes are the familiar single-direction stripes used for retail and inventory scanning.'],
    ['Can I customize the QR code with my own colors or logo?', 'Yes — set your own colors and error-correction level, and drop a logo into the center.'],
    ['Which barcode formats are supported?', 'Code128, EAN-13, EAN-8, UPC-A, Code39, ITF, and Codabar.'],
    ['Do I need an account?', 'No account or email is required for any tool.'],
    ['Can I download what I generate?', 'Yes — export QR codes and barcodes as PNG or SVG (QR also supports PDF).'],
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
    renderQR();
    renderBarcode();
    setMsg(qrMsg, '');
    setMsg(barMsg, '');
  });
})();

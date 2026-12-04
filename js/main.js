/* Doryphore Mearl : comportements du site (thème, navigation, textes repliables, photos, contact). */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var home = $('#view-home'), textes = $('#view-textes');

  /* ---- thème clair / sombre (mémorisé) ---- */
  var themeBtn = $('#theme-btn');
  if (themeBtn) themeBtn.addEventListener('click', function () {
    var root = document.documentElement, cur = root.getAttribute('data-theme');
    if (!cur) cur = (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) ? 'light' : 'dark';
    var next = cur === 'light' ? 'dark' : 'light';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('dm-theme', next); } catch (e) {}
  });

  /* ---- deux pages : portfolio et « Textes & recherches » ---- */
  var wasText = false;
  function route() {
    var h = (location.hash || '').slice(1), t = h === 'textes' && !!textes;
    if (home) home.hidden = t;
    if (textes) textes.hidden = !t;
    $$('.links a').forEach(function (a) { a.setAttribute('aria-current', t && a.getAttribute('href') === '#textes' ? 'true' : 'false'); });
    if (t) window.scrollTo(0, 0);
    else if (wasText && h) { var el = document.getElementById(h); if (el) el.scrollIntoView(); }
    else if (wasText) window.scrollTo(0, 0);
    wasText = t;
    if (!t) applyClamp();
  }
  window.addEventListener('hashchange', route);

  /* ---- rubrique active dans le menu ---- */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) $$('.links a').forEach(function (a) { a.setAttribute('aria-current', a.getAttribute('href') === '#' + en.target.id ? 'true' : 'false'); });
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    $$('#view-home section[id], #view-home .contact[id]').forEach(function (s) { io.observe(s); });
  }

  /* ---- textes longs : « Lire la suite » ---- */
  function applyClamp() {
    if (!home || home.hidden) return;
    $$('#view-home .lead, #view-home .row .body > p:not(.where)').forEach(function (p) {
      var btn = p.nextElementSibling && p.nextElementSibling.classList.contains('more-btn') ? p.nextElementSibling : null;
      var open = p.dataset.open === '1';
      if (!open) p.classList.add('is-clamped');
      var over = p.scrollHeight > p.clientHeight + 2;
      if (open || over) {
        if (!btn) { btn = document.createElement('button'); btn.type = 'button'; btn.className = 'more-btn'; p.after(btn); }
        btn.textContent = open ? 'Réduire' : 'Lire la suite';
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      } else {
        p.classList.remove('is-clamped'); if (btn) btn.remove();
      }
    });
  }
  var rzT = null;
  window.addEventListener('resize', function () { clearTimeout(rzT); rzT = setTimeout(applyClamp, 200); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(applyClamp);

  /* ---- liens e-mail et téléphone, construits depuis le texte affiché ---- */
  $$('a[data-from]').forEach(function (a) {
    var d = a.dataset.from;
    var src = document.getElementById(d === 'wa' ? 'tel' : d); if (!src) return;
    var v = src.textContent.trim();
    a.href = d === 'tel' ? 'tel:' + v.replace(/[^\d+]/g, '') : d === 'wa' ? 'https://wa.me/' + v.replace(/\D/g, '') : 'mailto:' + v;
  });

  /* ---- visionneuse de photos ---- */
  var lb = document.createElement('div'); lb.className = 'lb'; lb.hidden = true;
  lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Photo agrandie');
  lb.innerHTML = '<img alt=""><button class="x" type="button" aria-label="Fermer">×</button><button class="p" type="button" aria-label="Photo précédente">‹</button><button class="n" type="button" aria-label="Photo suivante">›</button><div class="c mono"></div>';
  document.body.appendChild(lb);
  var list = [], idx = 0, label = '', tx0 = null;
  function show() {
    var im = $('img', lb); im.src = list[idx].src; im.alt = list[idx].alt;
    $('.c', lb).textContent = label + ' · ' + (idx + 1) + ' / ' + list.length;
    $('.p', lb).hidden = $('.n', lb).hidden = list.length < 2;
  }
  function step(d) { idx = (idx + d + list.length) % list.length; show(); }
  function close() { lb.hidden = true; }
  $('.x', lb).addEventListener('click', close);
  $('.p', lb).addEventListener('click', function () { step(-1); });
  $('.n', lb).addEventListener('click', function () { step(1); });
  lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
  lb.addEventListener('touchstart', function (e) { tx0 = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', function (e) {
    if (tx0 === null || list.length < 2) return;
    var dx = e.changedTouches[0].clientX - tx0; tx0 = null;
    if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
  }, { passive: true });
  document.addEventListener('keydown', function (e) {
    if (lb.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft' && list.length > 1) step(-1);
    if (e.key === 'ArrowRight' && list.length > 1) step(1);
  });

  /* ---- clics ---- */
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t.closest) return;
    var img = t.closest('.shot img');
    if (img) {
      var box = img.closest('.shots'); var imgs = $$('.shot img', box);
      list = imgs; idx = imgs.indexOf(img);
      var row = img.closest('.row'), h = row && $('h3', row);
      label = (h && h.textContent.trim()) || 'Photo';
      show(); lb.hidden = false; $('.x', lb).focus(); return;
    }
    var more = t.closest('.more-btn');
    if (more) {
      var p = more.previousElementSibling, open = p.dataset.open === '1';
      p.dataset.open = open ? '0' : '1'; p.classList.toggle('is-clamped', open);
      more.textContent = open ? 'Lire la suite' : 'Réduire'; more.setAttribute('aria-expanded', open ? 'false' : 'true');
      return;
    }
    var fg = t.closest('.fig[data-go]');
    if (fg) { location.hash = fg.dataset.go; return; }
    var copy = t.closest('.copy');
    if (copy) {
      var el = document.getElementById(copy.dataset.target);
      var done = function () { copy.textContent = 'Copié'; setTimeout(function () { copy.textContent = 'Copier'; }, 1600); };
      var fallback = function () { var r = document.createRange(); r.selectNodeContents(el); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); };
      try { navigator.clipboard.writeText(el.textContent.trim()).then(done, fallback); } catch (er) { fallback(); }
    }
  });
  document.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.fig[data-go]')) { e.preventDefault(); location.hash = e.target.dataset.go; }
  });

  /* ---- retour en haut ---- */
  var totop = document.createElement('button'); totop.type = 'button'; totop.className = 'totop'; totop.hidden = true;
  totop.setAttribute('aria-label', 'Retour en haut de la page'); totop.textContent = '↑';
  document.body.appendChild(totop);
  totop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  window.addEventListener('scroll', function () { totop.hidden = window.scrollY < 700; }, { passive: true });

  /* ---- confort de lecture : taille du texte et barre de progression ---- */
  (function () {
    var root = document.documentElement, sizes = ['', 'l', 'xl'];
    function cur() { return Math.max(0, sizes.indexOf(root.getAttribute('data-size') || '')); }
    function setSize(i) {
      var v = sizes[i]; if (v) root.setAttribute('data-size', v); else root.removeAttribute('data-size');
      try { localStorage.setItem('dm-size', v); } catch (e) {}
    }
    try { var s0 = localStorage.getItem('dm-size'); if (s0 === 'l' || s0 === 'xl') root.setAttribute('data-size', s0); } catch (e) {}
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('#size-btn'); if (b) setSize((cur() + 1) % 3);
    });
    var bar = document.createElement('div'); bar.className = 'progress'; bar.setAttribute('aria-hidden', 'true'); document.body.appendChild(bar);
    function upd() { var h = document.documentElement.scrollHeight - window.innerHeight; bar.style.width = (h > 0 ? Math.min(100, window.scrollY / h * 100) : 0) + '%'; }
    window.addEventListener('scroll', upd, { passive: true }); window.addEventListener('resize', upd); upd();
  })();

  /* ---- recherche dans le portfolio ---- */
  var q = $('#q'), qi = $('#q-info'), qc = $('#q-clear');
  function norm(s) { return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function search() {
    var raw = q.value.trim(), v = norm(raw), n = 0;
    $$('#view-home .row').forEach(function (r) { var ok = !v || norm(r.textContent).indexOf(v) > -1; r.hidden = !ok; if (ok) n++; });
    $$('#view-home section[id]').forEach(function (s) {
      if (!s.querySelector('.row')) { s.hidden = !!v; return; }
      s.hidden = !!v && !$$('.row', s).some(function (r) { return !r.hidden; });
    });
    $$('#view-home .quote, #view-home .figures').forEach(function (e) { e.hidden = !!v; });
    home.classList.toggle('searching', !!v);
    qc.hidden = !v;
    qi.textContent = !v ? '' : (n ? n + ' résultat' + (n > 1 ? 's' : '') : 'Aucun résultat pour « ' + raw + ' ».');
    if (!v) applyClamp();
  }
  if (q) {
    q.addEventListener('input', search);
    qc.addEventListener('click', function () { q.value = ''; search(); q.focus(); });
  }

  route();
})();

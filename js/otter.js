/* =====================================================================
   OTTER NATURHEILPRAXIS – Vanilla JS
   Kein externer Code, keine Cookies, kein Tracking.
   ===================================================================== */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* --- 1) Mobiles Menü ------------------------------------------------ */
  var burger = document.querySelector('.burger');
  var navLinks = document.getElementById('nav-links');
  if (burger && navLinks) {
    burger.addEventListener('click', function () {
      var open = navLinks.classList.toggle('open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.body.style.overflow = open ? 'hidden' : '';
    });
    // Menü schließen bei Klick auf einen Link
    navLinks.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        navLinks.classList.remove('open');
        burger.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      }
    });
    // Menü schließen mit Escape
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && navLinks.classList.contains('open')) {
        navLinks.classList.remove('open');
        burger.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
        burger.focus();
      }
    });
  }

  /* --- 2) Header-Schatten beim Scrollen ------------------------------- */
  var header = document.querySelector('.site-header');
  if (header) {
    var onScroll = function () {
      if (window.scrollY > 12) header.classList.add('scrolled');
      else header.classList.remove('scrolled');
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* --- 3) Scroll-Reveal ----------------------------------------------- */
  var reveals = document.querySelectorAll('.reveal');
  if (reveals.length) {
    if (reduceMotion || !('IntersectionObserver' in window)) {
      reveals.forEach(function (el) { el.classList.add('in'); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            io.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
      reveals.forEach(function (el) { io.observe(el); });
    }
  }

  /* --- 4) Zähler-Animation (Vertrauensband) --------------------------- */
  var counters = document.querySelectorAll('[data-count]');
  if (counters.length && !reduceMotion && 'IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        var target = parseFloat(el.getAttribute('data-count'));
        var suffix = el.getAttribute('data-suffix') || '';
        var dur = 1400, start = null;
        var step = function (ts) {
          if (!start) start = ts;
          var p = Math.min((ts - start) / dur, 1);
          var eased = 1 - Math.pow(1 - p, 3);
          el.textContent = Math.round(target * eased) + suffix;
          if (p < 1) requestAnimationFrame(step);
          else el.textContent = target + suffix;
        };
        requestAnimationFrame(step);
        cio.unobserve(el);
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { cio.observe(el); });
  }

  /* --- 6) Kontaktformular: Web3Forms-Versand (+ mailto-Fallback) ------- */
  var form = document.getElementById('kontaktformular');
  if (form) {
    var statusEl = document.getElementById('form-status');
    var submitBtn = form.querySelector('[type="submit"]');
    var FALLBACK_MAIL = 'info@naturheilpraxis-otter.de';

    var showStatus = function (msg, ok) {
      if (!statusEl) return;
      statusEl.hidden = false;
      statusEl.textContent = msg;
      statusEl.style.color = ok ? 'var(--green-text)' : 'var(--bordeaux)';
    };

    // Sanfter mailto-Fallback, solange (noch) kein echter Access Key gesetzt ist.
    var mailtoFallback = function () {
      var d = new FormData(form);
      var body = 'Name: ' + (d.get('name') || '') +
        '\nE-Mail: ' + (d.get('email') || '') +
        '\nTelefon: ' + (d.get('telefon') || '') +
        '\nThema: ' + (d.get('thema') || '') +
        '\n\nNachricht:\n' + (d.get('nachricht') || '');
      window.location.href = 'mailto:' + FALLBACK_MAIL +
        '?subject=' + encodeURIComponent('Terminanfrage über die Website') +
        '&body=' + encodeURIComponent(body);
      showStatus('Ihr E-Mail-Programm öffnet sich mit Ihrer Anfrage. ' +
        'Alternativ erreichen Sie uns telefonisch unter 06021 5805947.', true);
    };

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }

      var keyField = form.querySelector('[name="access_key"]');
      var keyOk = form.getAttribute('data-backend') === 'web3forms' &&
        keyField && keyField.value && keyField.value.indexOf('DEIN-') !== 0;

      // Noch kein echter Key hinterlegt -> mailto-Fallback
      if (!keyOk) { mailtoFallback(); return; }

      // Echter Versand über Web3Forms (AJAX – Besucher bleibt auf der Seite)
      if (submitBtn) { submitBtn.disabled = true; }
      showStatus('Ihre Anfrage wird gesendet …', true);

      fetch(form.action, {
        method: 'POST',
        headers: { 'Accept': 'application/json' },
        body: new FormData(form)
      })
        .then(function (r) { return r.json(); })
        .then(function (data) {
          if (data && data.success) {
            form.reset();
            showStatus('Vielen Dank! Ihre Anfrage wurde gesendet. ' +
              'Ich melde mich zeitnah bei Ihnen.', true);
          } else {
            showStatus('Das Senden hat leider nicht geklappt. Bitte rufen Sie uns ' +
              'unter 06021 5805947 an – oder versuchen Sie es später erneut.', false);
          }
        })
        .catch(function () {
          showStatus('Verbindung fehlgeschlagen. Bitte rufen Sie uns unter ' +
            '06021 5805947 an – oder schreiben Sie uns per E-Mail.', false);
        })
        .then(function () {
          if (submitBtn) { submitBtn.disabled = false; }
        });
    });
  }

  /* --- 7) Aktuelles Jahr im Footer ------------------------------------ */
  var yr = document.getElementById('year');
  if (yr) yr.textContent = new Date().getFullYear();
})();

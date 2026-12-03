/* =====================================================================
   OTTER NATURHEILPRAXIS – Termine & Beiträge
   Liest data/termine.json und data/beitraege.json (gepflegt über Pages CMS)
   und zeigt sie an. Vergangene Termine werden automatisch ausgeblendet.
   Kein externer Code, keine Cookies.
   ===================================================================== */
(function () {
  'use strict';

  var MONATE = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];

  function esc(t) {
    return String(t == null ? '' : t)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  // "2026-12-24" -> lokales Datum (ohne Zeitzonen-Verschiebung)
  function parseDatum(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ''));
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  }

  function langDatum(d) {
    return d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }

  function sicherLink(u) {
    u = String(u || '').trim();
    if (!u) return '';
    if (/^(https?:|mailto:|tel:)/i.test(u)) return u;
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(u)) return 'mailto:' + u;   // nur E-Mail eingetragen
    if (/^www\./i.test(u)) return 'https://' + u;
    if (/^[\w\-]+\.html(#.*)?$/.test(u)) return u;                     // interne Seite
    return '';
  }

  function absaetze(text) {
    return String(text || '').trim().split(/\n\s*\n/).map(function (p) {
      return '<p>' + esc(p).replace(/\n/g, '<br>') + '</p>';
    }).join('');
  }

  function laden(pfad) {
    return fetch(pfad + '?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (d) { return Array.isArray(d) ? d : []; })
      .catch(function () { return []; });
  }

  var ICO_UHR = '<svg class="ico" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8"/><path d="M12 7v5l3 2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICO_ORT = '<svg class="ico" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 21c5-4.5 7-8 7-11a7 7 0 1 0-14 0c0 3 2 6.5 7 11Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="10" r="2.5" stroke="currentColor" stroke-width="1.8"/></svg>';
  var ICO_PFEIL = '<svg class="ico" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  /* --- Termine ------------------------------------------------------- */
  function kommendeTermine(liste) {
    var heute = new Date(); heute.setHours(0, 0, 0, 0);
    return liste
      .map(function (t) { t._d = parseDatum(t.datum); return t; })
      .filter(function (t) { return t._d && t._d >= heute && t.titel; })
      .sort(function (a, b) { return a._d - b._d; });
  }

  function terminHTML(t) {
    var link = sicherLink(t.anmeldelink);
    var meta = '<span>' + ICO_UHR + esc(langDatum(t._d)) + (t.uhrzeit ? ', ' + esc(t.uhrzeit) : '') + '</span>' +
      '<span>' + ICO_ORT + esc(t.ort || 'Naturheilpraxis Otter, Alois-Grimm-Str. 22') + '</span>';
    var btn = link
      ? '<a class="btn btn--sm" href="' + esc(link) + '"' + (/^https?:/i.test(link) ? ' target="_blank" rel="noopener"' : '') + '>Zur Anmeldung ' + ICO_PFEIL + '</a>'
      : '<a class="btn btn--ghost btn--sm" href="kontakt.html">Platz anfragen</a>';
    return '<article class="event">' +
      '<div class="event-date" aria-hidden="true"><span class="d">' + t._d.getDate() + '</span><span class="m">' + MONATE[t._d.getMonth()] + '</span></div>' +
      '<div class="event-body"><h3>' + esc(t.titel) + '</h3><div class="event-meta">' + meta + '</div>' +
      (t.beschreibung ? absaetze(t.beschreibung) : '') + '</div>' +
      '<div class="event-cta">' + btn + '</div></article>';
  }

  /* --- Beiträge ------------------------------------------------------ */
  function sortierteBeitraege(liste) {
    return liste
      .map(function (b) { b._d = parseDatum(b.datum); return b; })
      .filter(function (b) { return b.titel; })
      .sort(function (a, b) { return (b._d || 0) - (a._d || 0); });
  }

  function beitragHTML(b, kurz) {
    var bild = b.bild ? '<div class="post-img"><img src="' + esc(b.bild) + '" alt="' + esc(b.bildtext || b.titel) + '" loading="lazy"></div>' : '';
    var datum = b._d ? '<time datetime="' + esc(b.datum) + '">' + esc(b._d.toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })) + '</time>' : '';
    var text = String(b.text || '');
    var lang = !kurz && text.length > 420;
    var inhalt = kurz
      ? '<p>' + esc(text.length > 160 ? text.slice(0, 160).replace(/\s+\S*$/, '') + ' …' : text) + '</p><a class="card-link" href="aktuelles.html#beitraege">Weiterlesen ' + ICO_PFEIL + '</a>'
      : '<div class="post-text' + (lang ? ' is-collapsed' : '') + '">' + absaetze(text) + '</div>' +
        (lang ? '<button class="post-more" type="button" aria-expanded="false">Weiterlesen</button>' : '');
    return '<article class="post">' + bild + '<div class="post-body">' + datum + '<h3>' + esc(b.titel) + '</h3>' + inhalt + '</div></article>';
  }

  function leer(text) {
    return '<p class="note green empty-note">' + esc(text) + '</p>';
  }

  /* --- Seite "Aktuelles" -------------------------------------------- */
  var elTermine = document.getElementById('termine-liste');
  var elBeitraege = document.getElementById('beitraege-liste');

  /* --- Startseiten-Teaser ------------------------------------------- */
  var elTeaser = document.getElementById('aktuelles-teaser');

  if (!elTermine && !elBeitraege && !elTeaser) return;

  Promise.all([laden('data/termine.json'), laden('data/beitraege.json')]).then(function (res) {
    var termine = kommendeTermine(res[0]);
    var beitraege = sortierteBeitraege(res[1]);

    if (elTermine) {
      elTermine.innerHTML = termine.length
        ? termine.map(terminHTML).join('')
        : leer('Aktuell sind keine Termine geplant. Neue Kurse und Vorträge erscheinen hier, sobald sie feststehen.');
    }

    if (elBeitraege) {
      elBeitraege.innerHTML = beitraege.length
        ? '<div class="posts">' + beitraege.map(function (b) { return beitragHTML(b, false); }).join('') + '</div>'
        : leer('Hier erscheinen bald Neuigkeiten aus der Praxis.');
      elBeitraege.addEventListener('click', function (e) {
        var btn = e.target.closest('.post-more');
        if (!btn) return;
        var txt = btn.previousElementSibling;
        var zu = txt.classList.toggle('is-collapsed');
        btn.textContent = zu ? 'Weiterlesen' : 'Weniger anzeigen';
        btn.setAttribute('aria-expanded', zu ? 'false' : 'true');
      });
    }

    if (elTeaser) {
      var inhalt = '';
      if (termine.length) {
        inhalt = '<div class="events">' + termine.slice(0, 3).map(terminHTML).join('') + '</div>';
      } else if (beitraege.length) {
        inhalt = '<div class="posts">' + beitraege.slice(0, 2).map(function (b) { return beitragHTML(b, true); }).join('') + '</div>';
      }
      if (inhalt) {
        elTeaser.querySelector('.teaser-inhalt').innerHTML = inhalt;
        elTeaser.hidden = false;
      }
    }
  });
})();

/*!
 * The Food Line-up – website scripts
 * https://github.com/thefoodlineup/website
 *
 * Geladen in Webflow via jsDelivr met een vaste versie (zie README). v1.47.0
 * Elke module zoekt zijn eigen data-attributen en doet niets als die niet op de pagina staan.
 */
(function () {
  'use strict';

  // Taal: tekst die het script zelf toont volgt <html lang>. Engels volgt in een latere fase.
  var LANG = /^en/i.test(document.documentElement.getAttribute('lang') || '') ? 'en' : 'nl';
  function tr(nl, en) { return LANG === 'en' && en ? en : nl; }

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var lenis = null;
  /* Eén plek voor scrollen vanuit code: via Lenis als smooth scroll actief is, anders native. */
  function scrollToY(y, smooth) {
    if (lenis) { lenis.scrollTo(y, smooth && !reduceMotion ? { duration: 1.1 } : { immediate: true, force: true }); return; }
    window.scrollTo({ top: y, behavior: smooth && !reduceMotion ? 'smooth' : 'auto' });
  }
  /* Eén plek voor alles wat meebeweegt met scrollen (parallax, menubalk, plakkende filters, inhoudsopgave).
   * Met Lenis draait het in hetzelfde frame als de scrollpositie (lenis.on('scroll')), zonder Lenis
   * één keer per frame via requestAnimationFrame. Zo loopt niets een frame achter (geen schokjes). */
  var scrollSubs = [], scrollQueued = false;
  function runScrollSubs() { scrollQueued = false; for (var i = 0; i < scrollSubs.length; i++) scrollSubs[i](); }
  function onScroll(fn) { scrollSubs.push(fn); }
  window.addEventListener('scroll', function () {
    if (lenis || scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(runScrollSubs);
  }, { passive: true });
  var mobile = window.matchMedia('(max-width: 767px)');

  function $$(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }

  /* ------------------------------------------------------------------
   * Knoppen zonder href (Webflow-links met type="button")
   * Maakt ze bereikbaar met toetsenbord en schermlezer.
   * ------------------------------------------------------------------ */
  function initLinkButtons() {
    $$('a[type="button"]').forEach(function (a) {
      a.setAttribute('role', 'button');
      if (!a.hasAttribute('tabindex')) a.tabIndex = 0;
      a.addEventListener('click', function (e) {
        var href = a.getAttribute('href');
        if (!href || href === '#') e.preventDefault();
      });
      a.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          a.click();
        }
      });
    });
  }

  /* ------------------------------------------------------------------
   * Datums: 11.11.2026 -> 11-11-2026   [data-date]
   * ------------------------------------------------------------------ */
  function initDates() {
    $$('[data-date]').forEach(function (el) {
      var t = el.textContent.trim();
      if (/^\d{2}\.\d{2}\.\d{4}$/.test(t)) el.textContent = t.replace(/\./g, '-');
    });
  }

  /* ------------------------------------------------------------------
   * FAQ   [data-faq-list]
   *   - eerste vraag open
   *   - links naar de pagina waar je al bent verdwijnen uit de antwoorden:
   *     staat de link aan het eind van een alinea ("Benieuwd naar ...?
   *     Bekijk alle locaties."), dan valt die slotzin (+ inleidende vraag) weg;
   *     staat hij midden in een zin, dan blijft alleen de tekst over.
   * ------------------------------------------------------------------ */
  function samePage(a) {
    var p = function (s) { return s.replace(/\/+$/, '') || '/'; };
    return a.hostname === location.hostname && p(a.pathname) === p(location.pathname);
  }

  function stripSelfLink(a) {
    var par = a.parentNode;
    var after = '';
    for (var n = a.nextSibling; n; n = n.nextSibling) after += n.textContent;
    if (/^[\s.!]*$/.test(after)) {
      // Link sluit de alinea af: verwijder de slotzin(nen) vanaf de laatste zinsgrens.
      var before = '';
      for (var m = a.previousSibling; m; m = m.previousSibling) {
        if (m.nodeType !== 3) { before = null; break; }
        before = m.textContent + before;
      }
      if (before !== null) {
        var cut = before.replace(/\s+$/, '');
        var lead = cut.match(/^([\s\S]*[.!])\s+[^.!?]*\?$/); // inleidende vraag meenemen
        var keep = lead ? lead[1] : (cut.match(/^([\s\S]*[.!?])\s+[^.!?]*$/) || [, ''])[1];
        while (par.firstChild) par.removeChild(par.firstChild);
        if (keep) par.appendChild(document.createTextNode(keep));
        else if (par.parentNode) par.parentNode.removeChild(par);
        return;
      }
    }
    par.replaceChild(document.createTextNode(a.textContent), a);
  }

  function initFaq() {
    $$('[data-faq-list]').forEach(function (list) {
      var first = list.querySelector('details');
      if (first) first.setAttribute('open', '');
      $$('a[href]', list).filter(samePage).forEach(stripSelfLink);
    });
  }

  /* ------------------------------------------------------------------
   * Soepel open- en dichtklappen van <details> (FAQ, voorwaarden)
   *   Hoogte en opacity van het antwoord lopen mee; het plusje draait
   *   45 graden naar een kruisje. In één lijst staat maar één vraag open.
   * ------------------------------------------------------------------ */
  function initAccordions() {
    var items = $$('details.faq_item');
    if (!items.length) return;
    var st = document.createElement('style');
    st.id = 'tflu-accordion';
    st.textContent =
      '.faq_item .faq_icon svg{transition:transform .45s cubic-bezier(.22,1,.36,1)!important;transform:none!important}' +
      '.faq_item.is-open .faq_icon svg{transform:rotate(45deg)!important}' +
      '.faq_item .faq_answer{overflow:hidden;box-sizing:border-box}' +
      '.faq_item summary{list-style:none}.faq_item summary::-webkit-details-marker{display:none}';
    document.head.appendChild(st);
    var dur = reduceMotion ? 0 : 450, ease = 'cubic-bezier(.22,1,.36,1)';
    function animate(d, open) {
      var a = d.querySelector('.faq_answer');
      if (d._anim) { d._anim.cancel(); d._anim = null; }
      d.classList.toggle('is-open', open);
      if (!a || !dur || !a.animate) { d.open = open; return; }
      if (open) d.open = true;
      var h = a.scrollHeight, cs = getComputedStyle(a), pt = cs.paddingTop, pb = cs.paddingBottom;
      var shut = { height: '0px', paddingTop: '0px', paddingBottom: '0px', opacity: 0 };
      var full = { height: h + 'px', paddingTop: pt, paddingBottom: pb, opacity: 1 };
      var from = open ? shut : full, to = open ? full : shut;
      d._anim = a.animate([from, to], { duration: dur, easing: ease });
      d._anim.onfinish = function () { d._anim = null; if (!open) d.open = false; };
    }
    items.forEach(function (d) {
      if (d.open) d.classList.add('is-open');
      var sum = d.querySelector('summary');
      if (!sum) return;
      sum.addEventListener('click', function (e) {
        e.preventDefault();
        var open = !d.classList.contains('is-open');
        if (open) {
          var group = d.parentElement.closest('[data-faq-list],.w-dyn-items,[class*="faq_list"]') || d.parentElement;
          $$('details.faq_item.is-open', group).forEach(function (o) { if (o !== d) animate(o, false); });
        }
        animate(d, open);
      });
    });
  }

  /* ------------------------------------------------------------------
   * Offerte-links met voorgekozen type   [data-offerte-type="congres"]
   * ------------------------------------------------------------------ */
  function initOfferteLinks() {
    $$('[data-offerte-type]').forEach(function (a) {
      var v = a.getAttribute('data-offerte-type');
      if (v && a.href) a.href = a.href.split('?')[0] + '?type=' + encodeURIComponent(v);
    });
  }

  /* ------------------------------------------------------------------
   * Filter + meer laden (Cases, Stories, Locaties)
   *
   *   [data-filter-group="naam"]            knoppen met [data-filter="waarde"] (alle / alles = alles)
   *        data-filter-field="plaats"       optioneel: welk [data-filter-key] deze groep leest
   *                                         Meerdere groepen met dezelfde naam werken samen (EN).
   *   knop met data-filter-range="150-500"  filtert op een bereik i.p.v. tekst
   *   [data-filter-list="naam"]             lijst; elk kind is een item
   *        data-filter-page="9"             items per keer (0 = alles)
   *        data-filter-page-mobile="6"      idem op mobiel
   *   [data-filter-key] / [data-filter-key="plaats"]   in elk item: tekst om op te filteren
   *   [data-filter-min] / [data-filter-max]            in elk item: getallen voor bereik-filters
   *   [data-filter-count="naam"]            telling, data-noun-one / data-noun-many
   *   [data-filter-shown="naam"]            "6 van 12 stories"
   *   [data-filter-more="naam"]             meer-knop
   *        [data-filter-more-label]         tekst, data-template="Toon meer cases ({rest})"
   *   [data-filter-empty="naam"]            lege staat (display: flex)
   *   [data-filter-reset="naam"]            alles terug naar "alle"
   *   ?type=waarde in de url kiest meteen een filter in de eerste groep.
   * ------------------------------------------------------------------ */
  function initFilters() {
    $$('[data-filter-list]').forEach(function (list) {
      var name = list.getAttribute('data-filter-list');
      var q = function (attr) { return document.querySelector('[' + attr + '="' + name + '"]'); };
      var groups = $$('[data-filter-group="' + name + '"]').map(function (el) {
        return { el: el, field: el.getAttribute('data-filter-field'), chips: $$('[data-filter]', el), chip: null };
      });
      var items = Array.prototype.slice.call(list.children);
      var count = q('data-filter-count');
      var shown = q('data-filter-shown');
      var more = q('data-filter-more');
      var empty = q('data-filter-empty');
      var reset = q('data-filter-reset');
      var wrap = list.closest('.w-dyn-list') || list;
      var limit;

      function perPage() {
        var p = parseInt(list.getAttribute(mobile.matches ? 'data-filter-page-mobile' : 'data-filter-page'), 10);
        if (isNaN(p)) p = parseInt(list.getAttribute('data-filter-page'), 10);
        return p > 0 ? p : Infinity;
      }
      function isAll(v) { return v === 'alle' || v === 'alles' || v === '*' || v === ''; }
      function text(item, sel) {
        var el = item.querySelector(sel);
        return el ? el.textContent.trim().toLowerCase() : '';
      }
      function num(item, attr) {
        var el = item.hasAttribute(attr) ? item : item.querySelector('[' + attr + ']');
        if (!el) return NaN;
        var v = el.getAttribute(attr);
        return parseFloat((v || el.textContent).replace(/[^0-9.-]/g, ''));
      }
      function passes(item, g) {
        if (!g.chip) return true;
        var range = g.chip.getAttribute('data-filter-range');
        if (range) {
          var r = range.split('-').map(parseFloat);
          var lo = isNaN(r[0]) ? 0 : r[0];
          var hi = isNaN(r[1]) ? Infinity : r[1];
          var min = num(item, 'data-filter-min');
          var max = num(item, 'data-filter-max');
          if (isNaN(min)) min = 0;
          if (isNaN(max)) max = Infinity;
          return max >= lo && min <= hi;
        }
        var v = (g.chip.getAttribute('data-filter') || '').toLowerCase();
        if (isAll(v)) return true;
        return text(item, g.field ? '[data-filter-key="' + g.field + '"]' : '[data-filter-key]') === v;
      }
      function noun(el, n) {
        return (n + ' ' + (n === 1 ? el.getAttribute('data-noun-one') || '' : el.getAttribute('data-noun-many') || '')).trim();
      }

      function render() {
        var match = items.filter(function (i) { return groups.every(function (g) { return passes(i, g); }); });
        var visible = Math.min(limit, match.length);
        items.forEach(function (i) { i.style.display = 'none'; });
        match.forEach(function (i, n) { if (n < limit) i.style.display = ''; });
        wrap.style.display = match.length ? '' : 'none';
        if (empty) empty.style.display = match.length ? 'none' : 'flex';
        if (count) count.textContent = noun(count, match.length);
        if (shown) shown.textContent = visible + ' van ' + noun(shown, match.length);
        if (more) {
          var rest = match.length - visible;
          var holder = more.parentElement && more.parentElement.children.length === 1 ? more.parentElement : more;
          holder.style.display = rest > 0 ? '' : 'none';
          var label = more.querySelector('[data-filter-more-label]');
          var tpl = label && label.getAttribute('data-template');
          if (tpl) label.textContent = tpl.replace('{rest}', rest);
        }
      }

      function pick(g, chip, silent) {
        g.chip = chip;
        g.chips.forEach(function (c) {
          var on = c === chip;
          c.classList.toggle('is-active', on);
          c.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        limit = perPage();
        if (!silent) render();
      }

      groups.forEach(function (g) {
        g.chip = g.chips.filter(function (c) { return c.getAttribute('aria-pressed') === 'true'; })[0] || g.chips[0] || null;
        g.chips.forEach(function (c) {
          c.addEventListener('click', function (e) { e.preventDefault(); pick(g, c); });
        });
      });
      if (reset) reset.addEventListener('click', function (e) {
        e.preventDefault();
        groups.forEach(function (g) { pick(g, g.chips[0], true); });
        render();
      });
      if (more) more.addEventListener('click', function (e) { e.preventDefault(); limit += perPage(); render(); });
      if (mobile.addEventListener) mobile.addEventListener('change', function () { limit = perPage(); render(); });

      limit = perPage();
      var fromUrl = new URLSearchParams(window.location.search).get('type');
      if (fromUrl && groups[0]) {
        var start = groups[0].chips.filter(function (c) {
          return (c.getAttribute('data-filter') || '').toLowerCase() === fromUrl.toLowerCase();
        })[0];
        if (start) { pick(groups[0], start); return; }
      }
      render();
    });
  }

  /* ------------------------------------------------------------------
   * Horizontale galerij met pijltjes
   *   [data-gallery-track]   scrollende lijst (CSS scroll-snap)
   *   [data-gallery-prev] / [data-gallery-next]
   *   [data-gallery-bar]     optioneel: voortgangsbalk die meeschuift
   *   [data-gallery-count]   optioneel: "01 / 05"
   * ------------------------------------------------------------------ */
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function initGalleries() {
    if ($$('[data-gallery-track]').length && !document.getElementById('tflu-gallery')) {
      var st = document.createElement('style');
      st.id = 'tflu-gallery';
      st.textContent =
        '[data-gallery-prev],[data-gallery-next]{transition:background-color .3s ease,color .3s ease,opacity .3s ease,transform .3s cubic-bezier(.22,1,.36,1)}' +
        '[data-gallery-prev][aria-disabled="true"],[data-gallery-next][aria-disabled="true"]{opacity:.35;pointer-events:none;cursor:default}' +
        '[data-gallery-track].is-draggable{cursor:grab;user-select:none;-webkit-user-select:none}' +
        '[data-gallery-track].is-dragging{cursor:grabbing}[data-gallery-track].is-dragging,[data-gallery-track].is-gliding{scroll-snap-type:none!important;scroll-behavior:auto!important}' +
        '[data-gallery-track].is-dragging *{cursor:grabbing}' +
        '[data-gallery-track] img{-webkit-user-drag:none}' +
        '[data-gallery-count]{font-variant-numeric:tabular-nums}' +
        '.cases_footer .link-more{padding-top:0;padding-bottom:0}';
      document.head.appendChild(st);
    }
    $$('[data-gallery-track]').forEach(function (track) {
      var section = track.closest('section') || document;
      var prev = section.querySelector('[data-gallery-prev]');
      var next = section.querySelector('[data-gallery-next]');
      var bar = section.querySelector('[data-gallery-bar]');
      var count = section.querySelector('[data-gallery-count]');
      var totalSlides = track.children.length;
      if (count) {
        count.textContent = '';
        var cur = document.createTextNode('01 ');
        var tot = document.createElement('span');
        tot.className = 'cases_count-total';
        tot.textContent = '/ ' + pad2(totalSlides);
        count.appendChild(cur);
        count.appendChild(tot);
      }
      function step() {
        var first = track.firstElementChild;
        var gap = parseFloat(getComputedStyle(track).columnGap) || 24;
        return first ? first.getBoundingClientRect().width + gap : track.clientWidth * 0.8;
      }
      // Bereik van zichtbare kaarten, zoals in het UI-design: "01–03"
      function visibleRange() {
        var box = track.getBoundingClientRect(), a = 0, b = 0;
        [].forEach.call(track.children, function (c, i) {
          var r = c.getBoundingClientRect();
          if (r.width === 0) return;
          var inView = Math.min(r.right, box.right) - Math.max(r.left, box.left);
          if (inView >= r.width * 0.9) { if (!a) a = i + 1; b = i + 1; }
        });
        if (!a) { a = b = Math.min(totalSlides, Math.round(track.scrollLeft / step()) + 1); }
        return a === b ? pad2(a) : pad2(a) + '–' + pad2(b);
      }
      function update() {
        var max = track.scrollWidth - track.clientWidth - 2;
        var atStart = track.scrollLeft <= 2, atEnd = track.scrollLeft >= max;
        [[prev, atStart], [next, atEnd]].forEach(function (p) {
          if (!p[0]) return;
          p[0].setAttribute('aria-disabled', p[1] ? 'true' : 'false');
          p[0].setAttribute('tabindex', p[1] ? '-1' : '0');
        });
        var progress = max > 0 ? Math.min(1, Math.max(0, track.scrollLeft / max)) : 0;
        if (bar && bar.parentElement) {
          bar.style.transform = 'translateX(' + (bar.parentElement.clientWidth - bar.offsetWidth) * progress + 'px)';
        }
        if (count && count.firstChild) count.firstChild.textContent = visibleRange() + ' ';
      }
      function go(dir) {
        track.scrollBy({ left: dir * step(), behavior: reduceMotion ? 'auto' : 'smooth' });
      }
      if (prev) prev.addEventListener('click', function (e) { e.preventDefault(); if (prev.getAttribute('aria-disabled') !== 'true') go(-1); });
      if (next) next.addEventListener('click', function (e) { e.preventDefault(); if (next.getAttribute('aria-disabled') !== 'true') go(1); });

      // Slepen met de muis (grab). Touch scrollt al native.
      track.classList.add('is-draggable');
      var drag = null, moved = false;
      track.addEventListener('pointerdown', function (e) {
        if (e.pointerType !== 'mouse' || e.button !== 0) return;
        glideId++; drag = { x: e.clientX, left: track.scrollLeft }; moved = false;
      });
      window.addEventListener('pointermove', function (e) {
        if (!drag) return;
        var dx = e.clientX - drag.x;
        if (!moved && Math.abs(dx) > 5) {
          moved = true;
          track.classList.add('is-dragging'); // zet scroll-snap tijdelijk uit
        }
        if (moved) { track.scrollLeft = drag.left - dx; e.preventDefault(); }
      });
      window.addEventListener('pointerup', function (e) {
        if (!drag) return;
        var dx = e.clientX - drag.x, start = drag.left;
        drag = null;
        if (!moved) return;
        // Naar de dichtstbijzijnde kaart in de sleeprichting (drempel 60px, zoals in het design)
        var s = step(), base = Math.round(start / s);
        var target = dx < -60 ? base + Math.max(1, Math.round(-dx / s)) : dx > 60 ? base - Math.max(1, Math.round(dx / s)) : base;
        var max = track.scrollWidth - track.clientWidth;
        glide(Math.min(max, Math.max(0, target * s)));
      });
      // Zacht uitlopen naar de kaart (ease-out, ca. 0,7 s); scroll-snap staat zolang uit
      var glideId = 0;
      function glide(to) {
        var from = track.scrollLeft, dist = to - from, id = ++glideId;
        track.classList.remove('is-dragging');
        if (reduceMotion || Math.abs(dist) < 1) { track.scrollLeft = to; update(); return; }
        var dur = Math.min(900, 450 + Math.abs(dist) * 0.6), t0 = performance.now();
        track.classList.add('is-gliding');
        (function frame(now) {
          if (id !== glideId) return;
          var p = Math.min(1, (now - t0) / dur), k = 1 - Math.pow(1 - p, 4);
          track.scrollLeft = from + dist * k;
          if (p < 1) requestAnimationFrame(frame);
          else { track.classList.remove('is-gliding'); update(); }
        })(t0);
      }
      // Na slepen geen klik op de case-link
      track.addEventListener('click', function (e) {
        if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; }
      }, true);
      track.addEventListener('dragstart', function (e) { e.preventDefault(); });
      track.addEventListener('scroll', update, { passive: true });
      window.addEventListener('resize', update);
      update();
    });
  }

  /* ------------------------------------------------------------------
   * Quote onder de cases-slider (homepage)
   *   CMS-lijst op Cases, filter "Quote op homepage" aan, max. 1.
   *   Geen case aangevinkt = hele quoteblok weg. Lege velden (naam,
   *   functie, bedrijf) vallen weg; de rest krijgt komma's ertussen.
   * ------------------------------------------------------------------ */
  function initHomeQuote() {
    var box = document.querySelector('.home-cases_quote');
    if (!box) return;
    var st = document.createElement('style');
    st.id = 'tflu-quote';
    st.textContent =
      '.home-cases_quote .w-dyn-empty{display:none}' +
      '.home-cases_quote .testimonial_caption{display:flex;flex-wrap:wrap;align-items:baseline}' +
      '.home-cases_quote .testimonial_caption>.w-dyn-bind-empty{display:none}' +
      '.home-cases_quote [data-quote-part]{font:inherit;color:inherit}' +
      '.home-cases_quote .testimonial_caption>:not(.w-dyn-bind-empty)~[data-quote-part]:not(.w-dyn-bind-empty)::before{content:", ";white-space:pre}' +
      // Zonder naam: de eerste zichtbare regel (functie of bedrijf) krijgt het gewicht van de naam
      '.home-cases_quote .testimonial_name.w-dyn-bind-empty+[data-quote-part]:not(.w-dyn-bind-empty),' +
      '.home-cases_quote .testimonial_name.w-dyn-bind-empty+[data-quote-part].w-dyn-bind-empty+[data-quote-part]{font-weight:600}';
    document.head.appendChild(st);
    if (!box.querySelector('.w-dyn-item')) box.style.display = 'none';
  }

  /* ------------------------------------------------------------------
   * FAQ-overzicht met zoeken en onderwerpen   [data-faq-index]
   *   [data-faq-list]      één CMS-lijst met alle vragen (op volgorde)
   *   [data-faq-topic]     in elk item: naam van het onderwerp (verborgen)
   *   [data-faq-search]    zoekveld
   *   [data-faq-cats]      hier komen de onderwerp-knoppen (incl. "Alle vragen")
   *   [data-faq-total]     "19 vragen"
   *   [data-faq-empty]     lege staat, [data-faq-reset] zet alles terug
   *   Vragen worden per onderwerp gegroepeerd onder een h2.
   *   ?onderwerp=slug in de url kiest meteen een onderwerp.
   * ------------------------------------------------------------------ */
  function slugify(s) {
    return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/&/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }

  function initFaqIndex() {
    $$('[data-faq-index]').forEach(function (root) {
      var list = root.querySelector('[data-faq-list]');
      if (!list) return;
      var host = list.closest('.w-dyn-list') || list;
      var input = root.querySelector('[data-faq-search]');
      var nav = root.querySelector('[data-faq-cats]');
      var total = root.querySelector('[data-faq-total]');
      var empty = root.querySelector('[data-faq-empty]');
      var reset = root.querySelector('[data-faq-reset]');
      var groups = [];
      var byName = {};
      var items = Array.prototype.slice.call(list.children);
      var current = 'alle';

      items.forEach(function (item) {
        var t = item.querySelector('[data-faq-topic]');
        var name = (t && t.textContent.trim()) || 'Overig';
        if (t) t.parentNode.removeChild(t);
        var g = byName[name];
        if (!g) {
          g = byName[name] = { name: name, slug: slugify(name), items: [] };
          groups.push(g);
        }
        item.removeAttribute('role');
        item._faqText = item.textContent.replace(/\s+/g, ' ').toLowerCase();
        g.items.push(item);
      });

      groups.forEach(function (g) {
        var sec = document.createElement('section');
        sec.className = 'faq-index_group';
        sec.id = g.slug;
        sec.setAttribute('aria-labelledby', 'faq-g-' + g.slug);
        var h = document.createElement('h2');
        h.className = 'faq-index_group-title';
        h.id = 'faq-g-' + g.slug;
        h.textContent = g.name;
        var wrap = document.createElement('div');
        wrap.className = list.className.replace(/\bw-dyn-items\b/, '').trim();
        g.items.forEach(function (i) { wrap.appendChild(i); });
        sec.appendChild(h);
        sec.appendChild(wrap);
        host.parentNode.insertBefore(sec, host);
        g.el = sec;
      });
      host.parentNode.removeChild(host);
      if (empty) empty.parentNode.appendChild(empty);

      var buttons = [];
      function addButton(slug, label, count) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'faq-index_cat';
        b.setAttribute('data-faq-cat', slug);
        var l = document.createElement('span');
        l.textContent = label;
        var c = document.createElement('span');
        c.className = 'faq-index_cat-count';
        c.textContent = count;
        b.appendChild(l);
        b.appendChild(c);
        b.addEventListener('click', function () { current = slug; render(); });
        if (nav) nav.appendChild(b);
        buttons.push(b);
      }
      if (nav) {
        addButton('alle', tr('Alle vragen', 'All questions'), items.length);
        groups.forEach(function (g) { addButton(g.slug, g.name, g.items.length); });
      }

      function render() {
        var words = input ? input.value.toLowerCase().split(/\s+/).filter(Boolean) : [];
        var shown = 0;
        groups.forEach(function (g) {
          var inCat = current === 'alle' || current === g.slug;
          var any = false;
          g.items.forEach(function (i) {
            var ok = inCat && words.every(function (w) { return i._faqText.indexOf(w) >= 0; });
            i.style.display = ok ? '' : 'none';
            if (ok) { any = true; shown++; }
          });
          g.el.style.display = any ? '' : 'none';
        });
        buttons.forEach(function (b) {
          var on = b.getAttribute('data-faq-cat') === current;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        if (total) total.textContent = shown === 1 ? '1 vraag' : shown + ' vragen';
        if (empty) empty.style.display = shown ? 'none' : 'flex';
      }

      // Na zoeken of filteren: de vragenkolom wordt nooit korter dan de plakkende linkerkolom
      // (anders schuift die kolom omhoog onder de navigatie), en staat de bezoeker al lager
      // op de pagina, dan gaat de lijst terug naar boven zodat zoekveld en resultaat samen in beeld zijn.
      var aside = root.querySelector('.faq-index_aside');
      var main = root.querySelector('.faq-index_main');
      function keepInView() {
        if (!aside || !main) return;
        var cols = getComputedStyle(root).gridTemplateColumns.split(' ').length;
        main.style.minHeight = cols > 1 ? aside.offsetHeight + 'px' : '';
        var off = cols > 1 ? (parseFloat(getComputedStyle(aside).top) || 0) : 96;
        var top = root.getBoundingClientRect().top;
        if (top < off - 1) scrollToY(top + window.pageYOffset - off, true);
      }
      buttons.forEach(function (b) { b.addEventListener('click', keepInView); });
      if (input) {
        input.type = 'search';
        input.addEventListener('input', function () { render(); keepInView(); });
      }
      if (reset) reset.addEventListener('click', function (e) {
        e.preventDefault();
        current = 'alle';
        if (input) input.value = '';
        render();
        keepInView();
      });
      // Structured data (FAQPage) uit dezelfde CMS-inhoud
      if (!document.querySelector('script[data-faq-ld]')) {
        var ld = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: [] };
        items.forEach(function (i) {
          var q = i.querySelector('summary');
          var a = q && q.nextElementSibling;
          if (q && a) ld.mainEntity.push({
            '@type': 'Question', name: q.textContent.trim(),
            acceptedAnswer: { '@type': 'Answer', text: a.textContent.replace(/\s+/g, ' ').trim() }
          });
        });
        var s = document.createElement('script');
        s.type = 'application/ld+json';
        s.setAttribute('data-faq-ld', '');
        s.textContent = JSON.stringify(ld);
        document.head.appendChild(s);
      }

      var fromUrl = new URLSearchParams(location.search).get('onderwerp');
      if (fromUrl && byName && groups.some(function (g) { return g.slug === fromUrl; })) current = fromUrl;
      render();
    });
  }

  /* ------------------------------------------------------------------
   * Komma-tekst als lijst   [data-split-list]
   *   "Congres, Walking dinner, Feest" -> <ul><li>Congres</li>...</ul>
   *   Styling (vinkjes) via CSS op de pagina.
   * ------------------------------------------------------------------ */
  function initSplitLists() {
    $$('[data-split-list]').forEach(function (el) {
      var parts = el.textContent.split(/[,;\n]/).map(function (s) { return s.trim(); }).filter(Boolean);
      if (parts.length < 1) return;
      var ul = document.createElement('ul');
      ul.setAttribute('role', 'list');
      parts.forEach(function (p) {
        var li = document.createElement('li');
        li.textContent = p.charAt(0).toUpperCase() + p.slice(1);
        ul.appendChild(li);
      });
      el.textContent = '';
      el.appendChild(ul);
    });
  }

  /* ------------------------------------------------------------------
   * Formulieren -> HubSpot   form[data-hs-form="<formulier-ID>"]
   *
   * De Webflow-formulieren blijven de basis (velden, succes- en foutmelding).
   * Het script vangt het verzenden af en stuurt de velden naar de HubSpot
   * Forms API. Veldnamen in Webflow = interne namen in HubSpot.
   *   [data-error-for="naam"]      foutmelding bij een veld (leeg = verborgen)
   *   [data-show-if="naam=waarde"] blok alleen tonen bij die keuze
   *   [data-form-summary]          samenvatting (offerte), ook in de succesmelding
   *   Meegestuurd: pagina, eerste landingspagina en UTM's van dit bezoek,
   *   de HubSpot-cookie (alleen als die er na toestemming is) en de
   *   nieuwsbrieftoestemming (abonnement 12212794) als het vinkje aan staat.
   * ------------------------------------------------------------------ */
  var HS_PORTAL = '19588880';
  var HS_SUBSCRIPTION = 12212794;
  var UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  var MSG = {
    firstname: tr('Vul je voornaam in.', 'Please enter your first name.'),
    lastname: tr('Vul je achternaam in.', 'Please enter your last name.'),
    email: tr('Vul je e-mailadres in.', 'Please enter your email address.'),
    emailBad: tr('Dit e-mailadres lijkt niet te kloppen. Bijvoorbeeld: naam@bedrijf.nl', 'This email address doesn\'t look right. For example: name@company.com'),
    phone: tr('Vul je telefoonnummer in, dan kunnen we je bellen.', 'Please enter your phone number so we can call you.'),
    phoneBad: tr('Dit telefoonnummer lijkt te kort. Bijvoorbeeld: 06 12345678', 'This phone number looks too short. For example: +31 6 12345678'),
    company: tr('Vul de naam van je bedrijf in.', 'Please enter your company name.'),
    message: tr('Vul je vraag of opmerking in.', 'Please enter your question or comment.'),
    web_contact_onderwerp: tr('Kies een onderwerp.', 'Please choose a subject.'),
    web_type_event: tr('Kies het type event.', 'Please choose the type of event.'),
    web_aantal_gasten: tr('Kies het aantal gasten. Weet je het nog niet? Kies dan ‘Weet ik nog niet’.', 'Please choose the number of guests. Not sure yet? Choose ‘Not sure yet’.'),
    when: tr('Kies een maand, ‘Later’ of ‘Weet ik nog niet’.', 'Please choose a month, ‘Later’ or ‘Not sure yet’.'),
    whenYear: tr('Kies in welk jaar je event plaatsvindt.', 'Please choose the year of your event.')
  };

  function store(fn) {
    try { return fn(window.sessionStorage); } catch (e) { return null; }
  }

  // Bron van dit bezoek bewaren (alleen voor deze sessie) zodat een formulier
  // drie pagina's later nog weet via welke campagne iemand binnenkwam.
  // Keuze uit de cookiebanner (Consent Pro): true / false, of null als er nog geen keuze is.
  function consentFor(cat) {
    var m = document.cookie.match(/(?:^|;\s*)fs-consent=([^;]+)/);
    if (!m) return null;
    try { var c = JSON.parse(decodeURIComponent(m[1])).choices || {}; return cat in c ? !!c[cat] : null; } catch (e) { return null; }
  }

  // Alleen met toestemming voor analytische cookies (Telecommunicatiewet: niet strikt noodzakelijk).
  function rememberVisit() {
    if (consentFor('analytics') !== true) return;
    store(function (s) {
      if (!s.getItem('tflu_landing')) s.setItem('tflu_landing', location.href.split('#')[0]);
      var q = new URLSearchParams(location.search);
      if (UTM.some(function (k) { return q.get(k); }) && !s.getItem('tflu_utm')) {
        var o = {};
        UTM.forEach(function (k) { if (q.get(k)) o[k] = q.get(k); });
        s.setItem('tflu_utm', JSON.stringify(o));
      }
    });
  }

  function cookie(name) {
    var m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
    return m ? decodeURIComponent(m[1]) : '';
  }

  function errorEl(form, name) {
    return form.querySelector('[data-error-for="' + name + '"]');
  }

  function setError(form, name, msg) {
    var el = errorEl(form, name);
    var inputs = $$('[name="' + name + '"]', form);
    if (el) {
      if (!el.id) el.id = 'err-' + (form.getAttribute('data-form') || 'f') + '-' + name;
      el.textContent = msg || '';
    }
    inputs.forEach(function (i) {
      if (i.type === 'radio' || i.type === 'hidden') return;
      i.classList.toggle('is-error', !!msg);
      if (msg) {
        i.setAttribute('aria-invalid', 'true');
        if (el) i.setAttribute('aria-describedby', el.id);
      } else {
        i.removeAttribute('aria-invalid');
      }
    });
    return !msg;
  }

  function checkField(form, input) {
    var name = input.name;
    var v = (input.value || '').trim();
    var msg = '';
    if (input.required && !v) msg = MSG[name] || tr('Vul dit veld in.', 'Please fill in this field.');
    else if (v && input.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) msg = MSG.emailBad;
    else if (v && input.type === 'tel' && v.replace(/\D/g, '').length < 10) msg = MSG.phoneBad;
    return setError(form, name, msg);
  }

  function validateFields(form, scope) {
    var ok = true;
    var first = null;
    $$('input[required], select[required], textarea[required], input[type="email"], input[type="tel"]', scope || form)
      .forEach(function (i) {
        if (i.offsetParent === null && i.type !== 'hidden') return; // verborgen stap
        if (!checkField(form, i)) { ok = false; first = first || i; }
      });
    if (first) first.focus();
    return ok;
  }

  /* ------------------------------------------------------------------
   * Spamfilter, laag 1 (in de browser). Merkbaar voor bots, niet voor mensen.
   * - Honeypot: een onzichtbaar veld dat alleen bots invullen (aria-hidden, niet met Tab bereikbaar).
   * - Tijd en gedrag: verzenden binnen 2 seconden na laden, of zonder één toets, klik, tik of focus, telt als bot. AI-agents en hulpsoftware die het formulier echt bedienen (focus, klik, typen) komen er gewoon door; de honeypot is voor hen onzichtbaar (aria-hidden).
   * - Herhaling: meer dan 5 inzendingen in 10 minuten vanaf dezelfde browser.
   *   Bij deze drie krijgt de afzender gewoon de bedankt-melding (bots leren er niets van),
   *   maar er gaat niets naar HubSpot en er telt geen conversie.
   * - Inhoud: links in naam/bedrijf, meer dan één link of HTML/BBCode in het bericht, bericht vooral
   *   in Cyrillisch/Chinees schrift en wegwerp-e-mailadressen. Dat kan ook een mens zijn, dus daar
   *   komt een gewone foutmelding bij het veld, zodat iemand het kan aanpassen.
   * Laag 2 (vóór livegang): server-side Turnstile-check vóór HubSpot.
   * ------------------------------------------------------------------ */
  var HP_NAME = 'tflu_website';
  var SPAM_MIN_MS = 2000;
  var DISPOSABLE = /@(mailinator|guerrillamail|sharklasers|grr\.la|yopmail|10minutemail|tempmail|temp-mail|tempmailo|trashmail|getnada|dispostable|maildrop|throwawaymail|fakeinbox|mailnesia|moakt|emailondeck|mintemail|spamgourmet|burnermail|mohmal)\./i;
  var URL_RE = /(https?:\/\/|www\.)[^\s]+|\b[a-z0-9-]+\.(ru|cn|top|xyz|click|link|shop|online|site|info|biz)\b/gi;
  function initSpamGuard(form) {
    form._t0 = Date.now();
    form._human = false;
    function mark() { form._human = true; }
    ['pointerdown', 'keydown', 'input', 'touchstart', 'paste', 'click', 'focusin'].forEach(function (ev) {
      form.addEventListener(ev, mark, { passive: true, capture: true });
    });
    if (form.querySelector('[name="' + HP_NAME + '"]')) return;
    var hp = document.createElement('div');
    hp.setAttribute('aria-hidden', 'true');
    hp.style.cssText = 'position:absolute!important;left:-10000px!important;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
    hp.innerHTML = '<label>Laat dit veld leeg <input type="text" name="' + HP_NAME + '" tabindex="-1" autocomplete="off" value=""></label>';
    form.appendChild(hp);
  }
  function recentSubmits(add) {
    try {
      var now = Date.now(), k = 'tflu_sub';
      var list = JSON.parse(window.localStorage.getItem(k) || '[]').filter(function (t) { return now - t < 600000; });
      if (add) { list.push(now); window.localStorage.setItem(k, JSON.stringify(list)); }
      return list.length;
    } catch (e) { return 0; }
  }
  // true = stil tegenhouden (bot), met reden voor de console
  function looksLikeBot(form) {
    var hp = form.querySelector('[name="' + HP_NAME + '"]');
    if (hp && hp.value) return 'honeypot';
    if (form._t0 && Date.now() - form._t0 < SPAM_MIN_MS) return 'te snel';
    if (form._human === false) return 'geen interactie';
    if (recentSubmits() >= 5) return 'te vaak';
    return '';
  }
  function contentError(form, input, msg) {
    if (!errorEl(form, input.name)) {
      var el = document.createElement('div');
      el.className = 'form_error';
      el.setAttribute('data-error-for', input.name);
      el.setAttribute('role', 'alert');
      (input.closest('label') || input).insertAdjacentElement('afterend', el);
    }
    return setError(form, input.name, msg);
  }
  // Inhoudscontrole met zichtbare melding (kan ook een mens zijn)
  function checkContent(form) {
    var ok = true, first = null;
    $$('input[type="text"], input:not([type]), textarea, input[type="email"]', form).forEach(function (i) {
      if (!i.name || i.name === HP_NAME || i.type === 'hidden') return;
      var v = (i.value || '').trim();
      if (!v) return;
      var msg = '';
      if (i.type === 'email') {
        if (DISPOSABLE.test(v)) msg = tr('Gebruik je vaste e-mailadres, dan kunnen we je bereiken.', 'Please use your regular email address so we can reach you.');
      } else if (i.tagName === 'TEXTAREA') {
        var links = (v.match(URL_RE) || []).length;
        var foreign = (v.match(/[Ѐ-ӿ一-鿿]/g) || []).length;
        if (/<a\s|href\s*=|\[url|\[link/i.test(v) || links > 1) msg = tr('Haal de links uit je bericht (één link naar je website mag).', 'Please remove the links from your message (one link to your website is fine).');
        else if (foreign > 20 && foreign / v.length > 0.3) msg = tr('Schrijf je bericht in het Nederlands of Engels.', 'Please write your message in Dutch or English.');
      } else if (URL_RE.test(v)) {
        msg = tr('Vul hier geen link in.', 'Please don\'t enter a link here.');
      }
      URL_RE.lastIndex = 0;
      if (msg) { contentError(form, i, msg); ok = false; first = first || i; }
    });
    if (first) first.focus();
    return ok;
  }

  function initShowIf(form) {
    var blocks = $$('[data-show-if]', form);
    if (!blocks.length) return;
    function update() {
      blocks.forEach(function (b) {
        var rule = b.getAttribute('data-show-if').split('=');
        var field = form.elements[rule[0]];
        var val = '';
        if (field) val = field.value !== undefined ? field.value : '';
        if (field && field.length && !field.tagName) { // RadioNodeList
          val = field.value;
        }
        b.style.display = val === rule.slice(1).join('=') ? '' : 'none';
      });
    }
    form.addEventListener('change', update);
    update();
  }

  // Keuzeknoppen (radio's als chips): actieve stijl bijhouden.
  function initChips(form) {
    function sync() {
      $$('label input[type="radio"]', form).forEach(function (r) {
        var t = r.closest('label').querySelector('span');
        if (t) t.classList.toggle('is-active', r.checked);
      });
    }
    form.addEventListener('change', function (e) {
      if (e.target.type === 'radio') {
        sync();
        setError(form, e.target.name, '');
      }
    });
    sync();
    form._syncChips = sync;
  }

  function collect(form) {
    var fields = [];
    var seen = {};
    var optin = false;
    $$('input, select, textarea', form).forEach(function (i) {
      if (!i.name || i.type === 'submit' || i.disabled) return;
      if (/^(cf-|g-recaptcha|h-captcha)/.test(i.name)) return; // spamcheck van Webflow, niet voor HubSpot
      if (i.name === HP_NAME) return; // honeypot
      if (i.type === 'radio' && !i.checked) return;
      if (i.type === 'checkbox') {
        if (i.name === 'web_nieuwsbrief_optin') optin = i.checked;
        if (!i.checked) return;
        fields.push({ name: i.name, value: 'true' });
        return;
      }
      var v = (i.value || '').trim();
      if (!v || seen[i.name]) return;
      seen[i.name] = true;
      fields.push({ name: i.name, value: v });
    });
    var extra = form.getAttribute('data-hs-tracking') === 'off' ? {} : {
      web_aanmeldpagina: location.href.split('#')[0],
      web_eerste_landingspagina: store(function (s) { return s.getItem('tflu_landing'); }) || ''
    };
    var utm = form.getAttribute('data-hs-tracking') === 'off' ? {} :
      (store(function (s) { return JSON.parse(s.getItem('tflu_utm') || '{}'); }) || {});
    UTM.forEach(function (k) { if (utm[k]) extra[k] = utm[k]; });
    // Taal van de pagina, zodat NL/EN-takken in HubSpot werken (altijd mee, ook zonder tracking).
    extra.hs_language = LANG;
    // Alleen nieuwsbrief: fase 'subscriber' i.p.v. HubSpots standaard 'lead'. HubSpot zet de fase
    // nooit terug, dus bestaande leads/klanten houden hun fase.
    if (form.hasAttribute('data-hs-subscribe')) extra.lifecyclestage = 'subscriber';
    Object.keys(extra).forEach(function (k) {
      if (extra[k] && !seen[k]) fields.push({ name: k, value: extra[k] });
    });
    // Nieuwsbriefformulier zonder vinkje: aanmelden = toestemming voor de nieuwsbrief.
    if (form.hasAttribute('data-hs-subscribe')) optin = true;
    return { fields: fields, optin: optin };
  }

  function submitToHubSpot(form) {
    var data = collect(form);
    var consentText = form.getAttribute('data-consent-text') ||
      tr('Door te verzenden geef je ons toestemming om bovenstaande informatie te verwerken.', 'By submitting you allow us to process the information above.');
    var payload = {
      fields: data.fields,
      context: { pageUri: location.href.split('#')[0], pageName: document.title },
      legalConsentOptions: {
        consent: { consentToProcess: true, text: consentText }
      }
    };
    var hutk = cookie('hubspotutk');
    if (hutk) payload.context.hutk = hutk;
    if (data.optin) {
      payload.legalConsentOptions.consent.communications = [{
        value: true,
        subscriptionTypeId: HS_SUBSCRIPTION,
        text: tr('Ik ga ermee akkoord om ook andere geniaal lekkere berichten te ontvangen van The Food Line-up.', 'I agree to receive other deliciously good messages from The Food Line-up.')
      }];
    }
    var url = 'https://api.hsforms.com/submissions/v3/integration/submit/' + HS_PORTAL + '/' +
      form.getAttribute('data-hs-form');
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (r) {
      if (!r.ok) return r.text().then(function (t) { throw new Error(t); });
      return r;
    });
  }

  /* Bedankt-melding: [data-done-email] krijgt het ingevulde e-mailadres. Zonder adres valt
   * [data-done-mailline] terug op de tekst in data-fallback. [data-form-summary] vult initQuoteForm. */
  function fillDone(form, done) {
    if (!done) return;
    var inp = form.querySelector('input[type="email"]');
    var mail = inp ? inp.value.trim() : '';
    $$('[data-done-email]', done).forEach(function (e) { e.textContent = mail; });
    // Tot de nieuwe bevestigingsmail (met samenvatting) in HubSpot staat: geen samenvatting beloven.
    $$('[data-done-mailline]', done).forEach(function (e) {
      var t = e.firstChild;
      if (t && t.nodeType === 3) t.nodeValue = tr('Je ontvangt een bevestiging op ', 'You\'ll receive a confirmation at ');
      e.setAttribute('data-fallback', tr('Je ontvangt een bevestiging per mail.', 'You\'ll receive a confirmation by email.'));
    });
    if (!mail) $$('[data-done-mailline][data-fallback]', done).forEach(function (e) { e.textContent = e.getAttribute('data-fallback'); });
  }

  // Alleen op staging: ?formpreview=bedankt toont de bedankt-melding met voorbeeldgegevens, zonder te verzenden.
  function initFormPreview() {
    if (!/\.webflow\.io$/.test(location.hostname)) return;
    if (!/[?&]formpreview=bedankt\b/.test(location.search)) return;
    $$('form[data-hs-form]').forEach(function (f) {
      var wrap = f.closest('.w-form'); var done = wrap && wrap.querySelector('.w-form-done');
      if (!done) return;
      f.style.display = 'none'; done.style.display = 'block';
      $$('[data-done-email]', done).forEach(function (e) { e.textContent = 'naam@bedrijf.nl'; });
      $$('[data-form-summary]', done).forEach(function (e) { e.textContent = 'Bedrijfsfeest · 150 – 300 gasten · maart 2027'; });
    });
  }

  function onSubmit(e) {
    var form = e.target;
    if (!form || !form.matches || !form.matches('form[data-hs-form]')) return;
    // Webflow's eigen verzending overslaan: wij sturen naar HubSpot.
    e.preventDefault();
    e.stopImmediatePropagation();
    if (form._busy) return;
    if (form._beforeSubmit && !form._beforeSubmit()) return;
    if (!validateFields(form)) return;
    if (!checkContent(form)) return;
    var blocked = looksLikeBot(form);

    var wrap = form.closest('.w-form') || form.parentNode;
    var done = wrap.querySelector('.w-form-done');
    var fail = wrap.querySelector('.w-form-fail');
    var btn = form.querySelector('[type="submit"]');
    var label = btn ? btnLabel(btn) : '';
    form._busy = true;
    if (btn) { btn.disabled = true; btnLabel(btn, btn.getAttribute('data-wait') || tr('Even geduld…', 'Please wait…')); }
    if (fail) fail.style.display = 'none';

    var send = blocked ? new Promise(function (res) { setTimeout(res, 600); }) : submitToHubSpot(form);
    if (blocked && window.console) console.info('[tflu] inzending tegengehouden door spamfilter:', blocked);
    send.then(function () {
      if (!blocked) recentSubmits(true);
      form.style.display = 'none';
      fillDone(form, done);
      if (done) {
        done.style.display = 'block';
        var focus = done.querySelector('[tabindex="-1"]') || done;
        if (!focus.hasAttribute('tabindex')) focus.setAttribute('tabindex', '-1');
        focus.focus({ preventScroll: true });
        var top = wrap.getBoundingClientRect().top + window.pageYOffset - 120;
        scrollToY(top, true);
      }
      if (blocked) return; // geen conversie voor tegengehouden inzendingen
      window.dataLayer = window.dataLayer || [];
      var fname = form.getAttribute('data-form') || '';
      // Aanmelding voor een event (uitnodiging) is geen lead: eigen event, zodat GA4 hem apart telt.
      if (fname === 'event') window.dataLayer.push({ event: 'tflu_event_signup', form_name: fname, event_name: document.title });
      else window.dataLayer.push({ event: 'tflu_form_submit', form_name: fname });
    }).catch(function (err) {
      if (window.console) console.warn('[tflu] formulier niet verzonden', err);
      if (fail) fail.style.display = 'block';
    }).then(function () {
      form._busy = false;
      if (btn) { btn.disabled = false; btnLabel(btn, label); }
    });
  }

  /* Offerte: twee stappen + "wanneer"-keuze (maanden, later, jaar, datum).
     De opmaak komt uit de verborgen voorbeelden in [data-when-templates]. */
  var MN = LANG === 'en'
    ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    : ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
  var MNL = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus',
    'september', 'oktober', 'november', 'december'];
  var DOW = LANG === 'en' ? ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'] : ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'];
  function pad(n) { return String(n).padStart(2, '0'); }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function nlDate(v) { var p = v.split('-'); return Number(p[2]) + ' ' + MNL[Number(p[1]) - 1] + ' ' + p[0]; }

  function initQuoteForm(form) {
    var section = form.closest('section') || document;
    var tpl = section.querySelector('[data-when-templates]');
    var whenEl = form.querySelector('[data-when]');
    var steps = $$('[data-form-step]', form);
    if (!whenEl || !tpl || steps.length < 2) return;

    function cls(name) {
      var el = tpl.querySelector('[data-tpl="' + name + '"]');
      return el ? el.className : '';
    }
    var C = {
      months: cls('months'), month: cls('month'), row: cls('row'), chip: cls('chip'),
      reveal: cls('reveal'), date: cls('date-row'), cal: cls('cal'), grid: cls('cal-grid'),
      day: cls('day'), hint: cls('hint')
    };
    // Klassen van de onderdelen lezen we uit de structuur van de voorbeelden.
    function child(name, path) {
      var n = tpl.querySelector('[data-tpl="' + name + '"]');
      path.forEach(function (i) { n = n && n.children[i]; });
      return n ? n.className : '';
    }
    C.main = child('month', [0]);
    C.sub = child('month', [1]);
    C.revealLabel = child('reveal', [0]);
    C.optional = child('reveal', [0, 0]);
    C.calTitle = child('cal', [0]);
    C.dow = child('cal-grid', [0]);
    C.blank = child('cal-grid', [1]);

    var now = new Date();
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var months = [];
    for (var k = 0; k < 12; k++) {
      var d = new Date(now.getFullYear(), now.getMonth() + k, 1);
      months.push({ key: d.getFullYear() + '-' + pad(d.getMonth() + 1), d: d });
    }
    var winEnd = new Date(now.getFullYear(), now.getMonth() + 12, 1);
    var YEARS = [String(now.getFullYear() + 1), String(now.getFullYear() + 2), 'Nog verder'];
    var st = { mo: '', yr: '', lmo: '', date: '' };

    function el(tag, className, text) {
      var n = document.createElement(tag);
      if (className) n.className = className;
      if (text !== undefined) n.textContent = text;
      return n;
    }
    function chip(label, on, pick, aria) {
      var b = el('button', C.chip, label);
      b.type = 'button';
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (aria) b.setAttribute('aria-label', aria);
      if (on) b.classList.add('is-active');
      b.addEventListener('click', pick);
      return b;
    }
    function monthChip(d, on, pick) {
      var b = el('button', C.month);
      b.type = 'button';
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.setAttribute('aria-label', MNL[d.getMonth()] + ' ' + d.getFullYear());
      if (on) b.classList.add('is-active');
      b.appendChild(el('span', C.main, MN[d.getMonth()]));
      b.appendChild(el('span', C.sub, String(d.getFullYear())));
      b.addEventListener('click', pick);
      return b;
    }
    function reveal(label, optional) {
      var r = el('div', C.reveal);
      var l = el('span', C.revealLabel, label + (optional ? ' ' : ''));
      if (optional) l.appendChild(el('span', C.optional, '(optioneel)'));
      r.appendChild(l);
      return r;
    }
    function set(patch, keepFocus) {
      Object.keys(patch).forEach(function (key) { st[key] = patch[key]; });
      render(keepFocus);
      setError(form, 'when', '');
    }

    function active() {
      var m = months.filter(function (x) { return x.key === st.mo; })[0];
      if (m) return m.d;
      if (st.lmo) { var p = st.lmo.split('-'); return new Date(Number(p[0]), Number(p[1]) - 1, 1); }
      return null;
    }

    function outputs() {
      var act = active();
      var yN = st.yr && st.yr !== 'Nog verder' ? Number(st.yr) : null;
      var when = '', zek = '', verw = '';
      if (st.date) { when = nlDate(st.date); zek = 'exact'; verw = st.date; }
      else if (act) { when = MNL[act.getMonth()] + ' ' + act.getFullYear(); zek = 'maand'; verw = iso(act).slice(0, 8) + '15'; }
      else if (yN) { when = 'ergens in ' + yN; zek = 'jaar'; verw = yN + '-07-01'; }
      else if (st.mo === 'later' && st.yr) { when = 'later dan ' + YEARS[1]; zek = 'onbekend'; }
      else if (st.mo === 'unknown') { when = 'datum nog onbekend'; zek = 'onbekend'; }
      var f = form.elements;
      if (f.web_event_datum_zekerheid) f.web_event_datum_zekerheid.value = zek;
      if (f.web_event_periode) f.web_event_periode.value = when;
      if (f.beoogde_event_datum) f.beoogde_event_datum.value = verw;
      return when;
    }

    function render(keepFocus) {
      var focusKey = keepFocus && document.activeElement && whenEl.contains(document.activeElement)
        ? document.activeElement.getAttribute('aria-label') || document.activeElement.textContent : null;
      whenEl.textContent = '';

      var grid = el('div', C.months);
      months.forEach(function (m) {
        grid.appendChild(monthChip(m.d, st.mo === m.key, function () {
          set({ mo: st.mo === m.key ? '' : m.key, yr: '', lmo: '', date: '' }, true);
        }));
      });
      whenEl.appendChild(grid);

      var row = el('div', C.row);
      row.appendChild(chip('Later', st.mo === 'later', function () {
        set({ mo: st.mo === 'later' ? '' : 'later', yr: '', lmo: '', date: '' }, true);
      }));
      row.appendChild(chip(tr('Weet ik nog niet', 'Not sure yet'), st.mo === 'unknown', function () {
        set({ mo: st.mo === 'unknown' ? '' : 'unknown', yr: '', lmo: '', date: '' }, true);
      }));
      whenEl.appendChild(row);

      if (st.mo === 'later') {
        var ry = reveal(tr('In welk jaar?', 'Which year?'));
        var yrow = el('div', C.row);
        YEARS.forEach(function (y) {
          yrow.appendChild(chip(y, st.yr === y, function () { set({ yr: y, lmo: '', date: '' }, true); }));
        });
        ry.appendChild(yrow);
        whenEl.appendChild(ry);

        var yN = st.yr && st.yr !== 'Nog verder' ? Number(st.yr) : null;
        if (yN) {
          var rm = reveal(tr('Weet je de maand al?', 'Do you know the month?'), true);
          var mg = el('div', C.months);
          for (var i = 0; i < 12; i++) {
            var md = new Date(yN, i, 1);
            if (md < winEnd) continue;
            (function (md) {
              var key = yN + '-' + pad(md.getMonth() + 1);
              mg.appendChild(monthChip(md, st.lmo === key, function () {
                set({ lmo: st.lmo === key ? '' : key, date: '' }, true);
              }));
            })(md);
          }
          rm.appendChild(mg);
          whenEl.appendChild(rm);
        }
      }

      var act = active();
      if (act) {
        var rd = reveal(tr('Weet je de datum al?', 'Do you know the date?'), true);
        var drow = el('div', C.date);
        var cal = el('div', C.cal);
        var title = MNL[act.getMonth()] + ' ' + act.getFullYear();
        cal.setAttribute('role', 'group');
        cal.setAttribute('aria-label', title);
        cal.appendChild(el('span', C.calTitle, title));
        var cg = el('div', C.grid);
        DOW.forEach(function (w) { cg.appendChild(el('span', C.dow, w)); });
        var y = act.getFullYear(), m = act.getMonth();
        var N = new Date(y, m + 1, 0).getDate();
        var off = (new Date(y, m, 1).getDay() + 6) % 7;
        for (var b = 0; b < off; b++) cg.appendChild(el('span', C.blank));
        for (var n = 1; n <= N; n++) {
          (function (n) {
            var dd = new Date(y, m, n), v = iso(dd), past = dd < today, on = v === st.date;
            var btn = el('button', C.day, String(n));
            btn.type = 'button';
            btn.setAttribute('aria-label', n + ' ' + title);
            btn.setAttribute('aria-pressed', on ? 'true' : 'false');
            if (on) btn.classList.add('is-active');
            if (past) { btn.classList.add('is-disabled'); btn.disabled = true; }
            else btn.addEventListener('click', function () { set({ date: on ? '' : v }, true); });
            cg.appendChild(btn);
          })(n);
        }
        cal.appendChild(cg);
        drow.appendChild(cal);
        drow.appendChild(el('p', C.hint, st.date
          ? tr('Top, dan checken we direct de beschikbaarheid.', 'Great, we\'ll check availability right away.')
          : tr('Nog geen vaste datum? Geen probleem, de maand is genoeg.', 'No fixed date yet? No problem, the month is enough.')));
        rd.appendChild(drow);
        whenEl.appendChild(rd);
      }

      outputs();
      if (focusKey) {
        var again = $$('button', whenEl).filter(function (x) {
          return (x.getAttribute('aria-label') || x.textContent) === focusKey;
        })[0];
        if (again) again.focus({ preventScroll: true });
      }
    }

    function radioVal(name) {
      var r = form.querySelector('[name="' + name + '"]:checked');
      return r ? r.value : '';
    }

    function summary() {
      var et = radioVal('web_type_event');
      var anders = form.elements.web_type_event_anders && form.elements.web_type_event_anders.value.trim();
      if (et === 'Anders' && anders) et = anders;
      var gs = radioVal('web_aantal_gasten');
      var parts = [
        et || '[type event]',
        gs ? (gs.indexOf('Weet') === 0 ? 'aantal gasten nog onbekend' : gs + ' gasten') : '[aantal gasten]',
        outputs() || '[datum]'
      ];
      var text = parts.join(' · ');
      $$('[data-form-summary]', form.closest('.w-form') || form).forEach(function (s) { s.textContent = text; });
      return text;
    }

    function validateStep1() {
      var ok = true;
      if (!setError(form, 'web_type_event', radioVal('web_type_event') ? '' : MSG.web_type_event)) ok = false;
      if (!setError(form, 'web_aantal_gasten', radioVal('web_aantal_gasten') ? '' : MSG.web_aantal_gasten)) ok = false;
      var whenOk = !!st.mo && (st.mo !== 'later' || !!st.yr);
      if (!setError(form, 'when', whenOk ? '' : (st.mo === 'later' ? MSG.whenYear : MSG.when))) ok = false;
      if (!ok) {
        var firstErr = $$('[data-error-for]', steps[0]).filter(function (x) { return x.textContent; })[0];
        if (firstErr) {
          var fs = firstErr.closest('fieldset') || firstErr;
          var target = fs.querySelector('input, button');
          if (target) target.focus();
        }
      }
      return ok;
    }

    function show(n) {
      steps.forEach(function (s) {
        s.style.display = s.getAttribute('data-form-step') === String(n) ? 'flex' : 'none';
      });
      var card = form.closest('.w-form') || form;
      var top = card.getBoundingClientRect().top + window.pageYOffset - 120;
      if (top < window.pageYOffset) scrollToY(top, true);
      if (n === 2) {
        summary();
        var first = steps[1].querySelector('input:not([type="hidden"]), textarea');
        if (first) first.focus({ preventScroll: true });
      } else {
        var r = steps[0].querySelector('input[type="radio"]:checked') || steps[0].querySelector('input[type="radio"]');
        if (r) r.focus({ preventScroll: true });
      }
    }

    $$('[data-form-next]', form).forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.preventDefault();
        if (validateStep1()) show(2);
      });
    });
    $$('[data-form-prev]', form).forEach(function (b) {
      b.addEventListener('click', function (e) { e.preventDefault(); show(1); });
    });
    form.addEventListener('keydown', function (e) {
      // Enter in stap 1 = volgende stap (niet verzenden)
      if (e.key === 'Enter' && steps[0].contains(e.target) && e.target.tagName === 'INPUT') {
        e.preventDefault();
        if (validateStep1()) show(2);
      }
    });
    form._beforeSubmit = function () {
      if (!validateStep1()) { show(1); validateStep1(); return false; }
      summary();
      return true;
    };

    // ?type=congres (vanaf een event-typepagina) kiest meteen het type.
    var pre = new URLSearchParams(location.search).get('type');
    if (pre) {
      $$('[name="web_type_event"]', form).forEach(function (r) {
        if (r.value.toLowerCase() === pre.toLowerCase().replace(/-/g, ' ')) r.checked = true;
      });
      if (form._syncChips) form._syncChips();
    }

    render();
  }

  // Contact: <select> krijgt zijn opties uit data-options="A|B|C".
  function fillSelects(form) {
    $$('select[data-options]', form).forEach(function (s) {
      if (s.options.length > 1) return;
      var ph = s.getAttribute('data-placeholder') || tr('Kies een optie', 'Choose an option');
      s.textContent = '';
      var o0 = new Option(ph, '');
      s.appendChild(o0);
      s.getAttribute('data-options').split('|').forEach(function (v) {
        v = v.trim();
        if (v) s.appendChild(new Option(v, v));
      });
      var want = new URLSearchParams(location.search).get('onderwerp');
      if (want) {
        Array.prototype.forEach.call(s.options, function (o) {
          if (o.value && o.value.toLowerCase().indexOf(want.toLowerCase()) > -1 && !s.value) s.value = o.value;
        });
      }
    });
  }

  // Verzendknoppen: Webflow levert een <input type="submit"> (kan geen icoon bevatten).
  // We zetten die om naar een <button> met dezelfde opbouw als 'Volgende stap': tekst + pijl,
  // zodat elke verzendknop dezelfde pijl en hover-animatie heeft.
  var ARROW_SVG = '<svg class="cta_button-icon" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M3 9h12M10 4l5 5-5 5"/></svg>';
  function upgradeSubmit(form) {
    var inp = form.querySelector('input[type="submit"]');
    if (!inp) return;
    var b = document.createElement('button');
    [].slice.call(inp.attributes).forEach(function (a) {
      if (a.name !== 'value' && a.name !== 'type') b.setAttribute(a.name, a.value);
    });
    b.type = 'submit';
    b.classList.remove('w-button');
    b.innerHTML = '<span></span>' + ARROW_SVG;
    b.firstChild.textContent = inp.value;
    inp.parentNode.replaceChild(b, inp);
  }
  function btnLabel(btn, text) {
    var sp = btn.tagName === 'BUTTON' ? (btn.querySelector('span') || btn) : null;
    if (text === undefined) return sp ? sp.textContent : btn.value;
    if (sp) sp.textContent = text; else btn.value = text;
  }

  // Webflow zet de verzendknop uit tot zijn eigen spamcheck (Turnstile) klaar is.
  // Wij versturen zelf naar HubSpot, dus de knop blijft gewoon bruikbaar.
  function keepSubmitEnabled(form) {
    var btn = form.querySelector('[type="submit"]');
    if (!btn) return;
    var label = btnLabel(btn);
    function fix() {
      if (form._busy) return;
      if (btn.disabled) btn.disabled = false;
      if (btn.classList.contains('w-form-loading')) btn.classList.remove('w-form-loading');
      if (btnLabel(btn) !== label && !form._busy) btnLabel(btn, label);
    }
    fix();
    if (window.MutationObserver) {
      new MutationObserver(fix).observe(btn, { attributes: true, attributeFilter: ['disabled', 'class', 'value'] });
    }
  }

  function initForms() {
    var forms = $$('form[data-hs-form]');
    rememberVisit();
    if (!forms.length) return;
    window.addEventListener('submit', onSubmit, true);
    forms.forEach(function (form) {
      // HubSpot 'verzamelde formulieren' overslaan: wij versturen zelf via de Forms API (anders dubbele inzendingen).
      form.setAttribute('data-hs-do-not-collect', 'true');
      // Webflow zet standaard "Example Text" als placeholder; het ontwerp heeft geen placeholders.
      $$('[placeholder]', form).forEach(function (i) {
        if (/^example text$/i.test(i.getAttribute('placeholder'))) i.removeAttribute('placeholder');
      });
      upgradeSubmit(form);
      keepSubmitEnabled(form);
      initSpamGuard(form);
      fillSelects(form);
      initChips(form);
      initShowIf(form);
      if (form.getAttribute('data-form') === 'offerte') initQuoteForm(form);
      // Direct feedback na het verlaten van een veld dat al een fout had.
      form.addEventListener('blur', function (e) {
        var t = e.target;
        if (t && t.name && t.classList && t.classList.contains('is-error')) checkField(form, t);
      }, true);
      form.addEventListener('change', function (e) {
        var t = e.target;
        if (t && t.tagName === 'SELECT' && t.required) checkField(form, t);
      });
    });
  }

  /* ------------------------------------------------------------------
   * Juridische pagina's (privacyverklaring, algemene voorwaarden)
   * [data-legal-toc]          inhoudsopgave; links naar #id's op de pagina
   * [data-legal-count]        teller ("20 artikelen" / "3 van 20")
   * [data-legal-empty]        melding als zoeken niets vindt
   * [data-legal-arts]         container met <details> per artikel
   * [data-legal-search-mount] hier komt het zoekveld (Webflow staat geen
   *                           losse input buiten een formulier toe)
   * Mobiel klapt de inhoudsopgave in achter een knop "Op deze pagina".
   * ------------------------------------------------------------------ */
  function initLegal() {
    var toc = document.querySelector('[data-legal-toc]');
    if (!toc) return;
    var list = toc.querySelector('ul');
    var links = $$('a[href^="#"]', toc);
    var count = toc.querySelector('[data-legal-count]');
    var empty = toc.querySelector('[data-legal-empty]');
    var arts = $$('[data-legal-arts] details');
    var behavior = reduceMotion ? 'auto' : 'smooth';

    // Mobiele uitklapknop
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'legal_toc-toggle';
    btn.setAttribute('aria-expanded', 'false');
    if (list) {
      if (!list.id) list.id = 'legal-toc-list';
      btn.setAttribute('aria-controls', list.id);
    }
    btn.innerHTML = '<span>' + tr('Op deze pagina', 'On this page') + '</span><span class="legal_toc-toggle-meta">' +
      (count ? '<span class="legal_toc-toggle-count">' + count.textContent.trim() + '</span>' : '') +
      '<span class="legal_toc-toggle-icon" aria-hidden="true"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M8 2v12M2 8h12"/></svg></span></span>';
    toc.insertBefore(btn, toc.firstChild);
    var btnCount = btn.querySelector('.legal_toc-toggle-count');
    function setOpen(open) {
      toc.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
    }
    btn.addEventListener('click', function () { setOpen(!toc.classList.contains('is-open')); });

    // Eén artikel tegelijk open (zoals in het ontwerp)
    arts.forEach(function (d) { d.setAttribute('name', 'tflu-artikelen'); });

    function target(hash) {
      if (!hash || hash.length < 2) return null;
      try { return document.getElementById(decodeURIComponent(hash.slice(1))); } catch (e) { return null; }
    }
    function goTo(el) {
      if (el.tagName === 'DETAILS') el.open = true;
      setTimeout(function () { el.scrollIntoView({ behavior: behavior, block: 'start' }); }, 60);
    }

    toc.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a) return;
      var el = target(a.getAttribute('href'));
      if (!el) return;
      e.preventDefault();
      setOpen(false);
      goTo(el);
      if (history.replaceState) history.replaceState(null, '', '#' + el.id);
    });

    var start = target(location.hash);
    if (start && start.tagName === 'DETAILS') goTo(start);

    // Zoeken in de artikelen
    var mount = document.querySelector('[data-legal-search-mount]');
    if (mount && arts.length) {
      var input = document.createElement('input');
      input.type = 'search';
      input.id = 'vw-zoek';
      input.className = 'legal_search-input';
      input.placeholder = tr('Zoek in de voorwaarden', 'Search the terms');
      input.autocomplete = 'off';
      input.setAttribute('aria-label', tr('Zoek in de voorwaarden', 'Search the terms'));
      input.setAttribute('enterkeyhint', 'search');
      mount.appendChild(input);
      mount.classList.add('is-ready');
      var total = arts.length;
      var texts = arts.map(function (d) { return d.textContent.toLowerCase(); });
      input.addEventListener('input', function () {
        var q = input.value.trim().toLowerCase();
        var n = 0, first = null;
        arts.forEach(function (d, i) {
          var hit = !q || texts[i].indexOf(q) !== -1;
          d.style.display = hit ? '' : 'none';
          var a = toc.querySelector('a[href="#' + d.id + '"]');
          if (a && a.parentElement) a.parentElement.style.display = hit ? '' : 'none';
          if (hit) { n++; if (!first) first = d; }
        });
        var label = q ? n + tr(' van ', ' of ') + total : total + tr(' artikelen', ' articles');
        if (count) count.textContent = label;
        if (btnCount) btnCount.textContent = label;
        if (empty) empty.style.display = n ? 'none' : 'block';
        if (q && first) first.open = true;
      });
    }

    // Huidige sectie markeren in de inhoudsopgave
    var pairs = links.map(function (a) { return { a: a, el: target(a.getAttribute('href')) }; })
      .filter(function (p) { return p.el; });
    if (!pairs.length) return;
    function mark() {
      var current = null;
      pairs.forEach(function (p) {
        if (p.el.offsetParent !== null && p.el.getBoundingClientRect().top < 180) current = p;
      });
      pairs.forEach(function (p) {
        var on = p === current;
        p.a.classList.toggle('is-current', on);
        if (on) p.a.setAttribute('aria-current', 'location'); else p.a.removeAttribute('aria-current');
      });
    }
    onScroll(mark);
    mark();
  }

  /* ------------------------------------------------------------------
   * Mega-navigatie (Osmo Mega Navigation – Directional Hover, Ilja van Eck)
   * Desktop (> 1199px): uitklappanelen op hover/klik met richting-animatie,
   * taalkeuze-dropdown. Mobiel en kleine laptop (≤ 1199px): burger, schuifpanelen, terugknop.
   * Timings en easings zijn die van Osmo; aangepast aan de Webflow-opbouw
   * (de toggle is zelf de knop) en met scroll-lock op mobiel.
   * GSAP wordt alleen geladen als de pagina een [data-menu-wrap] heeft.
   * ------------------------------------------------------------------ */
  var GSAP_SRC = 'https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/gsap.min.js';
  function withGsap(cb) {
    if (window.gsap) { cb(window.gsap); return; }
    var s = document.querySelector('script[data-tflu-gsap]');
    if (!s) {
      s = document.createElement('script');
      s.src = GSAP_SRC;
      s.async = true;
      s.setAttribute('data-tflu-gsap', '');
      document.head.appendChild(s);
    }
    s.addEventListener('load', function () { if (window.gsap) cb(window.gsap); });
  }

  function initMegaNav() {
    var root = document.querySelector('[data-menu-wrap]');
    if (!root) return;
    withGsap(function (gsap) {
      var mq = window.matchMedia('(max-width: 1199px)');
      var cleanup = null;
      function start() {
        if (cleanup) cleanup();
        cleanup = mq.matches ? megaNavMobile(root, gsap) : megaNavDesktop(root, gsap);
      }
      if (mq.addEventListener) mq.addEventListener('change', start); else mq.addListener(start);
      start();
    });
  }

  function megaNavParts(root) {
    return {
      wrapper: root.querySelector('[data-dropdown-wrapper]'),
      container: root.querySelector('[data-dropdown-container]'),
      bg: root.querySelector('[data-dropdown-bg]'),
      backdrop: root.querySelector('[data-menu-backdrop]'),
      toggles: $$('[data-dropdown-toggle]', root),
      panels: $$('[data-nav-content]', root),
      navList: root.querySelector('[data-nav-list]'),
      burger: root.querySelector('[data-burger-toggle]'),
      back: root.querySelector('[data-mobile-back]'),
      logo: root.querySelector('[data-menu-logo]'),
      lines: ['top', 'mid', 'bot'].map(function (id) { return root.querySelector('[data-burger-line="' + id + '"]'); })
    };
  }

  function megaNavClear(gsap, p, root) {
    var els = [p.wrapper, p.container, p.bg, p.backdrop, p.navList, p.back, p.logo]
      .concat(p.panels, p.lines, $$('[data-menu-fade]', root), $$('[data-nav-list-item]', root))
      .filter(Boolean);
    gsap.killTweensOf(els);
    gsap.set(els, { clearProps: 'all' });
    root.setAttribute('data-menu-open', 'false');
    p.panels.forEach(function (el) { el.removeAttribute('data-panel-state'); });
    p.toggles.forEach(function (t) { t.setAttribute('aria-expanded', 'false'); t.setAttribute('data-active', 'false'); });
  }

  function megaNavDesktop(root, gsap) {
    var p = megaNavParts(root);
    var DUR = { bgMorph: 0.4, contentIn: 0.3, contentOut: 0.2, stagger: 0.25, backdropIn: 0.3, backdropOut: 0.2, openScale: 0.35, closeScale: 0.25 };
    var HOVER_ENTER = 120, HOVER_LEAVE = 150;
    var canHover = window.matchMedia('(hover: hover)').matches;
    var state = { isOpen: false, active: null, hoverTimer: null, leaveTimer: null, tl: null };
    function panel(name) { return root.querySelector('[data-nav-content="' + name + '"]'); }
    function toggle(name) { return root.querySelector('[data-dropdown-toggle="' + name + '"]'); }
    function fade(el) { return el ? el.querySelectorAll('[data-menu-fade]') : []; }
    function index(name) { return p.toggles.indexOf(toggle(name)); }
    function stagger(n) { return n <= 1 ? 0 : { amount: DUR.stagger }; }
    function heightEls() { return [p.container, p.bg].filter(Boolean); }
    function kill() {
      if (state.tl) { state.tl.kill(); state.tl = null; }
      gsap.killTweensOf(heightEls()); gsap.killTweensOf(p.backdrop);
      p.panels.forEach(function (el) { gsap.killTweensOf(el); gsap.killTweensOf(fade(el)); });
    }
    function resetToggles() {
      p.toggles.forEach(function (t) { t.setAttribute('data-active', 'false'); t.setAttribute('aria-expanded', 'false'); });
      p.panels.forEach(function (el) { el.removeAttribute('data-panel-state'); });
    }
    function setToggle(name) {
      resetToggles();
      var t = toggle(name); if (t) { t.setAttribute('data-active', 'true'); t.setAttribute('aria-expanded', 'true'); }
      var el = panel(name); if (el) el.setAttribute('data-panel-state', 'active');
    }
    function reset() {
      p.panels.forEach(function (el) {
        gsap.set(el, { visibility: 'hidden', opacity: 0, pointerEvents: 'none', x: 0, y: 0, xPercent: 0 });
        gsap.set(fade(el), { autoAlpha: 0, x: 0, y: 0, xPercent: 0 });
      });
      gsap.set(heightEls(), { height: 0 });
      gsap.set(p.backdrop, { autoAlpha: 0 });
      root.setAttribute('data-menu-open', 'false');
      resetToggles();
    }
    function measure(name) {
      var el = panel(name); if (!el) return 0;
      var s = el.style, prev = [s.visibility, s.opacity, s.pointerEvents];
      s.visibility = 'visible'; s.opacity = '0'; s.pointerEvents = 'none';
      var h = el.getBoundingClientRect().height;
      s.visibility = prev[0]; s.opacity = prev[1]; s.pointerEvents = prev[2];
      return h;
    }
    function open(name) {
      if (state.isOpen && state.active === name) return;
      if (state.isOpen) { switchTo(state.active, name); return; }
      var h = measure(name); if (!h) return;
      kill(); reset();
      var el = panel(name), f = fade(el);
      state.isOpen = true; state.active = name;
      root.setAttribute('data-menu-open', 'true'); setToggle(name);
      var tl = gsap.timeline(); state.tl = tl;
      tl.to(p.backdrop, { autoAlpha: 1, duration: DUR.backdropIn, ease: 'power2.out' }, 0);
      tl.to(heightEls(), { height: h, duration: DUR.openScale, ease: 'power3.out' }, 0);
      tl.set(el, { visibility: 'visible', opacity: 1, pointerEvents: 'auto' }, 0.05);
      if (f.length) tl.fromTo(f, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: DUR.contentIn, stagger: stagger(f.length), ease: 'power3.out' }, 0.1);
    }
    function close() {
      if (!state.isOpen) return;
      var el = panel(state.active), f = fade(el);
      kill(); resetToggles();
      var tl = gsap.timeline({ onComplete: function () { state.isOpen = false; state.active = null; state.tl = null; reset(); } });
      state.tl = tl;
      if (f.length) tl.to(f, { autoAlpha: 0, y: -4, duration: DUR.contentOut * 0.7, ease: 'power2.in' }, 0);
      tl.to(heightEls(), { height: 0, duration: DUR.closeScale, ease: 'power2.in' }, 0.05);
      tl.to(p.backdrop, { autoAlpha: 0, duration: DUR.backdropOut, ease: 'power2.out' }, 0);
      if (el) tl.set(el, { visibility: 'hidden', opacity: 0, pointerEvents: 'none' });
    }
    function switchTo(from, to) {
      var dir = index(to) > index(from) ? 1 : -1;
      var fromEl = panel(from), toEl = panel(to); if (!fromEl || !toEl) return;
      var ff = fade(fromEl), tf = fade(toEl), h = measure(to); if (!h) return;
      kill();
      p.panels.forEach(function (el) {
        gsap.set(el, { visibility: 'hidden', opacity: 0, pointerEvents: 'none', xPercent: 0 });
        gsap.set(fade(el), { autoAlpha: 0, x: 0, y: 0 });
      });
      gsap.set(fromEl, { visibility: 'visible', opacity: 1, pointerEvents: 'auto', x: 0 });
      if (ff.length) gsap.set(ff, { autoAlpha: 1, x: 0, y: 0 });
      gsap.set(p.backdrop, { autoAlpha: 1 });
      state.active = to; setToggle(to);
      var tl = gsap.timeline(); state.tl = tl;
      if (ff.length) tl.to(ff, { autoAlpha: 0, x: dir * -30, duration: DUR.contentOut, ease: 'power2.in' }, 0);
      tl.set(fromEl, { visibility: 'hidden', opacity: 0, pointerEvents: 'none', xPercent: 0 }, DUR.contentOut);
      if (ff.length) tl.set(ff, { x: 0 }, DUR.contentOut);
      tl.to(heightEls(), { height: h, duration: DUR.bgMorph, ease: 'power3.out' }, 0.05);
      tl.set(toEl, { visibility: 'visible', opacity: 1, pointerEvents: 'auto', xPercent: 0 }, DUR.contentOut * 0.5);
      if (tf.length) tl.fromTo(tf, { autoAlpha: 0, x: dir * 30 }, { autoAlpha: 1, x: 0, duration: DUR.contentIn, stagger: stagger(tf.length), ease: 'power3.out' }, DUR.contentOut * 0.6);
    }
    function focusFirst(name) {
      setTimeout(function () { var el = panel(name), a = el && el.querySelector('a'); if (a) a.focus(); }, 80);
    }

    var offs = [];
    function on(el, ev, fn) { if (!el) return; el.addEventListener(ev, fn); offs.push(function () { el.removeEventListener(ev, fn); }); }

    p.toggles.forEach(function (t) {
      t.setAttribute('aria-haspopup', 'true');
      t.setAttribute('aria-expanded', 'false');
      if (t.tagName === 'A' && (t.getAttribute('href') || '#') === '#') t.setAttribute('role', 'button');
      var name = t.getAttribute('data-dropdown-toggle');
      if (canHover) {
        on(t, 'mouseenter', function () {
          clearTimeout(state.leaveTimer); state.leaveTimer = null; clearTimeout(state.hoverTimer);
          state.hoverTimer = setTimeout(function () { open(name); }, state.isOpen ? 0 : HOVER_ENTER);
        });
        on(t, 'mouseleave', function () {
          clearTimeout(state.hoverTimer); state.hoverTimer = null;
          state.leaveTimer = setTimeout(close, HOVER_LEAVE);
        });
      }
      on(t, 'click', function (e) {
        e.preventDefault();
        clearTimeout(state.hoverTimer);
        if (state.isOpen && state.active === name) { if (e.detail === 0 || !canHover) close(); return; }
        open(name);
      });
      on(t, 'keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (state.isOpen && state.active === name) close(); else { open(name); focusFirst(name); }
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (!state.isOpen || state.active !== name) open(name);
          focusFirst(name);
        } else if (e.key === 'Tab' && !e.shiftKey && state.isOpen && state.active === name) {
          var a = panel(name).querySelector('a'); if (a) { e.preventDefault(); a.focus(); }
        }
      });
    });
    on(p.wrapper, 'mouseenter', function () { clearTimeout(state.leaveTimer); state.leaveTimer = null; });
    on(p.wrapper, 'mouseleave', function () { state.leaveTimer = setTimeout(close, HOVER_LEAVE); });
    p.panels.forEach(function (el) {
      on(el, 'keydown', function (e) {
        if (!state.isOpen) return;
        var links = $$('a', panel(state.active)), i = links.indexOf(document.activeElement);
        if (!links.length) return;
        if (e.key === 'ArrowDown') { e.preventDefault(); links[(i + 1) % links.length].focus(); }
        if (e.key === 'ArrowUp') { e.preventDefault(); if (i <= 0) toggle(state.active).focus(); else links[i - 1].focus(); }
        if (e.key === 'Tab' && !e.shiftKey && i === links.length - 1) {
          e.preventDefault();
          var cur = p.toggles.indexOf(toggle(state.active));
          var next = cur < p.toggles.length - 1 ? p.toggles[cur + 1] : null;
          close(); if (next) next.focus();
        }
        if (e.key === 'Tab' && e.shiftKey && i === 0) { e.preventDefault(); toggle(state.active).focus(); }
      });
    });
    on(p.backdrop, 'click', close);
    on(root, 'keydown', function (e) {
      if (e.key !== 'Escape' || !state.isOpen) return;
      var t = toggle(state.active); close(); if (t) t.focus();
    });
    on(document, 'click', function (e) { if (state.isOpen && !root.contains(e.target)) close(); });

    // Taalkeuze
    var lw = root.querySelector('[data-lang-wrap]');
    var lb = root.querySelector('[data-lang-toggle]');
    var ld = root.querySelector('[data-lang-drop]');
    var lp = root.querySelector('[data-lang-panel]');
    var li = $$('[data-lang-item]', root);
    var lang = { open: false, hoverTimer: null, leaveTimer: null, tl: null };
    function openLang() {
      if (lang.open || !lw) return;
      if (state.isOpen) close();
      lang.open = true; lw.setAttribute('data-active', 'true'); lb.setAttribute('aria-expanded', 'true');
      if (lang.tl) lang.tl.kill();
      gsap.set(ld, { visibility: 'visible', pointerEvents: 'auto' });
      var tl = gsap.timeline(); lang.tl = tl;
      tl.to(lp, { clipPath: 'inset(0% 0% 0% 0%)', duration: DUR.openScale, ease: 'power3.out' }, 0);
      tl.fromTo(li, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: DUR.contentIn, stagger: 0.06, ease: 'power3.out' }, 0.08);
    }
    function closeLang() {
      if (!lang.open) return;
      lang.open = false; lw.setAttribute('data-active', 'false'); lb.setAttribute('aria-expanded', 'false');
      if (lang.tl) lang.tl.kill();
      var tl = gsap.timeline({ onComplete: function () { gsap.set(ld, { visibility: 'hidden', pointerEvents: 'none' }); } });
      lang.tl = tl;
      tl.to(li, { autoAlpha: 0, y: -4, duration: 0.1, ease: 'power2.in' }, 0);
      tl.to(lp, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.18, ease: 'power2.in' }, 0.02);
    }
    var langEls = [ld, lp].concat(li).filter(Boolean);
    if (lw && lb && ld && lp) {
      lb.setAttribute('aria-haspopup', 'true');
      lb.setAttribute('aria-expanded', 'false');
      if (lb.tagName === 'A') lb.setAttribute('role', 'button');
      gsap.set(ld, { visibility: 'hidden', pointerEvents: 'none' });
      gsap.set(lp, { clipPath: 'inset(0% 0% 100% 0%)' });
      gsap.set(li, { autoAlpha: 0 });
      var globe = lw.querySelector('.mega-nav__lang-globe');
      var spin = function () {
        if (!globe || reduceMotion || gsap.isTweening(globe)) return;
        gsap.fromTo(globe, { rotationY: 0 }, { rotationY: 360, duration: 0.8, ease: 'power2.inOut', transformPerspective: 200, transformOrigin: '50% 50%' });
      };
      if (canHover) {
        on(lw, 'mouseenter', function () { spin(); clearTimeout(lang.leaveTimer); clearTimeout(lang.hoverTimer); lang.hoverTimer = setTimeout(openLang, HOVER_ENTER); });
        on(lw, 'mouseleave', function () { clearTimeout(lang.hoverTimer); lang.leaveTimer = setTimeout(closeLang, 60); });
      }
      on(lb, 'focus', spin);
      on(lb, 'click', function (e) {
        e.preventDefault();
        if (lang.open) { if (e.detail === 0 || !canHover) closeLang(); } else { clearTimeout(lang.hoverTimer); openLang(); }
      });
      on(lb, 'keydown', function (e) {
        if (e.key === 'ArrowDown') { e.preventDefault(); openLang(); setTimeout(function () { var a = lp.querySelector('a'); if (a) a.focus(); }, 80); }
      });
      on(lw, 'keydown', function (e) { if (e.key === 'Escape' && lang.open) { e.stopPropagation(); closeLang(); lb.focus(); } });
      on(document, 'click', function (e) { if (lang.open && !lw.contains(e.target)) closeLang(); });
      p.toggles.forEach(function (t) { on(t, 'mouseenter', closeLang); });
    }

    reset();
    return function () {
      offs.forEach(function (f) { f(); });
      clearTimeout(state.hoverTimer); clearTimeout(state.leaveTimer);
      kill(); if (lang.tl) lang.tl.kill();
      megaNavClear(gsap, p, root);
      gsap.set(langEls, { clearProps: 'all' });
      if (lw) lw.setAttribute('data-active', 'false');
    };
  }

  function megaNavMobile(root, gsap) {
    var p = megaNavParts(root);
    var DUR = { stagger: 0.25 };
    var state = { open: false, panel: null, tl: null, panelTl: null };
    var html = document.documentElement;
    function panel(name) { return root.querySelector('[data-nav-content="' + name + '"]'); }
    function fade(el) { return el ? el.querySelectorAll('[data-menu-fade]') : []; }
    function items() { return p.navList ? p.navList.querySelectorAll('[data-nav-list-item]') : []; }
    function stagger(n) { return n <= 1 ? 0 : { amount: DUR.stagger }; }
    function killKey(k) { if (state[k]) { state[k].kill(); state[k] = null; } }
    function killMenu() { killKey('tl'); gsap.killTweensOf([p.navList].concat(p.lines).filter(Boolean)); }
    function killPanel() {
      killKey('panelTl'); gsap.killTweensOf(items()); gsap.killTweensOf([p.back, p.logo].filter(Boolean));
      p.panels.forEach(function (el) { gsap.killTweensOf(el); gsap.killTweensOf(fade(el)); });
    }
    function resetToggles() {
      p.toggles.forEach(function (t) { t.setAttribute('aria-expanded', 'false'); });
      p.panels.forEach(function (el) { el.removeAttribute('data-panel-state'); });
    }
    function lock(on) { html.style.overflow = on ? 'hidden' : ''; }
    function setup() {
      p.panels.forEach(function (el) {
        gsap.set(el, { autoAlpha: 0, xPercent: 0, pointerEvents: 'none' });
        gsap.set(fade(el), { xPercent: 20, autoAlpha: 0 });
      });
      gsap.set(items(), { xPercent: 0, y: 0, autoAlpha: 1 });
      if (p.navList) gsap.set(p.navList, { autoAlpha: 0, x: 0 });
      if (p.wrapper) gsap.set(p.wrapper, { pointerEvents: 'none' });
      if (p.back) gsap.set(p.back, { autoAlpha: 0 });
      if (p.logo) gsap.set(p.logo, { autoAlpha: 1 });
      if (p.backdrop) gsap.set(p.backdrop, { autoAlpha: 0 });
      resetToggles();
    }
    function burgerTl(toX) {
      var tl = gsap.timeline({ defaults: { ease: 'power2.inOut' } });
      var t = p.lines[0], m = p.lines[1], b = p.lines[2];
      if (!t || !m || !b) return tl;
      if (toX) {
        tl.to(t, { y: 7, duration: 0.15 }, 0).to(b, { y: -7, duration: 0.15 }, 0)
          .to(m, { autoAlpha: 0, duration: 0.1 }, 0.1)
          .to(t, { rotation: 45, duration: 0.2 }, 0.15).to(b, { rotation: -45, duration: 0.2 }, 0.15);
      } else {
        tl.to(t, { rotation: 0, duration: 0.2 }, 0).to(b, { rotation: 0, duration: 0.2 }, 0)
          .to(t, { y: 0, duration: 0.15 }, 0.15).to(b, { y: 0, duration: 0.15 }, 0.15)
          .to(m, { autoAlpha: 1, duration: 0.1 }, 0.15);
      }
      return tl;
    }
    function openMenu() {
      killMenu();
      state.open = true;
      root.setAttribute('data-menu-open', 'true');
      if (p.burger) p.burger.setAttribute('aria-expanded', 'true');
      if (p.navList) p.navList.setAttribute('data-mobile-nav', 'active');
      lock(true);
      var it = items();
      var tl = gsap.timeline(); state.tl = tl;
      tl.add(burgerTl(true), 0);
      if (p.navList) tl.to(p.navList, { autoAlpha: 1, duration: 0.3, ease: 'power2.out' }, 0);
      if (it.length) tl.fromTo(it, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.3, stagger: 0.04, ease: 'power3.out' }, 0.15);
    }
    function closeMenu() {
      var had = state.panel, el = had ? panel(had) : null;
      killMenu(); killPanel();
      root.setAttribute('data-menu-open', 'false');
      state.open = false; state.panel = null;
      if (p.burger) p.burger.setAttribute('aria-expanded', 'false');
      if (p.navList) p.navList.setAttribute('data-mobile-nav', '');
      lock(false);
      var tl = gsap.timeline({ onComplete: function () { state.tl = null; setup(); } });
      state.tl = tl;
      tl.add(burgerTl(false), 0);
      if (el) {
        tl.to(el, { autoAlpha: 0, duration: 0.3, ease: 'power2.inOut' }, 0.05);
        if (p.back) tl.to(p.back, { autoAlpha: 0, duration: 0.2, ease: 'power2.in' }, 0.05);
      }
      if (p.navList) tl.to(p.navList, { autoAlpha: 0, duration: 0.3, ease: 'power2.inOut' }, 0.05);
    }
    function openPanel(name, viaKeyboard) {
      var el = panel(name); if (!el) return;
      killPanel();
      state.panel = name;
      resetToggles();
      var t = root.querySelector('[data-dropdown-toggle="' + name + '"]');
      if (t) t.setAttribute('aria-expanded', 'true');
      el.setAttribute('data-panel-state', 'active');
      el.scrollTop = 0;
      if (p.wrapper) gsap.set(p.wrapper, { pointerEvents: 'auto' });
      var it = items(), f = fade(el);
      var tl = gsap.timeline(); state.panelTl = tl;
      if (it.length) tl.to(it, { xPercent: -10, autoAlpha: 0, duration: 0.35, stagger: 0.03, ease: 'power2.in' }, 0);
      if (p.logo) tl.to(p.logo, { autoAlpha: 0, duration: 0.2, ease: 'power2.in' }, 0);
      if (p.back) tl.to(p.back, { autoAlpha: 1, duration: 0.25, ease: 'power2.inOut' }, 0.15);
      tl.set(el, { autoAlpha: 1, xPercent: 0, pointerEvents: 'auto' }, 0.2);
      if (f.length) tl.fromTo(f, { xPercent: 8, autoAlpha: 0 }, { xPercent: 0, autoAlpha: 1, duration: 0.3, stagger: stagger(f.length), ease: 'power3.out' }, 0.25);
      if (viaKeyboard) tl.call(function () { var a = el.querySelector('a'); if (a) a.focus({ preventScroll: true }); });
    }
    function closePanel() {
      if (!state.panel) return;
      var name = state.panel, el = panel(name); if (!el) return;
      killPanel(); resetToggles();
      var it = items();
      var tl = gsap.timeline({ onComplete: function () {
        state.panel = null; state.panelTl = null;
        if (p.wrapper) gsap.set(p.wrapper, { pointerEvents: 'none' });
        var t = root.querySelector('[data-dropdown-toggle="' + name + '"]'); if (t) t.focus({ preventScroll: true });
      } });
      state.panelTl = tl;
      tl.to(el, { xPercent: 20, autoAlpha: 0, duration: 0.3, ease: 'power2.in' }, 0);
      tl.set(el, { autoAlpha: 0, pointerEvents: 'none' }, 0.25);
      if (p.back) tl.to(p.back, { autoAlpha: 0, duration: 0.2, ease: 'power2.in' }, 0);
      if (p.logo) tl.to(p.logo, { autoAlpha: 1, duration: 0.25, ease: 'power2.out' }, 0.15);
      if (it.length) tl.fromTo(it, { xPercent: -20, autoAlpha: 0 }, { xPercent: 0, autoAlpha: 1, duration: 0.35, stagger: 0.03, ease: 'power3.out' }, 0.25);
    }

    var offs = [];
    function on(el, ev, fn) { if (!el) return; el.addEventListener(ev, fn); offs.push(function () { el.removeEventListener(ev, fn); }); }
    p.toggles.forEach(function (t) {
      t.setAttribute('aria-haspopup', 'true');
      on(t, 'click', function (e) {
        e.preventDefault();
        if (state.open) openPanel(t.getAttribute('data-dropdown-toggle'), e.detail === 0);
      });
    });
    if (p.burger) {
      if (p.burger.tagName === 'A') p.burger.setAttribute('role', 'button');
      p.burger.setAttribute('aria-expanded', 'false');
      if (!p.burger.getAttribute('aria-label')) p.burger.setAttribute('aria-label', tr('Menu openen of sluiten', 'Open or close menu'));
      on(p.burger, 'click', function (e) { e.preventDefault(); if (state.open) closeMenu(); else openMenu(); });
    }
    on(p.back, 'click', function (e) { e.preventDefault(); closePanel(); });
    on(root, 'keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (state.panel) closePanel();
      else if (state.open) { closeMenu(); if (p.burger) p.burger.focus(); }
    });
    // Links naar een anker op dezelfde pagina sluiten het menu
    $$('a[href*="#"]', root).forEach(function (a) {
      if (a === p.burger || a.hasAttribute('data-dropdown-toggle') || (p.back && p.back.contains(a))) return;
      on(a, 'click', function () { if (state.open) closeMenu(); });
    });

    setup();
    return function () {
      offs.forEach(function (f) { f(); });
      killMenu(); killPanel(); lock(false);
      if (p.burger) p.burger.setAttribute('aria-expanded', 'false');
      if (p.navList) p.navList.setAttribute('data-mobile-nav', '');
      megaNavClear(gsap, p, root);
    };
  }

  /* ------------------------------------------------------------------
   * Cookiebanner (Finsweet Consent Pro v2, componenten op de pagina
   * /cookiebanner, sitebreed geladen door de app)
   * Consent Pro doet het echte werk: tonen, opslaan en de GTM-events.
   * Deze module voegt alleen toe wat de Designer niet kan:
   * - zichtbare focusring op de knoppen (:focus-visible);
   * - zonder Consent Pro gaat 'Cookievoorkeuren aanpassen' naar #cookies.
   * ------------------------------------------------------------------ */
  /* Externe spelers (Spotify) pas laden na toestemming voor marketingcookies.
   * In het CMS staat in plaats van de iframe: <div data-consent-embed="marketing" data-src="…" data-title="…" data-height="152"></div>
   * Zonder toestemming: een blok met uitleg, een link naar de bron en een knop naar de cookievoorkeuren. */
  function loadConsentEmbeds() {
    $$('[data-consent-embed]').forEach(function (el) {
      var cat = el.getAttribute('data-consent-embed') || 'marketing';
      var src = el.getAttribute('data-src'); if (!src) return;
      var title = el.getAttribute('data-title') || tr('Externe speler', 'External player');
      if (consentFor(cat) === true) {
        if (el.querySelector('iframe')) return;
        el.innerHTML = '';
        var f = document.createElement('iframe');
        f.src = src; f.title = title; f.loading = 'lazy'; f.width = '100%';
        f.height = el.getAttribute('data-height') || '152';
        f.setAttribute('frameborder', '0');
        f.setAttribute('allow', 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture');
        f.style.cssText = 'border:0;border-radius:12px;display:block';
        el.appendChild(f);
        return;
      }
      if (el.querySelector('.tflu-embed-ph')) return;
      var open = src.replace('/embed/', '/').replace(/\?.*$/, '');
      el.innerHTML = '<div class="tflu-embed-ph"><p class="tflu-embed-ph_title"></p>' +
        '<p class="tflu-embed-ph_text">' + tr('Deze speler komt van Spotify. Spotify plaatst cookies, daarom tonen we hem pas als je marketingcookies toestaat.', 'This player is hosted by Spotify. Spotify sets cookies, so we only show it if you allow marketing cookies.') + '</p>' +
        '<p class="tflu-embed-ph_actions"><button type="button" class="tflu-embed-ph_btn">' + tr('Cookievoorkeuren aanpassen', 'Change cookie preferences') + '</button>' +
        '<a class="tflu-embed-ph_link" target="_blank" rel="noopener"></a></p></div>';
      el.querySelector('.tflu-embed-ph_title').textContent = title;
      var a = el.querySelector('.tflu-embed-ph_link'); a.href = open; a.textContent = tr('Luister op Spotify', 'Listen on Spotify');
      el.querySelector('.tflu-embed-ph_btn').addEventListener('click', function () {
        var o = document.querySelector('[fs-consent-element="open-preferences"]');
        if (o) o.click(); else location.hash = 'cookies';
      });
    });
  }

  function initConsent() {
    var css = document.createElement('style');
    css.textContent =
      '[fs-consent-instance] button:focus-visible,[fs-consent-instance] a:focus-visible,' +
      '[fs-consent-element="open-preferences"]:focus-visible{outline:2px solid #F2560A;outline-offset:2px}';
    document.head.appendChild(css);

    // Links 'Cookievoorkeuren aanpassen' / 'Cookies' hebben een echte href
    // (terugvaloptie). Met Consent Pro geladen: niet navigeren, alleen de
    // voorkeuren openen (dat doet Consent Pro zelf op dezelfde klik).
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[fs-consent-element="open-preferences"]');
      if (a && window.FinsweetConsentPro && typeof window.FinsweetConsentPro.on === 'function') e.preventDefault();
    }, true);

    // Toestemming ingetrokken: cookies van die categorie opruimen. Google
    // gebruikt ze dan niet meer (Consent Mode), maar ze horen ook weg.
    var CLEAN = { analytics: /^_ga(_|$)/, marketing: /^(_gcl_|_gac_|hubspotutk$|__hstc$|__hssc$|__hssrc$|_fbp$|_fbc$|lastExternalReferrer(Time)?$)/ };
    function dropCookie(name) {
      var host = location.hostname, parts = host.split('.');
      var domains = ['', host, '.' + host];
      if (parts.length > 2) domains.push('.' + parts.slice(-2).join('.'));
      domains.forEach(function (d) {
        document.cookie = name + '=; Max-Age=0; path=/' + (d ? '; domain=' + d : '');
      });
    }
    function cleanCookies() {
      var m = document.cookie.match(/(?:^|;\s*)fs-consent=([^;]+)/);
      if (!m) return;
      var choices;
      try { choices = JSON.parse(decodeURIComponent(m[1])).choices || {}; } catch (err) { return; }
      document.cookie.split(';').forEach(function (c) {
        var name = c.split('=')[0].trim();
        Object.keys(CLEAN).forEach(function (cat) {
          if (choices[cat] === false && CLEAN[cat].test(name)) dropCookie(name);
        });
      });
      // Ook opslag in de browser: Google Ads (_gcl_ls e.d.) en onze herkomstgegevens
      try {
        if (choices.marketing === false) Object.keys(localStorage).forEach(function (k) { if (CLEAN.marketing.test(k)) localStorage.removeItem(k); });
        if (choices.analytics === false) { sessionStorage.removeItem('tflu_utm'); sessionStorage.removeItem('tflu_landing'); }
      } catch (err) {}
      if (choices.analytics === true) rememberVisit();
      loadConsentEmbeds();
    }
    window.dataLayer = window.dataLayer || [];
    var push = window.dataLayer.push;
    window.dataLayer.push = function () {
      var r = push.apply(this, arguments);
      for (var i = 0; i < arguments.length; i++) {
        var a = arguments[i];
        if (a && a.event === 'consent-updated') setTimeout(cleanCookies, 50);
      }
      return r;
    };
    cleanCookies();
    loadConsentEmbeds();

    window.addEventListener('load', function () {
      setTimeout(function () {
        if (document.querySelector('[fs-consent-instance]')) return;
        $$('[data-consent-open]').forEach(function (a) { a.setAttribute('href', '#cookies'); });
      }, 1500);
    });
  }

  /* ------------------------------------------------------------------
   * Beweging (blok F)
   * Eén systeem voor de hele site, afgeleid van het UI-design:
   * - één easing (expo-out) en drie tempo's: snel (kleur, lijnen),
   *   midden (knopvulling, kaarten), traag (beeldzoom, inkomen bij scrollen);
   * - knoppen: schuine vulling van links naar rechts + pijl 4px vooruit;
   * - tekstlinks met pijl: lijn groeit van links + pijl 4px vooruit;
   * - kaarten met beeld: beeld zoomt langzaam in, pijl verschijnt;
   *   kaarten zonder beeld: komen 6px omhoog met een zachte schaduw;
   * - genummerde stappen: het nummer kleurt oranje;
   * - bij scrollen: blokken en kaarten schuiven zacht omhoog in beeld,
   *   kaarten in een rij kort na elkaar; cijfers tellen op.
   * Wat bij het laden al in beeld staat beweegt niet (geen vertraging voor
   * de LCP). Zonder JavaScript of met 'minder beweging' staat alles stil.
   * ------------------------------------------------------------------ */
  var EASE = 'cubic-bezier(.22,1,.36,1)';
  function motionCss() {
    var e = EASE;
    return [
      ':root{--tflu-ease:' + e + ';--tflu-fast:.2s;--tflu-mid:.4s;--tflu-slow:.9s}',
      // Knoppen (links en buttons; formulier-inputs houden de kleurwissel)
      'a.button,button.button,.mega-nav__bar-cta{position:relative;overflow:hidden;isolation:isolate;' +
        'transition:color var(--tflu-fast) ' + e + ',border-color var(--tflu-fast) ease,background-color 0s}',
      'a.button::before,button.button::before,.mega-nav__bar-cta::before{content:"";position:absolute;top:0;bottom:0;left:-25%;width:150%;z-index:-1;' +
        'background:var(--tflu-wipe,var(--_theme---theme--button-secondary));transform:translateX(-101%) skewX(-11.5deg);' +
        'transition:transform .25s ' + e + ';pointer-events:none}',
      'a.button:hover,button.button:hover,a.button:focus-visible,.mega-nav__bar-cta:hover,.mega-nav__bar-cta:focus-visible{transition:color .25s ' + e + ',border-color .25s ease,background-color 0s var(--tflu-mid)}',
      'a.button:hover::before,button.button:hover::before,a.button:focus-visible::before,.mega-nav__bar-cta:hover::before,.mega-nav__bar-cta:focus-visible::before{transform:translateX(0) skewX(-11.5deg);transition-duration:var(--tflu-mid)}',
      '.button.is-light{--tflu-wipe:#fff}',
      // Outline-knop: vulling in de themakleur, tekst in de achtergrondkleur (navy op licht, wit op donker)
      '.button.is-secondary:hover,.button.is-secondary:focus-visible{color:var(--_theme---theme--background)}',
      // Op een donkere vulling (navy) is de tekst en pijl altijd wit, ook in lichte secties (zoals in het UI-design)
      '.button.tflu-on-dark{--tflu-wipe:#fff}.button.tflu-on-dark.tflu-on-dark:hover,.button.tflu-on-dark.tflu-on-dark:focus-visible{color:var(--brand--navy);border-color:#fff}',
      '.button.tflu-wipe-dark.tflu-wipe-dark:hover,.button.tflu-wipe-dark.tflu-wipe-dark:focus-visible{color:#fff}',
      '.button.is-navy{--tflu-wipe:var(--brand--orange)}.button.is-navy:hover,.button.is-navy:focus-visible{border-color:var(--brand--orange);color:#fff}',
      '.mega-nav__bar-cta{--tflu-wipe:var(--brand--orange)}.mega-nav__bar-cta.is--secondary{--tflu-wipe:var(--brand--navy)}',
      'input.button{transition:background-color var(--tflu-fast) ease,border-color var(--tflu-fast) ease,color var(--tflu-fast) ease}',
      // Pijl in knoppen en links: 4px vooruit (terugpijl 4px terug)
      '.button svg:last-child,.mega-nav__bar-cta svg:last-child,.link-more svg:last-child,.mega-nav__panel-more svg:last-child,' +
        '.faq_more svg:last-child,.case-related_link svg:last-child,.locations-empty_link svg:last-child,.event-card_more svg:last-child,.mega-nav__card-cta svg:last-child{transition:transform var(--tflu-fast) ' + e + '}',
      '.button:hover svg:last-child,.button:focus-visible svg:last-child,.mega-nav__bar-cta:hover svg:last-child,.link-more:hover svg:last-child,.link-more:focus-visible svg:last-child,' +
        '.mega-nav__panel-more:hover svg:last-child,.faq_more:hover svg:last-child,.case-related_link:hover svg:last-child,' +
        '.locations-empty_link:hover svg:last-child,.event-card:hover .event-card_more svg:last-child,.mega-nav__card:hover .mega-nav__card-cta svg:last-child{transform:translateX(4px);transition-duration:.25s}',
      '.mega-nav__bar-link.is--back svg{transition:transform var(--tflu-fast) ' + e + '}.mega-nav__bar-link.is--back:hover svg{transform:translateX(-4px)}',
      // Tekstlinks met pijl: lijn groeit van links (niet onder de pijl)
      '.link-more,.faq_more,.case-related_link,.locations-empty_link{position:relative}',
      // Kopieerknop 'Deel dit verhaal': labeltje 'Link gekopieerd'
      '.share_button[data-share="copy"]{position:relative}',
      '.tflu-copied{position:absolute;left:50%;bottom:calc(100% + .625rem);transform:translate(-50%,.25rem);display:inline-flex;align-items:center;gap:.375rem;padding:.375rem .625rem;background:var(--brand--navy,#25245A);color:#fff;font-family:var(--font--body,Outfit),sans-serif;font-size:.8125rem;font-weight:600;line-height:1.2;white-space:nowrap;opacity:0;pointer-events:none;transition:opacity .2s ease,transform .3s ' + e + '}',
      ".tflu-copied::before{content:'';width:.75rem;height:.75rem;flex:0 0 .75rem;background:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 18 18' fill='none' stroke='%23FFD632' stroke-width='3'%3E%3Cpath d='M3.5 9.5l3.5 3.5 7.5-8'/%3E%3C/svg%3E\") center/contain no-repeat}",
      ".tflu-copied::after{content:'';position:absolute;left:50%;top:100%;transform:translateX(-50%);border:.3125rem solid transparent;border-top-color:var(--brand--navy,#25245A)}",
      '.share_button.is-copied .tflu-copied{opacity:1;transform:translate(-50%,0)}',
      // Aanmeldblok in stories: e-mailveld even hoog als de knop ernaast (56px), zoals de velden op Offerte aanvragen
      '.signup_field-row .form_input{height:3.5rem}',
      '.button>.cta_button-icon{flex:none}','.tflu-embed-ph{padding:1.25rem 1.5rem;border:1px solid #E4E8EF;background:#F4FAF9;color:#25245A}','.tflu-embed-ph p{margin:0}.tflu-embed-ph_title{font-weight:600;margin-bottom:.375rem!important}','.tflu-embed-ph_text{font-size:.9375rem;line-height:1.5;color:#4A4970}','.tflu-embed-ph_actions{display:flex;flex-wrap:wrap;align-items:center;gap:.75rem 1.5rem;margin-top:1rem!important}','.tflu-embed-ph_btn{border:1.5px solid #25245A;background:transparent;color:#25245A;font:600 .9375rem/1 Outfit,sans-serif;padding:.75rem 1rem;cursor:pointer;border-radius:0}','.tflu-embed-ph_btn:hover,.tflu-embed-ph_btn:focus-visible{background:#25245A;color:#fff}','.tflu-embed-ph_link{color:#25245A;font-weight:600;text-decoration:underline;text-underline-offset:3px}','.tflu-no-slant .slant-bottom{display:none}','.tflu-no-slant .home-cases_component{padding-bottom:0}',
      '[data-error-for]:not(:empty){display:flex;align-items:center;gap:.5rem}','[data-error-for]:not(:empty)::before{content:"";flex:0 0 1rem;width:1rem;height:1rem;background-color:currentColor;-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 16 16%27 fill=%27none%27 stroke=%27%23000%27 stroke-width=%271.8%27 stroke-linecap=%27round%27%3E%3Ccircle cx=%278%27 cy=%278%27 r=%277%27/%3E%3Cpath d=%27M8 4.5v4.2M8 11v.5%27/%3E%3C/svg%3E") center/contain no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 16 16%27 fill=%27none%27 stroke=%27%23000%27 stroke-width=%271.8%27 stroke-linecap=%27round%27%3E%3Ccircle cx=%278%27 cy=%278%27 r=%277%27/%3E%3Cpath d=%27M8 4.5v4.2M8 11v.5%27/%3E%3C/svg%3E") center/contain no-repeat}','.form_actions:has([data-form-prev]){justify-content:space-between}','.form_actions [data-form-prev]{display:inline-flex;align-items:center;gap:.5rem}','.form_actions [data-form-prev]::before{content:"";flex:0 0 1rem;width:1rem;height:1rem;background-color:currentColor;-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 18 18%27 fill=%27none%27 stroke=%27%23000%27 stroke-width=%272.2%27%3E%3Cpath d=%27M15 9H3M8 4L3 9l5 5%27/%3E%3C/svg%3E") center/contain no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 18 18%27 fill=%27none%27 stroke=%27%23000%27 stroke-width=%272.2%27%3E%3Cpath d=%27M15 9H3M8 4L3 9l5 5%27/%3E%3C/svg%3E") center/contain no-repeat;transition:transform .2s cubic-bezier(.22,1,.36,1)}','.form_actions [data-form-prev]:hover::before{transform:translateX(-4px)}','.signup_field-row .button{flex:none}',
      // Uitgelichte story: 'Lees het verhaal' krijgt dezelfde onderstreping als de andere tekstlinks, alleen onder de tekst
      '.stories-featured_link>div{position:relative}',
      '.stories-featured_link>div::after{content:"";position:absolute;left:0;right:0;bottom:-.125rem;height:2px;background:currentColor;transform:scaleX(0);transform-origin:left;transition:transform var(--tflu-fast) ' + e + ';pointer-events:none}',
      '.stories-featured_card:hover .stories-featured_link>div::after,.stories-featured_card:focus-visible .stories-featured_link>div::after{transform:scaleX(1);transition-duration:.25s}',
      '.link-more::after,.faq_more::after,.case-related_link::after,.locations-empty_link::after{content:"";position:absolute;left:0;right:1.5rem;bottom:-.125rem;height:2px;' +
        'background:currentColor;transform:scaleX(0);transform-origin:left;transition:transform var(--tflu-fast) ' + e + ';pointer-events:none}',
      '.link-more:hover::after,.link-more:focus-visible::after,.faq_more:hover::after,.case-related_link:hover::after,' +
        '.locations-empty_link:hover::after{transform:scaleX(1);transition-duration:.25s}',
      // Contactlinks (telefoon, e-mail): lijn alleen onder de tekst, het icoon staat stil
      '.cta_contact-text{position:relative}.cta_contact-text::after{content:"";position:absolute;left:0;right:0;bottom:-.125rem;height:2px;background:currentColor;' +
        'transform:scaleX(0);transform-origin:left;transition:transform var(--tflu-fast) ' + e + ';pointer-events:none}',
      '.cta_contact-link:hover .cta_contact-text::after,.cta_contact-link:focus-visible .cta_contact-text::after{transform:scaleX(1);transition-duration:.25s}',
      // Terug-links (story, vacature): lijn onder de tekst, pijl 4px terug
      '.link-back .cta_contact-text,.vacancy-aside_link .cta_contact-text,.form_call-link>span{position:relative}',
      '.link-back .cta_contact-text::after,.vacancy-aside_link .cta_contact-text::after,.form_call-link>span::after{content:"";position:absolute;left:0;right:0;bottom:-.25rem;height:2px;background:currentColor;' +
        'transform:scaleX(0);transform-origin:left;transition:transform var(--tflu-fast) ' + e + ';pointer-events:none}',
      '.link-back:hover .cta_contact-text::after,.link-back:focus-visible .cta_contact-text::after,.vacancy-aside_link:hover .cta_contact-text::after,.form_call-link:hover>span::after,.form_call-link:focus-visible>span::after{transform:scaleX(1);transition-duration:.25s}',
      '.link-back svg{transition:transform var(--tflu-fast) ' + e + '}.link-back:hover svg,.link-back:focus-visible svg{transform:translateX(-4px)}',
      // Deelknoppen: zelfde als de social-knoppen in de footer
      '.share_button{transition:background-color .3s ease,border-color .3s ease,color .3s ease}.share_button:hover,.share_button:focus-visible{background-color:var(--brand--orange);border-color:var(--brand--orange);color:#fff}',
      // Vacaturerij: beeldloze rij, pijlknop keert om (zoals in het UI-design)
      '.vacancy-row_go{transition:background-color .3s ease,color .3s ease,border-color .3s ease}.vacancy-row:hover .vacancy-row_go,.vacancy-row:focus-visible .vacancy-row_go{background-color:#fff;color:var(--brand--navy);border-color:#fff}',
      // Vacaturerij: in lijn met de rest van de site (links met een gele onderstreping die van links intekent):
      // de scheidingslijn onder de rij tekent geel in over de volle breedte van de lijn, titel wordt geel, rondje vult wit
      '.vacancy-row{position:relative}',
      '.vacancy-row::after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:2px;background-color:var(--brand--yellow,#FFD632);transform:scaleX(0);transform-origin:left center;transition:transform .5s ' + e + ';pointer-events:none}',
      '.vacancy-row_title{transition:color .3s ease}',
      '@media (hover:hover){.vacancy-row:hover::after{transform:scaleX(1)}.vacancy-row:hover .vacancy-row_title{color:var(--brand--yellow,#FFD632)}}',
      '.vacancy-row:focus-visible::after{transform:scaleX(1)}.vacancy-row:focus-visible .vacancy-row_title{color:var(--brand--yellow,#FFD632)}',
      // Losse tekstlinks (in tekst, formulieren, e-mail): oranje bij hover, zoals overal in het UI-design
      '.form_consent-link,.form_text-button,.vacancy-contact_email,main p a:not([class]),main li a:not([class]){transition:color var(--tflu-fast) ease}',
      '.form_consent-link:hover,.form_text-button:hover,.vacancy-contact_email:hover,main p a:not([class]):hover,main li a:not([class]):hover{color:var(--brand--orange)}',
      '.werken-vacatures_note a:hover,.werken-vacatures_note a:focus-visible{color:var(--brand--yellow)}',
      // Footer: klikbare tekst wordt geel bij hover (menu, contact, juridisch, credit)
      // Credit 'Website door' + NorthFifty-logo: rustige woordafstand (logo zelf: beeldmerk-woordmerk 0,39 x kaphoogte)
      '.footer_credit{column-gap:.5em}',
      // 'Ook voor'-chips op eventtype-pagina's: lijst mag niet breder worden dan de kolom, anders scrolt hij niet op touch
      '.type-other_list-wrap{flex:1 1 0%;min-width:0;max-width:100%}',
      '.type-other_list-wrap>.w-dyn-list{min-width:0;max-width:100%}',
      '.type-other_wrap .filter_list{max-width:none;padding-right:20px;overflow-x:auto;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain;scrollbar-width:none;touch-action:pan-x pan-y}',
      '.type-other_wrap .filter_list .w-dyn-item{flex:0 0 auto}',
      '.footer_link:hover,.footer_link:focus-visible,.footer_legal-link:hover,.footer_legal-link:focus-visible,.footer_credit:hover,.footer_credit:focus-visible{color:var(--brand--yellow)}',
      // Megamenu: lijn alleen onder de tekst van 'Alle …' en de kaart-CTA (de pijl beweegt apart)
      '.mega-nav__panel-more>span:first-child,.mega-nav__card-cta>span:first-child,.event-card_more>span:first-child{position:relative}',
      '.mega-nav__panel-more>span:first-child::after,.mega-nav__card-cta>span:first-child::after,.event-card_more>span:first-child::after{content:"";position:absolute;left:0;right:0;bottom:-.125rem;height:2px;background:currentColor;' +
        'transform:scaleX(0);transform-origin:left;transition:transform .3s ' + e + ';pointer-events:none}',
      '.mega-nav__panel-more:hover>span:first-child::after,.mega-nav__panel-more:focus-visible>span:first-child::after,' +
        '.mega-nav__card:hover .mega-nav__card-cta>span:first-child::after,.mega-nav__card:focus-visible .mega-nav__card-cta>span:first-child::after,' +
        '.event-card:hover .event-card_more>span:first-child::after,.event-card:focus-visible .event-card_more>span:first-child::after{transform:scaleX(1)}',
      // Megamenu-items: alleen de titel kleurt oranje (de omschrijving niet)
      '.mega-nav__panel-link-text{transition:color var(--tflu-fast) ease}.mega-nav__panel-link:hover .mega-nav__panel-link-text,.mega-nav__panel-link:focus-visible .mega-nav__panel-link-text{color:var(--brand--orange)}',
      // Megamenu-kaarten: titel schaalt mee met de kaartbreedte (blijft binnen de kaart)
      '.mega-nav__card{container-type:inline-size}.mega-nav__card .mega-nav__card-title{font-size:min(3.375rem,12.8cqi)}' +
        '.mega-nav__card .mega-nav__card-title.is--long{font-size:min(2.625rem,10.9cqi)}.mega-nav__card .mega-nav__card-title-accent{font-size:inherit}',
      // Menubalk (desktop): oranje lijn vlak onder het woord, groeit soepel van links; zelfde afstand voor elk item
      '@media (min-width:1200px){.mega-nav__bar-link:not(.is--back){border-bottom-color:transparent!important}' +
        '.mega-nav__bar-link-label{position:relative}' +
        '.mega-nav__bar-link:not(.is--back) .mega-nav__bar-link-label::after{content:"";position:absolute;left:0;right:0;bottom:-.375rem;height:3px;background:var(--brand--orange);' +
        'transform:scaleX(0);transform-origin:left;transition:transform .35s ' + e + ';pointer-events:none}' +
        '.mega-nav__bar-link:hover .mega-nav__bar-link-label::after,.mega-nav__bar-link:focus-visible .mega-nav__bar-link-label::after,' +
        '.mega-nav__bar-link[data-active="true"] .mega-nav__bar-link-label::after,.mega-nav__bar-link.w--current .mega-nav__bar-link-label::after{transform:scaleX(1)}}',
      // Kleurlinks (menu, footer, breadcrumb, contact): alleen kleur, altijd even snel
      '.mega-nav__bar-link,.mega-nav__panel-link,.mega-nav__lang-option,.footer_link,.footer_legal-link,.footer_credit,.breadcrumb_link,.contact_phone,.contact_mail,.contact_link,.faq_question,' +
        '.filter_chip,.chip{transition:color var(--tflu-fast) ease,border-color var(--tflu-fast) ease,background-color var(--tflu-fast) ease}',
      // Chips (filters, 'Ook voor'): bij hover navy vlak met witte tekst
      '.filter_chip:not(.is-active):hover,.filter_chip:not(.is-active):focus-visible{background-color:var(--brand--navy);border-color:var(--brand--navy);color:#fff}',
      '.footer_social{transition:background-color .3s ease,border-color .3s ease,color .3s ease}.footer_social:hover,.footer_social:focus-visible{background-color:var(--brand--orange);border-color:var(--brand--orange)}',
      '.slider-button{transition:background-color .3s ease,color .3s ease,border-color .3s ease,opacity .3s ease,transform .3s ' + e + '}.slider-button:hover{transform:scale(1.06)}',
      // Kaarten met beeld: trage zoom, pijl schuift in
      '.case-card_image,.story-card_image,.location-card_image,.event-tile_image,.event-card_image{transition:transform var(--tflu-slow) ' + e + '}',
      '.case-card:hover .case-card_image,.case-card:focus-visible .case-card_image,.story-card:hover .story-card_image,.story-card:focus-visible .story-card_image,' +
        '.stories-featured_card:hover .story-card_image,.location-card:hover .location-card_image,.location-card:focus-visible .location-card_image,' +
        '.event-tile:hover .event-tile_image,.event-tile:focus-visible .event-tile_image,.event-card:hover .event-card_image,.event-card:focus-visible .event-card_image{transform:scale(1.06)}',
      '.location-card .case-card_arrow{transition:opacity .35s ease,transform .5s ' + e + '}',
      '.location-card:hover .case-card_arrow,.location-card:focus-visible .case-card_arrow{opacity:1;transform:none}',
      // Casekaarten: pijl rechts van de titel, in de titelkleur, samen met de beeldzoom
      '.tflu-glue{white-space:nowrap}.tflu-glue>.case-card_arrow{margin-left:.35em}',
      // Locatiedetail: ruimtetabel zoals het UI-design (aantal in Anton, lijn onder de kop, lijn onder de laatste rij)
      '.section_location-rooms .location-rooms_list li{align-items:baseline;gap:0;padding:clamp(.875rem,calc(.782rem + .381vw),1.125rem) 0;white-space:nowrap;border-top:1px solid rgba(37,36,90,.2);' +
        "font-family:Anton,Impact,sans-serif;font-size:clamp(1.5rem,calc(1.407rem + .381vw),1.75rem);line-height:1.2;color:var(--brand--navy,#25245A)}",
      '.section_location-rooms .location-rooms_list li:first-child{border-top:1px solid rgba(37,36,90,.2)}',
      '.section_location-rooms .location-rooms_list li:last-child{border-bottom:1px solid rgba(37,36,90,.2)}',
      ".section_location-rooms .location-rooms_list li strong{white-space:normal;font-family:Outfit,sans-serif;font-size:clamp(1.0625rem,calc(1.016rem + .1905vw),1.1875rem);font-weight:600;line-height:1.3}",
      ".section_location-rooms .location-rooms_list li::after{margin-left:.4rem;font-family:Outfit,sans-serif;font-size:.9375rem;font-weight:500;color:#4A4970}",
      // Kruimelpad: 36px tot de kop op desktop (24px gap + 12px), vloeiend naar de mobiele afstand (gap 14px, kruimelpad 44px hoog)
      '.breadcrumb_component{margin-bottom:clamp(0rem,calc(1.143vw - .2786rem),.75rem)}',
      // Label met wieber: geen standaard alinea-marge, anders staat de wieber niet op één lijn met de tekst
      '.text-style-label>p{margin:0}',
      // Onze aanpak 'Onze belofte': alleen een oranje vink (22px), geen rondje of vlak (UI-design)
      '.aanpak-promise_item{gap:clamp(.75rem,calc(.704rem + .1905vw),.875rem);padding-top:clamp(.8125rem,calc(.743rem + .2857vw),1rem);padding-bottom:clamp(.8125rem,calc(.743rem + .2857vw),1rem);' +
        'font-size:clamp(1.0625rem,calc(1.039rem + .0952vw),1.125rem);font-weight:500;line-height:1.4}',
      '.aanpak-promise_item::before{flex:0 0 1.375rem;width:1.375rem;height:1.375rem;margin-top:.0625rem;border-radius:0;background-color:transparent;background-size:100% 100%;background-repeat:no-repeat;background-position:50% 50%;' +
        "background-image:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 18 18' fill='none' stroke='%23F2560A' stroke-width='2.6'%3E%3Cpath d='M3.5 9.5l3.5 3.5 7.5-8'/%3E%3C/svg%3E\")}",
      // Locatiedetail 'Geschikt voor': navy vierkantje met witte vink (UI-design), geen oranje rondje
      '.location-suits_list{gap:clamp(.75rem,calc(.704rem + .1905vw),.875rem)}',
      '.location-suits_list li{gap:.75rem;font-size:clamp(1.0625rem,calc(1.039rem + .0952vw),1.125rem)}',
      '.location-suits_list li::before{flex:0 0 2rem;width:2rem;height:2rem;min-width:2rem;box-sizing:border-box;aspect-ratio:1;border-radius:0;background-color:var(--brand--navy,#25245A);background-size:1.125rem auto;background-repeat:no-repeat;background-position:50% 50%;' +
        "background-image:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 18 18' fill='none' stroke='%23fff' stroke-width='2.6'%3E%3Cpath d='M3.5 9.5l3.5 3.5 7.5-8'/%3E%3C/svg%3E\")}",
      '.case-card_title .tflu-title-arrow{display:inline-block;vertical-align:middle;width:.8em;height:.8em;margin-left:.4em;margin-top:-.12em;color:inherit;background:none;' +
        'opacity:0;transform:translateX(-.5em);transition:opacity .35s ease,transform .5s ' + e + '}',
      '.case-card_title .tflu-title-arrow svg{display:block;width:100%;height:100%}',
      '.case-card:hover .tflu-title-arrow,.case-card:focus-visible .tflu-title-arrow{opacity:1;transform:none}',
      // Eventtegels: pijl komt rechts van de titel tevoorschijn en schuift iets op (samen met de beeldzoom)
      '.event-tile_title .event-tile_go{position:static;display:inline-flex;align-items:center;vertical-align:middle;width:1.375rem;height:1.375rem;margin-left:.75rem;padding:0;background:none!important;border:0;border-radius:0;box-shadow:none;color:inherit;' +
        'opacity:0;transform:translateX(-.75rem);transition:opacity .35s ease,transform .5s ' + e + '}',
      '.event-tile_title .event-tile_go svg{width:100%;height:100%;display:block}',
      '.event-tile:hover .event-tile_go,.event-tile:focus-visible .event-tile_go{opacity:1;transform:none}',
      // Kaarten zonder beeld: 6px omhoog met schaduw
      '.notfound-links_card{transition:transform .5s ' + e + ',box-shadow .5s ease}',
      // Inkomen bij scrollen (alleen als het script draait)
      // Inkomen bij scrollen: korte afstand en rustig tempo; op telefoon en tablet nog iets korter en sneller
      ':root{--tflu-rv-y:1.5rem;--tflu-rv-o:.7s;--tflu-rv-t:var(--tflu-slow)}' +
        '@media (max-width:991px){:root{--tflu-rv-y:1.125rem;--tflu-rv-o:.6s;--tflu-rv-t:.75s}}' +
        '@media (max-width:767px){:root{--tflu-rv-y:.875rem;--tflu-rv-o:.5s;--tflu-rv-t:.6s}}',
      '.tflu-js [data-reveal="wait"]{opacity:0;transform:translate3d(0,var(--tflu-rv-y),0)}',
      '.tflu-js [data-reveal="in"]{opacity:1;transform:none;transition:opacity var(--tflu-rv-o) ease var(--tflu-delay,0s),transform var(--tflu-rv-t) ' + e + ' var(--tflu-delay,0s)}',
      // Parallax op grote beelden (alleen desktop met muis, zie initParallax)
      '.tflu-parallax{will-change:transform;transform:translate3d(0,var(--tflu-py,0px),0) scale(var(--tflu-ps,1.12))}',
      '@media (prefers-reduced-motion:reduce){.tflu-js [data-reveal]{opacity:1!important;transform:none!important;transition:none!important}' +
        'a.button::before,button.button::before,.mega-nav__bar-cta::before{display:none}' +
        '[class*="_image"]{transition:none!important;transform:none!important}}'
    ].join('');
  }

  // Blokken die bij scrollen inkomen: de kinderen van elk *_component
  // (Client-First), behalve in de eerste sectie (hero), het menu en de footer.
  // Een rij gelijke kaarten komt kaart voor kaart in.
  function revealTargets() {
    var main = document.querySelector('.main-wrapper') || document.querySelector('main');
    if (!main) return [];
    var sections = [].slice.call(main.children).filter(function (s) { return s.offsetHeight > 0; });
    var groups = [];
    sections.slice(1).forEach(function (sec) {
      if (sec.matches('[class*="consent"],[data-no-reveal]')) return;
      var comps = $$('[class$="_component"],[class*="_component "]', sec).filter(function (c) {
        return !c.parentElement.closest('[class$="_component"],[class*="_component "]') || c.parentElement.closest('section,[class^="section_"]') !== sec;
      });
      if (!comps.length) comps = [sec];
      comps.forEach(function (comp) {
        [].slice.call(comp.children).forEach(function (child) {
          if (!child.offsetHeight || child.matches('script,style,[aria-hidden="true"]')) return;
          var list = child.matches('.w-dyn-items,[role="list"],[class$="_list"],[class$="_grid"]') ? child : child.querySelector('.w-dyn-items,[role="list"],[class$="_list"],[class$="_grid"]');
          var items = list ? [].slice.call(list.children).filter(function (x) { return x.offsetHeight > 0; }) : [];
          var sliding = list && (/slide|slider|track|marquee|logos/.test(list.className) || getComputedStyle(list).overflowX !== 'visible');
          if (items.length >= 3 && !sliding && !list.closest('[data-slider],.splide,.swiper')) {
            if (list !== child) {
              var before = [].slice.call(child.children).filter(function (x) { return x !== list && !x.contains(list) && x.offsetHeight; });
              before.forEach(function (b) { groups.push([b]); });
            }
            groups.push(items.slice(0, 24));
          } else {
            groups.push([child]);
          }
        });
      });
    });
    return groups;
  }

  function countUp(el) {
    // Telt het getal in de eerste tekstnode (een los +/% in een span blijft staan).
    var node = null;
    for (var n = el.firstChild; n; n = n.nextSibling) { if (n.nodeType === 3 && /\d/.test(n.nodeValue)) { node = n; break; } }
    if (!node || el._counted) return;
    var raw = node.nodeValue;
    var m = raw.trim().match(/^([^\d]*)(\d{1,3}(?:[.\s]\d{3})+|\d+)(?:,(\d+))?(.*)$/);
    if (!m) return;
    var intPart = m[2].replace(/[.\s]/g, ''), dec = m[3] || '';
    var target = parseFloat(intPart + (dec ? '.' + dec : ''));
    if (!(target >= 10) || /^0/.test(m[2]) || (target >= 1900 && target <= 2100 && !dec)) return;
    el._counted = true;
    var sep = /\./.test(m[2]) ? '.' : '';
    var fmt = function (v) {
      var s = dec ? v.toFixed(dec.length).replace('.', ',') : String(Math.round(v));
      if (sep) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
      return m[1] + s + m[4];
    };
    if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', el.textContent.trim());
    var t0 = null, dur = 1400;
    node.nodeValue = fmt(0);
    function step(t) {
      if (t0 === null) t0 = t;
      var p = Math.min(1, (t - t0) / dur), k = 1 - Math.pow(1 - p, 4);
      node.nodeValue = fmt(target * k);
      if (p < 1) requestAnimationFrame(step); else node.nodeValue = raw;
    }
    requestAnimationFrame(step);
  }

  function initMotion() {
    // Pijl van de eventtegels naast de titel zetten (staat in Webflow los en verborgen)
    $$('.event-tile').forEach(function (t) {
      var go = t.querySelector('.event-tile_go'), title = t.querySelector('.event-tile_title');
      if (go && title && !title.contains(go)) { go.setAttribute('aria-hidden', 'true'); title.appendChild(go); }
    });
    // Casekaarten zonder eigen pijl: pijl naast de titel
    $$('.case-card').forEach(function (c) {
      var t = c.querySelector('.case-card_title');
      if (!t || c.querySelector('.case-card_arrow,.tflu-title-arrow')) return;
      var sp = document.createElement('span');
      sp.className = 'tflu-title-arrow';
      sp.setAttribute('aria-hidden', 'true');
      sp.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
      t.appendChild(sp);
    });
    // Pijl naast een titel zit vast aan het laatste woord (zoals in het UI-design):
    // bij een lange titel gaat het laatste woord mee naar de volgende regel, de pijl staat nooit alleen.
    function glue(title, arrow) {
      if (!title || !arrow || arrow.parentElement && arrow.parentElement.classList.contains('tflu-glue')) return;
      var walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT, null), n, last = null;
      while ((n = walker.nextNode())) { if (n.textContent.trim() && !arrow.contains(n)) last = n; }
      var span = document.createElement('span');
      span.className = 'tflu-glue';
      if (last) {
        var txt = last.textContent.replace(/\s+$/, ''), cut = txt.search(/\S+$/);
        last.textContent = txt.slice(0, cut);
        span.appendChild(document.createTextNode(txt.slice(cut)));
        last.parentNode.insertBefore(span, last.nextSibling);
      } else {
        title.appendChild(span);
      }
      span.appendChild(arrow);
    }
    $$('.location-card').forEach(function (c) { glue(c.querySelector('.location-card_title'), c.querySelector('.case-card_arrow')); });
    $$('.case-card').forEach(function (c) { glue(c.querySelector('.case-card_title'), c.querySelector('.tflu-title-arrow')); });
    $$('.event-tile').forEach(function (c) { glue(c.querySelector('.event-tile_title'), c.querySelector('.event-tile_go')); });
    // Hover-contrast van knoppen: op een donkere sectie vult de knop wit (tekst en pijl navy),
    // op een lichte sectie navy (tekst en pijl wit). Zo is de knop altijd zichtbaar, ook bij hover.
    function lum(str) {
      var m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/.exec(str || '');
      if (!m || (m[4] !== undefined && +m[4] === 0)) return null;
      return 0.2126 * m[1] + 0.7152 * m[2] + 0.0722 * m[3];
    }
    function bgUnder(el) {
      for (var e = el.parentElement; e; e = e.parentElement) {
        var l = lum(getComputedStyle(e).backgroundColor);
        if (l !== null) return l;
      }
      return 255;
    }
    $$('a.button,button.button').forEach(function (b) {
      if (b.matches('.is-light,.is-navy')) return;
      if (bgUnder(b) < 110) b.classList.add('tflu-on-dark');
      else b.classList.add('tflu-wipe-dark');
    });
    // Tekst van links met icoon in een span, zodat de hoverlijn alleen onder de tekst loopt
    $$('.cta_contact-link,.link-back,.vacancy-aside_link').forEach(function (a) {
      if (a.querySelector('.cta_contact-text')) return;
      [].slice.call(a.childNodes).forEach(function (n) {
        if (n.nodeType === 3 && n.textContent.trim()) {
          var sp = document.createElement('span');
          sp.className = 'cta_contact-text';
          sp.textContent = n.textContent.trim();
          a.replaceChild(sp, n);
        }
      });
    });
    var css = document.createElement('style');
    css.id = 'tflu-motion';
    css.textContent = motionCss();
    document.head.appendChild(css);
    if (reduceMotion || !('IntersectionObserver' in window)) return;

    // Niet storend bij herhaalbezoek: een pagina die je deze sessie al zag (of via
    // terug/vooruit opent) komt meteen in beeld, zonder inkomen en zonder optellen.
    var seenKey = 'tflu_seen:' + location.pathname;
    var navType = '';
    try { var ne = performance.getEntriesByType('navigation')[0]; navType = ne ? ne.type : ''; } catch (e) {}
    var seen = false;
    try { seen = sessionStorage.getItem(seenKey) === '1'; sessionStorage.setItem(seenKey, '1'); } catch (e) {}
    if (seen || navType === 'back_forward') return;

    var vh = window.innerHeight;
    var small = window.matchMedia('(max-width: 767px)').matches;
    var step = small ? 0.05 : 0.07, maxStep = small ? 3 : 5;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        en.target.setAttribute('data-reveal', 'in');
        var c = en.target.querySelectorAll('[data-count]');
        for (var i = 0; i < c.length; i++) countUp(c[i]);
        if (en.target.hasAttribute('data-count')) countUp(en.target);
        setTimeout(function () { en.target.removeAttribute('data-reveal'); en.target.style.removeProperty('--tflu-delay'); }, 1600);
      });
    }, { rootMargin: small ? '0px 0px -4% 0px' : '0px 0px -8% 0px', threshold: small ? 0.06 : 0.12 });

    revealTargets().forEach(function (group) {
      var shown = 0;
      group.forEach(function (el) {
        if (el.hasAttribute('data-reveal')) return;
        if (el.getBoundingClientRect().top < vh * 0.92) return; // staat al in beeld
        el.setAttribute('data-reveal', 'wait');
        if (group.length > 1) el.style.setProperty('--tflu-delay', (Math.min(shown, maxStep) * step).toFixed(2) + 's');
        shown++;
        io.observe(el);
      });
    });

    // Cijfers die optellen: grote getallen in *_number / *score-value
    $$('[class*="_number"],[class*="score-value"],[data-count]').forEach(function (el) {
      if (el.closest('[aria-hidden="true"]')) return;
      if ([].some.call(el.children, function (c) { return !/(suffix|prefix|unit)/.test(c.className); })) return;
      if (!/^[^\d]*\d[\d.,\s]*[^\d]*$/.test(el.textContent.trim())) return;
      el.setAttribute('data-count', '');
      var host = el.closest('[data-reveal="wait"]');
      if (!host) {
        if (el.getBoundingClientRect().top < vh) return;
        var o = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { o.disconnect(); countUp(el); } }, { threshold: 0.6 });
        o.observe(el);
      }
    });
  }

  /* ------------------------------------------------------------------
   * Delen (story's)   a[data-share="linkedin"] / a[data-share="copy"]
   * Gebruikt de canonical-URL (www), zodat delen vanaf staging ook goed gaat.
   * ------------------------------------------------------------------ */
  function initShare() {
    var btns = $$('[data-share]');
    if (!btns.length) return;
    var c = document.querySelector('link[rel="canonical"]');
    var url = (c && c.href) || location.href.split('#')[0].split('?')[0];
    btns.forEach(function (a) {
      var type = a.getAttribute('data-share');
      if (type === 'linkedin') {
        a.href = 'https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(url);
        a.target = '_blank';
        a.rel = 'noopener';
      } else if (type === 'copy') {
        a.href = url;
        a.setAttribute('role', 'button');
        var label = a.getAttribute('aria-label') || '';
        // Zichtbare bevestiging in de huisstijl: navy labeltje met gele vink boven de knop
        var tip = document.createElement('span');
        tip.className = 'tflu-copied';
        tip.setAttribute('aria-hidden', 'true');
        tip.textContent = tr('Link gekopieerd', 'Link copied');
        a.appendChild(tip);
        var touch = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
        a.addEventListener('click', function (e) {
          e.preventDefault();
          // Telefoon/tablet: het deelmenu van het toestel (WhatsApp, Berichten, Mail…)
          if (touch && navigator.share) {
            var t = document.querySelector('h1');
            navigator.share({ title: (t && t.textContent.trim()) || document.title, url: url }).catch(function () {});
            return;
          }
          var done = function () {
            a.setAttribute('aria-label', tr('Link gekopieerd', 'Link copied'));
            a.classList.add('is-copied');
            clearTimeout(a._copyT);
            a._copyT = setTimeout(function () { a.setAttribute('aria-label', label); a.classList.remove('is-copied'); }, 2000);
          };
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, function () {});
          else {
            var t = document.createElement('textarea');
            t.value = url; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
            document.body.appendChild(t); t.select();
            try { document.execCommand('copy'); done(); } catch (err) {}
            t.remove();
          }
        });
      }
    });
  }

  /* ------------------------------------------------------------------
   * Eventpagina (CMS 'Events')
   * - a[data-event-ics]: download een .ics. Data uit data-ics-title/-start/-end/-location.
   *   Zonder einddatum: hele dag op de startdatum (Amsterdamse tijd). Met einddatum: van start tot eind.
   * - a[data-event-share]: telefoon/tablet het deelmenu, anders de link kopiëren ('Link gekopieerd').
   * - [data-hide-empty]: menugang zonder gerecht verbergen; menukaart zonder titel verbergen;
   *   links zonder adres verbergen.
   * ------------------------------------------------------------------ */
  function canonicalUrl() {
    var c = document.querySelector('link[rel="canonical"]');
    return (c && c.href) || location.href.split('#')[0].split('?')[0];
  }
  function parseEventDate(v) {
    if (!v) return null;
    // Webflow zet een datumveld in een attribuut als 'november 27, 2026' (zonder tijd): dan 12:00 UTC,
    // zodat de dag in elke tijdzone klopt.
    var m = /^([a-z]+)\s+(\d{1,2}),\s*(\d{4})$/i.exec(String(v).trim());
    var months = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
    if (m && months.indexOf(m[1].toLowerCase()) > -1) return new Date(Date.UTC(+m[3], months.indexOf(m[1].toLowerCase()), +m[2], 12));
    var d = new Date(v);
    return isNaN(d.getTime()) ? null : d;
  }
  function amsDay(d) {
    // Kalenderdag in Amsterdam als YYYYMMDD
    try {
      var p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
      return p.replace(/-/g, '');
    } catch (e) {
      return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
    }
  }
  function icsUtc(d) {
    return d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + 'T' +
      pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + '00Z';
  }
  function icsText(s) { return String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1'); }
  function isoDay(d) { return d.slice(0, 4) + '-' + d.slice(4, 6) + '-' + d.slice(6, 8); }
  function eventCal(a) {
    var start = parseEventDate(a.getAttribute('data-ics-start'));
    if (!start) return null;
    var end = parseEventDate(a.getAttribute('data-ics-end'));
    var c = { title: a.getAttribute('data-ics-title') || document.title, loc: a.getAttribute('data-ics-location') || '', url: canonicalUrl() };
    if (end && end > start) { c.allDay = false; c.start = start; c.end = end; }
    else {
      c.allDay = true;
      c.day = amsDay(start);
      var n = new Date(Date.UTC(+c.day.slice(0, 4), +c.day.slice(4, 6) - 1, +c.day.slice(6, 8) + 1));
      c.next = n.getUTCFullYear() + pad(n.getUTCMonth() + 1) + pad(n.getUTCDate());
    }
    return c;
  }
  function calIcs(c) {
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//The Food Line-up//Events//NL', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      'BEGIN:VEVENT', 'UID:' + (location.pathname.replace(/[^a-z0-9]+/gi, '-') || 'event') + '@thefoodlineup.nl',
      'DTSTAMP:' + icsUtc(new Date())];
    if (c.allDay) lines.push('DTSTART;VALUE=DATE:' + c.day, 'DTEND;VALUE=DATE:' + c.next);
    else lines.push('DTSTART:' + icsUtc(c.start), 'DTEND:' + icsUtc(c.end));
    lines.push('SUMMARY:' + icsText(c.title));
    if (c.loc) lines.push('LOCATION:' + icsText(c.loc));
    lines.push('DESCRIPTION:' + icsText(c.url), 'URL:' + c.url, 'END:VEVENT', 'END:VCALENDAR');
    return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(lines.join('\r\n'));
  }
  function calGoogle(c) {
    var dates = c.allDay ? c.day + '/' + c.next : icsUtc(c.start) + '/' + icsUtc(c.end);
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(c.title) +
      '&dates=' + dates + '&location=' + encodeURIComponent(c.loc) + '&details=' + encodeURIComponent(c.url) + '&ctz=Europe/Amsterdam';
  }
  function calOutlook(c) {
    var s = c.allDay ? isoDay(c.day) : c.start.toISOString();
    var e = c.allDay ? isoDay(c.next) : c.end.toISOString();
    return 'https://outlook.office.com/calendar/0/deeplink/compose?path=%2Fcalendar%2Faction%2Fcompose&rru=addevent&subject=' +
      encodeURIComponent(c.title) + '&startdt=' + encodeURIComponent(s) + '&enddt=' + encodeURIComponent(e) +
      (c.allDay ? '&allday=true' : '') + '&location=' + encodeURIComponent(c.loc) + '&body=' + encodeURIComponent(c.url);
  }
  var calCss = false;
  function calStyles() {
    if (calCss) return; calCss = true;
    var s = document.createElement('style');
    s.textContent = '.tflu-cal{flex-basis:100%;display:none;flex-direction:column;max-width:22rem;margin-top:.25rem;border:1px solid #b9bcd3;background:#fff}' +
      '.tflu-cal.is-open{display:flex}' +
      '.tflu-cal a{display:flex;align-items:center;justify-content:space-between;gap:1rem;min-height:3rem;padding:0 1rem;color:#25245A;font-weight:600;text-decoration:none;border-top:1px solid #e3e5ef}' +
      '.tflu-cal a:first-child{border-top:0}' +
      '.tflu-cal a::after{content:"\\2192";transition:transform .2s cubic-bezier(.22,1,.36,1)}' +
      '@media (hover:hover) and (pointer:fine){.tflu-cal a:hover{background:#eef6f5}.tflu-cal a:hover::after{transform:translateX(4px)}}' +
      '.tflu-cal a:focus-visible{outline:2px solid #F2560A;outline-offset:-2px}';
    document.head.appendChild(s);
  }
  function calPush(title, type) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: 'tflu_event_calendar', event_name: title, calendar_type: type });
  }
  function initEvent() {
    var touch = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    $$('[data-event-ics]').forEach(function (a) {
      var c = eventCal(a);
      if (!c) { a.style.display = 'none'; return; }
      a.setAttribute('role', 'button');
      var file = (location.pathname.split('/').filter(Boolean).pop() || 'event') + '.ics';
      // Telefoon/tablet: direct het .ics (iOS en Android tonen dan 'Voeg toe aan agenda').
      // Desktop: keuze tussen Google Agenda, Outlook (Microsoft 365) en Apple/overige (.ics).
      var menu = null;
      if (!touch) {
        calStyles();
        menu = document.createElement('div');
        menu.className = 'tflu-cal';
        menu.id = 'tflu-cal-' + Math.random().toString(36).slice(2, 7);
        menu.innerHTML = '<a target="_blank" rel="noopener" data-cal="google">Google Agenda</a>' +
          '<a target="_blank" rel="noopener" data-cal="outlook">Outlook (Microsoft 365)</a>' +
          '<a data-cal="ics">Apple Agenda of andere (.ics)</a>';
        var links = menu.querySelectorAll('a');
        links[0].href = calGoogle(c);
        links[1].href = calOutlook(c);
        links[2].href = calIcs(c);
        links[2].setAttribute('download', file);
        Array.prototype.forEach.call(links, function (l) {
          l.addEventListener('click', function () {
            calPush(c.title, l.getAttribute('data-cal'));
            menu.classList.remove('is-open'); a.setAttribute('aria-expanded', 'false');
          });
        });
        var host = a.parentNode;
        host.style.flexWrap = 'wrap';
        host.appendChild(menu);
        a.setAttribute('aria-haspopup', 'true');
        a.setAttribute('aria-expanded', 'false');
        a.setAttribute('aria-controls', menu.id);
        document.addEventListener('click', function (e) {
          if (!menu.classList.contains('is-open') || a.contains(e.target) || menu.contains(e.target)) return;
          menu.classList.remove('is-open'); a.setAttribute('aria-expanded', 'false');
        });
        document.addEventListener('keydown', function (e) {
          if (e.key === 'Escape' && menu.classList.contains('is-open')) { menu.classList.remove('is-open'); a.setAttribute('aria-expanded', 'false'); a.focus(); }
        });
      }
      a.addEventListener('click', function (e) {
        e.preventDefault();
        if (menu) {
          var open = !menu.classList.contains('is-open');
          menu.classList.toggle('is-open', open);
          a.setAttribute('aria-expanded', open ? 'true' : 'false');
          if (open) menu.querySelector('a').focus({ preventScroll: true });
          return;
        }
        var link = document.createElement('a');
        link.href = calIcs(c);
        link.download = file;
        document.body.appendChild(link);
        link.click();
        link.remove();
        calPush(c.title, 'ics');
      });
    });

    $$('[data-event-share]').forEach(function (a) {
      var url = canonicalUrl();
      a.href = url;
      a.setAttribute('role', 'button');
      var span = a.querySelector('span') || a;
      var label = span.textContent;
      var touch = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var t = document.querySelector('h1');
        var title = (t && t.textContent.trim()) || document.title;
        if (touch && navigator.share) {
          navigator.share({ title: title, text: tr('Schuif je ook aan? Meld je hier aan:', 'Join us? Sign up here:'), url: url }).catch(function () {});
          return;
        }
        var done = function () {
          span.textContent = tr('Link gekopieerd', 'Link copied');
          clearTimeout(a._copyT);
          a._copyT = setTimeout(function () { span.textContent = label; }, 2000);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, function () {});
        else {
          var ta = document.createElement('textarea');
          ta.value = url; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
          document.body.appendChild(ta); ta.select();
          try { document.execCommand('copy'); done(); } catch (err) {}
          ta.remove();
        }
      });
    });

    function empty(el) { return !el || !el.textContent.trim() || el.classList.contains('w-dyn-bind-empty'); }
    $$('[data-hide-empty]').forEach(function (el) {
      if (empty(el.querySelector('.event-menu_dish'))) el.style.display = 'none';
    });
    $$('[data-event-menu]').forEach(function (el) {
      if (empty(el.querySelector('.event-menu_title'))) el.style.display = 'none';
      $$('.event-menu_item', el).forEach(function (it) {
        if (empty(it.querySelector('.event-menu_dish'))) it.style.display = 'none';
      });
      $$('a.contact_link', el).forEach(function (l) {
        var h = l.getAttribute('href');
        if (!h || h === '#') l.style.display = 'none';
      });
    });
  }

  /* ------------------------------------------------------------------
   * Story-meta   .story-hero_meta
   * - Geen datum ingevuld: het puntje tussen datum en leestijd verdwijnt.
   * - Geen leestijd ingevuld: schatting op basis van de artikeltekst
   *   (200 woorden per minuut, minimaal 1 minuut).
   * ------------------------------------------------------------------ */
  var WPM = 200;
  function readingMinutes(el) {
    var words = (el.textContent || '').trim().split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.round(words / WPM));
  }
  function initStoryMeta() {
    $$('.story-hero_meta').forEach(function (meta) {
      var date = meta.querySelector(':scope > .story-hero_meta-text');
      var dot = meta.querySelector('.story-hero_meta-dot');
      if (dot && date && !date.textContent.trim()) dot.style.display = 'none';
      var num = meta.querySelector('.story-hero_reading .story-hero_meta-text');
      if (num && !num.textContent.trim()) {
        var body = document.querySelector('.story-body_article .w-richtext') || document.querySelector('.w-richtext');
        if (body) {
          num.textContent = readingMinutes(body);
          num.classList.remove('w-dyn-bind-empty');
        }
      }
    });
  }

  /* ------------------------------------------------------------------
   * Nieuwsbriefblok midden in een story   .signup-inline
   * - Heeft de story een eigen aanmeldblok (kop ingevuld in het CMS),
   *   dan blijft dat blok zoals het is.
   * - Anders wordt het een algemene nieuwsbriefinschrijving (HubSpot-
   *   formulier Nieuwsbrief) en verhuist het naar ongeveer het midden van
   *   het artikel. Korte artikelen: het blok blijft onder de tekst staan.
   * ------------------------------------------------------------------ */
  var HS_NEWSLETTER_FORM = '3b4d7f05-2d15-401a-a6c1-f440274929f8';

  // Nieuwsbrief: herkomst van de aanmelding (verborgen veld web_aanmeldbron).
  // footer = via de footerlink of /nieuwsbrief (komt binnen op #nieuwsbrief),
  // story = onderaan een story, stories = onderaan het overzicht.
  function initSignupSource() {
    // Alleen het algemene aanmeldblok (standaardwaarde 'story'); andere formulieren houden hun eigen waarde
    var inputs = $$('input[name="web_aanmeldbron"]').filter(function (i) { return i.value === 'story'; });
    if (!inputs.length) return;
    var viaLink = location.hash === '#nieuwsbrief';
    var src = viaLink ? 'footer' : (/^\/story\//.test(location.pathname) ? 'story' : (location.pathname.replace(/\/$/, '') === '/stories' ? 'stories' : 'overig'));
    inputs.forEach(function (i) { i.value = src; });
  }

  function initInlineSignup() {
    var box = document.querySelector('.signup-inline');
    if (!box) return;
    var head = box.querySelector('.signup-inline_heading');
    var text = box.querySelector('.signup-inline_text');
    var form = box.querySelector('form[data-hs-form]');
    if (!head || !form || head.textContent.trim()) return;

    head.textContent = tr('Meer van dit in je inbox?', 'More of this in your inbox?');
    head.classList.remove('w-dyn-bind-empty');
    if (text) {
      text.textContent = tr('Foodtrends, eventinspiratie en de nieuwste chefs uit ons netwerk: zo nu en dan geserveerd in je inbox.',
        'Food trends, event inspiration and the newest chefs from our network, served in your inbox every now and then.');
      text.classList.remove('w-dyn-bind-empty');
    }
    form.setAttribute('data-hs-form', HS_NEWSLETTER_FORM);
    form.setAttribute('data-form', 'nieuwsbrief-story');
    form.setAttribute('data-hs-subscribe', '');
    form.removeAttribute('data-hs-tracking');
    // Herkomst meesturen, net als het blok onder de story (anders blijft web_aanmeldbron leeg).
    if (!form.querySelector('input[name="web_aanmeldbron"]')) {
      var src = document.createElement('input');
      src.type = 'hidden'; src.name = 'web_aanmeldbron'; src.value = 'story';
      form.appendChild(src);
    }
    form.setAttribute('aria-label', tr('Aanmelden voor de nieuwsbrief', 'Sign up for the newsletter'));
    box.setAttribute('aria-label', tr('Nieuwsbrief', 'Newsletter'));
    box.classList.add('is-newsletter');

    var rich = box.parentElement && box.parentElement.querySelector('.story-rich');
    if (!rich) return;
    // Korte story (minder dan 300 woorden): geen blok in het artikel, onderaan staat al 'Nog meer zin in eten?'
    if (rich.textContent.trim().split(/\s+/).length < 300) { box.hidden = true; box.style.display = 'none'; return; }
    var kids = [].slice.call(rich.children);
    if (kids.length < 6) return;
    var total = rich.textContent.length, acc = 0;
    for (var i = 0; i < kids.length - 2; i++) {
      acc += kids[i].textContent.length;
      var k = kids[i], b = k.firstElementChild;
      // Niet direct na een 'tussenkop' (een alinea die alleen uit vette tekst bestaat).
      var pseudoHead = k.children.length === 1 && b && /^(STRONG|B)$/.test(b.tagName) &&
        b.textContent.trim() === k.textContent.trim();
      if (acc >= total * 0.45 && k.tagName === 'P' && k.textContent.trim() && !pseudoHead) {
        kids[i].parentNode.insertBefore(box, kids[i].nextSibling);
        box.classList.add('is-in-article');
        return;
      }
    }
  }

  /* ------------------------------------------------------------------
   * Gestructureerde data: FAQPage voor pagina's met een FAQ-blok
   * (event-types, Event catering, Onze aanpak, Chef's netwerk, Offerte,
   * Contact). De pagina /faq heeft een vaste FAQPage in de paginacode;
   * staat er al een FAQPage op de pagina, dan doet dit niets.
   * ------------------------------------------------------------------ */
  function initSchema() {
    var lists = $$('[data-faq-list]');
    if (!lists.length) return;
    var exists = $$('script[type="application/ld+json"]').some(function (s) {
      return s.textContent.indexOf('FAQPage') !== -1;
    });
    if (exists) return;
    var seen = {}, items = [];
    lists.forEach(function (list) {
      $$('details', list).forEach(function (d) {
        var q = d.querySelector('summary');
        var a = d.querySelector('.faq_answer-text') || d.querySelector('.faq_answer');
        if (!q || !a) return;
        var name = q.textContent.replace(/\s+/g, ' ').trim();
        var text = a.textContent.replace(/\s+/g, ' ').trim();
        if (!name || !text || seen[name]) return;
        seen[name] = true;
        items.push({ '@type': 'Question', name: name, acceptedAnswer: { '@type': 'Answer', text: text } });
      });
    });
    if (!items.length) return;
    var el = document.createElement('script');
    el.type = 'application/ld+json';
    el.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      inLanguage: LANG === 'en' ? 'en' : 'nl-NL',
      mainEntity: items
    });
    document.head.appendChild(el);
  }

  /* Line-up (case-detail), afspraak voor de rich text:
   * - Genummerde lijst; elk item begint met een vetgedrukte naam (gang, foodstation of gerecht).
   * - Daarna optioneel: één regel schuingedrukt = info (bijv. 'Week 1 · chef Michiel'),
   *   regels met Shift+Enter: 'Amuse: geroosterde aubergine' = gang + gerecht,
   *   'Naam — omschrijving' = naam vet + omschrijving.
   * - Alleen namen (meer dan 6 items, geen omschrijving) = compacte lijst in twee kolommen.
   */
  function initLineup() {
    var any = false;
    function fill(el, text) {
      var m = text.match(/^(.+?)\s+—\s+(.+)$/);
      if (m) {
        var n = document.createElement('span'); n.className = 'lu-name'; n.textContent = m[1];
        el.appendChild(n); el.appendChild(document.createTextNode(' — ' + m[2]));
      } else el.appendChild(document.createTextNode(text));
    }
    $$('.case-lineup_rich ol').forEach(function (ol) {
      var lis = $$(':scope > li', ol);
      var namesOnly = lis.length > 6 && lis.every(function (li) {
        var st = li.querySelector('strong');
        return st && li.textContent.replace(st.textContent, '').trim() === '';
      });
      if (namesOnly) { ol.classList.add('lu-compact'); any = true; }
    });
    $$('.case-lineup_rich ol li').forEach(function (li) {
      if (li.querySelector('.lu-lines')) return;
      var strong = li.querySelector('strong');
      var hasBr = !!li.querySelector('br'), hasEm = !!li.querySelector('em');
      if (!hasBr && !hasEm) return;
      var lines = [[]], started = !strong;
      Array.prototype.slice.call(li.childNodes).forEach(function (n) {
        if (n === strong) { started = true; return; }
        if (!started) return;
        if (n.nodeName === 'BR') { lines.push([]); n.parentNode.removeChild(n); return; }
        lines[lines.length - 1].push(n);
      });
      var wrap = document.createElement('div'); wrap.className = 'lu-lines';
      var labelled = false, metaDone = false;
      lines.forEach(function (nodes) {
        var tmp = document.createElement('span');
        nodes.forEach(function (n) { tmp.appendChild(n); });
        var text = tmp.textContent.replace(/\s+/g, ' ').trim();
        if (!text) return;
        var em = tmp.querySelector('em');
        if (!metaDone && !wrap.children.length && em && em.textContent.trim() === text) {
          var meta = document.createElement('span'); meta.className = 'lu-meta'; meta.textContent = text;
          li.insertBefore(meta, wrap.parentNode ? wrap : null); metaDone = true; return;
        }
        var row = document.createElement('div'), m = text.match(/^([^:—]{1,22}):\s*(.+)$/);
        if (m) {
          row.className = 'lu-row'; labelled = true;
          var lab = document.createElement('span'); lab.className = 'lu-label'; lab.textContent = m[1];
          var dish = document.createElement('span'); dish.className = 'lu-dish'; fill(dish, m[2]);
          row.appendChild(lab); row.appendChild(dish);
        } else {
          row.className = 'lu-row ' + (labelled ? 'is-cont' : 'is-plain');
          var d2 = document.createElement('span'); d2.className = 'lu-dish'; fill(d2, text);
          if (labelled) row.appendChild(document.createElement('span'));
          row.appendChild(d2);
        }
        wrap.appendChild(row);
      });
      if (wrap.children.length) li.appendChild(wrap);
      li.classList.add('is-multi'); any = true;
    });
    if (!any || document.getElementById('tflu-lineup')) return;
    var st = document.createElement('style'); st.id = 'tflu-lineup';
    st.textContent =
      '.case-lineup_rich li .lu-meta{display:block;margin:0 0 .875rem;font-size:.8125rem;font-weight:600;letter-spacing:.09em;text-transform:uppercase;color:#4A4970}' +
      '.case-lineup_rich li .lu-lines{display:grid;gap:.5rem}' +
      '.case-lineup_rich li .lu-row{display:grid;grid-template-columns:6.5rem 1fr;column-gap:1rem;align-items:baseline}' +
      '.case-lineup_rich li .lu-row.is-plain{grid-template-columns:1fr}' +
      '.case-lineup_rich li .lu-label{font-size:.8125rem;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--brand--navy,#25245A)}' +
      '.case-lineup_rich li .lu-dish{color:#3E3D66}' +
      '.case-lineup_rich li .lu-name{font-weight:600;color:var(--brand--navy,#25245A)}' +
      '.case-lineup_rich ol.lu-compact{display:grid;grid-template-columns:1fr 1fr;column-gap:2.5rem}' +
      '.case-lineup_rich ol.lu-compact li{padding-top:1.125rem;padding-bottom:1.125rem;padding-left:4rem}' +
      '.case-lineup_rich ol.lu-compact li::before{top:1.125rem;font-size:1.75rem}' +
      '.case-lineup_rich ol.lu-compact li strong{margin-bottom:0;font-size:1.375rem}' +
      '.case-lineup_rich ol.lu-compact li:nth-last-child(2):nth-child(odd){border-bottom:0}' +
      '@media (max-width:767px){.case-lineup_rich li .lu-row{grid-template-columns:5.25rem 1fr;column-gap:.75rem}.case-lineup_rich ol.lu-compact{grid-template-columns:1fr}.case-lineup_rich ol.lu-compact li{padding-left:3.25rem}}';
    document.head.appendChild(st);
  }

  /* Ankerlinks binnen de pagina (bijv. 'Wat is B Corp?' op Impact): scroll naar het begin van het
   * blok (label boven de kop meegerekend) met ruimte onder de vaste navigatie, i.p.v. Webflow's eigen scroll.
   */
  function initAnchors() {
    function blockFor(el) {
      var head = el.closest('.section-header');
      if (head) return head;
      var prev = el.previousElementSibling;
      return prev && /text-style-label/.test(prev.className) ? prev : el;
    }
    function offset() {
      var nav = document.querySelector('[data-nav-bar], .navbar_component, .nav_component, nav');
      var b = nav ? Math.max(0, nav.getBoundingClientRect().bottom) : 0;
      return b + (window.innerWidth < 768 ? 32 : 64);
    }
    function go(el, smooth) {
      // offsetTop i.p.v. getBoundingClientRect: de inschuif-animatie verschuift elementen tijdelijk
      var b = blockFor(el), top = 0, n = b;
      while (n) { top += n.offsetTop; n = n.offsetParent; }
      var y = top - offset();
      scrollToY(Math.max(0, y), smooth);
    }
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href*="#"]');
      if (!a || a.closest('.legal_toc, .legal_arts, [data-no-anchor]')) return;
      var href = a.getAttribute('href') || '';
      var i = href.indexOf('#');
      if (i < 0 || href.length - i < 2) return;
      var path = href.slice(0, i);
      if (path && path.replace(/\/$/, '') !== location.pathname.replace(/\/$/, '')) return;
      var el; try { el = document.getElementById(decodeURIComponent(href.slice(i + 1))); } catch (x) { el = null; }
      if (!el || el.tagName === 'DETAILS') return;
      e.preventDefault(); e.stopImmediatePropagation();
      go(el, true);
      if (history.replaceState) history.replaceState(null, '', '#' + el.id);
    }, true);
    if (location.hash.length > 1) {
      var t; try { t = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (x) { t = null; }
      if (t && t.tagName !== 'DETAILS' && !t.closest('.legal_arts')) setTimeout(function () { go(t, false); }, 120);
    }
  }

  /* Vacature: 'Solliciteer via e-mail' (en het mailadres in de sollicitatietekst) krijgt automatisch
   * het onderwerp 'Sollicitatie: [titel vacature]'. Geldt voor elke vacature uit het CMS.
   * Het mailadres van de contactpersoon ('Meer (w)eten?') blijft zonder onderwerp: dat is voor vragen.
   */
  function initVacancyMail() {
    var sec = document.querySelector('.section_vacancy-apply');
    var h1 = document.querySelector('h1');
    if (!sec || !h1) return;
    var title = h1.textContent.replace(/\s+/g, ' ').trim();
    if (!title) return;
    $$('a[href^="mailto:"]', sec).forEach(function (a) {
      if (a.classList.contains('vacancy-contact_email')) return;
      var href = a.getAttribute('href');
      if (/[?&]subject=/i.test(href)) return;
      a.setAttribute('href', href + (href.indexOf('?') > -1 ? '&' : '?') + 'subject=' + encodeURIComponent(tr('Sollicitatie: ', 'Application: ') + title));
    });
  }

  /* Webflow zet bij formulierlabels een leeg for="" neer. Dan hoort het label bij geen enkel veld:
   * klikken op een keuzeknop (radio in label) doet niets en schermlezers koppelen label en veld niet.
   * Label met veld erin: for weghalen. Anders: for naar het eerstvolgende veld met een id. */
  function initLabels() {
    $$('label[for=""]').forEach(function (l) {
      if (l.querySelector('input,select,textarea')) { l.removeAttribute('for'); return; }
      var n = l.nextElementSibling;
      while (n && !/^(INPUT|SELECT|TEXTAREA)$/.test(n.tagName)) {
        var inner = n.querySelector && n.querySelector('input,select,textarea');
        if (inner) { n = inner; break; }
        n = n.nextElementSibling;
      }
      if (n && n.id) l.setAttribute('for', n.id); else l.removeAttribute('for');
    });
  }

  /* Schuine overgang onder een sectie alleen tonen als de volgende sectie dezelfde kleur heeft
   * (bijv. cases-slider > navy blok op Home). Anders (Offerte, Werken bij: witte FAQ eronder) weg,
   * met de ruimte die ervoor was gereserveerd. */
  function initSlants() {
    $$('.slant-bottom').forEach(function (sl) {
      var sec = sl.closest('section'); if (!sec) return;
      var next = sec.nextElementSibling;
      while (next && next.offsetHeight === 0) next = next.nextElementSibling;
      var nb = '', e = next;
      for (var i = 0; e && i < 3; i++, e = e.firstElementChild) {
        var c = getComputedStyle(e).backgroundColor;
        if (c && !/rgba\(0, 0, 0, 0\)|transparent/.test(c)) { nb = c; break; }
      }
      if (!next || nb !== getComputedStyle(sl).backgroundColor) sec.classList.add('tflu-no-slant');
    });
  }


  /* ------------------------------------------------------------------
   * Touch (iPad, tablet, telefoon: apparaten zonder muis)
   * - Hover-effecten (knop-wipe, pijl schuift, lijn groeit, beeld zoomt)
   *   werken op touch niet en blijven na een tik 'hangen'. Op apparaten
   *   waarvan de hoofdinvoer geen hover kan, halen we alle :hover-regels
   *   uit de stylesheets (Webflow en eigen CSS). :focus-visible blijft.
   * - Daarvoor in de plaats: directe tikfeedback (:active), zoals Apple en
   *   Google aanraden. Betekenisvolle animaties (burger naar kruisje,
   *   menupanelen, inkomen bij scrollen) blijven gewoon.
   * - Menu open: de scrollbalk verdwijnt niet meer (geen verspringen).
   * - Promokaarten in het menu alleen op desktop (vanaf 1200px).
   * ------------------------------------------------------------------ */
  function splitSelectors(sel) {
    var out = [], depth = 0, cur = '';
    for (var i = 0; i < sel.length; i++) {
      var c = sel.charAt(i);
      if (c === '(' || c === '[') depth++;
      else if (c === ')' || c === ']') depth--;
      if (c === ',' && depth === 0) { out.push(cur); cur = ''; } else cur += c;
    }
    out.push(cur);
    return out;
  }
  function stripHoverRules(list, owner) {
    for (var i = list.length - 1; i >= 0; i--) {
      var r = list[i];
      if (!r.selectorText) {
        if (r.cssRules) { try { stripHoverRules(r.cssRules, r); } catch (e) {} }
        continue;
      }
      if (r.selectorText.indexOf(':hover') < 0) continue;
      var keep = splitSelectors(r.selectorText).filter(function (p) { return p.indexOf(':hover') < 0; });
      try {
        if (keep.length) r.selectorText = keep.join(','); else owner.deleteRule(i);
      } catch (e) {}
    }
  }
  function initTouch() {
    var st = document.createElement('style');
    st.id = 'tflu-touch';
    st.textContent =
      'html{scrollbar-gutter:stable}' +
      '@media (max-width:1199px){.mega-nav__panel-col.has--card{display:none}}' +
      '@media (hover:none){' +
        'a.button,button.button,.mega-nav__bar-cta,.slider-button,.share_button,.footer_social,.filter_chip,.link-more,.case-card,.story-card,.location-card,.event-tile,.event-card{-webkit-tap-highlight-color:transparent}' +
        'a.button:active,button.button:active,.mega-nav__bar-cta:active,.slider-button:active,.share_button:active,.footer_social:active,.filter_chip:active{transform:scale(.97);transition:transform .1s ease}' +
        '.link-more:active,.faq_more:active,.case-related_link:active,.cta_contact-link:active,.link-back:active,.footer_link:active,.mega-nav__panel-link:active{opacity:.6}' +
        '.case-card:active,.story-card:active,.location-card:active,.event-tile:active,.event-card:active,.stories-featured_card:active{opacity:.85;transition:opacity .1s ease}' +
      '}';
    document.head.appendChild(st);
    if (!window.matchMedia || !window.matchMedia('(hover: none)').matches) return;
    document.documentElement.classList.add('tflu-touch');
    function run() {
      [].forEach.call(document.styleSheets, function (sh) {
        var rules; try { rules = sh.cssRules; } catch (e) { return; }
        if (rules) stripHoverRules(rules, sh);
      });
    }
    run();
    window.addEventListener('load', run);
  }


  /* ------------------------------------------------------------------
   * Menubalk bij scrollen (alle breakpoints)
   * - Bovenaan altijd in beeld; na 120px naar beneden scrollen schuift hij
   *   weg, bij omhoog scrollen komt hij terug (8px marge tegen trillen).
   * - Blijft staan als het menu of een paneel open is, of bij toetsenbordfocus.
   * - T/m 1199px: vaste witte balk; na scrollen een zachte schaduw.
   * - Richting telt pas na 16px beweging; terugveren (iOS) wordt genegeerd.
   * - Alleen transform/kleur, geen layout; 'minder beweging' zet de animatie uit.
   * ------------------------------------------------------------------ */
  function initNavScroll() {
    var nav = document.querySelector('.mega-nav');
    if (!nav) return;
    var st = document.createElement('style');
    st.id = 'tflu-nav-scroll';
    st.textContent =
      '.mega-nav{transition:transform .35s cubic-bezier(.22,1,.36,1)}' +
      '.mega-nav.tflu-nav-hidden{transform:translate3d(0,calc(-100% - 2rem),0);transition:transform .25s cubic-bezier(.4,0,1,1)}' +
      '@media (max-width:1199px){' +
        '.mega-nav__bar{transition:box-shadow .3s ease;box-shadow:none}' +
        '.mega-nav.tflu-nav-solid .mega-nav__bar{box-shadow:0 6px 20px rgba(37,36,90,.08)}' +
      '}';
    document.head.appendChild(st);
    // Scrollrichting pas tellen na een duidelijke beweging (iOS: terugveren aan de
    // randen en de inschuivende adresbalk geven kleine schokjes die we negeren).
    var lastY = 0, acc = 0, hidden = false;
    function maxY() { return Math.max(0, document.documentElement.scrollHeight - window.innerHeight); }
    function clampY() { return Math.min(Math.max(0, window.scrollY || 0), maxY()); }
    lastY = clampY();
    var root = document.documentElement;
    function setOffset() {
      var b = nav.querySelector('.mega-nav__bar') || nav;
      root.style.setProperty('--tflu-nav-offset', hidden ? '0px' : Math.max(0, Math.round(b.getBoundingClientRect().bottom)) + 'px');
    }
    function setHidden(h) {
      if (h === hidden) return;
      hidden = h;
      nav.classList.toggle('tflu-nav-hidden', h);
      if (h) root.style.setProperty('--tflu-nav-offset', '0px');
      else setTimeout(setOffset, 380);
    }
    window.addEventListener('resize', function () { if (!hidden) setOffset(); });
    window.addEventListener('load', function () { if (!hidden) setOffset(); });
    function locked() {
      var a = document.activeElement;
      return nav.getAttribute('data-menu-open') === 'true' || (a && a !== document.body && nav.contains(a)) ||
        document.documentElement.style.overflow === 'hidden';
    }
    function update() {
      var y = clampY(), dy = y - lastY;
      lastY = y;
      nav.classList.toggle('tflu-nav-solid', y > 8);
      if (locked() || y < 120) { acc = 0; setHidden(false); return; }
      if (y >= maxY() - 2) return; // onderkant (terugveren): niets wisselen
      if (dy === 0) return;
      acc = (acc > 0) === (dy > 0) ? acc + dy : dy;
      if (acc > 16) setHidden(true);
      else if (acc < -16) setHidden(false);
    }
    onScroll(update);
    nav.addEventListener('focusin', function () { setHidden(false); });
    update();
    setOffset();
  }

  /* ------------------------------------------------------------------
   * Filterbalk (Stories, Cases, Locaties) plakt bovenin zodra je erlangs
   * scrolt, direct onder de menubalk (of tegen de bovenrand als het menu
   * weg is). Over de volle breedte, met de achtergrond van de sectie en
   * een zachte schaduw zolang hij vastzit.
   * ------------------------------------------------------------------ */
  function initStickyFilters() {
    // Eén plakkende balk per filtergroep (Locaties heeft twee rijen in .locations-filter)
    var bars = $$('.filter_list').map(function (l) { return l.closest('.locations-filter') || l.parentElement; })
      .filter(function (el, i, a) { return el && a.indexOf(el) === i; });
    if (!bars.length) return;
    var st = document.createElement('style');
    st.id = 'tflu-sticky-filters';
    st.textContent =
      '.tflu-sticky-filter{position:sticky;top:var(--tflu-nav-offset,0px);z-index:20;padding-top:.75rem;padding-bottom:.75rem;' +
        'transition:top .35s cubic-bezier(.22,1,.36,1)}' +
      '.tflu-sticky-filter::before{content:"";position:absolute;top:0;bottom:0;left:-100vmax;right:-100vmax;z-index:-1;' +
        'background:var(--tflu-filter-bg,#fff);transition:box-shadow .3s ease;pointer-events:none}' +
      '.tflu-sticky-filter.is-stuck::before{box-shadow:0 8px 20px rgba(37,36,90,.08)}' +
      // Twee filterrijen onder elkaar nemen op telefoon te veel scherm in: daar niet plakken
      '@media (max-width:767px){.locations-filter.tflu-sticky-filter{position:static;padding-top:0;padding-bottom:0}.locations-filter.tflu-sticky-filter::before{display:none}}';
    document.head.appendChild(st);
    bars.forEach(function (bar) {
      var e = bar, bg = '';
      while (e && e !== document.documentElement) {
        var c = getComputedStyle(e).backgroundColor;
        if (c && c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') { bg = c; break; }
        e = e.parentElement;
      }
      if (bg) bar.style.setProperty('--tflu-filter-bg', bg);
      bar.classList.add('tflu-sticky-filter');
    });
    function check() {
      // Offset uit de inline style lezen (geen getComputedStyle per frame: dat dwingt een stijlberekening af)
      var off = parseFloat(document.documentElement.style.getPropertyValue('--tflu-nav-offset')) || 0;
      var y = window.scrollY;
      bars.forEach(function (bar) {
        var r = bar.getBoundingClientRect();
        var stuck = r.top <= off + 1 && y > 0 && r.top > -r.height;
        if (bar.classList.contains('is-stuck') !== stuck) bar.classList.toggle('is-stuck', stuck);
      });
    }
    onScroll(check);
    check();
  }


  /* ------------------------------------------------------------------
   * Parallax op grote beelden (hero-foto, foto's naast tekst, offerteblok)
   * Alleen op desktop/laptop met muis (vanaf 992px), niet bij 'minder beweging'.
   * Het beeld beweegt maximaal ±6% van de kaderhoogte, licht vergroot zodat er
   * geen randen zichtbaar worden. Alleen transform, alleen zolang het in beeld is.
   * ------------------------------------------------------------------ */
  function initParallax() {
    if (reduceMotion || !window.matchMedia('(min-width: 992px) and (hover: hover) and (pointer: fine)').matches) return;
    if (!('IntersectionObserver' in window)) return;
    var imgs = $$('main img, .main-wrapper img').filter(function (img) {
      if (img.closest('.mega-nav,a,[class*="card"],[class*="tile"],[class*="slide"],[class*="track"],[class*="logo"],[class*="avatar"],[class*="icon"],[class*="gallery"],footer')) return false;
      var cs = getComputedStyle(img);
      if (cs.position !== 'absolute' || cs.objectFit !== 'cover') return false;
      var box = img.parentElement;
      if (!box || !/hidden|clip/.test(getComputedStyle(box).overflow + getComputedStyle(box).overflowY)) {
        // hero: het beeld staat los in de sectie met overflow hidden
        box = img.closest('section');
        if (!box || !/hidden|clip/.test(getComputedStyle(box).overflowY)) return false;
      }
      var r = img.getBoundingClientRect();
      return r.height >= 280 && r.width >= window.innerWidth * 0.3;
    });
    if (!imgs.length) return;
    var active = [];
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var i = active.indexOf(en.target);
        if (en.isIntersecting && i < 0) active.push(en.target);
        if (!en.isIntersecting && i > -1) active.splice(i, 1);
      });
      tick();
    }, { rootMargin: '10% 0px' });
    imgs.forEach(function (img) {
      img.classList.add('tflu-parallax');
      io.observe(img);
    });
    function apply() {
      if (!active.length) return;
      var vh = window.innerHeight;
      // Eerst alles meten, daarna pas schrijven (geen heen-en-weer tussen lezen en schrijven)
      var boxes = active.map(function (img) { return img.parentElement.getBoundingClientRect(); });
      active.forEach(function (img, i) {
        var box = boxes[i];
        // -1 (net onder in beeld) tot 1 (net boven uit beeld)
        var p = Math.max(-1, Math.min(1, ((box.top + box.height / 2) - vh / 2) / (vh / 2 + box.height / 2)));
        // Beeld blijft iets achter bij het scrollen (achtergrondlaag): tegengesteld aan p.
        // Rechtstreeks als transform (geen CSS-variabele: dat scheelt een stijlberekening per frame)
        img.style.transform = 'translate3d(0,' + (-p * box.height * 0.06).toFixed(2) + 'px,0) scale(1.12)';
      });
    }
    var queued = false;
    function tick() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; apply(); });
    }
    onScroll(apply);
    window.addEventListener('resize', tick);
    tick();
  }

  /* Smooth scroll (Lenis) – alleen met muis of trackpad (desktop en laptop).
   * Telefoon en tablet houden het native scrollen van het apparaat: dat is daar al vloeiend
   * en een nagebootste versie voelt op touch traag. Uit bij 'minder beweging'.
   * Laadt pas na de pagina (idle), dus geen invloed op de laadsnelheid.
   * Scrollgebieden binnen de pagina (menu, filters, tabellen) scrollen gewoon zelf (allowNestedScroll).
   * Zet het menu de pagina vast (overflow hidden op <html>), dan pauzeert Lenis mee.
   */
  function initSmoothScroll() {
    if (reduceMotion) return;
    var fine = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (!fine.matches) return;
    var css = document.createElement('style');
    css.id = 'tflu-lenis';
    css.textContent = 'html.lenis,html.lenis body{height:auto}' +
      '.lenis.lenis-stopped{overflow:clip}' +
      '.lenis [data-lenis-prevent]{overscroll-behavior:contain}' +
      'html.lenis{scroll-behavior:auto!important}';
    document.head.appendChild(css);
    function start() {
      if (lenis || !window.Lenis) return;
      lenis = new window.Lenis({
        lerp: 0.1,
        wheelMultiplier: 1,
        smoothWheel: true,
        syncTouch: false,
        allowNestedScroll: true,
        stopInertiaOnNavigate: true,
        prevent: function (node) {
          return node.matches && node.matches('.mega-nav__panel, .mega-nav__dropdown, [data-panel-state], .w-lightbox-backdrop');
        }
      });
      function raf(t) { if (lenis) { lenis.raf(t); requestAnimationFrame(raf); } }
      requestAnimationFrame(raf);
      // Alles wat meebeweegt met scrollen in hetzelfde frame bijwerken als de scrollpositie
      lenis.on('scroll', runScrollSubs);
      var html = document.documentElement, body = document.body;
      function sync() {
        if (!lenis) return;
        var locked = html.style.overflow === 'hidden' || body.style.overflow === 'hidden';
        if (locked && !lenis.isStopped) lenis.stop();
        else if (!locked && lenis.isStopped) lenis.start();
      }
      new MutationObserver(sync).observe(html, { attributes: true, attributeFilter: ['style'] });
      new MutationObserver(sync).observe(body, { attributes: true, attributeFilter: ['style'] });
      sync();
      // Paginahoogte: Lenis houdt die zelf bij (ResizeObserver, autoResize). Geen resize() bij elke
      // transitionend meer: dat gaf tijdens scrollen bij elke inschuif- en hoveranimatie een extra layoutberekening.
      fine.addEventListener && fine.addEventListener('change', function (e) {
        if (!e.matches && lenis) { lenis.destroy(); lenis = null; }
      });
    }
    function load() {
      if (window.Lenis) return start();
      var s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/lenis@1.3.26/dist/lenis.min.js';
      s.async = true;
      s.onload = start;
      document.head.appendChild(s);
    }
    var go = function () { ('requestIdleCallback' in window) ? requestIdleCallback(load, { timeout: 1500 }) : setTimeout(load, 300); };
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
  }

  function init() {
    document.documentElement.classList.add('tflu-js');
    if (reduceMotion) document.documentElement.classList.add('tflu-reduced-motion');
    initLabels();
    initLinkButtons();
    initDates();
    initFaq();
    initAccordions();
    initFaqIndex();
    initOfferteLinks();
    initFilters();
    initGalleries();
    initHomeQuote();
    initSplitLists();
    initInlineSignup();
    initSignupSource();
    initForms();
    initFormPreview();
    initLegal();
    initMegaNav();
    initConsent();
    initSchema();
    initShare();
    initEvent();
    initStoryMeta();
    initLineup();
    initAnchors();
    initVacancyMail();
    initSlants();
    initMotion();
    initParallax();
    initTouch();
    initNavScroll();
    initStickyFilters();
    initSmoothScroll();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

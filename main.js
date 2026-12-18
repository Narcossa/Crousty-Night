/* Crousty Night 50 — interactions */
(() => {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PHONE = '07 44 63 36 20';

  /* ---------- Petit message flottant ---------- */
  const toastEl = $('#toast');
  let toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-on'), 2200);
  }

  /* ---------- Apparitions au scroll ---------- */
  let revealer = null;
  function initReveals() {
    const items = $$('[data-anim]');
    const groups = new Map();
    items.forEach((el) => {
      const p = el.parentElement;
      const i = groups.get(p) || 0;
      el.style.setProperty('--d', `${Math.min(i * 0.08, 0.4)}s`);
      groups.set(p, i + 1);
    });
    if (!('IntersectionObserver' in window) || reduced) {
      items.forEach((el) => el.classList.add('is-in'));
      return;
    }
    revealer = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-in');
        revealer.unobserve(e.target);
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -5% 0px' });
    items.forEach((el) => revealer.observe(el));
  }

  /* ---------- En-tête + parallaxe ---------- */
  const topbar = $('#topbar');
  const parallax = $$('[data-parallax]');
  let ticking = false;
  function onScroll() {
    const vh = window.innerHeight;
    topbar.classList.toggle('is-solid', window.scrollY > 24);
    if (!reduced) {
      parallax.forEach((el) => {
        const r = el.parentElement.getBoundingClientRect();
        if (!r.height || r.bottom < 0 || r.top > vh) return;
        const offset = (r.top + r.height / 2 - vh / 2) * -+el.dataset.parallax;
        el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
      });
    }
    ticking = false;
  }
  window.addEventListener('scroll', () => {
    if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });

  /* =========================================================
     NAVIGATION PAR ONGLETS (barre du bas)
     ========================================================= */
  const VIEWS = ['accueil', 'menu', 'horaires', 'livraison'];
  const COLORS = { accueil: '#ff2fa8', menu: '#ffe23d', horaires: '#2ec8ff', livraison: '#ff2fa8' };
  const views = $$('[data-view]');
  const tabItems = $$('[data-tab]');
  const pill = $('.tabbar__pill');
  let current = null;

  function placePill() {
    const active = tabItems.find((t) => t.dataset.tab === current);
    if (!active) return;
    const bar = active.parentElement.getBoundingClientRect();
    const r = active.getBoundingClientRect();
    const w = Math.min(r.width - 6, 72);
    pill.style.width = `${w}px`;
    pill.style.transform = `translateX(${r.left - bar.left + (r.width - w) / 2}px)`;
  }

  function render(name) {
    views.forEach((v) => { v.hidden = v.dataset.view !== name; });
    tabItems.forEach((t) => {
      const on = t.dataset.tab === name;
      t.toggleAttribute('aria-current', on);
      if (on) t.setAttribute('aria-current', 'page');
      t.style.setProperty('--c', COLORS[t.dataset.tab]);
    });
    current = name;
    placePill();
    window.scrollTo(0, 0);
    // éléments visibles dès l'arrivée sur l'onglet
    $$('[data-anim]:not(.is-in)', $(`[data-view="${name}"]`)).forEach((el) => {
      if (el.getBoundingClientRect().top < window.innerHeight * 0.95) el.classList.add('is-in');
    });
    onScroll();
  }

  function go(name, opts = {}) {
    if (!VIEWS.includes(name)) name = 'accueil';
    if (name === current) { window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }); return; }
    const dir = current && VIEWS.indexOf(name) < VIEWS.indexOf(current) ? 'back' : 'fwd';
    root.dataset.dir = dir;
    if (!opts.silent && location.hash !== '#' + name) history.pushState(null, '', '#' + name);
    if (opts.instant || reduced) { render(name); return; }
    if (document.startViewTransition) {
      document.startViewTransition(() => render(name));
    } else {
      render(name);
      const v = $(`[data-view="${name}"]`);
      v.classList.remove('is-entering'); void v.offsetWidth; v.classList.add('is-entering');
    }
  }

  // Tout lien #accueil, #menu… navigue sans recharger
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const name = a.getAttribute('href').slice(1);
    if (!VIEWS.includes(name)) return;
    e.preventDefault();
    go(name);
  });
  window.addEventListener('popstate', () => go(location.hash.slice(1), { silent: true }));
  window.addEventListener('hashchange', () => go(location.hash.slice(1), { silent: true }));
  window.addEventListener('resize', placePill, { passive: true });
  go(location.hash.slice(1), { instant: true, silent: true });
  if (document.fonts) document.fonts.ready.then(placePill);
  setTimeout(placePill, 900);

  // Balayage gauche / droite pour changer d'onglet
  let sx = 0, sy = 0, st = 0, swiping = false;
  const main = $('#main');
  main.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1 || e.target.closest('input, .ticker')) return;
    sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now(); swiping = true;
  }, { passive: true });
  main.addEventListener('touchend', (e) => {
    if (!swiping) return;
    swiping = false;
    const dx = e.changedTouches[0].clientX - sx;
    const dy = e.changedTouches[0].clientY - sy;
    if (Date.now() - st > 600 || Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.8) return;
    const i = VIEWS.indexOf(current) + (dx < 0 ? 1 : -1);
    if (i >= 0 && i < VIEWS.length) go(VIEWS[i]);
  }, { passive: true });

  /* =========================================================
     FENÊTRES DU BAS (Commander, Snap)
     ========================================================= */
  const modals = { order: $('#modal-order'), snap: $('#modal-snap') };
  const orderTitle = $('#order-title');
  const orderSub = $('.modal__sub', modals.order);
  const ORDER_TEXT = { title: orderTitle.textContent, sub: orderSub.textContent };
  let lastFocus = null;

  function openModal(name, variant) {
    const m = modals[name];
    Object.values(modals).forEach((x) => { if (x !== m) x.hidden = true; });
    if (name === 'order') {
      const w = variant === 'welcome';
      orderTitle.textContent = w ? 'Bienvenue chez Crousty Night' : ORDER_TEXT.title;
      orderSub.textContent = w
        ? 'Notre commande en ligne est en cours de développement, sortie prochaine. En attendant, commande par appel ou par Snap.'
        : ORDER_TEXT.sub;
    }
    if (m.hidden) lastFocus = document.activeElement;
    m.hidden = false;
    m.classList.remove('is-closing');
    const sheet = $('.modal__sheet', m);
    sheet.style.transform = '';
    // relance les animations internes
    $$('.opt, .progress__bar', m).forEach((el) => { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; });
    document.body.classList.add('is-locked');
    setTimeout(() => $('.modal__x', m).focus({ preventScroll: true }), 80);
  }
  function closeModal(m) {
    if (!m || m.hidden || m.classList.contains('is-closing')) return;
    m.classList.add('is-closing');
    setTimeout(() => {
      m.hidden = true;
      m.classList.remove('is-closing');
      $('.modal__sheet', m).style.transform = '';
      if (Object.values(modals).every((x) => x.hidden)) document.body.classList.remove('is-locked');
    }, reduced ? 0 : 290);
    if (lastFocus && lastFocus !== document.body) lastFocus.focus({ preventScroll: true });
  }
  $$('[data-open]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); openModal(b.dataset.open); }));
  $$('[data-close]').forEach((b) => b.addEventListener('click', () => closeModal(b.closest('.modal'))));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') Object.values(modals).forEach(closeModal); });

  // Glisser vers le bas pour fermer
  Object.values(modals).forEach((m) => {
    const sheet = $('.modal__sheet', m);
    let y0 = 0, dy = 0, dragging = false;
    sheet.addEventListener('touchstart', (e) => {
      if (sheet.scrollTop > 0 || e.target.closest('a, button, input')) return;
      y0 = e.touches[0].clientY; dy = 0; dragging = true;
      sheet.classList.add('is-dragging');
    }, { passive: true });
    sheet.addEventListener('touchmove', (e) => {
      if (!dragging) return;
      dy = Math.max(0, e.touches[0].clientY - y0);
      sheet.style.transform = `translateY(${dy}px)`;
    }, { passive: true });
    sheet.addEventListener('touchend', () => {
      if (!dragging) return;
      dragging = false;
      sheet.classList.remove('is-dragging');
      if (dy > 110) { closeModal(m); return; }
      sheet.style.transition = 'transform .35s cubic-bezier(.16,1,.3,1)';
      sheet.style.transform = '';
      setTimeout(() => { sheet.style.transition = ''; }, 360);
    });
  });

  // Message d'arrivée : commande en ligne en développement (une fois par visite)
  function welcome() {
    let seen = false;
    try { seen = !!sessionStorage.getItem('cn50-welcome'); sessionStorage.setItem('cn50-welcome', '1'); } catch (e) {}
    if (!seen) setTimeout(() => openModal('order', 'welcome'), 650);
  }

  // Snap : copier le pseudo
  const copyBtn = $('[data-copy]');
  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(copyBtn.dataset.copy);
      toast('Pseudo copié : croustynight50');
    } catch (e) {
      toast('Pseudo : croustynight50');
    }
  });

  /* ---------- Intro : enseigne néon (une fois par session) ---------- */
  const loader = $('#loader');
  const introPlays = loader && !root.classList.contains('no-intro') && !reduced;
  if (introPlays) {
    document.body.classList.add('is-locked');
    setTimeout(() => {
      loader.classList.add('is-done');
      document.body.classList.remove('is-locked');
      try { sessionStorage.setItem('cn50-intro', '1'); } catch (e) {}
      initReveals();
      welcome();
    }, 1700);
  } else {
    initReveals();
    welcome();
  }

  /* ---------- Horaires : 19h → 01h, heure de Paris ---------- */
  const OPEN = 19 * 3600, CLOSE = 1 * 3600, DAY = 86400;
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Paris', hour12: false, weekday: 'short',
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  });
  const WD = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const parisNow = () => {
    const p = Object.fromEntries(fmt.formatToParts(new Date()).map((x) => [x.type, x.value]));
    return { t: (+p.hour % 24) * 3600 + +p.minute * 60 + +p.second, wd: WD[p.weekday] };
  };
  const pad = (n) => String(n).padStart(2, '0');
  const hms = (s) => `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;

  const statusEl = $('[data-status]');
  const statusText = $('[data-status-text]');
  const clock = $('[data-live]');
  const clockState = $('[data-live-state]');
  const clockCount = $('[data-live-count]');
  const clockHint = $('[data-live-hint]');
  const weekItems = $$('[data-week] li');

  function updateHours() {
    const { t, wd } = parisNow();
    const open = t >= OPEN || t < CLOSE;
    const serviceDay = t < CLOSE ? (wd + 6) % 7 : wd; // après minuit = service de la veille
    if (open) {
      const left = t >= OPEN ? DAY - t + CLOSE : CLOSE - t;
      statusText.textContent = left < 1800 ? `Ferme dans ${Math.ceil(left / 60)} min` : 'Ouvert';
      clockState.textContent = 'On est ouverts, commande !';
      clockCount.textContent = hms(left);
      clockHint.textContent = 'avant la fermeture (01h)';
    } else {
      const until = OPEN - t;
      statusText.textContent = until <= 3600 ? `Ouvre dans ${Math.ceil(until / 60)} min` : 'Ouvre à 19h';
      clockState.textContent = 'Les friteuses chauffent';
      clockCount.textContent = hms(until);
      clockHint.textContent = 'avant l’ouverture (19h)';
    }
    statusEl.classList.toggle('is-open', open);
    clock.classList.toggle('is-open', open);
    weekItems.forEach((li) => li.classList.toggle('is-today', +li.dataset.day === serviceDay));
  }
  updateHours();
  setInterval(updateHours, 1000);

  /* ---------- Vérificateur de commune ---------- */
  const TOWNS = [
    // Cherbourg-en-Cotentin et alentours
    'Cherbourg-en-Cotentin', 'Cherbourg', 'Cherbourg-Octeville', 'Octeville', 'Équeurdreville-Hainneville', 'Équeurdreville', 'Hainneville',
    'Tourlaville', 'La Glacerie', 'Querqueville', 'Tollevast', 'Martinvast', 'Hardinvast', 'Digosville', 'Bretteville',
    'Le Mesnil-au-Val', 'Sideville', 'Teurthéville-Hague', 'Nouainville', 'Couville', 'Saint-Martin-le-Gréard', 'Brillevast',
    // Valognes et alentours
    'Valognes', 'Yvetot-Bocage', 'Brix', 'Tamerville', 'Lieusaint', 'Saint-Joseph', 'Huberville', 'Montaigu-la-Brisette',
    'Sottevast', 'Négreville', 'Saussemesnil', 'Colomby', 'Flottemanville', 'Hémevez', 'Lestre'
  ];
  const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[-'’]/g, ' ').replace(/\bst\b/g, 'saint').replace(/\s+/g, ' ').trim();
  $('#towns').innerHTML = TOWNS.map((t) => `<option value="${t}"></option>`).join('');

  const checker = $('[data-checker]');
  const result = $('[data-checker-result]');
  checker.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = norm(checker.town.value);
    result.className = 'checker__result';
    result.textContent = '';
    if (q.length < 2) { result.textContent = 'Tape le nom de ta commune.'; return; }
    const hit = TOWNS.find((t) => norm(t) === q) || (q.length >= 4 && TOWNS.find((t) => norm(t).startsWith(q)));
    requestAnimationFrame(() => {
      if (hit) {
        result.classList.add('is-yes');
        result.innerHTML = 'Oui, on livre à <b></b>. <a href="#" data-open-order>Commander</a>';
        result.querySelector('b').textContent = hit;
        result.querySelector('[data-open-order]').addEventListener('click', (ev) => { ev.preventDefault(); openModal('order'); });
      } else {
        result.classList.add('is-maybe');
        result.innerHTML = `Pas dans notre liste, mais appelle-nous au <a href="tel:+33744633620">${PHONE}</a>, on te répond tout de suite.`;
      }
    });
  });

  /* ---------- Retour haptique sur les boutons d'appel (Android) ---------- */
  $$('[data-call]').forEach((a) => a.addEventListener('click', () => { if (navigator.vibrate) navigator.vibrate(12); }));

  /* ---------- Partage ---------- */
  $('[data-share]').addEventListener('click', async () => {
    const data = { title: 'Crousty Night 50', text: 'La box crousty, livrée la nuit à Cherbourg et Valognes', url: location.href.split('#')[0] };
    try {
      if (navigator.share) { await navigator.share(data); return; }
      await navigator.clipboard.writeText(data.url);
      toast('Lien copié');
    } catch (e) { /* partage annulé */ }
  });

  const year = $('[data-year]');
  if (year) year.textContent = new Date().getFullYear();
})();

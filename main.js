/* Crousty Night 50 — interactions */
(() => {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PHONE = '07 44 63 36 20';

  /* ---------- Intro : enseigne néon (une fois par session) ---------- */
  const loader = $('#loader');
  const introPlays = loader && !document.documentElement.classList.contains('no-intro') && !reduced;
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
    setTimeout(welcome, 0);
  }

  /* ---------- Apparitions au scroll ---------- */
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
    const revealer = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-in');
        const counter = $('[data-count]', e.target);
        if (counter) countUp(counter);
        revealer.unobserve(e.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    items.forEach((el) => revealer.observe(el));
  }

  function countUp(el) {
    const target = +el.dataset.count;
    const t0 = performance.now(), dur = 1000;
    const tick = (t) => {
      const k = Math.min((t - t0) / dur, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* ---------- Parallaxe ---------- */
  const parallax = $$('[data-parallax]');
  let ticking = false;
  function onScroll() {
    const vh = window.innerHeight;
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
  window.addEventListener('resize', onScroll, { passive: true });

  /* ---------- Onglets : Accueil / Menu / Horaires / Livraison ---------- */
  const VIEWS = ['accueil', 'menu', 'horaires', 'livraison'];
  const views = $$('[data-view]');
  const tabs = $$('[data-tab]');
  const ink = $('.tabs__ink');
  const INK = { accueil: '#ff2fa8', menu: '#ffe23d', horaires: '#2ec8ff', livraison: '#ff2fa8' };

  function show(name, animate) {
    if (!VIEWS.includes(name)) name = 'accueil';
    views.forEach((v) => {
      const on = v.dataset.view === name;
      v.hidden = !on;
      v.classList.remove('is-entering');
      if (on && animate && !reduced) { void v.offsetWidth; v.classList.add('is-entering'); }
    });
    tabs.forEach((t, i) => {
      if (t.dataset.tab === name) {
        t.setAttribute('aria-current', 'page');
        ink.style.transform = `translateX(${i * 100}%)`;
        ink.style.background = INK[name];
        ink.style.boxShadow = `0 0 12px ${INK[name]}`;
      } else {
        t.removeAttribute('aria-current');
      }
    });
    window.scrollTo(0, 0);
    // Les apparitions déjà vues restent visibles ; on montre celles du nouvel onglet
    $$('[data-anim]', document.querySelector(`[data-view="${name}"]`)).forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight) el.classList.add('is-in');
    });
    onScroll();
  }
  // Les liens #accueil, #menu… changent d'onglet sans recharger la page
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const name = a.getAttribute('href').slice(1);
    if (!VIEWS.includes(name)) return;
    e.preventDefault();
    if (location.hash !== '#' + name) history.replaceState(null, '', '#' + name);
    show(name, true);
  });
  window.addEventListener('hashchange', () => show(location.hash.slice(1), true));
  show(location.hash.slice(1), false);

  /* ---------- Fenêtres ---------- */
  const modals = { order: $('#modal-order'), snap: $('#modal-snap') };
  let lastFocus = null;
  function openModal(name) {
    Object.values(modals).forEach((m) => { m.hidden = true; });
    const m = modals[name];
    lastFocus = document.activeElement;
    m.hidden = false;
    m.classList.remove('is-closing');
    document.body.classList.add('is-locked');
    const bar = $('.progress__bar', m);
    if (bar) { bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = ''; }
    setTimeout(() => $('.modal__x', m).focus({ preventScroll: true }), 60);
  }
  function closeModal(m) {
    if (!m || m.hidden) return;
    m.classList.add('is-closing');
    setTimeout(() => {
      m.hidden = true;
      m.classList.remove('is-closing');
      document.body.classList.remove('is-locked');
    }, reduced ? 0 : 280);
    if (lastFocus && lastFocus !== document.body) lastFocus.focus({ preventScroll: true });
  }
  $$('[data-open]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); openModal(b.dataset.open); }));
  $$('[data-close]').forEach((b) => b.addEventListener('click', () => closeModal(b.closest('.modal'))));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') Object.values(modals).forEach(closeModal);
  });

  // Message d'arrivée : commande en ligne en développement (une fois par visite)
  function welcome() {
    let seen = false;
    try { seen = !!sessionStorage.getItem('cn50-welcome'); sessionStorage.setItem('cn50-welcome', '1'); } catch (e) {}
    if (!seen) setTimeout(() => openModal('order'), 500);
  }

  /* ---------- Snap : ouvrir l'appli, sinon copier le pseudo ---------- */
  const copyBtn = $('[data-copy]');
  copyBtn.addEventListener('click', async () => {
    const label = 'Copier le pseudo';
    try {
      await navigator.clipboard.writeText(copyBtn.dataset.copy);
      copyBtn.textContent = 'Pseudo copié';
    } catch (e) {
      copyBtn.textContent = 'croustynight50';
    }
    setTimeout(() => { copyBtn.textContent = label; }, 2200);
  });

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
      statusText.textContent = until <= 3600 ? `Dans ${Math.ceil(until / 60)} min` : 'Ouvre à 19h';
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
  const datalist = $('#towns');
  datalist.innerHTML = TOWNS.map((t) => `<option value="${t}"></option>`).join('');

  const checker = $('[data-checker]');
  const result = $('[data-checker-result]');
  checker.addEventListener('submit', (e) => {
    e.preventDefault();
    const raw = checker.town.value.trim();
    const q = norm(raw);
    result.className = 'checker__result';
    result.textContent = '';
    if (q.length < 2) { result.textContent = 'Tape le nom de ta commune.'; return; }
    const hit = TOWNS.find((t) => norm(t) === q) || (q.length >= 4 && TOWNS.find((t) => norm(t).startsWith(q)));
    requestAnimationFrame(() => {
      if (hit) {
        result.classList.add('is-yes');
        result.innerHTML = `Oui, on livre à <b></b>. <a href="tel:+33744633620">Appelle pour commander</a>`;
        result.querySelector('b').textContent = hit;
      } else {
        result.classList.add('is-maybe');
        result.innerHTML = `Pas dans notre liste, mais appelle-nous au <a href="tel:+33744633620">${PHONE}</a>, on te répond tout de suite.`;
      }
    });
  });

  /* ---------- Retour haptique sur les boutons d'appel (Android) ---------- */
  $$('[data-call]').forEach((a) => a.addEventListener('click', () => { if (navigator.vibrate) navigator.vibrate(12); }));

  /* ---------- Partage ---------- */
  const shareBtn = $('[data-share]');
  shareBtn.addEventListener('click', async () => {
    const data = { title: 'Crousty Night 50', text: 'La box crousty à 10 €, livrée la nuit à Cherbourg et Valognes', url: location.href };
    try {
      if (navigator.share) { await navigator.share(data); return; }
      await navigator.clipboard.writeText(location.href);
      shareBtn.textContent = 'Lien copié';
      setTimeout(() => { shareBtn.textContent = 'Partager le site'; }, 2200);
    } catch (e) { /* partage annulé */ }
  });

  const year = $('[data-year]');
  if (year) year.textContent = new Date().getFullYear();
})();

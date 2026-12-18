/* Crousty Night 50 — interactions */
(() => {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PHONE = '07 44 63 36 20';

  /* ---------- Intro (une fois par session) ---------- */
  const loader = $('#loader');
  const introPlays = loader && !document.documentElement.classList.contains('no-intro') && !reduced;
  const startReveals = () => initReveals();

  if (introPlays) {
    document.body.classList.add('is-locked');
    setTimeout(() => {
      loader.classList.add('is-done');
      document.body.classList.remove('is-locked');
      try { sessionStorage.setItem('cn50-intro', '1'); } catch (e) {}
      setTimeout(startReveals, 250);
    }, 1900);
  } else {
    startReveals();
  }

  /* ---------- Apparitions au scroll ---------- */
  function initReveals() {
    const items = $$('[data-anim]');
    // Décalage en cascade entre éléments frères
    const groups = new Map();
    items.forEach((el) => {
      const p = el.parentElement;
      const i = groups.get(p) || 0;
      el.style.setProperty('--d', `${Math.min(i * 0.09, 0.45)}s`);
      groups.set(p, i + 1);
    });

    const extras = $$('.app-soon, .route');
    if (!('IntersectionObserver' in window) || reduced) {
      [...items, ...extras].forEach((el) => el.classList.add('is-in'));
      countUp($('[data-count]'));
      return;
    }
    // Un élément « spray » est entièrement masqué au départ : on observe son parent
    const watched = new Map();
    [...items, ...extras].forEach((el) => {
      const t = el.dataset.anim === 'spray' ? el.parentElement : el;
      watched.set(t, [...(watched.get(t) || []), el]);
    });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        (watched.get(e.target) || []).forEach((el) => {
          el.classList.add('is-in');
          if (el.matches('.box-price')) countUp($('[data-count]', el));
        });
        io.unobserve(e.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    watched.forEach((_, t) => io.observe(t));
  }

  function countUp(el) {
    if (!el) return;
    const target = +el.dataset.count;
    if (reduced) { el.textContent = target; return; }
    const t0 = performance.now(), dur = 900;
    const tick = (t) => {
      const k = Math.min((t - t0) / dur, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* ---------- Barre du haut, dock, parallaxe ---------- */
  const topbar = $('#topbar');
  const dock = $('#dock');
  const hero = $('.hero');
  const food = $('[data-parallax]');
  const ghost = $('.hero__ghost');
  let lastY = window.scrollY, ticking = false;

  function onScroll() {
    const y = window.scrollY;
    const heroH = hero ? hero.offsetHeight : 600;
    topbar.classList.toggle('is-solid', y > 20);
    const navOpen = $('#nav').classList.contains('is-open');
    topbar.classList.toggle('is-hidden', !navOpen && y > heroH * 0.5 && y > lastY + 2);
    if (y < lastY - 2) topbar.classList.remove('is-hidden');

    if (!reduced && y < heroH) {
      if (food) food.style.transform = `translate3d(0, ${y * +food.dataset.parallax}px, 0) rotate(${y * 0.02}deg)`;
      if (ghost) ghost.style.transform = `translateX(calc(-50% - ${y * 0.25}px)) rotate(-8deg)`;
    }
    lastY = y;
    ticking = false;
  }
  window.addEventListener('scroll', () => {
    if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });
  onScroll();

  // Le dock reste visible, sauf quand les gros boutons du hero sont à l'écran
  const heroCta = $('.hero__cta');
  if ('IntersectionObserver' in window && heroCta) {
    new IntersectionObserver(([e]) => dock.classList.toggle('is-visible', !e.isIntersecting), { threshold: 0.3 }).observe(heroCta);
  } else dock.classList.add('is-visible');

  /* ---------- Menu plein écran ---------- */
  const burger = $('#burger');
  const nav = $('#nav');
  function setNav(open) {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
    document.body.classList.toggle('is-locked', open);
    if (open) {
      nav.hidden = false;
      requestAnimationFrame(() => nav.classList.add('is-open'));
      topbar.classList.remove('is-hidden');
    } else {
      nav.classList.remove('is-open');
      setTimeout(() => { if (!nav.classList.contains('is-open')) nav.hidden = true; }, 600);
    }
  }
  burger.addEventListener('click', () => setNav(burger.getAttribute('aria-expanded') !== 'true'));
  $$('[data-nav]').forEach((a) => a.addEventListener('click', () => setNav(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setNav(false); });

  /* ---------- Horaires : 19h → 01h, heure de Paris ---------- */
  const OPEN = 19 * 3600, CLOSE = 1 * 3600, DAY = 86400;
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Paris', hour12: false, weekday: 'short',
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  });
  const WD = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

  function parisNow() {
    const p = Object.fromEntries(fmt.formatToParts(new Date()).map((x) => [x.type, x.value]));
    const h = +p.hour % 24;
    return { t: h * 3600 + +p.minute * 60 + +p.second, wd: WD[p.weekday] };
  }
  const pad = (n) => String(n).padStart(2, '0');
  const hms = (s) => `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;

  const statusEl = $('[data-status]');
  const statusText = $('[data-status-text]');
  const live = $('[data-live]');
  const liveState = $('[data-live-state]');
  const liveCount = $('[data-live-count]');
  const liveHint = $('[data-live-hint]');
  const weekItems = $$('[data-week] li');

  function updateHours() {
    const { t, wd } = parisNow();
    const open = t >= OPEN || t < CLOSE;
    // Après minuit, le service appartient encore à la veille
    const serviceDay = t < CLOSE ? (wd + 6) % 7 : wd;

    if (open) {
      const left = t >= OPEN ? DAY - t + CLOSE : CLOSE - t;
      statusText.textContent = left < 1800 ? `Ferme dans ${Math.ceil(left / 60)} min` : 'Ouvert';
      liveState.textContent = '🔥 On est ouverts, commande !';
      liveCount.textContent = hms(left);
      liveHint.textContent = 'avant la fermeture (01h)';
    } else {
      const until = OPEN - t;
      statusText.textContent = until <= 3600 ? `Dans ${Math.ceil(until / 60)} min` : 'Ouvre à 19h';
      liveState.textContent = '😴 Les friteuses chauffent…';
      liveCount.textContent = hms(until);
      liveHint.textContent = 'avant l’ouverture (19h)';
    }
    statusEl.classList.toggle('is-open', open);
    statusEl.classList.toggle('is-closed', !open);
    live.classList.toggle('is-open', open);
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
  const dl = $('#towns');
  TOWNS.forEach((t) => { const o = document.createElement('option'); o.value = t; dl.appendChild(o); });

  const checker = $('[data-checker]');
  const result = $('[data-checker-result]');
  checker.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = norm(checker.town.value);
    result.className = 'checker__result';
    result.textContent = '';
    if (q.length < 2) { result.textContent = 'Tape le nom de ta commune 👆'; return; }
    const hit = TOWNS.find((t) => norm(t) === q) || TOWNS.find((t) => norm(t).startsWith(q) && q.length >= 4);
    requestAnimationFrame(() => {
      if (hit) {
        result.classList.add('is-yes');
        result.innerHTML = `✅ Oui, on livre à <b>${hit}</b>&nbsp;! <a href="tel:+33744633620">Appelle pour commander</a>`;
        burst(window.innerWidth / 2, checker.getBoundingClientRect().top + 40, 5);
      } else {
        result.classList.add('is-maybe');
        result.innerHTML = `🤔 Pas dans notre liste, mais appelle-nous au <a href="tel:+33744633620">${PHONE}</a>, on te dit tout de suite.`;
      }
    });
  });

  /* ---------- Éclaboussures de bombe au toucher ---------- */
  const splatLayer = $('#splats');
  const COLORS = ['#ff2d95', '#ffe11a', '#ffffff'];
  function splat(x, y, size = 90) {
    if (reduced || splatLayer.childElementCount > 10) return;
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('class', 'tap-splat');
    s.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px;margin:${-size / 2}px 0 0 ${-size / 2}px;fill:${COLORS[(Math.random() * 3) | 0]};--r:${(Math.random() * 360) | 0}deg`;
    const u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    u.setAttribute('href', Math.random() > 0.5 ? '#splat-a' : '#splat-b');
    s.appendChild(u);
    splatLayer.appendChild(s);
    s.addEventListener('animationend', () => s.remove());
  }
  function burst(x, y, n) {
    for (let i = 0; i < n; i++) setTimeout(() => splat(x + (Math.random() - 0.5) * 220, y + (Math.random() - 0.5) * 120, 50 + Math.random() * 60), i * 70);
  }
  document.addEventListener('pointerdown', (e) => {
    if (e.target.closest('a, button, input, label, .nav')) return;
    splat(e.clientX, e.clientY);
  }, { passive: true });

  // Petit retour haptique sur les boutons d'appel (Android)
  $$('[data-call]').forEach((a) => a.addEventListener('click', (e) => {
    if (navigator.vibrate) navigator.vibrate(15);
    const r = a.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, 3);
  }));

  /* ---------- Partage ---------- */
  const shareBtn = $('[data-share]');
  shareBtn.addEventListener('click', async () => {
    const data = { title: 'Crousty Night 50', text: 'La box crousty à 10 €, livrée la nuit à Cherbourg et Valognes 🔥', url: location.href };
    try {
      if (navigator.share) { await navigator.share(data); return; }
      await navigator.clipboard.writeText(location.href);
      shareBtn.textContent = 'Lien copié ✔';
      setTimeout(() => { shareBtn.textContent = 'Partager le site'; }, 2200);
    } catch (e) { /* partage annulé */ }
  });

  const year = $('[data-year]');
  if (year) year.textContent = new Date().getFullYear();
})();

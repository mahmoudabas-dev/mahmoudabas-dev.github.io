/* ============================================================
   TED WEB — scene, parallax, reveals, language, certifications
   English is the default; Arabic is the secondary language.
   ============================================================ */
(() => {
  'use strict';

  /* ───────────── certifications data hook ─────────────
     Add a real certificate here and the section appears on the
     live page with no other change. Leave it empty and the whole
     section stays hidden.
     Example:
       { title: 'Meta Front-End Developer', issuer: 'Coursera', year: '2026',
         url: 'https://coursera.org/verify/XXXX' },
  */
  const CERTIFICATIONS = [];

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ───────────── language ───────────── */
  const COPY = {
    en: {
      lang: 'en', dir: 'ltr', toggle: 'عربي',
      title: 'Mahmoud Ahmed — Web Developer · TED WEB',
      desc: 'Mahmoud Ahmed (TED WEB) — web developer in Egypt. I build fast, clean websites for shops and small businesses, in Arabic and English.'
    },
    ar: {
      lang: 'ar', dir: 'rtl', toggle: 'EN',
      title: 'محمود أحمد — TED WEB · مطوّر مواقع',
      desc: 'محمود أحمد (TED WEB) — مطوّر مواقع من مصر. ببني مواقع سريعة ونضيفة للمحلات والشركات الصغيرة، بالعربي والإنجليزي.'
    }
  };

  const root = document.documentElement;
  const langBtn = document.getElementById('lang');
  const descTag = document.querySelector('meta[name="description"]');

  function applyLang(code, persist) {
    const c = COPY[code] || COPY.en;
    root.setAttribute('lang', c.lang);
    root.setAttribute('dir', c.dir);
    document.title = c.title;
    if (descTag) descTag.setAttribute('content', c.desc);
    if (langBtn) langBtn.textContent = c.toggle;
    if (persist) { try { localStorage.setItem('tedweb:lang', c.lang); } catch (e) {} }
  }

  let start = 'en';
  const q = new URLSearchParams(location.search).get('lang');
  if (q === 'ar' || q === 'en') start = q;
  else { try { start = localStorage.getItem('tedweb:lang') || 'en'; } catch (e) {} }
  applyLang(start, false);

  if (langBtn) {
    langBtn.addEventListener('click', () => {
      applyLang(root.getAttribute('lang') === 'ar' ? 'en' : 'ar', true);
    });
  }

  /* ───────────── header ───────────── */
  const top = document.getElementById('topbar');
  const onScroll = () => { if (top) top.classList.toggle('scrolled', scrollY > 24); };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ───────────── section reveals ─────────────
     Content is only hidden when .js-reveal is set by the inline head
     script (JS + IntersectionObserver present). Three safety layers:
     the observer, an on-load sweep of anything already on screen, and a
     hard timer that shows everything if the observer never fired. */
  const revealables = Array.from(document.querySelectorAll('.reveal'));
  const showAll = () => revealables.forEach((el) => el.classList.add('in'));
  const showOnScreen = () => revealables.forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.top < innerHeight * 1.02 && r.bottom > -40) el.classList.add('in');
  });

  if ('IntersectionObserver' in window && root.classList.contains('js-reveal')) {
    let fired = 0;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { fired++; en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.06 });
    revealables.forEach((el) => io.observe(el));
    showOnScreen();
    addEventListener('load', showOnScreen);
    setTimeout(showOnScreen, 1200);
    setTimeout(() => { if (!fired) showAll(); }, 3000);
  } else {
    showAll();
  }

  /* ───────────── certifications render ───────────── */
  const certSection = document.querySelector('[data-certs]');
  const certList = document.querySelector('[data-certs-list]');
  const certCount = document.querySelector('[data-certs-count]');
  if (certSection && certList && CERTIFICATIONS.length) {
    CERTIFICATIONS.forEach((c) => {
      const li = document.createElement('li');
      const title = document.createElement('span');
      title.className = 'cert-title';
      title.textContent = c.title || '';
      li.appendChild(title);
      const issuer = document.createElement('span');
      issuer.className = 'cert-issuer';
      issuer.textContent = c.issuer || '';
      li.appendChild(issuer);
      const year = document.createElement('span');
      year.className = 'cert-year';
      year.textContent = c.year || '';
      li.appendChild(year);
      if (c.url) {
        const link = document.createElement('a');
        link.href = c.url; link.target = '_blank'; link.rel = 'noopener';
        link.setAttribute('aria-label', c.title || 'certificate');
        link.appendChild(li);
        certList.appendChild(link);
      } else {
        certList.appendChild(li);
      }
    });
    if (certCount) certCount.textContent = String(CERTIFICATIONS.length).padStart(2, '0');
    certSection.hidden = false;
    certSection.querySelectorAll('.reveal').forEach((el) => el.classList.add('in'));
  }

  /* ───────────── work tiles: image follows the cursor ───────────── */
  if (!reduceMotion && matchMedia('(hover: hover)').matches) {
    document.querySelectorAll('[data-tilt]').forEach((tile) => {
      const img = tile.querySelector('.tile-shot img');
      if (!img) return;
      tile.addEventListener('pointermove', (ev) => {
        const r = tile.getBoundingClientRect();
        const x = (ev.clientX - r.left) / r.width - 0.5;
        const y = (ev.clientY - r.top) / r.height - 0.5;
        img.style.setProperty('--mx', (x * -14).toFixed(1) + 'px');
        img.style.setProperty('--my', (y * -10).toFixed(1) + 'px');
      }, { passive: true });
      tile.addEventListener('pointerleave', () => {
        img.style.setProperty('--mx', '0px');
        img.style.setProperty('--my', '0px');
      });
    });
  }

  /* ───────────── hero: starfield + parallax ───────────── */
  const hero = document.getElementById('hero');
  const canvas = document.getElementById('stars');
  const figure = document.getElementById('heroFigure');
  const copy = document.getElementById('heroCopy');
  const neb = document.querySelector('.nebula');
  if (!hero || !canvas || !figure || !copy) return;

  const ctx = canvas.getContext('2d', { alpha: true });
  const LAYERS = [
    { n: 0.5, r: 0.55, a: 0.42, depth: 0.35, speed: 2.2 },
    { n: 0.32, r: 0.85, a: 0.6, depth: 0.7, speed: 4.4 },
    { n: 0.18, r: 1.25, a: 0.85, depth: 1.15, speed: 7.2 }
  ];
  let W = 0, H = 0, dpr = 1, stars = [];
  let tmx = 0, tmy = 0, mx = 0, my = 0;      /* pointer, -0.5..0.5 */
  let scrollShift = 0, tscroll = 0;
  let raf = 0, last = 0, live = true;

  function build() {
    const rect = hero.getBoundingClientRect();
    W = Math.max(320, Math.round(rect.width));
    H = Math.max(420, Math.round(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    /* cap the total so a mid-range phone stays smooth */
    const budget = W < 700 ? 190 : W < 1100 ? 300 : 430;
    stars = [];
    LAYERS.forEach((L, li) => {
      const count = Math.max(14, Math.round(budget * L.n));
      for (let i = 0; i < count; i++) {
        stars.push({
          x: Math.random() * W,
          y: Math.random() * H,
          r: L.r * (0.6 + Math.random() * 0.9),
          a: L.a * (0.55 + Math.random() * 0.45),
          depth: L.depth,
          speed: L.speed * (0.6 + Math.random() * 0.8),
          layer: li
        });
      }
    });
  }

  function draw(dt) {
    ctx.clearRect(0, 0, W, H);
    const drift = Math.min(dt, 50) / 1000;
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      s.y += s.speed * drift;
      if (s.y > H + 4) { s.y = -4; s.x = Math.random() * W; }
      let x = s.x + mx * 46 * s.depth;
      let y = s.y + my * 34 * s.depth + scrollShift * s.depth;
      if (x < -6) x += W + 12; else if (x > W + 6) x -= W + 12;
      if (y < -8) y += H + 16; else if (y > H + 8) y -= H + 16;
      const a = s.a * (0.82 + 0.18 * Math.sin((s.x + s.y) * 0.01 + last * 0.0002));
      ctx.globalAlpha = a;
      ctx.fillStyle = s.layer === 2 ? '#dce8ff' : '#b9cdf0';
      ctx.beginPath();
      ctx.arc(x, y, s.r, 0, 6.2832);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function frame(ts) {
    if (!last) last = ts;
    const dt = ts - last;
    last = ts;
    mx += (tmx - mx) * 0.06;
    my += (tmy - my) * 0.06;
    scrollShift += (tscroll - scrollShift) * 0.08;

    /* portrait and copy move at different rates: depth, not a slideshow */
    figure.style.transform =
      'translate3d(' + (mx * -22).toFixed(2) + 'px,' + (my * -14 + scrollShift * 0.16).toFixed(2) + 'px,0)';
    copy.style.transform =
      'translate3d(' + (mx * 9).toFixed(2) + 'px,' + (my * 6 + scrollShift * 0.06).toFixed(2) + 'px,0)';
    if (neb) neb.style.transform = 'translate3d(' + (mx * -34).toFixed(2) + 'px,' + (my * -18).toFixed(2) + 'px,0)';

    draw(dt);
    raf = requestAnimationFrame(frame);
  }

  function startScene() {
    if (raf || reduceMotion) return;
    last = 0;
    raf = requestAnimationFrame(frame);
  }
  function stopScene() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
  }

  build();

  if (reduceMotion) {
    /* static, calm: one frame of stars, no loop */
    ctx.clearRect(0, 0, W, H);
    stars.forEach((s) => {
      ctx.globalAlpha = s.a * 0.8;
      ctx.fillStyle = '#b9cdf0';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.2832); ctx.fill();
    });
    ctx.globalAlpha = 1;
  } else {
    if (matchMedia('(hover: hover)').matches) {
      addEventListener('pointermove', (ev) => {
        tmx = ev.clientX / innerWidth - 0.5;
        tmy = ev.clientY / innerHeight - 0.5;
      }, { passive: true });
    }
    addEventListener('scroll', () => {
      tscroll = -Math.min(scrollY, innerHeight * 1.2) * 0.22;
    }, { passive: true });

    /* only burn frames while the hero is on screen */
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((es) => {
        es.forEach((e) => { live = e.isIntersecting; live ? startScene() : stopScene(); });
      }, { threshold: 0 }).observe(hero);
    } else {
      startScene();
    }
    document.addEventListener('visibilitychange', () => {
      document.hidden ? stopScene() : (live && startScene());
    });

    let rz;
    addEventListener('resize', () => {
      clearTimeout(rz);
      rz = setTimeout(() => { build(); if (!raf) startScene(); }, 200);
    });
  }
})();

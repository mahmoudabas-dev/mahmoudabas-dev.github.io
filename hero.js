/* TED WEB — hero reveal + continuous motion, language switch, page behaviours */
(() => {
  const html = document.documentElement;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ───────── language ───────── */
  const btn = document.getElementById('lang');
  const metaDesc = document.querySelector('meta[name="description"]');
  const copy = {
    ar: {
      title: 'محمود أحمد — TED WEB · تطوير مواقع',
      desc: 'مطوّر مواقع من مصر. أبني مواقع عربية وإنجليزية سريعة وواضحة للمحلات والشركات الصغيرة في السعودية.',
      wa: 'https://wa.me/201061878488?text=' + encodeURIComponent('السلام عليكم، شفت موقعك وعايز أتكلم معاك عن موقع لشغلي.')
    },
    en: {
      title: 'Mahmoud Ahmed — TED WEB · Web developer',
      desc: 'Web developer based in Egypt. I build fast, clear websites in Arabic and English for shops and small businesses in Saudi Arabia.',
      wa: 'https://wa.me/201061878488?text=' + encodeURIComponent('Hi Mahmoud, I saw your site and I would like to talk about a website for my business.')
    }
  };

  function applyLang(lang, save) {
    html.setAttribute('lang', lang);
    html.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    if (btn) btn.textContent = lang === 'ar' ? 'EN' : 'عربي';
    document.title = copy[lang].title;
    if (metaDesc) metaDesc.setAttribute('content', copy[lang].desc);
    const wa = document.getElementById('ch-wa');
    if (wa) wa.href = copy[lang].wa;
    if (save) { try { localStorage.setItem('tedweb:lang', lang); } catch (e) {} }
  }

  let initial = 'ar';
  try {
    const q = new URLSearchParams(location.search).get('lang');
    const saved = localStorage.getItem('tedweb:lang');
    if (q === 'en' || q === 'ar') initial = q;
    else if (saved === 'en' || saved === 'ar') initial = saved;
  } catch (e) {}
  applyLang(initial, false);

  if (btn) {
    btn.addEventListener('click', () => {
      applyLang(html.getAttribute('lang') === 'ar' ? 'en' : 'ar', true);
    });
  }

  /* ───────── header ───────── */
  const top = document.querySelector('.top');
  const onScroll = () => { if (top) top.classList.toggle('scrolled', scrollY > 24); };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ───────── section reveals ─────────
     Content is only ever hidden when .js-reveal is on <html>, which the inline
     head script sets when IntersectionObserver exists. Three layers of safety:
     the observer, an on-load sweep of anything already on screen, and a hard
     timer that shows everything if the observer never fired. */
  const revealables = Array.from(document.querySelectorAll('.reveal'));
  const showAll = () => revealables.forEach((el) => el.classList.add('in'));
  const showOnScreen = () => revealables.forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.top < innerHeight * 1.02 && r.bottom > -40) el.classList.add('in');
  });

  if ('IntersectionObserver' in window && document.documentElement.classList.contains('js-reveal')) {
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

  /* ───────── hero: particles + continuous parallax ───────── */
  const canvas = document.getElementById('dust');
  const stagePortrait = document.querySelector('.stage-portrait');
  const shapeWrap = document.querySelector('.shape-wrap');
  const stageType = document.querySelector('.stage-type');
  const hero = document.getElementById('hero');
  const img = document.querySelector('.portrait');
  if (!canvas || !stagePortrait || !img) return;

  const ctx = canvas.getContext('2d');
  const SRC = { w: 1229, h: 1280 };
  const COUNT_CAP = 7600;
  let pts = [];
  let W = 0, H = 0, dpr = 1;
  let t0 = 0, raf = 0, live = true;
  let px = 0, py = 0, tpx = 0, tpy = 0;
  let mx = 0, my = 0, tmx = 0, tmy = 0, scrollShift = 0;

  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

  function objectPosition() {
    const op = getComputedStyle(img).objectPosition || '50% 10%';
    const parts = op.split(' ').map((v) => parseFloat(v) / 100);
    return { ox: isNaN(parts[0]) ? 0.5 : parts[0], oy: isNaN(parts[1]) ? 0.1 : parts[1] };
  }

  function layout() {
    const r = stagePortrait.getBoundingClientRect();
    if (!r.width || !r.height) return;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const { ox, oy } = objectPosition();
    const s = Math.max(W / SRC.w, H / SRC.h);
    const dw = SRC.w * s, dh = SRC.h * s;
    const offX = (W - dw) * ox, offY = (H - dh) * oy;

    for (const p of pts) {
      p.tx = offX + p.x * s;
      p.ty = offY + p.y * s;
      const rad = p.rad * (W < 700 ? 0.55 : 1);
      p.sx = p.tx + Math.cos(p.ang) * rad;
      p.sy = p.ty + Math.sin(p.ang) * rad;
    }
  }

  function frame(now) {
    if (!live) return;
    raf = requestAnimationFrame(frame);
    if (!t0) t0 = now;
    const t = now - t0;

    /* eased pointer + scroll offsets, shared by every layer */
    px += (tpx - px) * 0.06;
    py += (tpy - py) * 0.06;
    mx += (tmx - mx) * 0.05;
    my += (tmy - my) * 0.05;

    if (stagePortrait) {
      stagePortrait.style.transform =
        'translate3d(' + (mx * -16).toFixed(2) + 'px,' + (my * -10 + scrollShift).toFixed(2) + 'px,0)';
    }
    if (shapeWrap) {
      shapeWrap.style.transform =
        'translate3d(' + (mx * -30).toFixed(2) + 'px,' + (my * -20 + scrollShift * 0.55).toFixed(2) + 'px,0)';
    }
    if (stageType) {
      stageType.style.transform =
        'translate3d(' + (mx * 7).toFixed(2) + 'px,' + (my * 5).toFixed(2) + 'px,0)';
    }

    if (!pts.length) return;
    ctx.clearRect(0, 0, W, H);

    const settled = clamp01((t - 2400) / 900);
    const baseAlpha = 1 - settled * 0.52;
    const buckets = [[], [], [], [], [], []];

    for (const p of pts) {
      const e = easeOut(clamp01((t - p.delay) / 950));
      if (e <= 0) continue;
      const driftX = settled > 0 ? Math.sin(now * 0.00055 + p.ph) * 1.5 * settled : 0;
      const driftY = settled > 0 ? Math.cos(now * 0.00042 + p.ph * 1.3) * 1.1 * settled : 0;
      const x = p.sx + (p.tx - p.sx) * e + driftX + px * p.z;
      const y = p.sy + (p.ty - p.sy) * e + driftY + py * p.z;
      if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
      buckets[p.b].push(x, y, e);
    }

    for (let b = 0; b < 6; b++) {
      const arr = buckets[b];
      if (!arr.length) continue;
      const a = baseAlpha * (0.2 + b * 0.125);
      ctx.fillStyle = 'rgba(214,232,255,' + a.toFixed(3) + ')';
      for (let i = 0; i < arr.length; i += 3) {
        const size = 0.7 + arr[i + 2] * 0.9;
        ctx.fillRect(arr[i], arr[i + 1], size, size);
      }
    }
  }

  function start() {
    layout();
    t0 = 0;
    raf = requestAnimationFrame(frame);
  }

  fetch('assets/points.json')
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((data) => {
      const all = data.p || [];
      const narrow = innerWidth < 700;
      let step = all.length > COUNT_CAP ? Math.ceil(all.length / COUNT_CAP) : 1;
      if (narrow) step = Math.max(step, 2);
      for (let i = 0; i < all.length; i += step) {
        const [x, y, l] = all[i];
        pts.push({
          x, y,
          b: Math.min(5, Math.floor(l / 43)),
          ang: Math.random() * Math.PI * 2,
          rad: 260 + Math.random() * 620,
          ph: Math.random() * Math.PI * 2,
          z: 0.35 + Math.random() * 0.65,
          delay: 140 + (y / SRC.h) * 520 + Math.random() * 220
        });
      }
      start();
    })
    .catch(() => {
      /* without the point cloud the portrait still reveals and still breathes */
      if (!reduceMotion) raf = requestAnimationFrame(frame);
    });

  if (reduceMotion) {
    if (canvas) canvas.style.display = 'none';
    return;
  }

  /* pointer parallax */
  if (matchMedia('(hover: hover)').matches) {
    addEventListener('pointermove', (ev) => {
      tmx = ev.clientX / innerWidth - 0.5;
      tmy = ev.clientY / innerHeight - 0.5;
      tpx = tmx * 18;
      tpy = tmy * 12;
    }, { passive: true });
  }

  /* scroll parallax: the portrait drifts slower than the page */
  addEventListener('scroll', () => {
    const y = Math.min(scrollY, innerHeight * 1.4);
    scrollShift = -y * 0.06;
    tpx = (tmx * 18) - 0;
  }, { passive: true });

  /* pause the canvas work when the hero is off screen */
  if ('IntersectionObserver' in window && hero) {
    const hio = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting && !live) { live = true; raf = requestAnimationFrame(frame); }
        else if (!en.isIntersecting && live) { live = false; cancelAnimationFrame(raf); }
      });
    }, { threshold: 0 });
    hio.observe(hero);
  }

  let rt;
  addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(layout, 220);
  });
})();

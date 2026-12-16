/* MLBM — site interactions. Requires gsap, ScrollTrigger and Lenis (loaded before this file). */
(() => {
  const d = document, root = d.documentElement, body = d.body;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  root.classList.remove('no-js');
  if (reduce) root.classList.add('reduced-motion');
  const hasGsap = typeof gsap !== 'undefined';
  if (hasGsap && typeof ScrollTrigger !== 'undefined') gsap.registerPlugin(ScrollTrigger);

  /* ---------------- Smooth scroll ---------------- */
  let lenis = null;
  if (!reduce && typeof Lenis !== 'undefined') {
    lenis = new Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
    window.mlbmLenis = lenis;
    if (hasGsap) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = t => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf);
    }
    d.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
      const id = a.getAttribute('href'); if (id.length < 2) return;
      const t = d.querySelector(id); if (!t) return;
      e.preventDefault(); lenis.scrollTo(t, { offset: -40 });
    }));
  }
  const stopScroll = () => { lenis ? lenis.stop() : (body.style.overflow = 'hidden'); };
  const startScroll = () => { lenis ? lenis.start() : (body.style.overflow = ''); };

  /* ---------------- Split headings into rising words ---------------- */
  function splitWords(el) {
    const walk = node => {
      [...node.childNodes].forEach(ch => {
        if (ch.nodeType === 3) {
          const frag = d.createDocumentFragment();
          ch.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(' '); return; }
            const outer = d.createElement('span'); outer.className = 'reveal-line'; outer.style.display = 'inline-block';
            const inner = d.createElement('span'); inner.className = 'reveal-line_inner'; inner.textContent = part;
            outer.append(inner); frag.append(outer);
          });
          ch.replaceWith(frag);
        } else if (ch.nodeType === 1 && ch.tagName !== 'BR') walk(ch);
      });
    };
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    walk(el);
    return el.querySelectorAll('.reveal-line_inner');
  }

  /* ---------------- Preloader + intro ---------------- */
  const pre = d.querySelector('.preloader_component');
  const introHeadings = [...d.querySelectorAll('[data-intro]')];
  const introWords = introHeadings.map(h => splitWords(h));
  const playIntro = () => {
    root.classList.add('is-loaded');
    d.dispatchEvent(new CustomEvent('mlbm:intro'));
    if (!hasGsap || reduce) return;
    introWords.forEach((w, i) => gsap.fromTo(w, { yPercent: 110 }, { yPercent: 0, duration: 1.3, ease: 'expo.out', stagger: .045, delay: .05 + i * .1 }));
    gsap.fromTo('[data-intro-fade]', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out', stagger: .08, delay: .35 });
  };
  if (pre && hasGsap && !reduce && !sessionStorage.getItem('mlbm-seen')) {
    sessionStorage.setItem('mlbm-seen', '1');
    introWords.forEach(w => gsap.set(w, { yPercent: 110 }));
    gsap.set('[data-intro-fade]', { opacity: 0 });
    stopScroll();
    const counter = pre.querySelector('.preloader_counter'), state = { v: 0 };
    const tl = gsap.timeline();
    tl.fromTo(pre.querySelector('.preloader_ink'), { scaleY: 0 }, { scaleY: 1, duration: .9, ease: 'expo.out' })
      .fromTo(pre.querySelector('.preloader_gold'), { scaleY: 0 }, { scaleY: 1, duration: 1, ease: 'expo.out' }, '-=.45')
      .to(state, { v: 100, duration: 1.6, ease: 'power2.inOut', onUpdate: () => counter.textContent = String(Math.round(state.v)).padStart(3, '0') }, 0)
      .to(pre.querySelector('.preloader_bar'), { scaleX: 1, duration: 1.6, ease: 'power2.inOut' }, 0)
      .to(pre.querySelector('.preloader_mark'), { y: -30, opacity: 0, duration: .5, ease: 'power2.in' }, '+=.1')
      .to(pre, { yPercent: -100, duration: 1, ease: 'expo.inOut', onStart: playIntro, onComplete: () => { pre.remove(); startScroll(); } }, '-=.2');
  } else {
    if (pre) pre.remove();
    playIntro();
  }

  /* ---------------- Navbar ---------------- */
  const nav = d.querySelector('.navbar_component');
  const lightSections = [...d.querySelectorAll('[data-nav="light"]')];
  let lastY = 0;
  const onScroll = () => {
    const y = window.scrollY;
    if (!nav) return;
    nav.classList.toggle('is-scrolled', y > 40);
    if (!body.classList.contains('is-menu-open')) nav.classList.toggle('is-hidden', y > lastY && y > 400);
    lastY = y;
    const probe = 30;
    nav.classList.toggle('is-light', lightSections.some(s => { const r = s.getBoundingClientRect(); return r.top <= probe && r.bottom >= probe; }));
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------------- Right side drawer ---------------- */
  const drawer = d.querySelector('.menu-drawer_component');
  const openBtn = d.querySelector('.navbar_menu-button');
  if (drawer && openBtn) {
    const closeBtn = drawer.querySelector('.menu-drawer_close');
    const links = drawer.querySelectorAll('.menu-drawer_link-inner');
    links.forEach((l, i) => l.style.transitionDelay = `${.18 + i * .06}s`);
    const setOpen = open => {
      body.classList.toggle('is-menu-open', open);
      openBtn.setAttribute('aria-expanded', String(open));
      drawer.setAttribute('aria-hidden', String(!open));
      drawer.inert = !open;
      if (open) { stopScroll(); nav && nav.classList.remove('is-hidden'); setTimeout(() => closeBtn.focus(), 350); }
      else { startScroll(); links.forEach(l => { l.style.transitionDelay = '0s'; }); setTimeout(() => links.forEach((l, i) => l.style.transitionDelay = `${.18 + i * .06}s`), 900); openBtn.focus(); }
    };
    drawer.inert = true;
    openBtn.addEventListener('click', () => setOpen(true));
    closeBtn.addEventListener('click', () => setOpen(false));
    drawer.querySelector('.menu-drawer_overlay').addEventListener('click', () => setOpen(false));
    d.addEventListener('keydown', e => { if (e.key === 'Escape' && body.classList.contains('is-menu-open')) setOpen(false); });
  }

  /* ---------------- Scroll reveals ---------------- */
  if (hasGsap && !reduce) {
    d.querySelectorAll('[data-reveal]').forEach(el => {
      gsap.to(el, { opacity: 1, y: 0, duration: 1.2, ease: 'expo.out', delay: (+el.dataset.reveal || 0) * .08,
        scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
    });
    d.querySelectorAll('[data-split]').forEach(el => {
      const words = splitWords(el);
      gsap.fromTo(words, { yPercent: 110 }, { yPercent: 0, duration: 1.2, ease: 'expo.out', stagger: .035, scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
    });
    // Statement: words light up as you read
    d.querySelectorAll('.statement_text').forEach(el => {
      const walk = node => [...node.childNodes].forEach(ch => {
        if (ch.nodeType === 3) {
          const frag = d.createDocumentFragment();
          ch.textContent.split(/(\s+)/).forEach(p => { if (!p) return; if (/^\s+$/.test(p)) { frag.append(' '); return; } const s = d.createElement('span'); s.className = 'word'; s.textContent = p; frag.append(s); });
          ch.replaceWith(frag);
        } else if (ch.nodeType === 1) walk(ch);
      });
      walk(el);
      gsap.to(el.querySelectorAll('.word'), { opacity: 1, stagger: .05, ease: 'none', scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 45%', scrub: true } });
    });
    // Parallax
    d.querySelectorAll('[data-parallax]').forEach(el => {
      gsap.fromTo(el, { yPercent: -(+el.dataset.parallax || 10) }, { yPercent: +el.dataset.parallax || 10, ease: 'none', scrollTrigger: { trigger: el.parentElement, scrub: true } });
    });
    // Case-study browser tilts in like a screen being placed on the desk
    d.querySelectorAll('[data-tilt-in]').forEach(el => {
      gsap.fromTo(el, { rotateX: 24, scale: .9, transformPerspective: 1600 }, { rotateX: 0, scale: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 95%', end: 'top 35%', scrub: true } });
    });
    // Count-up numbers
    d.querySelectorAll('[data-count]').forEach(el => {
      const end = +el.dataset.count, o = { v: 0 };
      gsap.to(o, { v: end, duration: 1.8, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true }, onUpdate: () => el.textContent = String(Math.round(o.v)).padStart(2, '0') });
    });
  } else {
    d.querySelectorAll('.statement_text').forEach(el => el.style.opacity = 1);
  }

  /* ---------------- Process: pinned horizontal scroll ---------------- */
  const track = d.querySelector('.process_track');
  if (track && hasGsap && !reduce && matchMedia('(min-width: 768px)').matches) {
    gsap.to(track, {
      x: () => -(track.scrollWidth - innerWidth + 80), ease: 'none',
      scrollTrigger: { trigger: '.section_process', start: 'top top', end: () => '+=' + (track.scrollWidth - innerWidth), pin: true, scrub: 1, invalidateOnRefresh: true }
    });
  } else if (track) { track.parentElement.style.overflowX = 'auto'; }

  /* ---------------- Cursor label ---------------- */
  const cursor = d.querySelector('.cursor_component');
  let cx = innerWidth / 2, cy = innerHeight / 2, tx = cx, ty = cy;
  if (cursor && finePointer) {
    addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; });
    const loop = () => { cx += (tx - cx) * .2; cy += (ty - cy) * .2; cursor.style.translate = `${cx}px ${cy}px`; requestAnimationFrame(loop); }; loop();
    d.querySelectorAll('[data-cursor]').forEach(el => {
      el.addEventListener('pointerenter', () => { cursor.textContent = el.dataset.cursor; cursor.classList.add('is-active'); });
      el.addEventListener('pointerleave', () => cursor.classList.remove('is-active'));
    });
  }

  /* ---------------- Work cards: image → hover video → preview ---------------- */
  const cards = [...d.querySelectorAll('.work-card_component')];
  cards.forEach(card => {
    const media = card.querySelector('.work-card_media');
    const stop = () => { media.style.setProperty('--rx', '0deg'); media.style.setProperty('--ry', '0deg'); };
    if (finePointer) {
      card.addEventListener('pointerleave', stop);
      card.addEventListener('pointermove', e => {
        const r = media.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
        media.style.setProperty('--ry', `${px * 7}deg`); media.style.setProperty('--rx', `${-py * 7}deg`);
      });
    }
    card.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
      e.preventDefault(); openPreview(card);
    });
  });

  // Case-study walkthrough videos play only while on screen
  if ('IntersectionObserver' in window) {
    const vio = new IntersectionObserver(es => es.forEach(en => { const v = en.target; if (en.isIntersecting && !reduce) v.play().catch(() => {}); else v.pause(); }), { threshold: .25 });
    d.querySelectorAll('[data-autoplay]').forEach(v => vio.observe(v));
  }

  /* ---------------- Website preview modal ---------------- */
  const modal = d.querySelector('.preview-modal_component');
  let lastCard = null;
  function openPreview(card) {
    if (!modal) { location.href = card.href; return; }
    lastCard = card;
    const p = card.dataset;
    modal.querySelector('.preview-modal_title').textContent = p.name;
    modal.querySelector('.preview-modal_meta').textContent = p.category + ' · ' + p.industry;
    modal.querySelector('.preview-modal_url-text').textContent = p.url ? p.url.replace(/^https?:\/\//, '').replace(/\/$/, '') : p.slug + ' — private preview';
    const stage = modal.querySelector('.preview-modal_stage');
    const v = stage.querySelector('video');
    stage.classList.remove('is-ready');
    v.poster = p.poster; v.src = p.preview; v.currentTime = 0;
    v.oncanplay = () => stage.classList.add('is-ready');
    if (!reduce) v.play().catch(() => {});
    const live = modal.querySelector('[data-preview-live]');
    if (p.url) { live.href = p.url; live.hidden = false; } else { live.hidden = true; live.removeAttribute('href'); }
    modal.querySelector('[data-preview-case]').href = card.getAttribute('href');
    modal.classList.add('is-open'); modal.setAttribute('aria-hidden', 'false'); modal.inert = false;
    stopScroll(); body.style.overflow = 'hidden';
    setTimeout(() => modal.querySelector('.preview-modal_close').focus(), 50);
  }
  function closePreview() {
    if (!modal || !modal.classList.contains('is-open')) return;
    const mv = modal.querySelector('.preview-modal_stage video'); mv.pause();
    modal.classList.remove('is-open'); modal.setAttribute('aria-hidden', 'true'); modal.inert = true;
    body.style.overflow = ''; startScroll();
    if (lastCard) lastCard.focus({ preventScroll: true });
  }
  if (modal) {
    modal.inert = true;
    modal.querySelector('.preview-modal_overlay').addEventListener('click', closePreview);
    modal.querySelector('.preview-modal_close').addEventListener('click', closePreview);
    d.addEventListener('keydown', e => { if (e.key === 'Escape') closePreview(); });
  }

  /* ---------------- Work filters ---------------- */
  const filterBtns = d.querySelectorAll('.work-filter_button');
  filterBtns.forEach(btn => btn.addEventListener('click', () => {
    filterBtns.forEach(b => { b.classList.toggle('is-active', b === btn); b.setAttribute('aria-pressed', String(b === btn)); });
    const f = btn.dataset.filter;
    cards.forEach(c => c.classList.toggle('is-filtered-out', f !== 'all' && c.dataset.cat !== f));
    if (hasGsap && !reduce) gsap.fromTo(cards.filter(c => !c.classList.contains('is-filtered-out')), { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .8, ease: 'expo.out', stagger: .04 });
    if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
  }));

  /* ---------------- Services hover image ---------------- */
  const hover = d.querySelector('.services_hover-image');
  if (hover && finePointer) {
    const imgs = hover.querySelectorAll('img');
    let hx = 0, hy = 0, mx = 0, my = 0, running = false;
    const follow = () => { hx += (mx - hx) * .16; hy += (my - hy) * .16; hover.style.left = hx + 'px'; hover.style.top = hy + 'px'; if (running) requestAnimationFrame(follow); };
    d.querySelectorAll('.services_item').forEach((item, i) => {
      item.addEventListener('pointerenter', e => { imgs.forEach((im, j) => im.classList.toggle('is-active', j === i)); hover.classList.add('is-visible'); if (!running) { running = true; hx = mx = e.clientX; hy = my = e.clientY; follow(); } });
      item.addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; });
      item.addEventListener('pointerleave', () => { hover.classList.remove('is-visible'); running = false; });
    });
  }

  /* ---------------- Contact form → Google Sheet (Apps Script) ---------------- */
  const form = d.querySelector('#inquiry-form');
  if (form) {
    const btn = form.querySelector('[type="submit"]'), label = btn.querySelector('.button_text'), status = form.querySelector('.form_status');
    const original = label.textContent, endpoint = form.getAttribute('action');
    const say = (t, tone) => { status.innerHTML = t; status.dataset.tone = tone || ''; };
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const invalid = [...form.querySelectorAll('input, select, textarea')].filter(f => f.name !== '_honey' && !f.checkValidity());
      form.querySelectorAll('.is-invalid').forEach(f => f.classList.remove('is-invalid'));
      if (invalid.length) { invalid.forEach(f => f.classList.add('is-invalid')); say(invalid[0].type === 'checkbox' ? 'Please agree to the Service Terms to continue.' : 'Please complete the highlighted fields.', 'error'); invalid[0].focus(); return; }
      const data = new URLSearchParams(new FormData(form)); data.append('page', location.href.split('#')[0]);
      btn.disabled = true; label.textContent = 'Sending…'; say('Submitting your inquiry. Please keep this page open.');
      try {
        await Promise.all([fetch(endpoint, { method: 'POST', mode: 'no-cors', body: data }), new Promise(r => setTimeout(r, 900))]);
        label.textContent = 'Sent'; location.href = form.dataset.thankYou || 'thank-you.html';
      } catch (err) {
        btn.disabled = false; label.textContent = original;
        say('Your inquiry didn’t send. Please try again, or email <a href="mailto:Melody@mlbmrep.com">Melody@mlbmrep.com</a>.', 'error');
      }
    });
    form.addEventListener('input', e => { if (e.target.checkValidity()) e.target.classList.remove('is-invalid'); });
  }

  /* ---------------- Legal: active section ---------------- */
  const tocLinks = [...d.querySelectorAll('.legal_toc a')];
  if (tocLinks.length && hasGsap) {
    tocLinks.forEach(a => {
      const t = d.querySelector(a.getAttribute('href'));
      if (t) ScrollTrigger.create({ trigger: t, start: 'top 40%', end: 'bottom 40%', onToggle: s => s.isActive && tocLinks.forEach(l => l.classList.toggle('is-active', l === a)) });
    });
  }

  d.querySelectorAll('[data-year]').forEach(el => el.textContent = new Date().getFullYear());
  addEventListener('load', () => hasGsap && ScrollTrigger.refresh());
})();

/* Mogul: project inquiry (multi-step, saves progress), resume prompt, email popup. */
(() => {
  const d = document;
  const API = window.MLBM_API || '/api';
  const DRAFT = 'mlbm-inquiry-draft';
  const SUB = 'mlbm-subscribe';
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} },
  };
  const session = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} },
  };
  const root = (d.querySelector('link[rel="icon"]')?.getAttribute('href') || '').replace(/images\/brand\/favicon\.svg$/, '');
  const ARROW = '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  async function send(form, data) {
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'submit', form, data }),
      keepalive: true,
    });
    const out = await res.json().catch(() => ({ ok: false }));
    if (!out.ok) throw new Error(out.error || 'Something went wrong.');
    return out;
  }

  /* ---------------------------------------------------------------- dialogs */
  let openDialog = null;
  function dialog(cls, html, onClose) {
    const el = d.createElement('div');
    el.className = `popup_component ${cls}`;
    el.innerHTML = `<div class="popup_backdrop" data-close></div><div class="popup_panel" role="dialog" aria-modal="true" tabindex="-1">${html}</div>`;
    d.body.appendChild(el);
    const panel = el.querySelector('.popup_panel');
    const prev = d.activeElement;
    const close = (why) => {
      if (!el.isConnected) return;
      el.classList.remove('is-open');
      d.removeEventListener('keydown', key);
      setTimeout(() => el.remove(), 450);
      openDialog = null;
      if (prev && prev.focus) prev.focus();
      onClose && onClose(why);
    };
    const key = (e) => {
      if (e.key === 'Escape') close('esc');
      if (e.key === 'Tab') {   // keep focus inside
        const f = [...panel.querySelectorAll('a, button, input, select, textarea')].filter((x) => !x.disabled && x.offsetParent);
        if (!f.length) return;
        if (e.shiftKey && d.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && d.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    };
    el.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) close('dismiss'); });
    d.addEventListener('keydown', key);
    requestAnimationFrame(() => { el.classList.add('is-open'); (panel.querySelector('[autofocus]') || panel).focus({ preventScroll: true }); });
    openDialog = el;
    return { el, close };
  }

  /* ---------------------------------------------------------------- multi-step inquiry */
  const form = d.querySelector('#inquiry-form');
  const steps = form ? [...form.querySelectorAll('.form_step')] : [];
  let current = 0;

  function collect() {
    const data = {};
    new FormData(form).forEach((v, k) => {
      if (k === '_honey' && !v) return;
      data[k] = data[k] ? [].concat(data[k], v) : v;
    });
    return data;
  }
  function fill(data) {
    Object.entries(data || {}).forEach(([k, v]) => {
      const vals = [].concat(v);
      form.querySelectorAll(`[name="${CSS.escape(k)}"]`).forEach((f) => {
        if (f.type === 'checkbox' || f.type === 'radio') f.checked = vals.includes(f.value);
        else f.value = vals[0];
      });
    });
  }
  function hasContent(data) {
    return Object.entries(data).some(([k, v]) => k !== 'terms_accepted' && String(v).trim());
  }
  let saveTimer;
  function saveDraft(now) {
    clearTimeout(saveTimer);
    const run = () => {
      const data = collect();
      delete data._honey;
      if (!hasContent(data)) return store.del(DRAFT);
      store.set(DRAFT, { step: current, data, saved: Date.now() });
      const s = form.querySelector('.form_saved');
      if (s) { s.textContent = 'Progress saved on this device'; s.classList.add('is-visible'); clearTimeout(s._t); s._t = setTimeout(() => s.classList.remove('is-visible'), 2200); }
    };
    now ? run() : (saveTimer = setTimeout(run, 400));
  }

  function validate(step) {
    const fields = [...steps[step].querySelectorAll('input, select, textarea')];
    steps[step].querySelectorAll('.is-invalid').forEach((f) => f.classList.remove('is-invalid'));
    const bad = [];
    const groups = new Set();
    fields.forEach((f) => {
      if (f.type === 'checkbox' && f.name === 'services_needed') {
        if (groups.has(f.name)) return;
        groups.add(f.name);
        if (!steps[step].querySelector(`[name="${f.name}"]:checked`)) bad.push(f.closest('.form_chips'));
        return;
      }
      if (!f.checkValidity()) bad.push(f.type === 'radio' ? f.closest('.form_chips') : f);
    });
    const uniq = [...new Set(bad)];
    uniq.forEach((el) => el.classList.add('is-invalid'));
    return uniq;
  }

  function show(i, focus = true) {
    current = Math.max(0, Math.min(steps.length - 1, i));
    steps.forEach((s, k) => { s.hidden = k !== current; s.classList.toggle('is-active', k === current); });
    form.querySelectorAll('[data-step-dot]').forEach((dot, k) => {
      dot.classList.toggle('is-active', k === current);
      dot.classList.toggle('is-done', k < current);
      if (k === current) dot.setAttribute('aria-current', 'step'); else dot.removeAttribute('aria-current');
    });
    form.querySelector('.form_progress-bar span').style.transform = `scaleX(${(current + 1) / steps.length})`;
    form.querySelector('.form_step-count b').textContent = current + 1;
    form.querySelector('[data-back]').hidden = current === 0;
    const last = current === steps.length - 1;
    form.querySelector('[data-next] .button_text').textContent = last ? 'Send inquiry' : 'Continue';
    if (focus) {
      const top = form.getBoundingClientRect().top + scrollY - 120;
      if (Math.abs(scrollY - top) > 200) scrollTo({ top, behavior: 'smooth' });
      const first = steps[current].querySelector('input:not([type=hidden]), textarea');
      first && setTimeout(() => first.focus({ preventScroll: true }), 350);
    }
  }

  if (form) {
    const status = form.querySelector('.form_status');
    const say = (t, tone) => { status.innerHTML = t; status.dataset.tone = tone || ''; };

    form.addEventListener('input', (e) => {
      const g = e.target.closest('.form_chips');
      if (g && g.querySelector(':checked')) g.classList.remove('is-invalid');
      if (e.target.checkValidity && e.target.checkValidity()) e.target.classList.remove('is-invalid');
      say('');
      saveDraft();
    });
    form.addEventListener('change', () => saveDraft());
    form.querySelector('[data-back]').addEventListener('click', () => { show(current - 1); saveDraft(true); });
    form.querySelectorAll('[data-step-dot]').forEach((dot, k) => dot.addEventListener('click', () => {
      if (k < current) { show(k); saveDraft(true); }
    }));

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const bad = validate(current);
      if (bad.length) {
        const first = bad[0];
        say(first.matches?.('[type=checkbox][name=terms_accepted]') ? 'Please agree to the Service Terms to continue.' : 'Please complete the highlighted fields.', 'error');
        (first.querySelector?.('input') || first).focus();
        return;
      }
      if (current < steps.length - 1) { say(''); show(current + 1); saveDraft(true); return; }
      const btn = form.querySelector('[data-next]'), label = btn.querySelector('.button_text');
      const data = collect();
      data.services_needed = [].concat(data.services_needed || []).join(', ');
      data.page = location.href.split(/[?#]/)[0];
      btn.disabled = true; label.textContent = 'Sending…'; say('Sending your inquiry. Please keep this page open.');
      try {
        await Promise.all([send('project', data), new Promise((r) => setTimeout(r, 700))]);
        store.del(DRAFT);
        label.textContent = 'Sent';
        location.href = form.dataset.thankYou || 'thank-you.html';
      } catch (err) {
        btn.disabled = false; label.textContent = 'Send inquiry';
        say('Your inquiry didn’t send. Please try again, or email <a href="mailto:info@mlbmrep.com">info@mlbmrep.com</a>.', 'error');
      }
    });
    show(0, false);
  }

  /* ---------------------------------------------------------------- resume an unfinished inquiry */
  const draft = store.get(DRAFT);
  const wantsResume = /[#&?]resume\b/.test(location.hash + location.search);

  function restore(dr) {
    fill(dr.data);
    show(Math.min(dr.step || 0, steps.length - 1), false);
    requestAnimationFrame(() => {
      const top = form.getBoundingClientRect().top + scrollY - 120;
      scrollTo({ top, behavior: 'smooth' });
      const first = steps[current].querySelector('input:not([type=hidden]), textarea');
      first && setTimeout(() => first.focus({ preventScroll: true }), 500);
    });
  }

  let resumeShown = false;
  if (draft && draft.data) {
    if (form && (wantsResume || session.get('mlbm-resume-asked'))) {
      // came from "Yes, continue", or already answered this visit: put them straight back where they were
      restore(draft);
      if (wantsResume) history.replaceState(null, '', location.pathname);
    } else if (!session.get('mlbm-resume-asked')) {
      resumeShown = true;
      const stepNames = ['About you', 'Your business', 'What you need', 'Timing & budget'];
      const n = (draft.step || 0) + 1;
      const name = String(draft.data.name || '').split(' ')[0];
      setTimeout(() => {
        const { close } = dialog('is-resume', `
          <button class="popup_close" type="button" data-close aria-label="Close">×</button>
          <div class="popup_icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M4 20h4L19 9l-4-4L4 16v4Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="m13 7 4 4" stroke="currentColor" stroke-width="1.5"/></svg></div>
          <div class="text-style-label text-color-gold">Unfinished inquiry</div>
          <h2 class="popup_title heading-style-h4" id="resume-title">${name ? `Welcome back, ${name.replace(/[<>&"]/g, '')}.` : 'Welcome back.'} You have an unfinished form.</h2>
          <p class="popup_text">You stopped at step ${n} of 4, <strong>${stepNames[n - 1] || ''}</strong>. Would you like to pick up where you left off?</p>
          <div class="popup_progress" aria-hidden="true">${stepNames.map((_, i) => `<i class="${i < n ? 'is-on' : ''}"></i>`).join('')}</div>
          <div class="popup_actions">
            <button class="button is-gold" type="button" data-resume-yes autofocus><span class="button_text">Yes, continue</span><span class="button_arrow">${ARROW}</span></button>
            <button class="popup_link" type="button" data-resume-no>No, discard it</button>
          </div>`, () => session.set('mlbm-resume-asked', '1'));
        const panel = openDialog.querySelector('.popup_panel');
        panel.setAttribute('aria-labelledby', 'resume-title');
        panel.querySelector('[data-resume-yes]').addEventListener('click', () => {
          session.set('mlbm-resume-asked', '1');
          close('yes');
          if (form) restore(draft);
          else location.href = root + 'contact.html#resume';
        });
        panel.querySelector('[data-resume-no]').addEventListener('click', () => { store.del(DRAFT); close('no'); });
      }, 900);
    }
  }

  /* ---------------------------------------------------------------- email popup */
  const page = location.pathname.split('/').pop() || 'index.html';
  const quiet = /^(contact|thank-you|404|privacy|terms|accessibility)\.html$/.test(page) || d.querySelector('#inquiry-form');
  const sub = store.get(SUB) || {};
  const coolDown = 14 * 864e5;
  const eligible = !quiet && !sub.done && !(sub.dismissed && Date.now() - sub.dismissed < coolDown) && !session.get('mlbm-sub-seen');

  function emailPopup() {
    if (openDialog || resumeShown && !session.get('mlbm-resume-asked')) return;
    session.set('mlbm-sub-seen', '1');
    const shots = ['eviron', 'santcet-developers', 'twins-lens', 'luxbeauty-galore'];
    const { el, close } = dialog('is-subscribe', `
      <button class="popup_close" type="button" data-close aria-label="Close">×</button>
      <div class="popup_media" aria-hidden="true">${shots.map((s) => `<img src="${root}images/work/${s}-card.webp" alt="" loading="lazy">`).join('')}<span class="popup_media-badge">The Mogul Brief</span></div>
      <div class="popup_body">
        <div class="text-style-label text-color-gold">Monthly · No noise</div>
        <h2 class="popup_title heading-style-h3" id="sub-title">Brand growth, in your inbox.</h2>
        <p class="popup_text">One considered email a month: new launches, what is working for the brands we build, and early access to Mogul Studios openings.</p>
        <form class="popup_form" novalidate>
          <label class="form_honey" aria-hidden="true">Leave empty<input type="text" name="_honey" tabindex="-1" autocomplete="off"></label>
          <label class="sr-only" for="sub-name">First name</label>
          <input class="form_input is-light" id="sub-name" name="name" placeholder="First name" autocomplete="given-name">
          <label class="sr-only" for="sub-email">Email</label>
          <input class="form_input is-light" id="sub-email" type="email" name="email" placeholder="you@company.com" autocomplete="email" required autofocus>
          <button class="button is-gold" type="submit"><span class="button_text">Subscribe</span><span class="button_arrow">${ARROW}</span></button>
          <p class="popup_status" role="status" aria-live="polite"></p>
        </form>
        <p class="popup_fine">Unsubscribe anytime. See our <a href="${root}privacy.html">Privacy Notice</a>.</p>
      </div>`, (why) => { if (why !== 'done') store.set(SUB, { dismissed: Date.now() }); });
    el.querySelector('.popup_panel').setAttribute('aria-labelledby', 'sub-title');
    const f = el.querySelector('.popup_form'), st = el.querySelector('.popup_status');
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = f.email;
      if (!email.checkValidity()) { email.classList.add('is-invalid'); st.textContent = 'Please enter a valid email.'; email.focus(); return; }
      const btn = f.querySelector('button'), label = btn.querySelector('.button_text');
      btn.disabled = true; label.textContent = 'Joining…'; st.textContent = '';
      try {
        await send('subscribe', { email: email.value.trim(), name: f.name.value.trim(), _honey: f._honey.value, page: location.href.split(/[?#]/)[0] });
        store.set(SUB, { done: Date.now() });
        el.querySelector('.popup_body').innerHTML = `
          <div class="popup_done-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="m5 12.5 4.5 4.5L19 7.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
          <div class="text-style-label text-color-gold">You're on the list</div>
          <h2 class="popup_title heading-style-h3" tabindex="-1">Thank you. Watch for the next Brief.</h2>
          <p class="popup_text">In the meantime, take a look at the latest work.</p>
          <div class="popup_actions"><a class="button is-gold" href="${root}work.html"><span class="button_text">See the work</span><span class="button_arrow">${ARROW}</span></a><button class="popup_link" type="button" data-close>Close</button></div>`;
        el.querySelector('.popup_title').focus();
        el.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => close('done')));
        setTimeout(() => close('done'), 6000);
      } catch (err) {
        btn.disabled = false; label.textContent = 'Subscribe';
        st.textContent = 'That didn’t go through. Please try again.';
      }
    });
    f.email.addEventListener('input', () => { f.email.classList.remove('is-invalid'); st.textContent = ''; });
  }

  if (eligible) {
    let fired = false;
    const fire = () => {
      if (fired) return;
      fired = true;
      removeEventListener('scroll', onScroll);
      emailPopup();
    };
    const onScroll = () => { if (scrollY / Math.max(1, d.documentElement.scrollHeight - innerHeight) > 0.45) fire(); };
    setTimeout(fire, 16000);
    addEventListener('scroll', onScroll, { passive: true });
    d.addEventListener('mouseout', (e) => { if (!e.relatedTarget && e.clientY < 8 && performance.now() > 6000) fire(); });   // leaving the page
  }
})();

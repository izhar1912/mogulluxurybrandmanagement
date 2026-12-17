/* Mogul client desk: sign in, then view / search / sort / add / edit / delete entries, export, change password. */
(() => {
  const API = window.MLBM_API || '/api';
  const TOKEN = 'mlbm-admin-token';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const SERVICES = ['Brand strategy & positioning', 'Website / digital experience', 'Marketing, PR & growth', 'Social media & content', 'AI-assisted brand film',
    'Influencer / creator campaign', 'Partnerships & business development', 'Experience design', 'Brand operations', 'Embedded growth partnership', 'Not sure yet'];
  const FORMS = {
    project: {
      label: 'Project inquiries', one: 'inquiry',
      statuses: ['New', 'Contacted', 'In conversation', 'Proposal sent', 'Won', 'Closed'],
      columns: [['created', 'Submitted', 'date'], ['name', 'Name'], ['company', 'Company'], ['email', 'Email'], ['services_needed', 'Services'], ['investment_range', 'Investment'], ['status', 'Status', 'status']],
      fields: [
        ['name', 'Full name', 'text', true], ['email', 'Email', 'email', true], ['company', 'Company', 'text', true], ['title', 'Title'],
        ['industry', 'Industry'], ['website', 'Website'], ['locations', 'Locations', 'number'], ['current_support', 'Current marketing support'],
        ['services_needed', 'Services needed', 'multi', false, SERVICES], ['primary_challenge', 'Primary challenge', 'textarea'],
        ['investment_range', 'Investment range', 'select', false, ['Under $5,000', '$5,000–$15,000', '$15,000–$35,000', '$35,000–$75,000', '$75,000+', 'Not determined']],
        ['timeline', 'Timeline', 'select', false, ['Within 30 days', '1–3 months', '3–6 months', 'Exploring options']],
        ['referral_source', 'Referral source'], ['terms_accepted', 'Terms accepted', 'select', false, ['Yes', 'No']],
        ['status', 'Status', 'select', false, null], ['notes', 'Internal notes', 'textarea'], ['page', 'Submitted from', 'readonly'],
      ],
    },
    subscribe: {
      label: 'Email subscribers', one: 'subscriber',
      statuses: ['New', 'Subscribed', 'Unsubscribed'],
      columns: [['created', 'Joined', 'date'], ['email', 'Email'], ['name', 'Name'], ['status', 'Status', 'status'], ['page', 'Signed up on', 'page']],
      fields: [['email', 'Email', 'email', true], ['name', 'Name'], ['status', 'Status', 'select', false, null], ['notes', 'Internal notes', 'textarea'], ['page', 'Signed up on', 'readonly']],
    },
  };

  const state = { token: sessionStorage.getItem(TOKEN), view: 'project', data: { project: [], subscribe: [] }, sort: { key: 'created', dir: -1 }, q: '', status: '', selected: new Set(), current: null, editing: false };

  /* ---------------- API ---------------- */
  async function call(action, payload = {}) {
    let res;
    try {
      res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, token: state.token, ...payload }) });
    } catch (e) { throw new Error('Can’t reach the server. Check your connection and try again.'); }
    const out = await res.json().catch(() => ({ ok: false, error: 'Unexpected response. Please try again.' }));
    if (!out.ok) {
      if (out.auth) { signOut(true); }
      throw new Error(out.error || 'Something went wrong.');
    }
    return out;
  }

  /* ---------------- toast / confirm ---------------- */
  let toastT;
  function toast(msg, tone = '') {
    const t = $('#toast'); t.textContent = msg; t.dataset.tone = tone; t.classList.add('is-visible');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('is-visible'), 3200);
  }
  function confirmBox(title, text, yes = 'Delete') {
    return new Promise((resolve) => {
      const box = $('#confirm'); $('#confirm-title').textContent = title; $('#confirm-text').textContent = text;
      box.querySelector('[data-confirm="yes"]').textContent = yes;
      box.hidden = false; requestAnimationFrame(() => box.classList.add('is-open'));
      box.querySelector('[data-confirm="no"]').focus();
      const done = (v) => { box.classList.remove('is-open'); setTimeout(() => (box.hidden = true), 250); box.removeEventListener('click', onClick); document.removeEventListener('keydown', onKey); resolve(v); };
      const onClick = (e) => { const b = e.target.closest('[data-confirm]'); if (b) done(b.dataset.confirm === 'yes'); };
      const onKey = (e) => { if (e.key === 'Escape') done(false); };
      box.addEventListener('click', onClick); document.addEventListener('keydown', onKey);
    });
  }

  /* ---------------- auth ---------------- */
  function showLogin() { $('#dash').hidden = true; $('#login').hidden = false; $('#login-password').value = ''; setTimeout(() => $('#login-password').focus(), 50); }
  function signOut(expired) {
    if (state.token && !expired) call('logout').catch(() => {});
    state.token = null; sessionStorage.removeItem(TOKEN);
    closeDrawer(); showLogin();
    if (expired) $('.login_error').textContent = 'Your session has ended. Please sign in again.';
  }
  $('#login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const pw = $('#login-password'), err = $('.login_error'), btn = e.target.querySelector('button[type=submit]');
    err.textContent = '';
    if (!pw.value) { err.textContent = 'Enter your password.'; pw.focus(); return; }
    btn.disabled = true; btn.querySelector('span').textContent = 'Signing in…';
    try {
      const out = await call('login', { password: pw.value });
      state.token = out.token; sessionStorage.setItem(TOKEN, out.token);
      await enter();
    } catch (ex) {
      err.textContent = ex.message; pw.select();
      $('.login_card').classList.remove('is-shake'); void $('.login_card').offsetWidth; $('.login_card').classList.add('is-shake');
    } finally { btn.disabled = false; btn.querySelector('span').textContent = 'Sign in'; }
  });
  $('[data-reveal-password]').addEventListener('click', (e) => {
    const pw = $('#login-password'), show = pw.type === 'password';
    pw.type = show ? 'text' : 'password'; e.currentTarget.textContent = show ? 'Hide' : 'Show';
    e.currentTarget.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); pw.focus();
  });
  $('#logout').addEventListener('click', () => signOut(false));

  async function enter() {
    $('#login').hidden = true; $('#dash').hidden = false;
    await load();
  }

  /* ---------------- data ---------------- */
  async function load(quiet) {
    $('#dash').classList.add('is-loading');
    try {
      const out = await call('list');
      state.data.project = out.entries.project || [];
      state.data.subscribe = out.entries.subscribe || [];
      render();
      if (quiet !== true) $('#footnote').textContent = `Updated ${new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
    } catch (e) { toast(e.message, 'error'); }
    finally { $('#dash').classList.remove('is-loading'); }
  }
  $('#refresh').addEventListener('click', () => load());

  /* ---------------- views ---------------- */
  function setView(v) {
    state.view = v; state.selected.clear(); state.q = ''; state.status = ''; $('#search').value = '';
    state.sort = { key: 'created', dir: -1 };
    $$('.dash_nav-link').forEach((b) => b.classList.toggle('is-active', b.dataset.view === v));
    const settings = v === 'settings';
    $('#settings').hidden = !settings;
    $$('[data-entries-only]').forEach((el) => (el.hidden = settings));
    $('#view-title').textContent = settings ? 'Password' : FORMS[v].label;
    $('#view-eyebrow').textContent = settings ? 'Settings' : 'Client desk';
    if (!settings) render();
    else setTimeout(() => $('#pw-current').focus(), 50);
    $('.dash_main').scrollTop = 0;
  }
  $$('.dash_nav-link').forEach((b) => b.addEventListener('click', () => setView(b.dataset.view)));

  const parseDate = (s) => { const m = String(s).match(/(\d{4})-(\d{2})-(\d{2})(?:\s+(\d{2}):(\d{2}))?/); return m ? new Date(+m[1], m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)) : new Date(s); };
  function fmtDate(s) {
    const dt = parseDate(s); if (isNaN(dt)) return esc(s);
    const today = new Date(); const diff = (today - dt) / 864e5;
    const time = dt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    if (dt.toDateString() === today.toDateString()) return `Today, ${time}`;
    if (diff < 2 && new Date(today - 864e5).toDateString() === dt.toDateString()) return `Yesterday, ${time}`;
    return dt.toLocaleDateString([], { month: 'short', day: 'numeric', year: dt.getFullYear() === today.getFullYear() ? undefined : 'numeric' });
  }
  const slug = (s) => String(s || '').toLowerCase().replace(/[^a-z]+/g, '-');

  function rows() {
    const cfg = FORMS[state.view];
    const q = state.q.trim().toLowerCase();
    let list = state.data[state.view].filter((r) => (!state.status || (r.status || 'New') === state.status) && (!q || Object.values(r).some((v) => String(v).toLowerCase().includes(q))));
    const { key, dir } = state.sort;
    const isDate = cfg.columns.find((c) => c[0] === key)?.[2] === 'date';
    list.sort((a, b) => {
      let x = a[key] ?? '', y = b[key] ?? '';
      if (isDate) { x = parseDate(x).getTime() || 0; y = parseDate(y).getTime() || 0; return (x - y) * dir; }
      return String(x).localeCompare(String(y), undefined, { numeric: true, sensitivity: 'base' }) * dir;
    });
    return list;
  }

  function stats() {
    const all = state.data[state.view];
    const now = new Date(), month = all.filter((r) => { const d = parseDate(r.created); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); }).length;
    const week = all.filter((r) => now - parseDate(r.created) < 7 * 864e5).length;
    const fresh = all.filter((r) => (r.status || 'New') === 'New').length;
    const items = state.view === 'project'
      ? [['Total inquiries', all.length], ['New, not yet contacted', fresh], ['This month', month], ['Last 7 days', week]]
      : [['Total subscribers', all.filter((r) => r.status !== 'Unsubscribed').length], ['New this month', month], ['Last 7 days', week], ['Unsubscribed', all.filter((r) => r.status === 'Unsubscribed').length]];
    $('#stats').innerHTML = items.map(([l, n], i) => `<div class="stat_card${i === 1 && state.view === 'project' && n ? ' is-accent' : ''}"><span class="stat_value">${n}</span><span class="stat_label">${l}</span></div>`).join('');
  }

  function render() {
    $$('[data-count]').forEach((b) => (b.textContent = state.data[b.dataset.count].length));
    if (state.view === 'settings') return;
    const cfg = FORMS[state.view];
    stats();
    const sf = $('#status-filter');
    sf.innerHTML = `<option value="">All statuses</option>` + cfg.statuses.map((s) => `<option${s === state.status ? ' selected' : ''}>${s}</option>`).join('');
    const list = rows();
    const ids = new Set(list.map((r) => r.id));
    [...state.selected].forEach((id) => { if (!ids.has(id)) state.selected.delete(id); });
    const allOn = list.length && list.every((r) => state.selected.has(r.id));
    $('#table thead').innerHTML = `<tr><th class="is-check"><input type="checkbox" aria-label="Select all" data-all ${allOn ? 'checked' : ''}></th>` +
      cfg.columns.map(([k, l]) => `<th><button type="button" class="th_sort${state.sort.key === k ? ' is-sorted' : ''}" data-sort="${k}" aria-sort="${state.sort.key === k ? (state.sort.dir > 0 ? 'ascending' : 'descending') : 'none'}">${l}<span class="th_arrow" aria-hidden="true">${state.sort.key === k ? (state.sort.dir > 0 ? '↑' : '↓') : '↕'}</span></button></th>`).join('') + '<th class="is-open"><span class="sr-only">Open</span></th></tr>';
    $('#table tbody').innerHTML = list.map((r) => `<tr data-id="${esc(r.id)}" class="${state.selected.has(r.id) ? 'is-selected' : ''}" tabindex="0">
      <td class="is-check"><input type="checkbox" aria-label="Select ${esc(r.name || r.email)}" data-pick ${state.selected.has(r.id) ? 'checked' : ''}></td>
      ${cfg.columns.map(([k, , t]) => {
        const v = r[k] || '';
        if (t === 'date') return `<td class="is-date" title="${esc(v)}">${fmtDate(v)}</td>`;
        if (t === 'status') return `<td><span class="status_pill is-${slug(v || 'New')}">${esc(v || 'New')}</span></td>`;
        if (t === 'page') return `<td class="is-muted">${esc(String(v).replace(/^https?:\/\/[^/]+/, '') || '/')}</td>`;
        if (k === 'email') return `<td><span class="is-email">${esc(v)}</span></td>`;
        if (k === 'name') return `<td><span class="cell_name"><i aria-hidden="true">${esc((v || r.email || '?').trim().charAt(0).toUpperCase())}</i>${esc(v)}</span></td>`;
        if (k === 'services_needed') return `<td class="is-clip" title="${esc(v)}">${esc(v)}</td>`;
        return `<td>${esc(v)}</td>`;
      }).join('')}
      <td class="is-open" aria-hidden="true">›</td></tr>`).join('');
    const empty = !list.length;
    $('#empty').hidden = !empty;
    $('#empty .dash_empty-title').textContent = state.data[state.view].length ? 'No matches' : 'Nothing here yet';
    $('#empty .dash_empty-text').textContent = state.data[state.view].length ? 'Try a different search or status.' : (state.view === 'project' ? 'New inquiries appear here as soon as someone submits the project form.' : 'New subscribers appear here as soon as someone joins from the popup.');
    $('#table').classList.toggle('is-empty', empty);
    const n = state.selected.size;
    $('#selected-count').hidden = !n; $('#selected-count').textContent = `${n} selected`;
    $('#delete-selected').hidden = !n;
    $('#add-entry span').textContent = `Add ${cfg.one}`;
  }

  $('#search').addEventListener('input', (e) => { state.q = e.target.value; render(); });
  $('#status-filter').addEventListener('change', (e) => { state.status = e.target.value; render(); });
  $('#table').addEventListener('click', (e) => {
    const sort = e.target.closest('[data-sort]');
    if (sort) { const k = sort.dataset.sort; state.sort = { key: k, dir: state.sort.key === k ? -state.sort.dir : (k === 'created' ? -1 : 1) }; return render(); }
    if (e.target.matches('[data-all]')) { const list = rows(); if (e.target.checked) list.forEach((r) => state.selected.add(r.id)); else state.selected.clear(); return render(); }
    const tr = e.target.closest('tbody tr'); if (!tr) return;
    if (e.target.matches('[data-pick]')) { e.target.checked ? state.selected.add(tr.dataset.id) : state.selected.delete(tr.dataset.id); return render(); }
    openDrawer(tr.dataset.id);
  });
  $('#table').addEventListener('keydown', (e) => { const tr = e.target.closest('tbody tr'); if (tr && e.key === 'Enter' && e.target === tr) openDrawer(tr.dataset.id); });

  $('#delete-selected').addEventListener('click', async () => {
    const ids = [...state.selected]; const cfg = FORMS[state.view];
    if (!(await confirmBox(`Delete ${ids.length} ${ids.length === 1 ? cfg.one : cfg.one === 'inquiry' ? 'inquiries' : cfg.one + 's'}?`, 'They will be removed permanently. This can’t be undone.'))) return;
    try { await call('delete', { form: state.view, ids }); state.data[state.view] = state.data[state.view].filter((r) => !state.selected.has(r.id)); state.selected.clear(); render(); toast(`Deleted ${ids.length}`); }
    catch (e) { toast(e.message, 'error'); }
  });

  $('#export').addEventListener('click', () => {
    const cfg = FORMS[state.view]; const list = rows();
    const keys = [['created', state.view === 'project' ? 'Submitted' : 'Joined'], ...cfg.fields.map((f) => [f[0], f[1]])];
    const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = [keys.map((k) => cell(k[1])).join(','), ...list.map((r) => keys.map((k) => cell(r[k[0]])).join(','))].join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' }));
    a.download = `mogul-${state.view === 'project' ? 'inquiries' : 'subscribers'}-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast(`Exported ${list.length} ${list.length === 1 ? 'entry' : 'entries'}`);
  });

  /* ---------------- drawer: view, edit, add ---------------- */
  function fieldHtml([k, label, type = 'text', req, opts], r, editing) {
    const v = r[k] ?? '';
    const cfg = FORMS[state.view];
    if (type === 'select' && !opts) opts = cfg.statuses;
    if (!editing) {
      if (!v && k !== 'status') return `<div class="detail_row is-empty"><dt>${label}</dt><dd>—</dd></div>`;
      let out = esc(v || 'New');
      if (k === 'email') out = `<a href="mailto:${esc(v)}">${esc(v)}</a>`;
      else if (k === 'website' && v) out = `<a href="${/^https?:/.test(v) ? esc(v) : 'https://' + esc(v)}" target="_blank" rel="noopener noreferrer">${esc(v)} ↗</a>`;
      else if (k === 'status') out = `<span class="status_pill is-${slug(v || 'New')}">${esc(v || 'New')}</span>`;
      else if (type === 'multi') out = `<span class="detail_tags">${String(v).split(/\s*,\s*(?=[A-Z])/).filter(Boolean).map((t) => `<i>${esc(t)}</i>`).join('')}</span>`;
      else if (type === 'textarea') out = `<span class="detail_long">${esc(v)}</span>`;
      return `<div class="detail_row${type === 'textarea' || type === 'multi' ? ' is-wide' : ''}"><dt>${label}</dt><dd>${out}</dd></div>`;
    }
    if (type === 'readonly') return v ? `<div class="edit_field is-wide"><span class="field_label">${label}</span><span class="edit_readonly">${esc(v)}</span></div>` : '';
    const id = `e-${k}`;
    let input;
    if (type === 'textarea') input = `<textarea class="field_input is-textarea" id="${id}" name="${k}">${esc(v)}</textarea>`;
    else if (type === 'select') input = `<select class="field_input is-select" id="${id}" name="${k}"><option value="">—</option>${opts.map((o) => `<option${o === (v || (k === 'status' ? 'New' : '')) ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
    else if (type === 'multi') {
      const set = String(v).split(/\s*,\s*(?=[A-Z])/);
      input = `<div class="edit_chips" role="group" aria-label="${label}">${opts.map((o) => `<label class="edit_chip"><input type="checkbox" name="${k}" value="${esc(o)}"${set.includes(o) ? ' checked' : ''}><span>${esc(o)}</span></label>`).join('')}</div>`;
      return `<div class="edit_field is-wide"><span class="field_label">${label}</span>${input}</div>`;
    } else input = `<input class="field_input" id="${id}" name="${k}" type="${type}" value="${esc(v)}"${req ? ' required' : ''}>`;
    return `<div class="edit_field${type === 'textarea' ? ' is-wide' : ''}"><label class="field_label" for="${id}">${label}${req ? ' *' : ''}</label>${input}</div>`;
  }

  function paintDrawer() {
    const cfg = FORMS[state.view], r = state.current || {};
    const isNew = !r.id;
    $('#drawer-eyebrow').textContent = isNew ? `New ${cfg.one}` : `${cfg.one[0].toUpperCase() + cfg.one.slice(1)} · ${fmtDate(r.created).replace(/<[^>]+>/g, '')}`;
    $('#drawer-title').textContent = isNew ? `Add ${cfg.one}` : (r.name || r.email || 'Entry');
    const fields = cfg.fields.filter((f) => !(isNew && f[2] === 'readonly'));
    $('#drawer-form').innerHTML = state.editing
      ? `<div class="edit_grid">${fields.map((f) => fieldHtml(f, r, true)).join('')}</div>`
      : `<dl class="detail_list">${fields.map((f) => fieldHtml(f, r, false)).join('')}</dl>
         ${r.email ? `<a class="admin-button is-ghost detail_mail" href="mailto:${esc(r.email)}">Email ${esc((r.name || '').split(' ')[0] || r.email)} ↗</a>` : ''}`;
    $('#drawer-edit').hidden = state.editing;
    $('#drawer-save').hidden = !state.editing;
    $('#drawer-delete').hidden = isNew;
    $('#drawer-edit').textContent = 'Edit';
    $('#drawer-save span').textContent = isNew ? `Add ${cfg.one}` : 'Save changes';
    $('.drawer_status').textContent = '';
    if (state.editing) setTimeout(() => $('#drawer-form .field_input')?.focus(), 60);
  }
  let lastFocus;
  function openDrawer(id) {
    lastFocus = document.activeElement;
    state.current = id ? { ...state.data[state.view].find((r) => r.id === id) } : {};
    state.editing = !id;
    paintDrawer();
    const dr = $('#drawer'); dr.hidden = false; requestAnimationFrame(() => dr.classList.add('is-open'));
    $('.drawer_panel').focus();
  }
  function closeDrawer() {
    const dr = $('#drawer'); if (dr.hidden) return;
    dr.classList.remove('is-open'); setTimeout(() => (dr.hidden = true), 350);
    lastFocus && lastFocus.focus && lastFocus.focus();
  }
  $('#drawer').addEventListener('click', (e) => { if (e.target.closest('[data-drawer-close]')) closeDrawer(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#drawer').hidden && $('#confirm').hidden) closeDrawer(); });
  $('#add-entry').addEventListener('click', () => openDrawer(null));
  $('#drawer-edit').addEventListener('click', () => { state.editing = true; paintDrawer(); });

  $('#drawer-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target, cfg = FORMS[state.view];
    const bad = $$('[required]', form).filter((f) => !f.checkValidity());
    $$('.is-invalid', form).forEach((f) => f.classList.remove('is-invalid'));
    if (bad.length) { bad.forEach((f) => f.classList.add('is-invalid')); bad[0].focus(); $('.drawer_status').textContent = 'Please complete the required fields.'; return; }
    const data = {};
    cfg.fields.forEach(([k, , type]) => {
      if (type === 'readonly') return;
      if (type === 'multi') data[k] = $$(`[name="${k}"]:checked`, form).map((c) => c.value).join(', ');
      else if (form.elements[k]) data[k] = form.elements[k].value.trim();
    });
    const btn = $('#drawer-save'); btn.disabled = true;
    try {
      if (state.current.id) {
        await call('update', { form: state.view, id: state.current.id, data });
        Object.assign(state.data[state.view].find((r) => r.id === state.current.id), data);
        Object.assign(state.current, data);
        toast('Changes saved');
      } else {
        const out = await call('add', { form: state.view, data });
        const now = new Date(), p = (n) => String(n).padStart(2, '0');
        const row = { id: out.id, created: `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())} ${p(now.getHours())}:${p(now.getMinutes())}`, ...data, status: data.status || 'New' };
        state.data[state.view].push(row); state.current = { ...row };
        toast(`${cfg.one[0].toUpperCase() + cfg.one.slice(1)} added`);
      }
      state.editing = false; render(); paintDrawer();
    } catch (ex) { $('.drawer_status').textContent = ex.message; }
    finally { btn.disabled = false; }
  });

  $('#drawer-delete').addEventListener('click', async () => {
    const r = state.current, cfg = FORMS[state.view];
    if (!(await confirmBox(`Delete this ${cfg.one}?`, `${r.name || r.email} will be removed permanently. This can’t be undone.`))) return;
    try {
      await call('delete', { form: state.view, ids: [r.id] });
      state.data[state.view] = state.data[state.view].filter((x) => x.id !== r.id); state.selected.delete(r.id);
      closeDrawer(); render(); toast('Deleted');
    } catch (e) { toast(e.message, 'error'); }
  });

  /* ---------------- password ---------------- */
  const meter = (pw) => [pw.length >= 8, /[A-Z]/.test(pw) && /[a-z]/.test(pw), /\d/.test(pw), /[^A-Za-z0-9]/.test(pw) || pw.length >= 14].filter(Boolean).length;
  $('#pw-next').addEventListener('input', (e) => { const n = meter(e.target.value); $$('.pw_meter i').forEach((i, k) => i.classList.toggle('is-on', k < n)); $('.pw_meter').dataset.level = n; });
  $('#password-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const cur = $('#pw-current'), next = $('#pw-next'), conf = $('#pw-confirm'), st = $('.settings_status');
    st.dataset.tone = 'error';
    if (!cur.value) { st.textContent = 'Enter your current password.'; return cur.focus(); }
    if (next.value.length < 8) { st.textContent = 'Use at least 8 characters for the new password.'; return next.focus(); }
    if (next.value !== conf.value) { st.textContent = 'The new passwords don’t match.'; return conf.focus(); }
    const btn = e.target.querySelector('button'); btn.disabled = true;
    try {
      await call('changePassword', { current: cur.value, next: next.value });
      st.dataset.tone = 'ok'; st.textContent = 'Password updated. Use the new one next time you sign in.';
      e.target.reset(); $$('.pw_meter i').forEach((i) => i.classList.remove('is-on'));
      toast('Password updated');
    } catch (ex) { st.textContent = ex.message; }
    finally { btn.disabled = false; }
  });

  /* ---------------- start ---------------- */
  (async () => {
    if (!state.token) return showLogin();
    try { await call('session'); await enter(); } catch (e) { showLogin(); }
  })();
})();

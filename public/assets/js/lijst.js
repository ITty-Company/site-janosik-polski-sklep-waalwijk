// Assortiment + Mijn lijstje: бирки товаров (Flip-фильтр, + в список → полёт к шапке и падение в 3D-сундук), список (localStorage, общий для NL/PL),
// 3 шага: lijst → wanneer & naam → versturen (bel / kopieer / WhatsApp-share / mail naar jezelf). Цен нет — «prijs in de winkel». Сайт ничего не отправляет сам.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const JN = window.JN || {}, T = window.JN_CART || { prods: {}, units: {} }, g = window.gsap;
const store = JN.store || { get: () => ({}), set: () => {} };
let S = store.get(); S.items = S.items || {}; S.free = S.free || []; S.form = S.form || {};
const save = () => store.set(S);
const ids = () => Object.keys(S.items).filter(id => S.items[id] && S.items[id].q > 0 && T.prods[id]);
const HEART = 'M0 -3.2C1.6 -6.4 6.4 -6 6.4 -1.8 6.4 1.6 2.6 4 0 6.4-2.6 4-6.4 1.6-6.4-1.8-6.4-6 -1.6-6.4 0-3.2z';
async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (e) {
    const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0'; document.body.append(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (e2) {} ta.remove(); return ok;
  }
}
const flash = (btn, txt) => { const o = btn.textContent; btn.textContent = txt; setTimeout(() => btn.textContent = o, 1800); };
const invalid = (el, on) => el && (on ? el.setAttribute('aria-invalid', 'true') : el.removeAttribute('aria-invalid'));

function setQ(id, q, unit) {
  q = Math.max(0, Math.min(99, q));
  if (q === 0) delete S.items[id]; else S.items[id] = { ...(S.items[id] || {}), q, u: unit || (S.items[id] || {}).u || T.prods[id].u[0] };
  save(); render();
}
function fly(fromEl) {
  if (!g || JN.RM) return;
  const r = fromEl.getBoundingClientRect(), d = document.createElement('i'); d.className = 'fly';
  d.innerHTML = `<svg viewBox="-8 -8 16 16"><path d="${HEART}"/></svg>`; d.style.left = r.left + r.width / 2 + 'px'; d.style.top = r.top + 'px'; document.body.append(d);
  const tgt = ([...$$('[data-cart-n]')].find(b => b.offsetParent && b.getBoundingClientRect().top < innerHeight) || fromEl).getBoundingClientRect();
  g.to(d, { left: tgt.left + tgt.width / 2, top: tgt.top + tgt.height / 2, rotate: 360, scale: .5, duration: .75, ease: 'power2.in', onComplete: () => d.remove() });
  g.fromTo(d, { y: 0 }, { y: -80, duration: .35, ease: 'power2.out', yoyo: true, repeat: 1 });
}

/* ── список ── */
const list = $('[data-list]'), empty = $('[data-empty]');
function render() {
  const all = ids(), n = all.length + S.free.length;
  if (empty) empty.hidden = n > 0;
  if (list) {
    list.innerHTML = '';
    all.forEach(id => {
      const it = S.items[id], P = T.prods[id], li = document.createElement('li');
      li.innerHTML = `<b></b><span class="qty"><button type="button" aria-label="−">−</button><b>${it.q}</b><button type="button" aria-label="+">+</button></span><select></select><input type="text" maxlength="80">`;
      li.querySelector('b').textContent = P.n;
      const sel = li.querySelector('select'); sel.setAttribute('aria-label', T.unit + ' — ' + P.n);
      P.u.forEach(u => { const o = document.createElement('option'); o.value = u; o.textContent = T.units[u]; sel.append(o); }); sel.value = it.u || P.u[0];
      sel.addEventListener('change', () => { it.u = sel.value; save(); syncCards(); summary(); });
      const inp = li.querySelector('input'); inp.placeholder = T.note_item; inp.value = it.note || ''; inp.setAttribute('aria-label', T.note_item + ' — ' + P.n);
      inp.addEventListener('input', () => { it.note = inp.value; save(); summary(); });
      const [dec, inc] = li.querySelectorAll('.qty button'); dec.addEventListener('click', () => setQ(id, it.q - 1)); inc.addEventListener('click', () => setQ(id, it.q + 1));
      list.append(li);
    });
    S.free.forEach((txt, k) => {
      const li = document.createElement('li'); li.innerHTML = `<b></b><span class="qty"><button type="button" aria-label="×">×</button></span>`;
      li.querySelector('b').textContent = txt; li.querySelector('button').addEventListener('click', () => { S.free.splice(k, 1); save(); render(); }); list.append(li);
    });
  }
  const sp = document.querySelector('.tabs-st path'); if (sp) sp.parentElement.parentElement.style.setProperty('--sp', String(((curStep || 0) + 1) / 3));
  syncCards(); summary();
}
function syncCards() {
  $$('.tag').forEach(c => { const it = S.items[c.dataset.id], q = it ? it.q : 0;
    c.classList.toggle('is-in', q > 0); $('[data-add]', c).hidden = q > 0; $('.qty', c).hidden = q === 0; $('[data-q]', c).textContent = q;
    if (it && it.u) { const s = $('[data-unit]', c); if (s && s.value !== it.u) s.value = it.u; } });
}

/* ── сообщение ── */
const form = $('[data-form]');
const fld = n => form && form.elements[n];
const days = $('[data-days]'), times = $('[data-times]'), err = $('[data-err]');
function lijst() {
  const a = ids().map(id => { const it = S.items[id]; return `– ${it.q} × ${T.prods[id].n} (${T.units[it.u] || ''})${it.note ? ' — ' + it.note : ''}`; });
  return a.concat(S.free.map(f => '– ' + f)).join('\n');
}
function message(strict, stepOnly) {
  if (!form) return '';
  invalid(fld('naam'), false); invalid(days, false); if (err) err.textContent = '';
  const need = stepOnly == null ? [0, 1] : [stepOnly];
  if (strict) {
    if (need.includes(0) && !ids().length && !S.free.length) { err.textContent = T.err_empty; return null; }
    if (need.includes(1) && !days.value) { invalid(days, true); err.textContent = T.err_day; days.focus(); return null; }
    if (need.includes(1) && !fld('naam').value.trim()) { invalid(fld('naam'), true); err.textContent = T.err_name; fld('naam').focus(); return null; }
  }
  const tel = fld('tel').value.trim();
  return T.msg.replace('{lijst}', lijst() || '—').replace('{dag}', days.value ? days.selectedOptions[0].textContent : '—').replace('{tijd}', times.value || T.anytime)
    .replace('{naam}', (fld('naam').value.trim() || '—') + (tel ? ' (' + tel + ')' : '')).replace('{opm}', fld('opm').value.trim() || '—');
}
function summary() { const s = $('[data-sum]'); if (s) s.textContent = message(false) || ''; }
function wireForm() {
  if (!form) return;
  const now = new Date();
  for (let d = 0; d < 7; d++) { const dt = new Date(now); dt.setDate(now.getDate() + d); const w = (dt.getDay() + 6) % 7;
    const o = document.createElement('option'); o.value = dt.toISOString().slice(0, 10); o.textContent = (d === 0 ? T.today + ', ' : d === 1 ? T.tomorrow + ', ' : '') + T.days[w] + ' ' + dt.getDate() + '-' + (dt.getMonth() + 1); days.append(o); }
  [T.anytime, ...T.times].forEach((t, k) => { const o = document.createElement('option'); o.value = k ? t : ''; o.textContent = t; times.append(o); });
  ['naam', 'opm', 'tel'].forEach(k => { if (S.form[k] != null) fld(k).value = S.form[k]; });
  if (S.form.dag && [...days.options].some(o => o.value === S.form.dag)) days.value = S.form.dag;
  if (S.form.tijd != null && [...times.options].some(o => o.value === S.form.tijd)) times.value = S.form.tijd;
  const keep = () => { S.form = { naam: fld('naam').value, opm: fld('opm').value, tel: fld('tel').value, dag: days.value, tijd: times.value }; save(); summary(); };
  [fld('naam'), fld('opm'), fld('tel'), days, times].forEach(el => { el.addEventListener('input', keep); el.addEventListener('change', keep); });
  const done = () => { const d = $('[data-done]'); if (d) { d.hidden = false; g && !JN.RM && g.from(d, { scale: 2.2, rotate: -20, opacity: 0, duration: .7, ease: 'back.out(2)' }); } };
  $$('[data-wa]').forEach(b => b.addEventListener('click', () => { const m = message(true); if (m) { window.open(`https://wa.me/?text=${encodeURIComponent(m)}`, '_blank', 'noopener'); done(); } }));
  $$('[data-call]').forEach(b => b.addEventListener('click', () => { const m = message(false); if (m) copy(m); done(); }));
  $$('[data-mail]').forEach(b => b.addEventListener('click', () => { const m = message(true); if (m) { location.href = `mailto:?subject=${encodeURIComponent(T.mail_subj)}&body=${encodeURIComponent(m)}`; done(); } }));
  $$('[data-copy]').forEach(b => b.addEventListener('click', async e => { const btn = e.currentTarget, m = message(true); if (m && await copy(m)) { flash(btn, T.copied); done(); } }));
  const fr = $('[data-free]'), fa = $('[data-free-add]');
  const addFree = () => { const v = fr.value.trim(); if (!v) return; S.free.push(v.slice(0, 80)); fr.value = ''; save(); render(); };
  if (fa) { fa.addEventListener('click', addFree); fr.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addFree(); } }); }
  const cl = $('[data-clear]'); if (cl) cl.addEventListener('click', () => { S.items = {}; S.free = []; save(); render(); });
}

/* ── ASSORTIMENT ── */
function winkel() {
  const cards = $$('.tag'); if (!cards.length) return;
  cards.forEach(c => {
    const id = c.dataset.id, unit = () => ($('[data-unit]', c) || {}).value;
    $('[data-add]', c).addEventListener('click', e => { setQ(id, 1, unit()); fly(e.currentTarget); dispatchEvent(new CustomEvent('jn:add', { detail: c.dataset.cat }));
      if (g && !JN.RM) g.fromTo(c, { rotate: -5 }, { rotate: 0, duration: 1.1, ease: 'elastic.out(1,.35)' }); });
    $('[data-inc]', c).addEventListener('click', () => { setQ(id, (S.items[id]?.q || 0) + 1, unit()); dispatchEvent(new CustomEvent('jn:add', { detail: c.dataset.cat })); });
    $('[data-dec]', c).addEventListener('click', () => setQ(id, (S.items[id]?.q || 0) - 1));
    $('[data-unit]', c).addEventListener('change', () => { if (S.items[id]) { S.items[id].u = unit(); save(); } });
    c.addEventListener('mouseenter', () => dispatchEvent(new CustomEvent('jn:filter', { detail: c.dataset.cat })));
  });
  const chips = $$('.chip'), heads = $$('.cat-h');
  function filter(f) {
    chips.forEach(c => c.classList.toggle('is-on', c.dataset.f === f));
    dispatchEvent(new CustomEvent('jn:filter', { detail: f }));
    const all = [...cards, ...heads], Flip = window.Flip, state = Flip && g && !JN.RM ? Flip.getState(all) : null;
    all.forEach(el => el.style.display = (f === 'all' || el.dataset.cat === f) ? '' : 'none');
    if (state) Flip.from(state, { duration: .6, ease: 'power2.inOut', scale: true, onEnter: els => g.fromTo(els, { opacity: 0, y: 30, rotate: 5 }, { opacity: 1, y: 0, rotate: 0, duration: .55 }), onLeave: els => g.to(els, { opacity: 0, duration: .2 }) });
    window.ScrollTrigger && setTimeout(() => window.ScrollTrigger.refresh(), 650);
  }
  chips.forEach(c => c.addEventListener('click', () => { filter(c.dataset.f); const d = $('[data-tags]'), y = d.getBoundingClientRect().top + scrollY - 160; if (scrollY > y) (JN.lenis ? JN.lenis.scrollTo(y) : scrollTo(0, y)); }));
}

/* ── LIJSTJE: 3 шага ── */
let curStep = 0;
function steps() {
  const wrap = $('[data-steps]'); if (!wrap) return;
  const panes = $$('[data-step]', wrap), tabs = $$('[data-tab]'), prev = $('[data-prev]'), next = $('[data-next]');
  const show = i => {
    curStep = i; panes.forEach((p, k) => p.classList.toggle('is-on', k === i));
    tabs.forEach((t, k) => { t.classList.toggle('is-on', k === i); t.classList.toggle('is-done', k < i); t.setAttribute('aria-selected', k === i ? 'true' : 'false'); });
    const ts = $('.tabs'); ts && ts.style.setProperty('--sp', String((i + 1) / panes.length));
    prev.disabled = i === 0; next.hidden = i === panes.length - 1; summary();
    if (g && !JN.RM) g.from(panes[i], { y: 24, opacity: 0, duration: .45, ease: 'power3.out' });
    if (i === panes.length - 1) { const h = $('.sc', panes[i]); h && JN.scieg && JN.scieg(h, true); }
  };
  next.addEventListener('click', () => { if (message(true, curStep) == null) return; show(Math.min(panes.length - 1, curStep + 1)); });
  prev.addEventListener('click', () => { if (err) err.textContent = ''; show(Math.max(0, curStep - 1)); });
  tabs.forEach((t, k) => t.addEventListener('click', () => { if (k <= curStep) show(k); else if (message(true, curStep) != null && k === curStep + 1) show(k); }));
  show(0);
}

winkel(); wireForm(); steps(); render();
addEventListener('storage', e => { if (e.key === JN.KEY) { S = store.get(); S.items = S.items || {}; S.free = S.free || []; S.form = S.form || {}; render(); } });

// Janosik — site.js: Lenis + motion-kit, заголовки «Ścieg», шапка «Belka» с ниткой-прогрессом, шторка «Wieko», курсор «Ciupaga»,
// прелоадер «Skrzynia» (честный счёт), список «Mijn lijstje» в шапке, эффекты секций, фильм / 3D, ?demo=1 / ?fp= / ?p=.
// Механика (прелоадер, шторка между страницами, демо/стоп-кадры) — как у bizim-manav / kapsalon-milan; приёмы секций — свои (_notes/SECTIONS.md).
import { MK } from '/assets/vendor/motion-kit.js';
const g = window.gsap, ST = window.ScrollTrigger;
const html = document.documentElement, body = document.body;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MOB = matchMedia('(max-width: 760px)').matches;
const Q = new URLSearchParams(location.search);
const DEMO = Q.has('demo'), FP = Q.get('fp'), PP = Q.get('p');
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const JN = window.JN = window.JN || {};
const CFG = window.JN_CFG || { lang: 'nl', cur: {} };
Object.assign(JN, { RM, MOB, Q, CFG });
if (RM) html.classList.add('rm');
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
if (g) g.registerPlugin(...[ST, window.SplitText, window.Flip, window.ScrambleTextPlugin, window.DrawSVGPlugin].filter(Boolean));

/* ── «Ścieg»: нитка прошивает строку, слова проявляются за иглой, в конце петля-сердце ── */
const NS = 'http://www.w3.org/2000/svg';
let scN = 0;
function scPrep(h) {
  if (h._sc) return h._sc;
  const t = $('.sc-t', h);
  let words = [];
  try { words = new window.SplitText(t, { type: 'words', wordsClass: 'sc-w' }).words; } catch (e) { words = [t]; }
  const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'sc-n'); svg.setAttribute('aria-hidden', 'true');
  const id = 'scm' + (++scN);
  svg.innerHTML = `<defs><mask id="${id}" maskUnits="userSpaceOnUse"><path class="sc-mk" fill="none" stroke="#fff" stroke-width="14"/></mask></defs><path class="sc-run" mask="url(#${id})"/><path class="sc-heart"/><circle class="sc-needle" r="3.2"/>`;
  h.append(svg);
  const S = h._sc = { words, svg, mk: $('.sc-mk', svg), run: $('.sc-run', svg), heart: $('.sc-heart', svg), needle: $('.sc-needle', svg), L: 1 };
  layout(h); h.classList.add('sc-ready');
  g.set(words, { opacity: 0, yPercent: 35, filter: 'blur(6px)' });
  return S;
}
function layout(h) {
  const S = h._sc; if (!S) return;
  const hb = h.getBoundingClientRect(); if (!hb.width) return;
  S.svg.setAttribute('width', hb.width); S.svg.setAttribute('height', hb.height + 20); S.svg.setAttribute('viewBox', `0 0 ${hb.width} ${hb.height + 20}`);
  const lines = [];
  S.words.forEach(w => { const r = w.getBoundingClientRect(), y = r.bottom - hb.top; let ln = lines.find(l => Math.abs(l.y - y) < r.height * 0.4);
    if (!ln) lines.push(ln = { y, x0: r.left - hb.left, x1: r.right - hb.left }); ln.x0 = Math.min(ln.x0, r.left - hb.left); ln.x1 = Math.max(ln.x1, r.right - hb.left); });
  lines.sort((a, b) => a.y - b.y);
  let d = '';
  lines.forEach((l, i) => { const y = l.y - 2; d += ` M${(l.x0 - 4).toFixed(1)} ${y.toFixed(1)} L${(l.x1 + 6).toFixed(1)} ${y.toFixed(1)}`; });
  S.run.setAttribute('d', d); S.mk.setAttribute('d', d);
  const last = lines[lines.length - 1] || { x1: 0, y: 0 }, hx = last.x1 + 18, hy = last.y - 10;
  S.heart.setAttribute('d', `M${hx} ${hy + 3}c-3-6-11-6-11 1 0 5 6 8 11 13 5-5 11-8 11-13 0-7-8-7-11-1z`);
  S.L = S.mk.getTotalLength ? S.mk.getTotalLength() : 1;
  S.mk.style.strokeDasharray = S.L; S.mk.style.strokeDashoffset = h._shown ? 0 : S.L;
  S.heart.style.transformOrigin = `${hx}px ${hy + 8}px`;
}
function scieg(h, show = true, instant = false) {
  if (!h) return;
  if (RM || !g || !window.SplitText) { h.classList.add('is-in', 'sc-ready'); return; }
  const S = scPrep(h); if (show) layout(h);
  if (h._tl) h._tl.kill();
  const tl = h._tl = g.timeline();
  if (show) {
    h.classList.add('is-in'); h._shown = 1;
    const D = 0.7 + Math.min(1, S.words.length * 0.07), o = { k: 0 };
    tl.set(S.heart, { scale: 0 }).set(S.needle, { opacity: 1 })
      .fromTo(o, { k: 0 }, { k: 1, duration: D, ease: 'power2.inOut', onUpdate: () => { S.mk.style.strokeDashoffset = S.L * (1 - o.k); try { const p = S.mk.getPointAtLength(S.L * o.k); S.needle.setAttribute('cx', p.x); S.needle.setAttribute('cy', p.y); } catch (e) {} } }, 0)
      .to(S.words, { opacity: 1, yPercent: 0, filter: 'blur(0px)', duration: 0.55, ease: 'power3.out', stagger: D / Math.max(1, S.words.length) }, 0.05)
      .to(S.heart, { scale: 1, duration: 0.5, ease: 'back.out(3)' }, D - 0.05).to(S.needle, { opacity: 0, duration: 0.2 }, D);
    if (instant) tl.progress(1);
  } else {
    h._shown = 0;
    tl.to(S.words, { opacity: 0, yPercent: 30, filter: 'blur(4px)', duration: instant ? 0 : 0.3, stagger: instant ? 0 : 0.02, ease: 'power2.in' }, 0)
      .to(S.heart, { scale: 0, duration: instant ? 0 : 0.2 }, 0).add(() => { S.mk.style.strokeDashoffset = S.L; h.classList.remove('is-in'); });
    if (instant) tl.progress(1);
  }
  return tl;
}
JN.scieg = scieg;
addEventListener('resize', () => { clearTimeout(JN._rz); JN._rz = setTimeout(() => $$('.sc').forEach(layout), 200); });

/* ── список (корзина) — общий для всех страниц ── */
JN.KEY = 'jn_lijst_v1';
JN.store = {
  get() { try { return JSON.parse(localStorage.getItem(JN.KEY) || '{}') || {}; } catch (e) { return {}; } },
  set(v) { try { localStorage.setItem(JN.KEY, JSON.stringify(v)); } catch (e) {} dispatchEvent(new CustomEvent('jn:lijst', { detail: v })); },
};
function badge(bump) {
  const S = JN.store.get(), n = Object.values(S.items || {}).filter(x => x && x.q > 0).length + (S.free || []).length;
  $$('[data-cart-n]').forEach(b => { b.textContent = n; b.classList.toggle('has', n > 0); if (bump && !RM) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); } });
}
badge(); addEventListener('jn:lijst', () => badge(true)); addEventListener('storage', e => e.key === JN.KEY && badge());

/* ── шторка «Wieko»: крышка сундука падает сверху, защёлка щёлкает ── */
const WK = $('.wieko'), latch = $('.wk-latch');
function wiekoIn() {
  let t = null; try { t = sessionStorage.getItem('wk'); sessionStorage.removeItem('wk'); } catch (e) {}
  if (!WK || !g) return false;
  if (t && !RM) {
    html.classList.add('wk-on'); $('[data-wk-title]').textContent = t; g.set(WK, { yPercent: 0 });
    g.timeline({ delay: 0.1 }).to(latch, { scale: 0.86, rotate: -8, duration: 0.12 }).to(latch, { scale: 1, rotate: 0, duration: 0.2, ease: 'back.out(3)' })
      .to(WK, { yPercent: -105, duration: 0.8, ease: 'power3.inOut', onComplete: () => html.classList.remove('wk-on') }, 0.25);
    return true;
  }
  g.set(WK, { yPercent: -105 }); return false;
}
function isInternal(a) {
  const h = a.getAttribute('href'); if (!h || h.startsWith('#') || a.target || a.hasAttribute('download') || /^(tel|mailto|https?:)/.test(h)) return false;
  let u; try { u = new URL(h, location.href); } catch (e) { return false; }
  return u.origin === location.origin && u.pathname !== location.pathname;
}
function go(href, title) {
  if (RM || !g || !WK) { location.href = href; return; }
  title = title || 'JANOSIK'; $('[data-wk-title]').textContent = title; html.classList.add('wk-on');
  try { sessionStorage.setItem('wk', title); } catch (e) {}
  let done = false; const nav = () => { if (!done) { done = true; location.href = href; } };
  g.timeline().set(WK, { yPercent: -105 }).to(WK, { yPercent: 0, duration: 0.5, ease: 'power3.in' })
    .to(WK, { y: 14, duration: 0.08, ease: 'power1.out' }).to(WK, { y: 0, duration: 0.22, ease: 'bounce.out' })   // глухой отскок крышки
    .to(latch, { scale: 0.86, duration: 0.08 }, '-=0.15').to(latch, { scale: 1, duration: 0.18, ease: 'back.out(3)', onComplete: nav });
  setTimeout(nav, 1500);
}
document.addEventListener('click', e => {
  const a = e.target.closest('a'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
  if (!isInternal(a)) { if (a.getAttribute('href') && a.getAttribute('href').startsWith('#')) { const t = document.getElementById(a.getAttribute('href').slice(1)); if (t && JN.lenis) { e.preventDefault(); JN.lenis.scrollTo(t, { offset: -90 }); } } return; }
  const u = new URL(a.href);
  e.preventDefault(); closeMenu(); go(a.href, a.dataset.rt);
});
addEventListener('pageshow', e => { if (e.persisted && WK && g) { g.set(WK, { yPercent: -105 }); html.classList.remove('wk-on'); } });

/* ── мобильное меню ── */
const burger = $('.hd-burger'), mnav = $('#mnav');
function closeMenu() { if (!mnav || !mnav.classList.contains('is-open')) return; mnav.classList.remove('is-open'); burger.setAttribute('aria-expanded', 'false'); setTimeout(() => mnav.hidden = true, 600); JN.lenis && JN.lenis.start(); }
if (burger && mnav) {
  burger.addEventListener('click', () => {
    if (mnav.classList.contains('is-open')) return closeMenu();
    mnav.hidden = false; requestAnimationFrame(() => requestAnimationFrame(() => mnav.classList.add('is-open'))); burger.setAttribute('aria-expanded', 'true'); JN.lenis && JN.lenis.stop();
  });
  addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
}

/* ── курсор «Ciupaga» ── */
function cursor() {
  if (RM || !g || !matchMedia('(pointer:fine)').matches) return;
  const P = $('.cip'), T = $('.cip-t'); if (!P) return;
  html.classList.add('has-cip'); addEventListener('mousemove', () => g.set(P, { opacity: 1 }), { once: true });
  const x = g.quickTo(P, 'x', { duration: 0.16, ease: 'power3' }), y = g.quickTo(P, 'y', { duration: 0.16, ease: 'power3' });
  addEventListener('mousemove', e => { x(e.clientX); y(e.clientY); }, { passive: true });
  const L = CFG.cur || {};
  JN.cursorLabel = k => { if (k && L[k]) { T.textContent = L[k]; P.classList.add('has-t', 'is-big'); } else P.classList.remove('has-t', 'is-big'); };
  document.addEventListener('mouseover', e => {
    const el = e.target.closest('[data-cursor],a,button,select,label,input,textarea');
    if (!el) { P.classList.remove('is-big', 'has-t'); return; }
    P.classList.add('is-big'); const k = el.dataset && el.dataset.cursor;
    if (k && L[k]) { T.textContent = L[k]; P.classList.add('has-t'); } else P.classList.remove('has-t');
  });
  document.addEventListener('mouseleave', () => g.set(P, { opacity: 0 })); document.addEventListener('mouseenter', () => g.set(P, { opacity: 1 }));
}

/* ── шапка: прячется вниз, нитка прошивает прогресс ── */
function header() {
  const hd = $('[data-hd]'); if (!hd) return; let last = 0;
  const on = y => {
    const max = document.documentElement.scrollHeight - innerHeight;
    hd.style.setProperty('--p', max > 0 ? Math.min(1, y / max).toFixed(4) : 0);
    const hide = y > last + 3 && y > 240 && !(mnav && mnav.classList.contains('is-open'));
    if (hide) { hd.classList.add('is-hidden'); html.classList.add('hd-gone'); }
    else if (y < last - 3 || y < 240) { hd.classList.remove('is-hidden'); html.classList.remove('hd-gone'); }
    last = y;
  };
  if (JN.lenis) JN.lenis.on('scroll', l => on(l.scroll)); else addEventListener('scroll', () => on(scrollY), { passive: true });
  hd.addEventListener('focusin', () => hd.classList.remove('is-hidden'));
}

/* ── эффекты секций ── */
function sections() {
  if (!g || !ST) return;
  $$('.sc').filter(h => !h.closest('.cap') && !h.closest('.k3-end')).forEach(h => {
    if (RM) { h.classList.add('is-in', 'sc-ready'); return; }
    scPrep(h);
    ST.create({ trigger: h, start: 'top 88%', onEnter: () => scieg(h, true), onLeaveBack: () => scieg(h, false) });
  });
  if (!RM && 'IntersectionObserver' in window) {   // страховка: заголовок в кадре 1.6 с → доигран
    const io = new IntersectionObserver(es => es.forEach(en => { const h = en.target; clearTimeout(h._fb); if (!en.isIntersecting) return;
      h._fb = setTimeout(() => { if (!h._shown) scieg(h, true, true); else if (h._tl && h._tl.progress() < 1) h._tl.progress(1); }, 1600); }), { threshold: 0.3 });
    $$('.sc').filter(h => !h.closest('.cap') && !h.closest('.k3-end')).forEach(h => io.observe(h));
  }
  // легенда: заливка слов скраб-скроллом
  $$('[data-fill]').forEach(p => {
    const words = p.textContent.trim().split(/\s+/); p.textContent = '';
    words.forEach((w, i) => { const s = document.createElement('span'); s.className = 'wd'; s.textContent = w; p.append(s, i < words.length - 1 ? ' ' : ''); });
    const ws = $$('.wd', p); if (RM) return ws.forEach(w => w.style.opacity = 1);
    g.to(ws, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: p, start: 'top 80%', end: 'bottom 45%', scrub: true } });
  });
  if (RM) return;
  // ciupaga рисуется (DrawSVG)
  $$('[data-draw] path').forEach((p, i) => g.fromTo(p, { drawSVG: '0%' }, { drawSVG: '100%', ease: 'none', scrollTrigger: { trigger: p.closest('section'), start: `top ${70 - i * 6}%`, end: 'center 45%', scrub: true } }));
  // кинетика: строки навстречу, топорик крутится
  const kin = $('.kin');
  if (kin) {
    g.fromTo('.kin-a', { xPercent: 0 }, { xPercent: -38, ease: 'none', scrollTrigger: { trigger: kin, start: 'top bottom', end: 'bottom top', scrub: true } });
    g.fromTo('.kin-b', { xPercent: -38 }, { xPercent: 0, ease: 'none', scrollTrigger: { trigger: kin, start: 'top bottom', end: 'bottom top', scrub: true } });
    g.fromTo('.kin-ax', { rotate: -200, y: -40 }, { rotate: 160, y: 40, ease: 'none', scrollTrigger: { trigger: kin, start: 'top bottom', end: 'bottom top', scrub: true } });
  }
  // лента: шов прошивается
  $$('.rail-st path').forEach(p => g.fromTo(p, { drawSVG: '0%' }, { drawSVG: '100%', duration: 1.4, ease: 'power2.inOut', scrollTrigger: { trigger: p, start: 'top 85%' } }));
  // адрес/контакт: маршрут рисуется, пин-сердце падает
  $$('[data-map]').forEach(m => {
    const r = $('[data-route]', m), pin = $('[data-pin]', m);
    if (r) g.fromTo(r, { drawSVG: '0%' }, { drawSVG: '100%', ease: 'none', scrollTrigger: { trigger: m, start: 'top 80%', end: 'center 45%', scrub: true } });
    if (pin) g.from(pin, { y: -260, opacity: 0, duration: 1.1, ease: 'bounce.out', scrollTrigger: { trigger: m, start: 'top 45%' } });
    g.from($$('.blocks rect', m), { scale: 0.6, opacity: 0, transformOrigin: '50% 50%', stagger: 0.05, duration: 0.8, ease: 'back.out(2)', scrollTrigger: { trigger: m, start: 'top 85%' } });
  });
  // шаги: сердце-стежок
  $$('.st-h path').forEach(p => g.fromTo(p, { drawSVG: '0%' }, { drawSVG: '100%', duration: 1.2, scrollTrigger: { trigger: p.closest('.card'), start: 'top 60%' } }));
  // футер «Zamknięcie»: буквы поднимаются, шов прошивается, крышка закрывается
  $$('[data-ft]').forEach(ft => {
    const mk = $('.ft-mark', ft);
    g.from($$('.ft-word span', mk), { yPercent: 105, rotate: i => (i % 2 ? 7 : -7), ease: 'none', stagger: 0.04, scrollTrigger: { trigger: mk, start: 'top bottom', end: 'bottom bottom', scrub: true } });
    g.fromTo($('.ft-st path', mk), { drawSVG: '0%' }, { drawSVG: '100%', ease: 'none', scrollTrigger: { trigger: mk, start: 'top 90%', end: 'bottom bottom', scrub: true } });
    g.fromTo($('.ft-lid', mk), { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: mk, start: 'top 75%', end: 'bottom bottom', scrub: true } });
  });
  // over: окно-кадр раскрывается
  $$('[data-win]').forEach(w => g.fromTo(w, { clipPath: MOB ? 'inset(12% 10% 30% 10% round 8px)' : 'inset(18% 30% 22% 30% round 8px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', scrollTrigger: { trigger: w.parentElement, start: 'top top', end: 'bottom 30%', scrub: true } }));
  // bento: заливка из точки курсора
  $$('.fact').forEach(f => {
    f.addEventListener('mouseenter', e => { const r = f.getBoundingClientRect(); f.style.setProperty('--mx', (e.clientX - r.left) + 'px'); f.style.setProperty('--my', (e.clientY - r.top) + 'px'); g.to(f, { '--r': '160%', duration: 0.6, ease: 'power2.out' }); });
    f.addEventListener('mouseleave', () => g.to(f, { '--r': '0%', duration: 0.5, ease: 'power2.in' }));
  });
  // контакт: номер перебирается
  $$('[data-scramble]').forEach(a => {
    const txt = a.dataset.scramble, run = () => g.to(a, { duration: 1.4, scrambleText: { text: txt, chars: '0123456789+', speed: 0.6 } });
    setTimeout(run, 500); a.addEventListener('mouseenter', run);
  });
  // бирки качаются при входе
  const tags = $$('.tag'); if (tags.length) ST.batch(tags, { start: 'top 94%', once: true, onEnter: b => g.from(b, { rotate: i => (i % 2 ? 6 : -6), y: 34, opacity: 0, duration: 1, ease: 'elastic.out(1,0.5)', stagger: 0.05 }) });
  // 404: крышка хлопает от движения
  const nf = $('[data-nf] .nf-lid');
  if (nf) { let lx = 0; addEventListener('mousemove', e => { const v = Math.min(40, Math.abs(e.clientX - lx)); lx = e.clientX; g.to(nf, { rotate: -v * 1.2, duration: 0.2, overwrite: true, onComplete: () => g.to(nf, { rotate: 0, duration: 0.8, ease: 'bounce.out' }) }); });
    g.fromTo(nf, { rotate: -50 }, { rotate: 0, duration: 1.2, ease: 'bounce.out', delay: 0.6 }); }
}

/* ── прелоадер «Skrzynia» (честный счёт: шрифты 30% + первый кадр 40% + ровная отрисовка 30%) ── */
function preloader(fromWieko) {
  let seen = false; try { seen = !!sessionStorage.getItem('jn_seen'); sessionStorage.setItem('jn_seen', '1'); } catch (e) {}
  if (!body.classList.contains('has-pre') || seen || fromWieko || !g) return Promise.resolve();
  const fast = RM || DEMO || FP != null || PP != null;
  const pre = document.createElement('div'); pre.className = 'pre'; pre.setAttribute('aria-hidden', 'true');
  pre.innerHTML = `<div class="pre-lid" style="background:#0f2019"></div><div class="pre-bot" style="background:#0f2019"></div><div class="pre-in">
    <svg class="pre-h" viewBox="-8 -9 16 17"><path d="M0 -3.2C1.6 -6.4 6.4 -6 6.4 -1.8 6.4 1.6 2.6 4 0 6.4-2.6 4-6.4 1.6-6.4-1.8-6.4-6 -1.6-6.4 0-3.2z"/></svg>
    <span class="pre-n">000</span><span class="pre-t">${(document.querySelector('.hd-logo') && CFG.lang === 'pl') ? 'Skrzynia się otwiera' : 'De kist gaat open'}</span></div>`;
  body.append(pre);
  const n = $('.pre-n', pre), hp = $('.pre-h path', pre), L = hp.getTotalLength(); hp.style.strokeDasharray = `2 1.4`;
  const parts = { fonts: 0, film: 0, draw: 0 };
  document.fonts && document.fonts.ready.then(() => parts.fonts = 1);
  (JN.filmReady || Promise.resolve()).then(() => parts.film = 1);
  let fr = 0, lastT = performance.now(); const cnt = t => { if (t - lastT < 34) fr++; lastT = t; if (fr < 24) requestAnimationFrame(cnt); else parts.draw = 1; }; requestAnimationFrame(cnt);
  const t0 = performance.now(); let shown = 0, skip = false;
  if (!fast) setTimeout(() => { const s = () => skip = true; addEventListener('wheel', s, { once: true, passive: true }); addEventListener('touchstart', s, { once: true, passive: true }); addEventListener('keydown', s, { once: true }); }, 1000);
  return new Promise(res => {
    const tick = () => {
      const el = performance.now() - t0, target = Math.min(1, parts.fonts * 0.3 + parts.film * 0.4 + parts.draw * 0.3);
      shown += Math.min(1 / 30, (target - shown) * 0.12);
      if (target >= 1 && shown > 0.99) shown = 1;
      if (el > 4500 || skip || fast) shown = 1;
      n.textContent = String(Math.round(shown * 100)).padStart(3, '0');
      hp.style.clipPath = `inset(0 ${(100 - shown * 100).toFixed(1)}% 0 0)`;
      if (shown >= 1 && el > (fast ? 0 : 500)) {
        g.timeline({ onComplete: () => pre.remove() }).to($('.pre-in', pre), { opacity: 0, scale: 0.9, duration: fast ? 0.01 : 0.35 })
          .to($('.pre-lid', pre), { yPercent: -100, rotateX: 25, duration: fast ? 0.01 : 0.9, ease: 'power3.inOut' }, fast ? 0 : 0.2)
          .to($('.pre-bot', pre), { yPercent: 100, duration: fast ? 0.01 : 0.9, ease: 'power3.inOut' }, '<');
        setTimeout(res, fast ? 0 : 450); return;
      }
      requestAnimationFrame(tick);
    };
    tick();
  });
}

/* ── демо и стоп-кадры ── */
const topOf = el => el.getBoundingClientRect().top + scrollY;
function scrollToY(y) { if (JN.lenis) JN.lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo(0, y); }
function stops() {
  const film = $('#film'), k = $('#skrzynia');
  if (FP != null && film) scrollToY(topOf(film) + (+FP) * (film.offsetHeight - innerHeight));
  if (PP != null && k) scrollToY(topOf(k) + (+PP) * (k.offsetHeight - innerHeight));
}
function demo() {
  const len = +(Q.get('len') || 46), film = $('#film'), k = $('#skrzynia');
  const H = document.documentElement.scrollHeight - innerHeight;
  const fEnd = film ? topOf(film) + film.offsetHeight - innerHeight : H * 0.4, kEnd = k ? topOf(k) + k.offsetHeight - innerHeight : H * 0.7;
  const K = [[0, 0], [2, 0], [len * 0.44, fEnd], [len * 0.47, fEnd], [len * 0.84, kEnd], [len * 0.86, kEnd], [len, H]];
  const ss = x => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
  const t0 = performance.now(); window.__demo = { t: 0, len };
  const f = () => {
    const t = (performance.now() - t0) / 1000; window.__demo.t = t; let y = H;
    for (let i = 0; i < K.length - 1; i++) if (t <= K[i + 1][0]) { const a = K[i], b = K[i + 1]; y = a[1] + (b[1] - a[1]) * ss((t - a[0]) / ((b[0] - a[0]) || 1)); break; }
    scrollToY(y); if (t < len) requestAnimationFrame(f); else window.__demo.done = true;
  };
  f();
}

/* ── старт ── */
async function start() {
  const fromWieko = wiekoIn();
  if (g) { try { MK.init(); } catch (e) { console.warn('MK', e); } JN.lenis = MK.lenis; }
  if (JN.lenis) JN.lenis.stop();
  header(); cursor();
  const film = $('[data-film]');
  if (film) { try { const m = await import('/assets/js/film.js?v=' + ((window.JN_V || {}).film || '')); m.initFilm(film); } catch (e) { console.warn('film', e); } }
  try { sections(); } catch (e) { console.warn('sections', e); }
  if ($('[data-list]') || $('.tag')) { try { await import('/assets/js/lijst.js?v=' + ((window.JN_V || {}).lijst || '')); } catch (e) { console.warn('lijst', e); } }
  await preloader(fromWieko);
  body.classList.remove('is-locked'); if (JN.lenis) JN.lenis.start();
  const hero = $('.cap.is-on .sc'); if (hero) scieg(hero, true);
  const kEls = $$('[data-skrzynia]');
  if (kEls.length) {
    const load = () => import('/assets/js/skrzynia.js?v=' + ((window.JN_V || {}).skrzynia || '')).then(m => kEls.forEach(el => m.initSkrzynia(el, el.dataset.skrzynia))).catch(e => { console.warn('skrzynia', e); kEls.forEach(el => (el.closest('.k3') || el).classList.add('no-gl')); });
    if (PP != null || DEMO || !film) await load(); else ('requestIdleCallback' in window ? requestIdleCallback(load, { timeout: 1200 }) : setTimeout(load, 300));
  }
  if (ST) { ST.refresh(); setTimeout(() => { ST.refresh(); $$('.sc').forEach(layout); }, 800); }
  if (location.hash) { const t = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (t) setTimeout(() => JN.lenis ? JN.lenis.scrollTo(t, { offset: -140, immediate: true }) : t.scrollIntoView(), 200); }
  if (FP != null || PP != null) setTimeout(stops, 300);
  if (DEMO) setTimeout(demo, 400);
  dispatchEvent(new Event('jn:ready'));
}
start();

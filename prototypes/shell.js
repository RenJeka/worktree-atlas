// Каркас: галерея, перегляд по одному, порівняння. Самі варіанти лежать у variants/.
(() => {
  const view = document.getElementById('view');
  const state = { sel: 'cart', here: 'cart' };
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let mounted = [];
  let pair = [12, 16];
  let last = 11;

  const load = () => { try { return new Set(JSON.parse(localStorage.getItem('atlas-liked') || '[]')); } catch { return new Set(); } };
  const liked = load();
  const save = () => { try { localStorage.setItem('atlas-liked', JSON.stringify([...liked])); } catch {} };

  document.head.insertAdjacentHTML('beforeend', `<style>${R2.css}\n${Variants.map(v => v.css).join('\n')}</style>`);

  const fit = new ResizeObserver(entries => {
    for (const e of entries) e.target.firstElementChild.style.transform = `scale(${e.contentRect.width / 1280})`;
  });

  function mount(frame, n, live) {
    const v = Variants[n - 1];
    const stage = document.createElement('div');
    stage.className = `stage ${v.id} ${v.cls || ''}`;
    if (!live) stage.inert = true;
    frame.append(stage);
    stage.innerHTML = v.render(state);
    fit.observe(frame);
    mounted.push({ stage, v });
  }

  // Перемальовує сцени; мітка «Ви тут» доїжджає зі старого місця на нове.
  function update() {
    hideTip();
    for (const { stage, v } of mounted) {
      const scale = stage.getBoundingClientRect().width / 1280;
      const before = stage.querySelector('[data-you]')?.getBoundingClientRect();
      const f = stage.contains(document.activeElement) ? document.activeElement.dataset : null;
      const focusOn = f && (f.wt || f.go);
      stage.innerHTML = v.render(state);
      if (focusOn) stage.querySelector(`[data-wt="${focusOn}"]`)?.focus({ preventScroll: true });
      const you = stage.querySelector('[data-you]');
      if (!before || !you || still.matches) continue;
      const after = you.getBoundingClientRect();
      const dx = (before.left - after.left) / scale, dy = (before.top - after.top) / scale;
      if (Math.abs(dx) + Math.abs(dy) > 1)
        you.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'translate(0,0)' }], { duration: 650, easing: 'cubic-bezier(.5,0,.2,1)' });
    }
  }

  const likeButton = n => `<button type="button" class="like" data-like="${n}" aria-pressed="${liked.has(n)}">${liked.has(n) ? 'Подобається ✓' : 'Подобається'}</button>`;
  const numbers = (cur, attr) => Variants.map((v, i) => `<button type="button" ${attr}="${i + 1}" title="${v.name}" class="${liked.has(i + 1) ? 'liked' : ''}" ${cur === i + 1 ? 'aria-current="true"' : ''}>${i + 1}</button>`).join('');
  const list = a => `<ul>${a.map(x => `<li>${x}</li>`).join('')}</ul>`;

  const folder = (x, y, c, t) => `<path d="M${x} ${y + 8}q0-6 6-6h22l7 8h43q6 0 6 6v36q0 6-6 6h-72q-6 0-6-6z" fill="${c}"/><text x="${x + 42}" y="${y + 40}" text-anchor="middle" fill="#fff" font-size="15" font-weight="600">${t}</text>`;
  const explainer = `<section class="what"><div><h1>Одна історія, багато папок</h1>
    <p>Worktree — це ще одна папка з тим самим проєктом, відкрита на іншій гілці. Історія комітів спільна, а файли в кожній папці свої.</p>
    <p>Перші десять різних підходів. З них ви вибрали 3 і 6.</p></div>
    <svg viewBox="0 0 440 250" role="img" aria-label="Без worktree одна папка міняє гілки по черзі. З worktree кожна гілка має власну папку, а історія одна." font-family="Onest,sans-serif">
      <text x="75" y="18" text-anchor="middle" font-size="15" font-weight="600" fill="#17262b">Без worktree</text>
      <text x="300" y="18" text-anchor="middle" font-size="15" font-weight="600" fill="#17262b">З worktree</text>
      <path d="M155 8V240" stroke="#b9c6ca"/>
      ${folder(33, 40, '#51656c', 'cart?')}
      <text x="75" y="122" text-anchor="middle" font-size="14" fill="#51656c">одна папка,</text><text x="75" y="140" text-anchor="middle" font-size="14" fill="#51656c">гілки по черзі</text>
      ${folder(172, 40, '#2563b8', 'main')}${folder(262, 40, '#c8324a', 'cart')}${folder(352, 40, '#b36b00', 'hotfix')}
      <path d="M75 150V188M214 100C214 150 300 140 300 188M304 100V188M394 100C394 150 308 140 308 188" fill="none" stroke="#17262b" stroke-width="2"/>
      <rect x="25" y="188" width="100" height="40" rx="4" fill="#17262b"/><rect x="175" y="188" width="258" height="40" rx="4" fill="#17262b"/>
      <text x="75" y="213" text-anchor="middle" font-size="14" fill="#fff">.git</text><text x="304" y="213" text-anchor="middle" font-size="14" fill="#fff">.git, одна історія на всіх</text>
    </svg></section>`;

  function showAll() {
    const tile = (v) => { const i = Variants.indexOf(v); return `<article class="tile">
      <button type="button" class="open" data-open="${i + 1}" aria-label="Відкрити варіант ${i + 1}: ${v.name}"><div class="frame"></div></button>
      <div class="bar"><h2 class="cap"><b>${i + 1}</b>${v.name}</h2>${likeButton(i + 1)}</div><p class="idea">${v.idea}</p></article>`; };
    const from = n => Variants.filter(v => v.from === n).map(tile).join('');
    view.innerHTML = `<section class="intro r2"><div><h1>Другий раунд: з ваших 3 і 6</h1><p>У кожному варіанті є шкала часу, окремі папки, мітка «Ви тут», перемикання і файли: що є, а чого немає. Наведіть курсор на папку, коміт або файл, щоб побачити підказку.</p></div><div><h2>Знаки файлів однакові всюди</h2>${R2.legend}</div></section>
      <h2 class="sec">Від варіанта 3: диск і Git разом</h2><div class="grid">${from(3)}</div>
      <h2 class="sec">Від варіанта 6: паралельні доріжки</h2><div class="grid">${from(6)}</div>
      <h2 class="sec">Перший раунд</h2><div class="grid">${explainer}${Variants.filter(v => !v.from).map(tile).join('')}</div>`;
    view.querySelectorAll('.tile').forEach(t => mount(t.querySelector('.frame'), +t.querySelector('[data-open]').dataset.open, false));
  }
  function showOne(n) {
    last = n;
    const v = Variants[n - 1];
    view.innerHTML = `<div class="one"><nav class="pager" aria-label="Варіанти"><button type="button" class="step" data-step="-1">Назад</button>${numbers(n, 'data-open')}<button type="button" class="step" data-step="1">Далі</button></nav>
      <div class="frame"></div>
      <aside class="side"><h2>${n}. ${v.name}</h2><p>${v.idea}</p>
      <h3>Як читати</h3>${list(v.read)}<h3>Сильне</h3>${list(v.pros)}<h3>Слабке</h3>${list(v.cons)}
      ${likeButton(n)}<p class="try">Наведіть курсор на папку, коміт або файл. Клацніть папку, щоб зазирнути, і перейдіть у неї кнопкою. Стрілки ← → гортають варіанти.</p></aside></div>`;
    mount(view.querySelector('.frame'), n, true);
  }
  function showCompare() {
    view.innerHTML = `<div class="compare">${pair.map((n, side) => { const v = Variants[n - 1]; return `<section>
      <div class="pick" aria-label="Варіант ${side ? 'праворуч' : 'ліворуч'}">${numbers(n, `data-side="${side}" data-put`)}</div><div class="frame"></div>
      <h2>${n}. ${v.name}</h2><p>${v.idea}</p><div class="pm"><div><b>Сильне</b>${list(v.pros)}</div><div><b>Слабке</b>${list(v.cons)}</div></div></section>`; }).join('')}</div>`;
    view.querySelectorAll('.frame').forEach((f, i) => mount(f, pair[i], true));
  }

  function route() {
    hideTip();
    fit.disconnect(); mounted = [];
    const h = location.hash.slice(1);
    const n = +h >= 1 && +h <= Variants.length ? +h : 0;
    const mode = h === 'compare' ? 'compare' : n ? 'one' : 'all';
    mode === 'compare' ? showCompare() : n ? showOne(n) : showAll();
    document.querySelectorAll('.modes a').forEach(a => {
      if (a.dataset.mode === mode) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      if (a.dataset.mode === 'one') a.href = '#' + last;
    });
    document.querySelector('.liked-count').textContent = liked.size ? `Подобаються: ${[...liked].sort((a, b) => a - b).join(', ')}` : '';
  }
  const redraw = () => { const y = scrollY; route(); scrollTo(0, y); };
  const go = n => { location.hash = '#' + ((n - 1 + Variants.length) % Variants.length + 1); };

  view.addEventListener('click', e => {
    const t = e.target.closest('[data-go],[data-wt],[data-like],[data-open],[data-step],[data-put]');
    if (!t) return;
    const d = t.dataset;
    if (d.go) { state.here = state.sel = d.go; update(); }
    else if (d.wt) { state.sel = d.wt; update(); }
    else if (d.like) {
      const n = +d.like; liked.has(n) ? liked.delete(n) : liked.add(n); save(); redraw();
      view.querySelector(`[data-like="${n}"]`)?.focus({ preventScroll: true });
    }
    else if (d.open) go(+d.open);
    else if (d.step) go(last + +d.step);
    else if (d.put) { pair[+d.side] = +d.put; redraw(); }
  });
  view.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-wt]:not(button)')) { e.preventDefault(); state.sel = e.target.dataset.wt; update(); }
  });
  addEventListener('keydown', e => {
    if (e.target.matches('input') || !/^#\d+$/.test(location.hash) || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === 'ArrowRight') go(last + 1);
    if (e.key === 'ArrowLeft') go(last - 1);
  });
  // Повзунок часу: перемальовуємо лише живу частину, щоб не обірвати перетягування
  view.addEventListener('input', e => {
    if (!e.target.matches('[data-time]')) return;
    state.time = +e.target.value;
    const m = mounted.find(m => m.stage.contains(e.target));
    m.stage.querySelector('[data-live]').innerHTML = m.v.live(state);
  });

  // Підказки: одна на сторінку, вміст бере з R2.tip
  const tipBox = document.createElement('div');
  tipBox.className = 'tip'; tipBox.setAttribute('role', 'tooltip'); tipBox.hidden = true;
  document.body.append(tipBox);
  let tipOn = null;
  function hideTip() { tipOn = null; tipBox.hidden = true; view.querySelectorAll('.mate').forEach(x => x.classList.remove('mate')); }
  function showTip(t, x, y) {
    if (t !== tipOn) {
      hideTip(); tipOn = t; tipBox.innerHTML = R2.tip(t.dataset.tip);
      if (!tipBox.innerHTML) return;
      tipBox.hidden = false;
      const [kind, , name] = t.dataset.tip.split(':');
      if (kind === 'f') t.closest('.stage').querySelectorAll(`[data-tip$=":${name}"]`).forEach(m => m.classList.add('mate'));
    }
    const b = tipBox.getBoundingClientRect();
    tipBox.style.left = Math.max(8, x + 18 + b.width > innerWidth - 8 ? x - b.width - 14 : x + 18) + 'px';
    tipBox.style.top = Math.max(8, Math.min(y + 18, innerHeight - b.height - 8)) + 'px';
  }
  view.addEventListener('pointermove', e => { const t = e.target.closest?.('[data-tip]'); t ? showTip(t, e.clientX, e.clientY) : hideTip(); });
  view.addEventListener('pointerleave', hideTip);
  view.addEventListener('focusin', e => { if (e.target.matches('[data-tip]:focus-visible')) { const r = e.target.getBoundingClientRect(); showTip(e.target, r.right, r.top); } });
  view.addEventListener('focusout', hideTip);
  addEventListener('keydown', e => { if (e.key === 'Escape') hideTip(); });

  addEventListener('hashchange', () => {
    if (location.hash === '#compare' && liked.size >= 2) pair = [...liked].sort((a, b) => a - b).slice(-2);
    route(); scrollTo(0, 0);
  });
  route();
})();

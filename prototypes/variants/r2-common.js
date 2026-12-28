// Спільне для другого раунду (варіанти 11–20): склад папок, шкала часу, знаки файлів, підказки.
const R2 = (() => {
  const A = Atlas;
  const C = { main: '#2f6fdb', cart: '#d8364f', hotfix: '#a86800', menu: '#107f58', logo: '#8547bd', docs: '#6d7889', loyalty: '#6d7889' };
  const D = { main: '#6aa9ff', cart: '#ff7f78', hotfix: '#f6b93b', menu: '#5bd39a', logo: '#c39bff', docs: '#a3b5bd', loyalty: '#a3b5bd' };

  // Шкала часу: свіжі дні ширші, давні вужчі. 0 — шість тижнів тому, 1 — зараз.
  const T = day => 1 - Math.pow(-day / 42, .6);
  const dayAt = t => -42 * Math.pow(1 - t, 1 / .6);
  const ticks = [[-42, '6 тижнів тому'], [-28, '4 тижні'], [-14, '2 тижні'], [-7, 'тиждень'], [-3, '3 дні'], [-1, 'вчора']];
  const ago = d => d > -.05 ? '30 хвилин тому' : d > -.07 ? 'годину тому' : d > -.5 ? '2 години тому' : d > -1.5 ? 'вчора' : A.days(Math.round(-d)) + ' тому';

  // Що лежить у папці в день d
  const ORDER = ['index.html', 'style.css', 'logo.svg', 'menu.html', 'contacts.html', 'pay.html', 'pay.js', 'price.js', 'footer.css', 'cart.js', 'cart.css', 'drinks.jpg', 'grid.css', 'header.css'];
  const filesOf = (w, d = 0) => {
    const main = A.mainCommits.filter(c => c.day <= d), now = d > -.01;
    const alive = A.worktrees.filter(x => x.created <= d);
    return ORDER.map(name => {
      const touchedMain = main.filter(c => c.files.includes(name));
      const inBase = touchedMain.filter(c => A.mainCommits.indexOf(c) <= w.base);
      const own = w.commits.filter(c => c.day <= d && c.files.includes(name));
      const dirty = now && w.dirty.includes(name);
      const elsewhere = alive.filter(x => x !== w && (x.commits.some(c => c.day <= d && c.files.includes(name)) || (now && x.dirty.includes(name))));
      if (!touchedMain.length && !own.length && !dirty && !elsewhere.length) return null;
      let st, why, ver;
      if (!inBase.length && !own.length && !dirty) {
        st = 'missing'; ver = null;
        why = touchedMain.length ? `З’явився в main комітом «${touchedMain[0].msg}» уже після того, як відійшла ця гілка` : `Створений у папці ${elsewhere[0].folder}, сюди ще не потрапив`;
      } else if (own.length || dirty) {
        st = inBase.length ? 'changed' : 'new'; ver = w.id;
        why = own.length ? `${inBase.length ? 'Змінено' : 'Створено'} комітом «${own.at(-1).msg}»` : `${inBase.length ? 'Змінено' : 'Створено'} тут, коміту ще не було`;
      } else {
        const last = inBase.at(-1), stale = touchedMain.at(-1) !== last;
        st = stale ? 'old' : 'same'; ver = last.hash;
        why = stale ? `У main новіша версія: «${touchedMain.at(-1).msg}»` : w.id === 'main' ? `Останній раз змінено комітом «${last.msg}»` : 'Такий самий, як у main';
      }
      return { name, st, dirty, why, ver };
    }).filter(Boolean);
  };
  const SIGN = { same: '', changed: '≠', new: '+', old: '↓', missing: '' };
  const WORD = { same: 'як у main', changed: 'змінено тут', new: 'створено тут', old: 'старіша за main', missing: 'немає' };
  const has = (w, name) => filesOf(w).some(f => f.name === name && f.st !== 'missing');
  const count = w => { const f = filesOf(w); return { yes: f.filter(x => x.st !== 'missing'), no: f.filter(x => x.st === 'missing') }; };

  // Чого бракує саме з main (файли, створені в інших папках, браком не вважаємо)
  const missText = w => {
    if (w.id === 'main') return 'основна папка';
    const n = filesOf(w).filter(f => f.st === 'missing' && has(A.get('main'), f.name)).length;
    return n ? `немає ${n} ${n % 10 === 1 && n % 100 !== 11 ? 'файлу' : 'файлів'} з main` : 'має все з main';
  };

  // Знак і рядок файлу в HTML та клітинка в SVG: однакові в усіх варіантах
  const sign = f => `<i class="s s-${f.st}">${SIGN[f.st]}</i>`;
  const item = (f, w, tag = 'li') => `<${tag} class="f f-${f.st}" data-tip="f:${w.id}:${f.name}">${sign(f)}<span>${f.name}</span>${f.dirty ? '<em class="dot" aria-label="без коміту"></em>' : ''}</${tag}>`;
  const list = (w, d) => `<ul class="fl">${filesOf(w, d).map(f => item(f, w)).join('')}</ul>`;
  const cell = (x, y, f, w, c, ink, z = 20) => { const full = f.st === 'changed' || f.st === 'new';
    return `<g data-tip="f:${w.id}:${f.name}"><rect x="${x - z / 2 - 5}" y="${y - z / 2 - 8}" width="${z + 10}" height="${z + 16}" opacity="0"/><rect class="cellbox" x="${x - z / 2}" y="${y - z / 2}" width="${z}" height="${z}" rx="3" fill="${full ? c : f.st === 'same' ? ink : 'none'}" ${f.st === 'same' ? 'fill-opacity=".28"' : ''} ${f.st === 'missing' ? `stroke="${ink}" stroke-opacity=".5" stroke-dasharray="3 3"` : f.st === 'old' ? `stroke="${ink}" stroke-width="1.6"` : ''}/>
      <text x="${x}" y="${y + 5}" text-anchor="middle" font-size="15" font-weight="700" fill="${full ? '#fff' : ink}">${SIGN[f.st]}</text>${f.dirty ? `<circle cx="${x + z / 2}" cy="${y - z / 2}" r="5.5" fill="#ff8a1f" stroke="#fff" stroke-width="1.5"/>` : ''}</g>`; };
  const legend = `<ul class="legend"><li>${sign({ st: 'same' })}як у main</li><li>${sign({ st: 'changed' })}змінено тут</li><li>${sign({ st: 'new' })}створено тут</li><li>${sign({ st: 'old' })}у main новіший</li><li>${sign({ st: 'missing' })}немає в папці</li><li><em class="dot"></em>без коміту</li></ul>`;

  const icon = (x, y, w, h, c, o = '') => `<path d="M${x} ${y + 4}q0-4 4-4h${w * .3}l${h * .18} ${h * .18}h${w * .7 - h * .18 - 8}q4 0 4 4v${h * .82 - 8}q0 4-4 4h${-(w - 8)}q-4 0-4-4z" fill="${c}" ${o}/>`;
  const dot = (c, x, y, col, r = 8, ring = '#fff', thin) => `<g data-tip="c:${c.hash}"><circle cx="${x}" cy="${y}" r="${r + 7}" opacity="0"/><circle cx="${x}" cy="${y}" r="${r}" fill="${ring}" stroke="${col}" stroke-width="${thin ? 3 : 4.5}"/></g>`;

  // Горизонтальний граф: main угорі, гілки відходять униз у свої доріжки
  const graph = ({ X, Y, col, s, ids, r = 8, lw = 5, ring = '#fff', until = 0, tail }) => {
    let lines = '', dots = '';
    for (const id of ids) {
      const w = A.get(id), pts = (id === 'main' ? A.mainCommits : w.commits).filter(c => c.day <= until);
      if (!pts.length) continue;
      const y = Y(id), xl = X(pts.at(-1).day), sel = s.sel === id, x0 = X(A.mainCommits[id === 'main' ? 0 : w.base].day), k = Math.min(12, Math.max(xl - x0, 1));
      lines += `<path d="${id === 'main' ? `M${x0} ${y}` : `M${x0} ${Y('main')}V${y - k}Q${x0} ${y} ${x0 + k} ${y}`}H${xl}" stroke="${col[id]}" stroke-width="${w.bare ? 2.5 : sel ? lw + 3 : lw}" ${w.bare ? 'stroke-dasharray="3 6"' : ''}/>`;
      if (tail && !w.bare) lines += `<path d="M${xl} ${y}H${tail}" stroke="${col[id]}" stroke-width="2" stroke-dasharray="1 7" stroke-linecap="round"/>`;
      dots += pts.map(p => dot(p, X(p.day), y, col[id], w.bare ? r - 2.5 : r, ring, w.bare)).join('');
    }
    return `<g fill="none">${lines}</g>${dots}`;
  };
  const wtAttr = (w, s) => `${A.pick(w, s)} data-tip="w:${w.id}"`;
  const go = s => A.get(s.sel).bare ? '' : A.goButton(s);
  const bareNote = w => `<div class="barenote"><b>${w.branch}</b><p>Папки немає. Коміти є в історії, але відкрити її файли ніде.</p><p>Щоб створити папку:</p><code>git worktree add ../kavarnia-${w.id} ${w.branch}</code></div>`;

  // Підказки: data-tip="w:папка", "c:коміт", "f:папка:файл"
  const names = a => a.map(w => w.folder).join(', ');
  const tip = key => {
    const [kind, id, name] = key.split(':');
    if (kind === 'w') {
      const w = A.get(id);
      if (w.bare) return `<b>${w.branch}</b><p>Гілка без папки: ${w.about.toLowerCase()}</p><p>${A.deltaText(w)}</p>`;
      const { yes, no } = count(w);
      return `<b>${w.folder}</b><p>${w.path}</p><p>Гілка ${w.branch}. ${A.deltaText(w)}</p><p>Є ${A.files(yes.length)}. ${no.length ? `Немає: ${no.map(f => f.name).join(', ')}` : 'Нічого не бракує'}</p>${w.dirty.length ? `<p>Без коміту: ${w.dirty.join(', ')}</p>` : ''}`;
    }
    if (kind === 'c') {
      const c = A.history.find(x => x.hash === id), b = A.get(c.wt);
      const inside = A.worktrees.filter(w => c.wt === 'main' ? c.i <= w.base : w.id === c.wt), out = A.worktrees.filter(w => !inside.includes(w));
      return `<b>${c.msg}</b><p>${c.hash}, ${ago(c.day)}, гілка ${b.branch}</p><p>Файли: ${c.files.join(', ')}</p><p>${inside.length ? `Є в папках: ${names(inside)}` : 'Жодна папка його не містить'}</p>${inside.length && out.length ? `<p>Ще немає в: ${names(out)}</p>` : ''}`;
    }
    const w = A.get(id), f = filesOf(w).find(x => x.name === name);
    if (!f) return '';
    const also = A.worktrees.filter(x => x !== w && has(x, name));
    return `<b>${name}</b><p>${w.folder}: ${WORD[f.st]}${f.dirty ? ', є зміни без коміту' : ''}</p><p>${f.why}</p><p>${also.length ? `Є також у: ${names(also)}` : 'В інших папках його немає'}</p>`;
  };

  const css = `
.r2{color:#182338;font-size:15px;line-height:1.35}
.r2 ul{list-style:none;margin:0;padding:0}
.r2 .f{display:flex;align-items:center;gap:8px;min-width:0;border-radius:3px;cursor:default}.r2 .f span{white-space:nowrap}
.r2 .s{flex:none;width:17px;height:17px;border-radius:3px;font:700 14px/16px Onest,sans-serif;text-align:center;display:inline-block}
.r2 .s-same{background:color-mix(in srgb,currentColor 28%,transparent)}
.r2 .s-changed,.r2 .s-new{background:var(--c,#3b4a5c);color:var(--on,#fff)}
.r2 .s-old{border:1.6px solid currentColor;line-height:13px}
.r2 .s-missing{border:1.6px dashed currentColor;opacity:.6}
.r2 .f-missing span{opacity:.62}.r2 .f-changed span,.r2 .f-new span{font-weight:600}
.r2 .dot{flex:none;width:10px;height:10px;border-radius:50%;background:#ff8a1f;display:inline-block}
.r2 .legend{display:flex;flex-wrap:wrap;gap:6px 18px;font-size:14px}.r2 .legend li{display:flex;gap:7px;align-items:center}
.r2 .d-go{background:var(--c,#182338)!important;color:var(--on,#fff);font-weight:600;padding:8px 14px!important;border-radius:5px;white-space:nowrap}
.r2 .d-here{font-weight:600}.r2 .you{background:#182338;color:#fff;font-weight:600;font-size:14px;line-height:1.35;padding:3px 11px;border-radius:4px;white-space:nowrap}
.r2 .barenote p{margin:6px 0}.r2 .barenote b{font-size:19px}.r2 code{display:block;font:500 14px/1.4 "IBM Plex Sans",sans-serif;padding:8px 10px;background:color-mix(in srgb,currentColor 10%,transparent);overflow-wrap:anywhere}
.r2 .mate{outline:2px solid #ff8a1f;outline-offset:1px}.r2 svg .mate{outline:none}.r2 .mate .cellbox{stroke:#ff8a1f;stroke-width:3;stroke-opacity:1;stroke-dasharray:none}`;
  return { C, D, T, dayAt, ticks, ago, filesOf, count, missText, SIGN, WORD, sign, item, list, cell, legend, icon, dot, graph, wtAttr, go, bareNote, tip, css };
})();

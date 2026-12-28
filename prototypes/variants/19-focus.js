Variants.push((() => {
  const A = Atlas, R = R2, ids = ['main', 'hotfix', 'cart', 'menu', 'logo'], H = 48, BIG = 400;
  const X = d => 262 + R.T(d) * 960;
  function render(s) {
    const w = A.get(s.sel), order = [...ids, 'docs', 'loyalty'];
    let y = 70; const pos = {};
    for (const id of order) { pos[id] = y; y += id === s.sel ? (w.bare ? 200 : BIG) : A.get(id).bare ? 34 : H; }
    const Y = id => pos[id] + (A.get(id).bare && id !== s.sel ? 17 : 24);
    const n = w.bare ? null : R.count(w), own = w.id === 'main' ? A.mainCommits.slice(-3) : w.commits;
    const base = A.mainCommits[w.base], youX = s.here === s.sel ? 64 : 74 + A.get(s.here).folder.length * 8.4;
    const first = w.id === 'main' ? `<div class="st base"><small>раніше</small><b>Ще 3 коміти</b><p>${A.mainCommits.slice(0, 3).map(c => c.msg).join(', ')}</p></div>`
      : `<div class="st base" data-tip="c:${base.hash}"><small>${R.ago(base.day)}</small><b>Відійшла від main</b><p>після «${base.msg}»</p><p>${A.plural(w.base + 1, 'спільний коміт', 'спільні коміти', 'спільних комітів')}</p></div>`;
    return `<svg width="1280" height="760" font-family="Onest,sans-serif"><rect width="1280" height="760" fill="#e9f0ec"/>
      <text x="24" y="34" font-size="21" font-weight="600" fill="#15312a">Розгорнута папка</text>${R.ticks.map(([d, t], i) => `<path d="M${X(d)} 58V750" stroke="#d2dfd8"/><text x="${X(d)}" y="50" text-anchor="middle" font-size="13.5" fill="#466359">${t}</text>`).join('')}<path d="M${X(0)} 58V750" stroke="#15312a" stroke-width="2.5"/><text x="${X(0)}" y="50" text-anchor="middle" font-size="14" font-weight="600" fill="#15312a">зараз</text>
      ${order.map(id => { const v = A.get(id), sel = s.sel === id, h = sel ? (v.bare ? 200 : BIG) : v.bare ? 34 : H; return `<g ${R.wtAttr(v, s)}><rect x="0" y="${pos[id]}" width="1280" height="${h}" fill="${sel ? '#fff' : '#fff'}" opacity="${sel ? 1 : 0}"/>${sel ? `<rect y="${pos[id]}" width="10" height="${h}" fill="${R.C[id]}"/>` : ''}${v.bare ? `<text x="24" y="${Y(id) + 5}" font-size="14.5" fill="#466359">${v.branch}, без папки</text>` : `${R.icon(24, pos[id] + 12, 30, 24, R.C[id])}<text x="64" y="${pos[id] + 30}" font-size="16.5" font-weight="600" fill="#15312a">${v.folder}</text>`}</g>`; }).join('')}
      ${R.graph({ X, Y, col: R.C, s, ids: ['docs', 'loyalty', 'logo', 'menu', 'cart', 'hotfix', 'main'], tail: X(0) })}
      ${`<g data-you><rect x="${youX}" y="${pos[s.here] + (s.here === s.sel ? 42 : 12)}" width="68" height="25" rx="4" fill="#15312a"/><text x="${youX + 34}" y="${pos[s.here] + (s.here === s.sel ? 59 : 29)}" text-anchor="middle" font-size="14" font-weight="600" fill="#fff">Ви тут</text></g>`}</svg>
      <div class="open" style="top:${pos[s.sel] + 76}px;--c:${R.C[s.sel]}">${w.bare ? R.bareNote(w) : `${first}${own.map(c => `<div class="st" data-tip="c:${c.hash}"><small>${R.ago(c.day)}</small><b>${c.msg}</b><ul>${c.files.map(f => `<li>${f}</li>`).join('')}</ul></div>`).join('')}
        <div class="st nowbox"><div class="nh"><b>Зараз на диску</b><span>${w.path}</span>${s.here === s.sel ? '' : R.go(s)}</div>${R.list(w)}<p>Є ${A.files(n.yes.length)}${n.no.length ? `, немає ${n.no.length}` : ''}${w.dirty.length ? `. <em class="dot"></em> без коміту ${w.dirty.length}` : ''}</p></div>`}</div>`;
  }
  return { id: 'v19', cls: 'r2', from: 6, name: 'Одна розгорнута, решта поруч', idea: 'Доріжки вузькі, а вибрана розкривається в історію по кроках: звідки відійшла, що зробили, що лежить на диску зараз.',
    read: ['Тонкі рядки: інші папки, клацніть, щоб розгорнути.', 'Кроки зліва направо: від розгалуження до зараз.', 'Остання рамка: файли, які справді є в папці.'],
    pros: ['Найдетальніша розповідь про одну папку', 'Решта не зникає з очей', 'Витримає 10–15 папок'], cons: ['Файли двох папок одночасно не порівняти'],
    render, css: `
.v19{font-family:Onest,sans-serif;color:#15312a}.v19>svg{position:absolute;inset:0}
.v19 .open{position:absolute;left:24px;right:24px;display:flex;gap:26px;height:308px}
.v19 .st{position:relative;flex:1 1 0;min-width:0;background:#f1f6f3;border-top:5px solid var(--c);padding:12px 13px}.v19 .st+.st::before{content:"";position:absolute;left:-26px;top:34px;width:26px;height:4px;background:var(--c)}
.v19 .st small{font-size:14px;color:#466359}.v19 .st b{display:block;font-size:16.5px;font-weight:600;line-height:1.25;margin:3px 0 8px}.v19 .st li{font-size:15px;padding:2px 0}.v19 .st p{font-size:14.5px;margin-top:4px}
.v19 .base{border-top-color:${R2.C.main};background:#e6eefb}
.v19 .nowbox{flex:0 0 480px;background:#fff;outline:3px solid var(--c);border-top-width:8px}.v19 .nh b{margin:0;font-size:18px}.v19 .nh span{font-size:14px;color:#466359}.v19 .nh .d-go{position:absolute;right:12px;top:10px}
.v19 .fl{display:grid;grid-template-columns:1fr 1fr;gap:0 18px;grid-template-rows:repeat(7,27px);grid-auto-flow:column;margin-top:10px}.v19 .fl .f{padding:0;font-size:15px}.v19 .barenote{max-width:560px;margin-top:-30px;margin-left:250px}.v19 .barenote b+p{margin-top:2px}` };
})());

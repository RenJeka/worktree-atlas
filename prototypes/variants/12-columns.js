Variants.push((() => {
  const A = Atlas, R = R2, order = ['main', 'hotfix', 'cart', 'menu', 'logo'];
  const X = d => 40 + R.T(d) * 580, top = i => 92 + i * 106, all = [...order, 'docs', 'loyalty'];
  const Y = id => { const i = all.indexOf(id); return i < 5 ? top(i) + 48 : 652 + (i - 5) * 52; };
  function render(s) {
    const w = A.get(s.sel), n = w.bare ? null : R.count(w);
    return `<svg width="1280" height="760" font-family="IBM Plex Sans,sans-serif"><rect width="650" height="760" fill="#123840"/><rect x="650" width="290" height="760" fill="#d6e1e4"/>
      <text x="36" y="38" font-size="21" font-weight="600" fill="#fff">Що було</text><text x="672" y="38" font-size="21" font-weight="600" fill="#0c262b">Що на диску зараз</text>
      ${R.ticks.map(([d, t], i) => `<path d="M${X(d)} 78V740" stroke="#24505a"/>${i === 4 ? '' : `<text x="${X(d)}" y="68" text-anchor="${i ? 'middle' : 'start'}" font-size="13.5" fill="#a9c6cb">${t}</text>`}`).join('')}
      ${R.graph({ X, Y, col: R.D, s, ids: ['docs', 'loyalty', 'logo', 'menu', 'cart', 'hotfix', 'main'], ring: '#123840', r: 9, lw: 6, tail: 664 })}
      ${order.slice(1).concat('docs', 'loyalty').map(id => { const v = A.get(id), x = X(v.tip.day); const left = x > 380; return `<text x="${!left ? x + 18 : v.bare ? X(A.mainCommits[v.base].day) - 12 : x + 8}" y="${Y(id) + (!left ? -12 : v.bare ? 5 : 28)}" text-anchor="${left ? 'end' : 'start'}" font-size="13.5" fill="${s.sel === id ? '#fff' : '#b9d2d6'}">${v.tip.msg}</text>`; }).join('')}
      </svg>
      ${order.map((id, i) => { const v = A.get(id), sel = s.sel === id; return `<div class="card ${sel ? 'on' : ''}" ${R.wtAttr(v, s)} style="top:${top(i)}px;--c:${R.C[id]}"><svg width="42" height="34">${R.icon(1, 1, 40, 31, R.C[id])}</svg><div><b>${v.folder}</b><span>${v.branch}</span><span>${R.missText(v)}</span>${v.dirty.length ? `<span><em class="dot"></em> ${v.dirty.length} без коміту</span>` : ''}</div>${s.here === id ? '<span class="you" data-you>Ви тут</span>' : ''}</div>`; }).join('')}
      ${A.bare.map((v, i) => `<div class="ghost ${s.sel === v.id ? 'on' : ''}" ${R.wtAttr(v, s)} style="top:${632 + i * 52}px"><b>${v.branch}</b> папки немає</div>`).join('')}
      <section class="inside" style="--c:${R.C[s.sel]}">${w.bare ? R.bareNote(w) : `<h2>Усередині ${w.folder}</h2><p>${A.wrapPath(w.path)}</p><p>Є ${A.files(n.yes.length)}, ${R.missText(w)}</p>${R.go(s)}${R.list(w)}`}${R.legend}</section>`;
  }
  return { id: 'v12', cls: 'r2', from: 3, name: 'Три колонки: було, є, усередині', idea: 'Читається зліва направо: історія, потім папки на диску, потім вміст вибраної папки. Кожна доріжка впирається у свою папку.',
    read: ['Темна колонка: коміти за часом.', 'Середня: папки, кожна навпроти своєї доріжки.', 'Права: файли вибраної папки, є і немає.'],
    pros: ['Дроти не перетинаються, на відміну від варіанта 3', 'Зрозумілий порядок: минуле, зараз, деталі', 'Легко додати кнопки дій праворуч'], cons: ['Файли видно лише для однієї папки за раз'],
    render, css: `
.v12{font-family:"IBM Plex Sans",sans-serif;background:#fff}.v12>svg{position:absolute;inset:0}
.v12 .card{position:absolute;left:664px;width:276px;height:96px;background:#eef4f5;border-left:7px solid var(--c);display:flex;gap:11px;padding:7px 10px}.v12 .card.on{background:#fff}
.v12 .card b{display:block;font-size:18px;font-weight:600;line-height:1.25}.v12 .card div span{display:block;font-size:14px;color:#3f5960;line-height:1.35}.v12 .card .you{position:absolute;right:10px;top:-10px}
.v12 .ghost{position:absolute;left:664px;width:262px;height:42px;border:2px dashed #7b949b;padding:9px 11px;font-size:14px;color:#3f5960}.v12 .ghost b{color:#0c262b;font-weight:600}.v12 .ghost.on{background:#fff}
.v12 .inside{position:absolute;left:940px;right:0;top:0;bottom:0;padding:24px 28px;border-top:8px solid var(--c);color:#0c262b}.v12 h2{font-size:21px;font-weight:600;line-height:1.2;margin-bottom:6px}.v12 .inside>p{font-size:15px;color:#3f5960}
.v12 .inside>.d-go,.v12 .inside>.d-here{margin:12px 0 0;color:#fff}.v12 .inside>.d-here{color:#0c262b;padding:8px 0}
.v12 .fl{margin-top:14px}.v12 .f{height:29px;border-bottom:1px solid #dfe8ea;font-size:15.5px}.v12 .f .dot{margin-left:auto}.v12 .legend{position:absolute;left:28px;right:16px;bottom:18px;gap:4px 14px;font-size:13.5px}` };
})());

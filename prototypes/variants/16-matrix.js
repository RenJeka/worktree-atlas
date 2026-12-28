Variants.push((() => {
  const A = Atlas, R = R2, ids = ['main', 'hotfix', 'cart', 'menu', 'logo'], all = [...ids, 'docs', 'loyalty'];
  const X = d => 250 + R.T(d) * 440, top = i => i < 5 ? 150 + i * 78 : 540 + (i - 5) * 36, h = i => i < 5 ? 78 : 36, Y = id => { const i = all.indexOf(id); return top(i) + h(i) / 2; };
  const FX = i => 740 + i * 36.4, NOW = X(0);
  function render(s) {
    const files = R.filesOf(A.get('main')), w = A.get(s.sel), n = w.bare ? null : R.count(w);
    return `<svg width="1280" height="620" font-family="Commissioner,sans-serif"><rect width="1280" height="620" fill="#eceefb"/>
      ${all.map((id, i) => `<g ${R.wtAttr(A.get(id), s)}><rect y="${top(i)}" width="1280" height="${h(i)}" fill="${s.sel === id ? '#fff' : i % 2 ? '#e3e6f8' : '#eceefb'}"/>${s.sel === id ? `<rect y="${top(i)}" width="9" height="${h(i)}" fill="${R.C[id]}"/>` : ''}
        ${i < 5 ? `${R.icon(22, Y(id) - 14, 34, 27, R.C[id])}<text x="68" y="${Y(id) - 2}" font-size="17.5" font-weight="700" fill="#1d1e45">${A.get(id).folder}</text><text x="68" y="${Y(id) + 18}" font-size="14" fill="#55577c">${A.get(id).branch}</text>` : `<text x="22" y="${Y(id) + 5}" font-size="14.5" fill="#55577c">${A.get(id).branch}</text><text x="748" y="${Y(id) + 5}" font-size="14.5" fill="#55577c">папки немає, тож і файлів на диску немає</text>`}</g>`).join('')}
      <text x="22" y="40" font-size="22" font-weight="700" fill="#1d1e45">Папка, її історія, її файли</text>
      ${[[-42, '6 тижнів'], [-14, '2 тижні'], [-7, 'тиждень'], [-1, 'вчора']].map(([d, t]) => `<path d="M${X(d)} 140V612" stroke="#c9cdec" pointer-events="none"/><text x="${X(d)}" y="130" text-anchor="middle" font-size="13.5" fill="#55577c">${t}</text>`).join('')}
      <path d="M${NOW + 14} 106V612" stroke="#1d1e45" stroke-width="3"/><text x="${NOW + 8}" y="104" text-anchor="end" font-size="14.5" font-weight="700" fill="#1d1e45">зараз</text>
      ${files.map((f, i) => `<text transform="translate(${FX(i) + 3} 138) rotate(-58)" font-size="14" font-weight="500" fill="#1d1e45">${f.name}</text>`).join('')}
      ${R.graph({ X, Y, col: R.C, s, ids: ['docs', 'loyalty', 'logo', 'menu', 'cart', 'hotfix', 'main'], lw: 6, tail: NOW + 12 })}
      ${ids.map(id => R.filesOf(A.get(id)).map((f, i) => R.cell(FX(i), Y(id), f, A.get(id), R.C[id], '#1d1e45', 24)).join('')).join('')}
      ${ids.filter(id => id === s.here).map(id => `<g data-you><rect x="22" y="${top(all.indexOf(id)) - 11}" width="68" height="24" rx="4" fill="#1d1e45"/><text x="56" y="${top(all.indexOf(id)) + 6}" text-anchor="middle" font-size="14" font-weight="600" fill="#fff">Ви тут</text></g>`).join('')}</svg>
      <div class="panel" style="--c:${R.C[s.sel]}">${w.bare ? R.bareNote(w) : `<div><h2>${w.folder}</h2><p>${w.path}</p>${R.go(s)}</div><div><b>Немає в цій папці</b><p>${n.no.length ? n.no.map(f => f.name).join(', ') : 'Усі файли main на місці'}</p></div><div><b>Без коміту</b><p>${w.dirty.join(', ') || 'Нічого'}</p></div>`}${R.legend}</div>`;
  }
  return { id: 'v16', cls: 'r2', from: 6, name: 'Доріжка переходить у файли', idea: 'Один рядок — одна папка: ліворуч назва, посередині історія, праворуч клітинка на кожен файл. Дірки в рядку видно одразу.',
    read: ['До лінії «зараз»: коміти.', 'Після неї: файли, по стовпчику на файл.', 'Наведіть на клітинку, і той самий файл підсвітиться в інших папках.'],
    pros: ['Усі папки, історія і файли на одному екрані', 'Файл легко порівняти між папками згори вниз'], cons: ['У великому проєкті тисячі файлів: показувати доведеться лише змінені'],
    render, css: `
.v16{font-family:Commissioner,sans-serif;background:#fff}
.v16 .panel{position:absolute;left:0;right:0;bottom:0;height:142px;border-top:5px solid var(--c);background:#fff;padding:12px 22px;display:grid;grid-template-columns:320px 330px 1fr;gap:0 26px}
.v16 h2{font-size:21px;font-weight:700;line-height:1.2}.v16 .panel p{font-size:15px;color:#33355e}.v16 .panel .d-go{margin-top:8px}.v16 .panel .d-here{margin-top:8px;color:#1d1e45}.v16 .legend{grid-column:2/4;align-self:end}.v16 .barenote{grid-column:1/4;display:flex;gap:16px;align-items:center}` };
})());

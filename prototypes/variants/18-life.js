Variants.push((() => {
  const A = Atlas, R = R2, ids = ['main', 'hotfix', 'cart', 'menu', 'logo'], NOW = 836;
  const X = d => 34 + R.T(d) * 802, top = i => 78 + i * 100, bareY = { docs: 596, loyalty: 622 }, Y = id => bareY[id] ?? top(ids.indexOf(id)) + 26;
  const tint = { main: '#cfe0fb', cart: '#fbd3d8', hotfix: '#f6dfb4', menu: '#c6e8d9', logo: '#e2d2f4' };
  function render(s) {
    const w = A.get(s.sel);
    const bars = ids.map((id, i) => { const v = A.get(id), y = top(i), x = Math.min(X(v.created), NOW - 12) - 12, sel = s.sel === id, own = id === 'main' ? A.mainCommits : v.commits;
      const chips = own.map((c, j) => c.files.slice(0, 3).map((f, k) => `<text x="${X(c.day) + 8}" y="${y + 51 + (k + (id === 'cart' && j === 1 ? 2 : 0)) * 15}" text-anchor="${id === 'cart' && j === 2 ? 'end' : 'start'}" font-size="13" fill="#182338">${f}</text>`).join(''));
      return `<g ${R.wtAttr(v, s)}><path d="M${x} ${y}q0-7 7-7h60l9 7H1246q8 0 8 8v76q0 8-8 8H${x + 8}q-8 0-8-8z" fill="${tint[id]}" stroke="${sel ? R.C[id] : 'none'}" stroke-width="4"/>
        <text x="${NOW + 20}" y="${y + 27}" font-size="19" font-weight="700" fill="#182338">${v.folder}</text><text x="${NOW + 20}" y="${y + 47}" font-size="14.5" fill="#33405c">${v.branch}</text><text x="${NOW + 20}" y="${y + 68}" font-size="14.5" fill="#33405c">${R.missText(v)}</text>
        ${v.dirty.length ? v.dirty.map((f, k) => `<g data-tip="f:${id}:${f}"><rect x="1082" y="${y + 6 + k * 20}" width="158" height="18" fill="#fff"/><circle cx="1094" cy="${y + 15 + k * 20}" r="5" fill="#ff8a1f"/><text x="1106" y="${y + 20 + k * 20}" font-size="14" fill="#182338">${f}</text></g>`).join('') : `<text x="1082" y="${y + 27}" font-size="14.5" fill="#33405c">усе в комітах</text>${id === 'hotfix' ? `<text x="1082" y="${y + 47}" font-size="14.5" fill="#33405c">змінено pay.js</text>` : ''}`}
        ${id === 'hotfix' ? '' : chips.join('')}</g>
        ${s.here === id ? `<g data-you><rect x="${NOW + 158}" y="${y - 9}" width="68" height="25" rx="4" fill="#182338"/><text x="${NOW + 192}" y="${y + 8}" text-anchor="middle" font-size="14.5" font-weight="600" fill="#fff">Ви тут</text></g>` : ''}`; }).join('');
    return `<svg width="1280" height="760" font-family="Sofia Sans Semi Condensed,sans-serif"><rect width="1280" height="760" fill="#f7f9fc"/>
      ${R.ticks.map(([d, t], i) => `<path d="M${X(d)} 58V636" stroke="#d9e0ec"/><text x="${X(d)}" y="50" text-anchor="${i ? 'middle' : 'start'}" font-size="14.5" fill="#4c5a78">${t}</text>`).join('')}
      <text x="34" y="28" font-size="22" font-weight="700" fill="#182338">Скільки живе кожна папка</text><text x="${NOW + 20}" y="50" font-size="15.5" font-weight="700" fill="#182338">зараз на диску</text><text x="1082" y="50" font-size="15.5" font-weight="700" fill="#182338">без коміту</text>
      ${bars}<path d="M${NOW} 34V636" stroke="#182338" stroke-width="3" pointer-events="none"/>
      ${R.graph({ X, Y, col: R.C, s, ids: ['docs', 'loyalty', 'logo', 'menu', 'cart', 'hotfix', 'main'], r: 8 })}
      ${A.bare.map(v => `<g ${R.wtAttr(v, s)}><rect x="${NOW + 10}" y="${Y(v.id) - 13}" width="400" height="25" fill="${s.sel === v.id ? '#dfe5ef' : '#f7f9fc'}"/><text x="${NOW + 20}" y="${Y(v.id) + 5}" font-size="15" fill="#4c5a78">${v.branch}: гілка без папки</text></g>`).join('')}</svg>
      <div class="panel" style="--c:${R.C[s.sel]}">${w.bare ? R.bareNote(w) : `<div><h2>${w.folder}</h2><p>створено ${w.id === 'main' ? '6 тижнів тому' : R.ago(w.created)}</p>${R.go(s)}</div><ul class="fl">${R.filesOf(w).map(f => R.item(f, w)).join('')}</ul>`}</div>`;
  }
  return { id: 'v18', cls: 'r2', from: 6, name: 'Життя папок', idea: 'Кожна папка — довга тека, що починається в день створення і тягнеться до сьогодні. Файли підписані там, де вони з’явилися.',
    read: ['Початок смуги: коли папку створили.', 'Кружечок і назви під ним: коміт і файли, які він змінив.', 'Праворуч від «зараз»: стан папки цієї миті.'],
    pros: ['Видно вік кожної папки', 'Файли прив’язані до часу, а не окремим списком'], cons: ['Свіжі папки вузькі, підписам тісно', 'Коміти з десятками файлів треба скорочувати'],
    render, css: `
.v18{font-family:"Sofia Sans Semi Condensed",sans-serif}.v18>svg{position:absolute;inset:0}
.v18 .panel{position:absolute;left:0;right:0;bottom:0;height:120px;background:#fff;border-top:5px solid var(--c);padding:12px 34px;display:grid;grid-template-columns:225px 1fr;gap:20px}
.v18 h2{font-size:23px;font-weight:700;line-height:1.1}.v18 .panel p{font-size:15.5px}.v18 .panel .d-go,.v18 .panel .d-here{margin-top:7px}.v18 .panel .d-go{padding:6px 14px!important;font-size:16px}
.v18 .fl{display:grid;grid-template-columns:repeat(7,1fr);gap:8px 14px;align-content:center}.v18 .f{font-size:16px;height:30px}.v18 .barenote{grid-column:1/3;display:flex;gap:18px;align-items:center;font-size:16px}` };
})());

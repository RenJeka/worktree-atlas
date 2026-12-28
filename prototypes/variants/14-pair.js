Variants.push((() => {
  const A = Atlas, R = R2, ids = ['main', 'hotfix', 'cart', 'menu', 'logo'];
  const X = d => 226 + R.T(d) * 1000, Y = id => 56 + ids.indexOf(id) * 38;
  function render(s) {
    const l = A.get(s.here), sel = A.get(s.sel), r = sel.bare ? null : sel === l ? A.get(l.id === 'main' ? 'cart' : 'main') : sel;
    const F = w => Object.fromEntries(R.filesOf(w).map(f => [f.name, f]));
    const a = F(l), b = r && F(r);
    const side = (f, w) => `<div class="cellf">${R.item(f, w, 'div')}<small>${f.st === 'missing' ? 'немає' : f.dirty ? 'без коміту' : R.WORD[f.st]}</small></div>`;
    const rel = (p, q) => p.ver === q.ver ? ['однакові', 'eq'] : !q.ver ? ['тільки тут', 'l'] : !p.ver ? ['тільки там', 'r'] : ['різні', 'ne'];
    const all = r ? Object.keys(a).map(n => ({ n, k: rel(a[n], b[n]) })).filter(x => a[x.n].ver || b[x.n].ver) : [];
    const cnt = k => all.filter(x => x.k[1] === k).length;
    const split = r && A.mainCommits[Math.min(l.base, r.base)];
    return `<svg width="1280" height="256" font-family="Golos Text,sans-serif"><rect width="1280" height="256" fill="#f1f4fa"/>
      ${split ? `<rect x="${X(split.day)}" y="30" width="${X(0) - X(split.day) + 20}" height="206" fill="#fff"/><text x="${X(split.day) + 8}" y="248" font-size="13.5" fill="#44506a">звідси папки живуть окремо</text><path d="M${X(split.day)} 30V252" stroke="#182338" stroke-width="2" stroke-dasharray="5 5"/>` : ''}
      ${R.ticks.map(([d, t], i) => i === 4 ? '' : `<text x="${X(d)}" y="22" text-anchor="${i ? 'middle' : 'start'}" font-size="13.5" fill="#5b6781">${t}</text>`).join('')}<text x="${X(0)}" y="22" text-anchor="middle" font-size="14" font-weight="600" fill="#182338">зараз</text>
      ${ids.map(id => { const w = A.get(id), on = w === l || w === r; return `<g ${R.wtAttr(w, s)}><rect x="14" y="${Y(id) - 16}" width="196" height="32" rx="4" fill="${on ? R.C[id] : '#dde4ef'}"/><text x="26" y="${Y(id) + 5}" font-size="15" font-weight="600" fill="${on ? '#fff' : '#182338'}">${w.folder}</text></g>`; }).join('')}
      ${ids.map(id => { const on = id === l.id || r && id === r.id; return `<g opacity="${on || id === 'main' ? 1 : .32}">${R.graph({ X, Y, col: R.C, s: { sel: on ? id : '' }, ids: [id], tail: X(0) })}</g>`; }).join('')}</svg>
      <div class="pair" style="--l:${R.C[l.id]};--r:${r ? R.C[r.id] : '#6d7889'}">
        <header class="hl"><span class="you" data-you>Ви тут</span><b>${l.folder}</b><p>${l.path}</p></header>
        <div class="mid"><b>${r ? `${cnt('ne') + cnt('l') + cnt('r')} з ${all.length}` : ''}</b><p>${r ? 'файлів відрізняються' : ''}</p></div>
        <header class="hr">${r ? `<b>${r.folder}</b><p>${r.path}</p><button type="button" class="d-go" data-go="${r.id}" style="--c:var(--r)">Перейти сюди</button>` : `<b>${sel.branch}</b><p>папки немає</p>`}</header>
        ${r ? all.map(({ n, k }) => `<div class="ln k-${k[1]}"><div style="--c:var(--l)">${side(a[n], l)}</div><div class="rel">${k[0]}</div><div style="--c:var(--r)">${side(b[n], r)}</div></div>`).join('') : `<div class="none">${R.bareNote(sel)}</div>`}
      </div>
      <p class="nf">Гілки без папки: ${A.bare.map(w => `<button type="button" ${R.wtAttr(w, s)}>${w.branch}</button>`).join(', ')}</p>`;
  }
  return { id: 'v14', cls: 'r2', from: 3, name: 'Ви тут і сусідня папка', idea: 'Дві папки поруч, файл навпроти файлу. Угорі видно, коли вони розійшлися, нижче, що є тут і чого немає там.',
    read: ['Ліворуч завжди папка, де ви зараз.', 'Праворуч та, на яку клацнули вгорі.', 'Посередині написано, чи файл однаковий.'],
    pros: ['Найпряміша відповідь на «що є, чого немає»', 'Перед переходом видно, що зміниться'], cons: ['Решта папок лише в шкалі часу', 'Потрібен клік, щоб порівняти іншу'],
    render, css: `
.v14{font-family:"Golos Text",sans-serif;background:#fff}
.v14 .pair{position:absolute;left:14px;right:14px;top:266px}
.v14 header{position:absolute;top:0;width:520px;height:70px;padding:10px 16px;color:#fff;background:var(--l)}.v14 .hr{right:0;background:var(--r)}.v14 header b{font-size:20px;font-weight:600;line-height:1.2}.v14 header p{font-size:14.5px}.v14 .hl .you,.v14 .hr .d-go{position:absolute;right:14px;top:19px;font-size:15px}
.v14 .hr .d-go{background:#fff!important;color:#182338}.v14 .hl .you{padding:5px 14px}
.v14 .mid{position:absolute;left:520px;right:520px;top:8px;text-align:center}.v14 .mid b{font-size:22px;font-weight:700}.v14 .mid p{font-size:14px}
.v14 .ln{display:grid;grid-template-columns:520px 1fr 520px;height:27.4px;align-items:stretch;border-bottom:1px solid #e0e6ef}.v14 .ln:first-of-type{margin-top:0}.v14 .pair>.ln:nth-of-type(2){margin-top:74px}
.v14 .cellf{display:grid;grid-template-columns:1fr 170px;align-items:center;height:100%;padding:0 16px}.v14 .cellf small{font-size:14px;color:#44506a}
.v14 .rel{display:flex;align-items:center;justify-content:center;font-size:14.5px;font-weight:600}.v14 .k-eq .rel{color:#5b6781;font-weight:400}.v14 .k-ne .rel{background:#fff0c2}.v14 .k-l .rel{background:color-mix(in srgb,var(--l) 18%,#fff)}.v14 .k-r .rel{background:color-mix(in srgb,var(--r) 18%,#fff)}
.v14 .none{position:absolute;right:0;top:90px;width:500px}.v14 .nf{position:absolute;left:30px;bottom:10px;font-size:14px;color:#44506a}.v14 .nf button{text-decoration:underline;color:#182338}` };
})());

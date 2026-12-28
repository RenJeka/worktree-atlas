Variants.push((() => {
  const A = Atlas, R = R2, ids = ['main', 'hotfix', 'cart', 'menu', 'logo'];
  // x — час, y — номер колії (ближча до глядача більша), z — висота
  const P = (x, y, z = 0) => [346 + x * 54 - y * 74, 92 + x * 11 + y * 84 - z * 37].map(n => +n.toFixed(1));
  const TX = d => R.T(d) * 11, poly = (p, f, o = '') => `<polygon points="${p.map(a => a.join()).join(' ')}" fill="${f}" ${o}/>`;
  const shade = (c, k) => `color-mix(in srgb,${c} ${k}%,#10243a)`;
  function render(s) {
    let out = '';
    ids.forEach((id, i) => {
      const w = A.get(id), c = R.C[id], sel = s.sel === id, y = i, b = .52, x0 = id === 'main' ? -.3 : TX(A.mainCommits[w.base].day), L = 11.35, E = 13.85;
      const strip = (a, z, f, o) => poly([P(a[0], y, z), P(a[1], y, z), P(a[1], y + b, z), P(a[0], y + b, z)], f, o);
      let g = `${poly([P(-.3, y + b), P(L, y + b), P(L, y + b, -.14), P(-.3, y + b, -.14)], '#9db3c9')}${strip([-.3, L], 0, sel ? '#fff' : '#dfe9f2')}`;
      if (id !== 'main') { const q = P(TX(A.mainCommits[w.base].day), y + b / 2), m = P(TX(A.mainCommits[w.base].day), b / 2); g = `<path d="M${m}L${q}" stroke="${c}" stroke-width="3" stroke-dasharray="3 7" stroke-linecap="round" opacity=".7"/>` + g; }
      const a = P(x0, y + b / 2), z = P(TX(w.tip.day), y + b / 2), e = P(L, y + b / 2);
      g += `<path d="M${a}L${z}" stroke="${c}" stroke-width="${sel ? 13 : 9}" stroke-linecap="round"/><path d="M${z}L${e}" stroke="${c}" stroke-width="3" stroke-dasharray="1 8" stroke-linecap="round"/>`;
      (id === 'main' ? A.mainCommits : w.commits).forEach(k => { const [px, py] = P(TX(k.day), y + b / 2); g += `<g data-tip="c:${k.hash}"><ellipse cx="${px}" cy="${py}" rx="18" ry="15" opacity="0"/><ellipse cx="${px}" cy="${py + 3}" rx="11" ry="8" fill="${shade(c, 70)}"/><ellipse cx="${px}" cy="${py}" rx="11" ry="8" fill="#fff" stroke="${c}" stroke-width="4"/></g>`; });
      // ящик-папка: задня стінка, аркуші-файли, передня стінка
      const y1 = y - .06, y2 = y + b + .06, h = .62;
      g += poly([P(L, y1, h + .35), P(E, y1, h + .35), P(E, y1), P(L, y1)], shade(c, 78));
      R.filesOf(w).forEach((f, k) => { const x = L + .16 + k * .165, no = f.st === 'missing', hh = no ? .95 : f.st === 'same' || f.st === 'old' ? 1.05 : 1.4;
        g += `<g data-tip="f:${id}:${f.name}">${poly([P(x, y + .1, hh), P(x + .12, y + .1, hh), P(x + .12, y + .1), P(x, y + .1)], no ? 'none' : f.dirty ? '#ff8a1f' : f.st === 'same' || f.st === 'old' ? '#f3f7fb' : c, no ? 'stroke="#fff" stroke-dasharray="2 3" stroke-opacity=".8"' : 'stroke="#10243a" stroke-width=".8"')}</g>`; });
      g += poly([P(L, y2, h), P(E, y2, h), P(E, y2), P(L, y2)], c, sel ? 'stroke="#10243a" stroke-width="3"' : '') + poly([P(E, y1, h + .35), P(E, y2, h), P(E, y2), P(E, y1)], shade(c, 62));
      const [tx, ty] = P(L, y2, h);
      g += `<text transform="matrix(1 .204 0 1 ${tx + 8} ${ty + 17})" font-size="15" font-weight="700" fill="#fff">${w.folder}</text>`;
      const [lx, ly] = P(E, y2, 0); g += `<text x="${lx + 58}" y="${ly - 32}" font-size="14.5" fill="#24405c">${w.branch}</text><text x="${lx + 58}" y="${ly - 13}" font-size="14.5" fill="#24405c">${R.missText(w)}</text>`;
      out += `<g ${R.wtAttr(w, s)}>${g}</g>`;
      if (s.here === id) out += `<g data-you><rect x="${lx + 58}" y="${ly - 76}" width="70" height="25" rx="12" fill="#10243a"/><text x="${lx + 93}" y="${ly - 59}" text-anchor="middle" font-size="14.5" font-weight="700" fill="#fff">Ви тут</text></g>`;
    });
    const w = A.get(s.sel);
    return `<svg width="1280" height="760" font-family="Sofia Sans Semi Condensed,sans-serif"><rect width="1280" height="760" fill="#bdd3e6"/>
      <text x="30" y="42" font-size="25" font-weight="800" fill="#10243a">П’ять колій до «зараз»</text>
      ${R.ticks.map(([d, t], i) => i === 4 ? '' : `<path d="M${P(TX(d), 0)}L${P(TX(d), 4.7)}" stroke="#94b2ca" stroke-width="1.5"/><text x="${P(TX(d), 0)[0] + 4}" y="${P(TX(d), 0)[1] - 13}" text-anchor="middle" font-size="14" fill="#24405c">${t}</text>`).join('')}
      ${out}</svg>
      <div class="bare"><b>Без колії, бо без папки</b>${A.bare.map(v => `<button type="button" ${R.wtAttr(v, s)}>${v.branch}</button>`).join('')}</div>
      <div class="panel" style="--c:${R.C[s.sel]}">${w.bare ? R.bareNote(w) : `<div><h2>${w.folder}</h2><p>${w.path}</p>${R.go(s)}</div><ul class="fl">${R.filesOf(w).map(f => R.item(f, w)).join('')}</ul>`}</div>`;
  }
  return { id: 'v20', cls: 'r2', from: 6, name: 'Паралельні колії', idea: 'Доріжки в об’ємі: кожна колія приїжджає до свого ящика-папки, а файли стоять у ньому аркушами. Де немає файлу, там прогалина.',
    read: ['Колія зліва направо: час.', 'Ящик у кінці: папка на диску.', 'Високий аркуш: змінений файл, помаранчевий: без коміту, контур: файлу немає.'],
    pros: ['Папки найбільше схожі на справжні окремі речі', 'Прогалини у файлах видно без читання'], cons: ['Дорожчий у розробці', 'Назви файлів лише при наведенні або внизу'],
    render, css: `
.v20{font-family:"Sofia Sans Semi Condensed",sans-serif}.v20>svg{position:absolute;inset:0}
.v20 .panel{position:absolute;left:0;right:0;bottom:0;height:116px;background:#fff;border-top:6px solid var(--c);padding:10px 30px;display:grid;grid-template-columns:240px 1fr;gap:18px}.v20 h2{font-size:23px;font-weight:800;line-height:1.1}.v20 .panel p{font-size:15px}.v20 .panel .d-go,.v20 .panel .d-here{margin-top:6px}.v20 .panel .d-go{padding:6px 14px!important;font-size:16px}
.v20 .fl{display:grid;grid-template-columns:repeat(7,1fr);gap:8px 14px;align-content:center}.v20 .f{font-size:16px;height:30px}.v20 .barenote{grid-column:1/3;display:flex;gap:18px;align-items:center;font-size:16px}
.v20 .bare{position:absolute;right:26px;top:560px;font-size:15px;width:200px}.v20 .bare button{display:block;text-decoration:underline;margin-top:3px}` };
})());

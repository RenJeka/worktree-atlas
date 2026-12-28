Variants.push((() => {
  const A = Atlas;
  const C = { main: '#ffd166', cart: '#ff7b6b', hotfix: '#ffb03b', menu: '#6ee0b0', logo: '#c6a2ff', docs: '#b9a6cf', loyalty: '#b9a6cf' };
  const CX = 470, CY = 384, R = [128, 196, 252, 304, 352];
  const ang = { hotfix: -48, cart: 24, docs: 158, loyalty: 212, menu: 104, logo: -53 };
  const pos = w => { if (w.id === 'main') return [CX, CY]; const a = ang[w.id] * Math.PI / 180; return [CX + Math.cos(a) * R[w.behind], CY + Math.sin(a) * R[w.behind]]; };

  function render(s) {
    const sw = A.get(s.sel), [sx, sy] = pos(sw);
    let out = '';
    for (const w of A.all) {
      const [x, y] = pos(w), sel = s.sel === w.id, r = w.id === 'main' ? 62 : w.bare ? 13 : 20 + w.ahead * 4;
      const moons = w.dirty.map((f, i) => { const a = (-150 + i * 46) * Math.PI / 180; return `<g><title>${f}: без коміту</title><circle cx="${x + Math.cos(a) * (r + 15)}" cy="${y + Math.sin(a) * (r + 15)}" r="6" fill="#fff"/></g>`; }).join('');
      const lx = x + r + (w.dirty.length ? 28 : 16);
      out += `<g ${A.pick(w, s)}>${sel ? `<circle cx="${x}" cy="${y}" r="${r + 7}" fill="none" stroke="#fff" stroke-width="3"/>` : ''}
        <circle cx="${x}" cy="${y}" r="${r}" fill="${w.bare ? '#3a2152' : C[w.id]}" ${w.bare ? `stroke="${C[w.id]}" stroke-width="2.5" stroke-dasharray="5 5"` : ''}/>${moons}
        ${w.id === 'main' ? `<text x="${x}" y="${y - 2}" text-anchor="middle" font-size="20" font-weight="700" fill="#3a2152">kavarnia</text><text x="${x}" y="${y + 19}" text-anchor="middle" font-size="16" font-weight="600" fill="#3a2152">main</text>`
        : `${w.bare ? '' : `<text x="${x}" y="${y + 6}" text-anchor="middle" font-size="18" font-weight="700" fill="#3a2152">+${w.ahead}</text>`}
        <text x="${lx}" y="${y + (w.bare ? 5 : 0)}" font-size="${w.bare ? 15 : 18}" font-weight="${w.bare ? 500 : 700}" fill="${w.bare ? '#d8c9ea' : '#fff'}">${w.folder || w.branch}</text>${w.bare ? '' : `<text x="${lx}" y="${y + 19}" font-size="15" font-weight="500" fill="#d8c9ea">${w.branch}</text>`}`}</g>`;
      if (s.here === w.id) out += `<g data-you><path d="M${x} ${y - r - 26}l-7-9h14z" fill="#fff"/><rect x="${x - 34}" y="${y - r - 58}" width="68" height="24" rx="12" fill="#fff"/><text x="${x}" y="${y - r - 41}" text-anchor="middle" font-size="15" font-weight="700" fill="#3a2152">Ви тут</text></g>`;
    }
    return `<svg width="1280" height="760" font-family="Jura,sans-serif"><rect width="1280" height="760" fill="#3a2152"/>
      ${[...R].reverse().map((r, i) => `<circle cx="${CX}" cy="${CY}" r="${r}" fill="${['#422659', '#4b2b64', '#553170', '#60377d', '#6c3e8b'][i]}" stroke="#8d66a8" stroke-width="1.2"/>`).join('')}
      ${R.map((r, i) => `<text x="${CX}" y="${CY - r + 18}" text-anchor="middle" font-size="14" font-weight="600" fill="#d8c9ea">${i ? 'відстає на ' + i : 'свіжа'}</text>`).join('')}
      ${sw.id !== 'main' ? `<path d="M${CX} ${CY}L${sx} ${sy}" stroke="#fff" stroke-width="2" stroke-dasharray="3 7"/>` : ''}
      ${out}<text x="36" y="56" font-size="25" font-weight="700" fill="#fff">Система kavarnia</text>
      <g font-size="15" font-weight="500" fill="#d8c9ea"><circle cx="45" cy="688" r="6" fill="#fff"/><text x="62" y="693">супутник: файл без коміту</text><text x="36" y="718">+3 на планеті: нові коміти гілки</text></g>
    </svg><div class="panel">${A.detail(s)}</div>`;
  }
  return { id: 'v05', name: 'Орбіти', idea: 'У центрі main. Що далі від нього планета-папка, то більше комітів main вона ще не отримала.',
    read: ['Орбіта: на скільки комітів папка відстала від main.', 'Розмір і число: скільки нового зроблено.', 'Білі супутники: файли без коміту.'],
    pros: ['З одного погляду видно, що задавнилось', 'Добре тримає 10–15 папок'], cons: ['Не показує історію комітів', 'Метафору треба один раз пояснити'],
    render, css: `
.v05{font-family:Jura,sans-serif}
.v05 .panel{position:absolute;right:36px;top:92px;width:290px;color:#fff;font-size:17px;line-height:1.35;font-weight:500}
.v05 .d-name{font-size:28px;font-weight:700;line-height:1.1}.v05 .d-what{margin-top:8px;color:#e8dcf4}
.v05 dl{margin:26px 0;display:grid;gap:16px}.v05 dt{color:#c9b3df;font-size:15.5px;font-weight:500}.v05 dd{font-weight:600}
.v05 .d-go{background:#ffd166;color:#3a2152;font-weight:700;padding:12px 20px;border-radius:24px}.v05 .d-here{color:#ffd166;font-weight:700}` };
})());

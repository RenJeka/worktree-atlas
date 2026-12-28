Variants.push((() => {
  const A = Atlas;
  const C = { main: '#2f6f9f', cart: '#c9402f', hotfix: '#c98500', menu: '#3d7d3a', logo: '#7d4f96' };
  const TX = i => 462 + Math.sin(i * 1.1) * 9, TY = i => 630 - i * 90;
  const ends = { logo: [170, 470], loyalty: [120, 350], docs: [200, 258], hotfix: [225, 92], menu: [775, 408], cart: [765, 158] };
  const curve = (w) => { const [x1, y1] = ends[w.id], x0 = TX(w.base), y0 = TY(w.base), d = x1 - x0; return [[x0, y0], [x0 + d * .35, y0 - 14], [x0 + d * .6, y1 - 6], [x1, y1]]; };
  const at = (p, t) => [0, 1].map(k => (1 - t) ** 3 * p[0][k] + 3 * (1 - t) ** 2 * t * p[1][k] + 3 * (1 - t) * t * t * p[2][k] + t ** 3 * p[3][k]);
  const leaf = (x, y, r, c, t) => `<g transform="translate(${x} ${y}) rotate(${r})"><title>${t}</title><path d="M0 0C12-20 36-20 50 0C36 16 12 16 0 0z" fill="${c}"/><path d="M2 0H42" stroke="#e6f1ea" stroke-width="1.5"/></g>`;
  const house = (w, x, y, s, side) => { const c = C[w.id], sel = s.sel === w.id, lx = side ? x + 58 : x, ly = side ? y + 34 : y + 110, an = side ? 'start' : 'middle';
    return `<g ${A.pick(w, s)}><rect x="${x - 80}" y="${y}" width="160" height="128" fill="#fff" opacity="0"/><path d="M${x - 38} ${y + 28}h76v52h-76z" fill="${c}"/><path d="M${x - 50} ${y + 32}L${x} ${y - 2}L${x + 50} ${y + 32}z" fill="#3a2c26"/><circle cx="${x}" cy="${y + 51}" r="12" fill="#3a2c26"/><path d="M${x} ${y + 68}v9" stroke="#3a2c26" stroke-width="4"/>
      ${sel ? `<path d="M${x - 45} ${y + 86}h90" stroke="#24352c" stroke-width="5"/>` : ''}
      <text x="${lx}" y="${ly}" text-anchor="${an}" font-size="20" font-weight="700" fill="#24352c">${w.folder}</text><text x="${lx}" y="${ly + 19}" text-anchor="${an}" font-size="16.5" fill="#3f5649">${w.branch}</text></g>
      ${s.here === w.id ? `<g data-you><path d="M${x - 26} ${y - 9}q2-20 22-20q6-11 18-7q7 3 6 10l9 4l-9 3q-3 18-24 18q-10 0-12-3l-19 6z" fill="#24352c"/><circle cx="${x + 12}" cy="${y - 27}" r="2.4" fill="#fff"/><text x="${x < 400 ? x - 34 : x + 36}" y="${y - 14}" text-anchor="${x < 400 ? 'end' : 'start'}" font-size="17" font-weight="700" fill="#24352c">Ви тут</text></g>` : ''}`; };

  function render(s) {
    let limbs = '', leaves = '', nests = '';
    for (const w of [...A.worktrees.slice(1), ...A.bare]) {
      const p = curve(w), dir = p[3][0] > p[0][0] ? 1 : -1, sel = s.sel === w.id;
      const path = `M${p[0]}C${p[1]} ${p[2]} ${p[3]}`;
      limbs += `<path d="${path}" stroke="${sel ? '#241a16' : w.bare ? '#8a7a6e' : '#54423a'}" stroke-width="${w.bare ? 6 : 12}"/>`;
      w.commits.forEach((c, i) => { const [x, y] = at(p, .42 + i * .2); leaves += leaf(x, y, dir > 0 ? -50 : -130, w.bare ? '#9fb8a6' : '#4c9a57', `${c.msg} (${c.hash})`); });
      w.dirty.forEach((f, i) => { const [x, y] = at(p, .93 - i * .055); leaves += `<g><title>${f}: без коміту</title><path d="M${x} ${y}v14" stroke="#54423a" stroke-width="2"/><circle cx="${x}" cy="${y + 20}" r="8" fill="#ef8a17"/></g>`; });
      const [x, y] = p[3];
      if (w.bare) nests += `<g ${A.pick(w, s)}><rect x="${x - 20}" y="${y - 20}" width="170" height="56" opacity="0"/><text x="${x - 2}" y="${y + 24}" font-size="17" ${sel ? 'font-weight="700"' : ''} fill="#3f5649">${w.branch}</text></g>`;
      else nests += `<path d="M${x} ${y}v14" stroke="#3a2c26" stroke-width="3"/>` + house(w, x, y + 14, s);
    }
    const L = [], R = []; for (let i = -0.6; i <= 5.75; i += .3) { const k = 25 - i * 3; L.push(`${TX(i) - k},${TY(i)}`); R.unshift(`${TX(i) + k},${TY(i)}`); }
    return `<svg width="1280" height="760" font-family="Alegreya,serif"><rect width="1280" height="760" fill="#cfe5dc"/>
      <path d="M0 686Q240 664 470 680T920 676H1280V760H0z" fill="#5c4a3d"/>
      <g fill="none" stroke-linecap="round">${limbs}</g>
      <path d="M430 690Q412 704 392 740M452 690Q440 715 420 756M480 690Q492 718 515 756M500 690Q540 704 610 742" stroke="#33271f" stroke-width="14" fill="none" stroke-linecap="round"/>
      <polygon points="${L.concat(R).join(' ')}" fill="#54423a"/>
      ${A.mainCommits.map((c, i) => `<g><title>${c.msg} (${c.hash})</title><circle cx="${TX(i)}" cy="${TY(i)}" r="7" fill="#e3c9a5"/></g>`).join('')}
      ${leaves}${house(A.worktrees[0], TX(5.5), 52, s, true)}${nests}
      <text x="40" y="724" font-size="18" fill="#f1e4d3">Коріння .git: одна історія живить усі гілки</text>
      <g font-size="16.5" fill="#24352c" transform="translate(0 18)"><path d="M640 566c6-12 20-12 28 0c-8 10-22 10-28 0z" fill="#4c9a57"/><text x="680" y="572">листок: коміт на гілці</text><circle cx="654" cy="594" r="8" fill="#ef8a17"/><text x="680" y="600">плід: файл без коміту</text><path d="M643 620l11-9l11 9v14h-22z" fill="#2f6f9f"/><text x="680" y="629">будиночок: папка на диску</text></g>
    </svg><div class="panel">${A.detail(s)}</div>`;
  }
  return { id: 'v04', name: 'Живе дерево', idea: 'Слово worktree буквально: стовбур main, гілки ростуть з нього, а папка — будиночок, повішений на гілку.',
    read: ['Стовбур: гілка main знизу вгору.', 'Листки: коміти гілки.', 'Помаранчеві плоди: файли без коміту.', 'Птах сидить там, де ви зараз.'],
    pros: ['Легко запам’ятати: гілка окремо, папка окремо', 'Приємно дивитися щодня'], cons: ['Точні цифри доводиться читати збоку', 'Багато гілок складно розкласти автоматично'],
    render, css: `
.v04{font-family:Alegreya,serif;color:#24352c}
.v04 .panel{position:absolute;right:0;top:0;bottom:0;width:340px;background:#24443a;color:#eef6f1;padding:48px 34px;font-size:18px;line-height:1.35}
.v04 .d-name{font-size:33px;font-weight:700;line-height:1.05}.v04 .d-what{font-style:italic;font-size:20px;margin-top:6px}
.v04 dl{margin:26px 0;display:grid;gap:16px}.v04 dt{color:#a9cbbd;font-size:17px}
.v04 .d-go{background:#ef8a17;color:#241a16;font-weight:700;padding:12px 20px;border-radius:26px 6px}.v04 .d-here{font-weight:700;color:#ffbe72}` };
})());

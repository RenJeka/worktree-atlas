Variants.push((() => {
  const A = Atlas;
  const C = { main: '#2f55d4', cart: '#d93a5e', hotfix: '#b87300', menu: '#0f8a5f', logo: '#8a45b5', docs: '#8587a8', loyalty: '#8587a8' };
  const order = ['main', 'hotfix', 'cart', 'menu', 'logo', 'docs', 'loyalty'];
  const X = d => 316 + (d + 42) / 42 * 590, TODAY = 906;
  const top = i => i < 5 ? 88 + i * 72 : 448 + (i - 5) * 42, height = i => i < 5 ? 72 : 42;

  function render(s) {
    let bg = '', lines = '', dots = '', heads = '', you = '';
    order.forEach((id, i) => {
      const w = A.get(id), y = top(i), h = height(i), cy = y + h / 2, sel = s.sel === id, c = C[id];
      bg += `<rect ${A.pick(w, s)} x="0" y="${y}" width="1280" height="${h}" fill="${sel ? '#fff' : i % 2 ? '#e6e8f8' : '#eceefb'}"/>${sel ? `<rect x="0" y="${y}" width="10" height="${h}" fill="${c}"/>` : ''}`;
      heads += w.bare ? `<text x="30" y="${cy + 5}" font-size="15" fill="#5a5c80">${w.branch}, без папки</text>`
        : `<text x="30" y="${cy - 3}" font-size="19" font-weight="700" fill="#1d1e45">${w.folder}</text><text x="30" y="${cy + 18}" font-size="15" fill="#5a5c80">${w.branch}</text>`;
      const pts = id === 'main' ? A.mainCommits : w.commits;
      const x0 = id === 'main' ? X(-42) : X(A.mainCommits[w.base].day), xl = X(w.tip.day);
      const start = id === 'main' ? `M${x0} ${cy}` : `M${x0} ${top(0) + 36}V${cy - 12}Q${x0} ${cy} ${Math.min(x0 + 12, xl)} ${cy}`;
      const line = `<path d="${start}H${xl}" stroke="${c}" stroke-width="${w.bare ? 3 : sel ? 9 : 6}" ${w.bare ? 'stroke-dasharray="3 6"' : ''}/>`;
      lines = w.bare ? line + lines : lines + line;
      if (w.idle > 7) { lines += `<path d="M${xl + 14} ${cy}H${TODAY}" stroke="${c}" stroke-width="2" stroke-dasharray="1 8"/>`;
        const mid = (xl + TODAY) / 2; heads += `<rect x="${mid - 52}" y="${cy - 13}" width="104" height="26" fill="${sel ? '#fff' : i % 2 ? '#e6e8f8' : '#eceefb'}"/><text x="${mid}" y="${cy + 5}" text-anchor="middle" font-size="14.5" fill="#5a5c80">${A.days(w.idle)} тиші</text>`; }
      pts.forEach(p => { dots += `<g><title>${p.msg} (${p.hash})</title><circle cx="${X(p.day)}" cy="${cy}" r="${w.bare ? 6 : 9}" fill="#fff" stroke="${c}" stroke-width="${w.bare ? 3 : 5}"/></g>`; });
      let fx = 930; w.dirty.forEach(f => { const fw = f.length * 7.2 + 14; dots += `<rect x="${fx}" y="${cy - 14}" width="${fw}" height="28" rx="3" fill="none" stroke="${c}" stroke-width="2" stroke-dasharray="5 4"/><text x="${fx + fw / 2}" y="${cy + 5}" text-anchor="middle" font-size="14" font-weight="500" fill="#1d1e45">${f}</text>`; fx += fw + 7; });
      if (!w.dirty.length && !w.bare) dots += `<text x="930" y="${cy + 5}" font-size="15" fill="#5a5c80">чисто</text>`;
      if (s.here === id) you = `<g data-you><rect x="216" y="${cy - 14}" width="68" height="27" rx="4" fill="#1d1e45"/><path d="M284 ${cy - 7}l9 7l-9 7z" fill="#1d1e45"/><text x="250" y="${cy + 5}" text-anchor="middle" font-size="14.5" font-weight="600" fill="#fff">Ви тут</text></g>`;
    });
    const ticks = [[-42, '6 тижнів тому'], [-28, '4 тижні'], [-14, '2 тижні'], [-7, 'тиждень']].map(([d, t]) => `<text x="${X(d)}" y="68" text-anchor="${d === -42 ? 'start' : 'middle'}" font-size="14.5" fill="#5a5c80">${t}</text><path d="M${X(d)} 78V532" stroke="#cdd0ec"/>`).join('');
    return `<svg width="1280" height="760" font-family="Commissioner,sans-serif"><rect width="1280" height="760" fill="#eceefb"/>
      <text x="30" y="44" font-size="25" font-weight="700" fill="#1d1e45">kavarnia</text><text x="30" y="68" font-size="14.5" fill="#5a5c80">папка на диску</text>
      <g>${bg}</g><g pointer-events="none">${ticks}<path d="M${TODAY} 52V532" stroke="#1d1e45" stroke-width="3"/><text x="${TODAY - 8}" y="44" text-anchor="end" font-size="15" font-weight="700" fill="#1d1e45">сьогодні</text><text x="930" y="68" font-size="14.5" fill="#5a5c80">ще не в коміті</text>
      <g fill="none">${lines}</g>${heads}${dots}${you}</g></svg><div class="panel" style="--c:${C[s.sel]}">${A.detail(s)}</div>`;
  }
  return { id: 'v06', name: 'Доріжки в часі', idea: 'Кожна папка — доріжка на спільній шкалі часу. Праворуч від лінії «сьогодні» лежить те, що ще не закомічено.',
    read: ['Зліва направо: від давнього до сьогодні.', 'Кружечок: коміт у день, коли його зроблено.', 'Крапки з написом «тиші»: папку закинуто.'],
    pros: ['Найкраще видно паралельну роботу і забуті папки', 'Легко додавати нові папки: це просто рядок'], cons: ['Часті коміти одного дня злипаються', 'Стриманіший, менш образний'],
    render, css: `
.v06{font-family:Commissioner,sans-serif;color:#1d1e45}
.v06 .panel{position:absolute;left:0;right:0;bottom:0;height:206px;background:#fff;border-top:6px solid var(--c);padding:18px 30px}
.v06 .d{display:grid;grid-template-columns:290px 1fr;font-size:16px;line-height:1.35;grid-template-rows:auto auto 1fr}
.v06 .d-name{font-size:27px;font-weight:700;line-height:1.1;grid-column:1}.v06 .d-what{grid-column:1;margin-top:5px}
.v06 dl{grid-column:2;grid-row:1/4;display:grid;grid-template-columns:repeat(3,1fr);gap:18px 26px}.v06 dt{color:#5a5c80;font-size:14.5px}.v06 dd{font-weight:600}
.v06 .d-go,.v06 .d-here{grid-column:1;margin-top:20px;justify-self:start;align-self:start}.v06 .d-go{background:#1d1e45;color:#fff;font-weight:600;padding:11px 18px;border-radius:4px}.v06 .d-here{font-weight:600}` };
})());

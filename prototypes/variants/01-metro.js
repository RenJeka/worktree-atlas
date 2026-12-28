Variants.push((() => {
  const A = Atlas;
  const C = { main: '#0b57a4', cart: '#d0213a', hotfix: '#a86400', menu: '#007a45', logo: '#7a3e9d', docs: '#8b979c', loyalty: '#8b979c' };
  const X = i => 160 + i * 94, Y = 370;
  const rows = {
    logo: { y: 118, xs: [560] }, cart: { y: 240, xs: [690, 755, 820] },
    hotfix: { y: 450, xs: [765] }, docs: { y: 512, xs: [745] }, loyalty: { y: 574, xs: [670, 745] }, menu: { y: 650, xs: [660, 765] },
  };
  const stop = (x, y, c, t, hollow) => `<g><title>${t}</title><circle cx="${x}" cy="${y}" r="9" fill="#fff" stroke="${c}" stroke-width="${hollow ? 3 : 5}"/></g>`;
  const label = (x, msg, anchor) => { const w = msg.split(' '), h = Math.ceil(w.length / 2);
    return [w.slice(0, h), w.slice(h)].map((p, k) => `<text x="${x}" y="${Y - 36 + k * 15}" text-anchor="${anchor}" font-size="14" fill="#33424a">${p.join(' ')}</text>`).join(''); };

  function render(s) {
    let lines = '', stops = '', plates = '';
    for (const w of A.all) {
      const c = C[w.id], sel = s.sel === w.id;
      let x, y;
      if (w.id === 'main') {
        x = X(5); y = Y;
        lines += `<path d="M120 ${Y}H${x}" stroke="${c}" stroke-width="${sel ? 17 : 12}"/>`;
        A.mainCommits.forEach((m, i) => { stops += stop(X(i), Y, c, `${m.msg} (${m.hash})`) + label(X(i) + ([1, 4].includes(i) ? 4 : i ? 0 : -9), m.msg, [1, 4].includes(i) ? 'end' : 'middle'); });
      } else {
        const r = rows[w.id], x0 = X(w.base); y = r.y; x = r.xs.at(-1);
        lines += `<path d="M${x0} ${Y}L${x0 + Math.abs(y - Y)} ${y}H${x}" stroke="${c}" stroke-width="${w.bare ? 5 : sel ? 17 : 12}" ${w.bare ? 'stroke-dasharray="2 10"' : ''}/>`;
        r.xs.forEach((sx, i) => { stops += stop(sx, y, c, `${w.commits[i].msg} (${w.commits[i].hash})`, w.bare); });
      }
      if (w.bare) { plates += `<g ${A.pick(w, s)}><rect x="${x + 18}" y="${y - 16}" width="190" height="32" fill="#fff" opacity=".01"/><text x="${x + 24}" y="${y + 5}" font-size="15" fill="#5c6a70" ${sel ? 'font-weight="700"' : ''}>${w.branch}, без папки</text></g>`; continue; }
      const pw = w.folder.length * 7.7 + 26, px = x + (w.id === 'main' ? 34 : 24);
      const by = w.id === 'main' ? [px + pw + 9, y + 5] : [px + 2, y + 33];
      plates += `<g ${A.pick(w, s)}><rect x="${px}" y="${y - 16}" width="${pw}" height="32" rx="3" fill="${c}" ${sel ? 'stroke="#101c22" stroke-width="3"' : ''}/>
        <text x="${px + pw / 2}" y="${y + 6}" text-anchor="middle" font-size="16" font-weight="700" fill="#fff">${w.folder}</text>
        <text x="${by[0]}" y="${by[1]}" font-size="14.5" fill="#33424a">${w.branch}${w.dirty.length ? ` <tspan font-weight="700" fill="#101c22"> +${A.files(w.dirty.length)}</tspan>` : ''}</text></g>`;
      if (s.here === w.id) plates += `<g data-you><path d="M${px + 38} ${y - 20}l-7-9h14z" fill="#101c22"/><rect x="${px + 6}" y="${y - 52}" width="64" height="24" rx="12" fill="#101c22"/><text x="${px + 38}" y="${y - 35}" text-anchor="middle" font-size="14" font-weight="700" fill="#fff">Ви тут</text></g>`;
    }
    return `<svg width="1280" height="760" font-family="Sofia Sans Semi Condensed,sans-serif">
      <text x="40" y="68" font-size="40" font-weight="800" fill="#101c22">Лінії проєкту kavarnia</text>
      <text x="40" y="98" font-size="18" fill="#33424a">5 папок, 2 гілки без папки</text>
      <g fill="none" stroke-linejoin="round" stroke-linecap="round">${lines}</g>
      <rect x="34" y="${Y - 26}" width="76" height="52" fill="#101c22" rx="3"/><text x="72" y="${Y}" text-anchor="middle" fill="#fff" font-size="19" font-weight="800">.git</text><text x="72" y="${Y + 17}" text-anchor="middle" fill="#fff" font-size="14">депо</text>
      ${stops}${plates}
      <g font-size="15" fill="#33424a"><circle cx="52" cy="600" r="8" fill="#fff" stroke="#0b57a4" stroke-width="5"/><text x="76" y="605">станція: коміт</text>
      <rect x="40" y="624" width="26" height="16" rx="2" fill="#d0213a"/><text x="76" y="637">табличка: папка на диску</text>
      <path d="M40 664h26" stroke="#8b979c" stroke-width="5" stroke-dasharray="2 9" stroke-linecap="round"/><text x="76" y="669">пунктир: гілка без папки</text></g>
    </svg><div class="panel" style="--c:${C[s.sel]}">${A.detail(s)}</div>`;
  }
  return { id: 'v01', name: 'Карта метро', idea: 'Гілки — це лінії, коміти — станції, а папка — табличка на кінцевій, де зараз стоїть ваша робота.',
    read: ['Лінія відходить від main там, де почалася гілка.', 'Кольорова табличка на кінці: папка на диску.', 'Пунктир: гілка є, але папки для неї немає.'],
    pros: ['Видно і коміти, і папки в одній картинці', 'Формат, який усі вміють читати'], cons: ['Понад 10 гілок карта стане тісною'],
    render, css: `
.v01{background:#fff;font-family:"Sofia Sans Semi Condensed",sans-serif}
.v01 .panel{position:absolute;right:28px;top:36px;width:256px;border-top:12px solid var(--c);background:#eef2f4;padding:18px 20px 22px;font-size:16px;line-height:1.3;color:#101c22}
.v01 .d-name{font-size:25px;font-weight:800;line-height:1.1;overflow-wrap:anywhere}.v01 .d-what{margin-top:4px}
.v01 dl>div{border-top:1px solid #c5ced2;padding:8px 0}.v01 dl{margin:14px 0 12px}.v01 dt{color:#52626a;font-size:14.5px}.v01 dd{font-weight:600}
.v01 .d-go{display:block;width:100%;background:#101c22;color:#fff;font-weight:700;font-size:17px;padding:11px 14px;border-radius:3px;text-align:center}.v01 .d-here{font-weight:700}` };
})());

Variants.push((() => {
  const A = Atlas, R = R2, order = ['main', 'hotfix', 'cart', 'menu', 'logo'];
  const Y = d => 62 + R.T(d) * 350, L = i => 112 + i * 202, NOW = 452;
  const cx = { main: L(0) + 18, hotfix: L(1) + 18, cart: L(2) + 18, menu: L(3) + 18, logo: L(4) + 18, docs: 1150, loyalty: 1206 };
  function render(s) {
    let lines = '', dots = '', text = '';
    for (const w of [...A.bare, ...A.worktrees.slice().reverse()]) {
      const x = cx[w.id], c = R.C[w.id], sel = s.sel === w.id, pts = w.id === 'main' ? A.mainCommits : w.commits, y0 = Y(A.mainCommits[w.id === 'main' ? 0 : w.base].day), yl = Y(w.tip.day), k = Math.min(12, Math.max(1, yl - y0));
      lines += `<path d="${w.id === 'main' ? `M${x} ${y0}` : `M${cx.main} ${y0}H${x - k}Q${x} ${y0} ${x} ${y0 + k}`}V${yl}" stroke="${c}" stroke-width="${w.bare ? 2.5 : sel ? 9 : 6}" ${w.bare ? 'stroke-dasharray="3 6"' : ''}/>${w.bare ? '' : `<path d="M${x} ${yl}V${NOW + 10}" stroke="${c}" stroke-width="2.5" stroke-dasharray="1 7" stroke-linecap="round"/>`}`;
      pts.forEach(p => { dots += R.dot(p, x, Y(p.day), c, w.bare ? 5.5 : 8.5, '#fff', w.bare); if (!w.bare) text += `<g data-tip="c:${p.hash}"><text x="${x + 17}" y="${Y(p.day) + (w.id === 'main' ? 19 : 5)}" font-size="14" fill="#1d1e45" stroke="#eceefb" stroke-width="5" paint-order="stroke" ${sel ? 'font-weight="600"' : ''}>${p.msg}</text></g>`; });
    }
    const w = A.get(s.sel);
    return `<svg width="1280" height="760" font-family="Commissioner,sans-serif"><rect width="1280" height="760" fill="#eceefb"/><rect y="${NOW}" width="1280" height="${760 - NOW}" fill="#d5d9f3"/>
      <text x="24" y="36" font-size="21" font-weight="700" fill="#1d1e45">Час іде вниз, до папок</text>
      ${R.ticks.map(([d, t]) => `<path d="M96 ${Y(d)}H1256" stroke="#d3d6ef"/><text x="24" y="${Y(d) + 5}" font-size="13.5" fill="#55577c">${t.replace(' тому', '')}</text>`).join('')}
      <path d="M0 ${NOW}H1280" stroke="#1d1e45" stroke-width="3"/><text x="24" y="${NOW - 8}" font-size="15" font-weight="700" fill="#1d1e45">зараз</text>
      <text x="24" y="${NOW + 40}" font-size="14" fill="#33355e">папки</text><text x="24" y="${NOW + 58}" font-size="14" fill="#33355e">на диску</text>
      <g fill="none">${lines}</g>${dots}${text}</svg>
      ${order.map((id, i) => { const v = A.get(id), sel = s.sel === id; return `<div class="box ${sel ? 'on' : ''}" ${R.wtAttr(v, s)} style="left:${L(i) - 4}px;--c:${R.C[id]}"><header><b>${v.folder}</b><span>${v.branch}</span></header>${R.list(v)}${s.here === id ? '<span class="you" data-you>Ви тут</span>' : sel ? R.go(s) : ''}</div>`; }).join('')}
      <div class="nobox"><b>Папки немає</b>${A.bare.map(v => `<button type="button" ${R.wtAttr(v, s)}>${v.branch}</button>`).join('')}</div>
      ${w.bare ? `<div class="over">${R.bareNote(w)}</div>` : ''}`;
  }
  return { id: 'v13', cls: 'r2', from: 3, name: 'Час униз, папки на землі', idea: 'Гілки спускаються паралельними стовпчиками до лінії «зараз». Під нею на кожну чекає своя папка з файлами.',
    read: ['Згори вниз: від давнього до зараз.', 'Під лінією «зараз»: те, що справді лежить на диску.', 'Стовпчик без папки внизу: гілка є, папки немає.'],
    pros: ['Є місце підписати кожен коміт', 'Папка буквально стоїть під своєю гілкою', 'Файли всіх папок видно разом'], cons: ['Нова папка додає ширини, а не висоти'],
    render, css: `
.v13{font-family:Commissioner,sans-serif}.v13>svg{position:absolute;inset:0}
.v13 .box{position:absolute;top:466px;width:194px;height:282px;background:#fff;border-top:7px solid var(--c)}.v13 .box.on{outline:3px solid var(--c)}
.v13 header{padding:6px 11px 4px}.v13 header b{display:block;font-size:16.5px;font-weight:700;line-height:1.2}.v13 header span{font-size:13.5px;color:#55577c}
.v13 .fl{padding:0 11px}.v13 .f{height:15.6px;font-size:13px;gap:7px}.v13 .s{width:12px;height:12px;font-size:12px;line-height:11px;border-radius:2px}.v13 .s-old{line-height:9px;border-width:1.2px}.v13 .f .dot{width:9px;height:9px}
.v13 .you,.v13 .box>.d-go{position:absolute;right:-3px;top:-34px}.v13 .box>.d-go{font-size:13.5px;padding:3px 10px!important}
.v13 .nobox{position:absolute;left:1118px;top:466px;width:146px;height:120px;border:2px dashed #7376a3;padding:10px 12px;font-size:14px}.v13 .nobox button{display:block;margin-top:8px;text-decoration:underline}
.v13 .over{position:absolute;right:16px;bottom:16px;width:330px;background:#fff;padding:16px 20px;border:3px solid #6d7889;z-index:3}` };
})());

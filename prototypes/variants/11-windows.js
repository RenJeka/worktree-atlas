Variants.push((() => {
  const A = Atlas, R = R2, order = ['logo', 'menu', 'main', 'cart', 'hotfix'];
  const X = d => 64 + R.T(d) * 1150, rows = { main: 104, hotfix: 146, cart: 184, menu: 222, logo: 260, docs: 260, loyalty: 260 }, Y = id => rows[id];
  function render(s) {
    const cx = i => 36 + i * 244 + 116;
    const strings = order.map((id, i) => { const w = A.get(id), x = X(w.tip.day), y = Y(id), on = s.sel === id; return `<path d="M${x} ${y}C${x} ${y + 90} ${cx(i)} ${300} ${cx(i)} 392" stroke="${on ? R.C[id] : R.D[id]}" stroke-width="${on ? 6 : 2.5}"/>`; }).join('');
    return `<svg width="1280" height="760" font-family="IBM Plex Sans,sans-serif"><rect width="1280" height="310" fill="#123840"/><rect y="310" width="1280" height="450" fill="#e8eff1"/>
      <text x="36" y="34" font-size="20" font-weight="600" fill="#fff">Історія в Git, одна на всіх</text>
      ${R.ticks.slice(1).map(([d, t]) => `<path d="M${X(d)} 44V300" stroke="#2b5660"/><text x="${X(d)}" y="34" text-anchor="middle" font-size="13.5" fill="#a9c6cb">${d < -20 ? '' : t}</text>`).join('')}<text x="1244" y="34" text-anchor="end" font-size="14" font-weight="600" fill="#fff">зараз</text>
      ${A.mainCommits.map((c, i) => `<text x="${X(c.day) - 8}" y="${i % 2 ? 84 : 66}" font-size="13.5" fill="#d5e4e6">${c.msg}</text>${i % 2 ? '' : `<path d="M${X(c.day)} 71V94" stroke="#5d868e"/>`}`).join('')}
      <g fill="none">${strings}</g>
      ${R.graph({ X, Y, col: R.D, s, ids: ['docs', 'loyalty', ...order].filter(i => i !== 'main').concat('main'), ring: '#123840' })}
      ${A.bare.map(w => `<g ${R.wtAttr(w, s)}><text x="${X(w.tip.day) + (w.id === 'docs' ? 10 : -16)}" y="288" text-anchor="end" font-size="13.5" fill="#d5e4e6" ${s.sel === w.id ? 'font-weight="600"' : ''}><tspan text-decoration="underline">${w.branch}</tspan>, без папки</text></g>`).join('')}
    </svg>
    <p class="lbl">Папки на диску</p>
    ${order.map((id, i) => { const w = A.get(id), sel = s.sel === id; return `<div class="win ${sel ? 'on' : ''}" ${R.wtAttr(w, s)} style="left:${36 + i * 244}px;--c:${R.C[id]}">
      ${s.here === id ? '<span class="you" data-you>Ви тут</span>' : sel ? R.go(s) : ''}
      <header><b>${w.folder}</b><span>${w.branch}</span></header>${R.list(w)}</div>`; }).join('')}
    ${A.get(s.sel).bare ? `<div class="over">${R.bareNote(A.get(s.sel))}</div>` : ''}`;
  }
  return { id: 'v11', cls: 'r2', from: 3, name: 'Вікна на нитках', idea: 'Угорі історія за часом, унизу всі п’ять папок одразу, відкриті як вікна Провідника. Нитка веде від папки до її останнього коміту.',
    read: ['Темна частина: спільна історія, час іде праворуч.', 'Кожне вікно: окрема папка зі своїми файлами.', 'Порожній пунктирний квадрат: такого файлу тут немає.'],
    pros: ['Вміст усіх папок видно одночасно', 'Очевидно, що це окремі місця на диску'], cons: ['Більше п’яти-шести папок не вміститься без прокрутки'],
    render, css: `
.v11{font-family:"IBM Plex Sans",sans-serif}.v11>svg{position:absolute;inset:0}
.v11 .lbl{position:absolute;left:36px;top:322px;font-weight:600;font-size:16px;background:#e8eff1;padding-right:8px}
.v11 .win{position:absolute;top:392px;width:232px;height:352px;background:#fff;border-top:6px solid var(--c)}.v11 .win.on{outline:3px solid var(--c)}
.v11 header{padding:7px 12px 6px;border-bottom:1px solid #d3dedf}.v11 header b{display:block;font-size:17px;font-weight:600;line-height:1.2}.v11 header span{font-size:14px;color:#49626a}
.v11 .fl{padding:6px 12px}.v11 .f{height:20.4px;font-size:14px}.v11 .s{scale:.9}
.v11 .you,.v11 .win>.d-go{position:absolute;left:-3px;bottom:100%;margin-bottom:9px}.v11 .win>.d-go{font-size:14px;padding:4px 11px!important}
.v11 .over{position:absolute;left:430px;top:118px;width:430px;background:#fff;padding:18px 22px;border:3px solid #6d7889}` };
})());

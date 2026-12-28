Variants.push((() => {
  const A = Atlas;
  const C = { main: '#4aa3ff', cart: '#ff6f61', hotfix: '#f5b52e', menu: '#4fcf8b', logo: '#b98cff', docs: '#9db4b8', loyalty: '#9db4b8' };
  const lane = { main: 0, hotfix: 1, cart: 2, docs: 3, loyalty: 4, menu: 5, logo: 6 };
  const LX = id => 712 + lane[id] * 21, RY = i => 112 + i * 39.5;
  const ROW = 58, OPEN = 262, TOP = 108;

  function render(s) {
    const rowOf = Object.fromEntries(A.history.map((c, i) => [c.hash, i]));
    let y = TOP, rows = '', wires = '', graph = '', text = '';
    for (const w of A.worktrees) {
      const sel = s.sel === w.id, here = s.here === w.id, h = sel ? ROW + OPEN : ROW;
      rows += `<div class="row ${sel ? 'sel' : ''}" style="top:${y}px;height:${h}px;--c:${C[w.id]}">
        <button type="button" data-wt="${w.id}" aria-expanded="${sel}"><svg width="38" height="30"><path d="M1 5q0-4 4-4h10l4 5h14q4 0 4 4v15q0 4-4 4H5q-4 0-4-4z" fill="${C[w.id]}"/></svg>
        <span><b>${w.folder}</b><i>${w.dirty.length ? A.dirtyText(w) : 'без змін'}</i></span></button>
        ${here ? '<em data-you>Ви тут</em>' : ''}${sel ? A.detail(s) : ''}</div>`;
      const ty = RY(rowOf[w.tip.hash]), tx = LX(w.id), sy = y + ROW / 2;
      wires += `<path d="M470 ${sy}C590 ${sy} 580 ${ty} ${tx} ${ty}" stroke="${C[w.id]}" stroke-width="${sel ? 7 : 3}" ${sel ? '' : 'opacity=".75"'}/>`;
      y += h;
    }
    for (const w of A.all) {
      const x = LX(w.id), pts = w.id === 'main' ? A.mainCommits : w.commits;
      const y1 = RY(rowOf[pts[0].hash]), y2 = RY(rowOf[pts.at(-1).hash]);
      if (w.id === 'main') graph += `<path d="M${x} ${y1}V${y2}" stroke="${C.main}"/>`;
      else { const yb = RY(rowOf[A.mainCommits[w.base].hash]); graph += `<path d="M${LX('main')} ${yb}C${x} ${yb} ${x} ${yb - 6} ${x} ${Math.max(y1, yb - 36)}V${y2}" stroke="${C[w.id]}" ${w.bare ? 'stroke-dasharray="3 6"' : ''}/>`; }
    }
    A.history.forEach((c, i) => {
      const w = A.get(c.wt), tip = w.tip.hash === c.hash, on = s.sel === c.wt, y = RY(i), tw = w.branch.length * 7.7 + 20;
      graph += `<circle cx="${LX(c.wt)}" cy="${y}" r="${tip ? 9 : 6}" fill="${w.bare ? '#123840' : C[c.wt]}" stroke="${w.bare ? C[c.wt] : '#123840'}" stroke-width="3"/>`;
      text += `${tip ? `<g ${A.pick(w, s)}><rect x="872" y="${y - 13}" width="${tw}" height="26" rx="4" fill="${w.bare ? 'none' : C[c.wt]}" stroke="${C[c.wt]}" stroke-width="1.5"/><text x="${872 + tw / 2}" y="${y + 5}" text-anchor="middle" font-size="14" font-weight="600" fill="${w.bare ? '#d5e4e6' : '#0c262b'}">${w.branch}</text></g>` : ''}
        <text x="${tip ? 872 + tw + 12 : 872}" y="${y + 5}" font-size="15" fill="${on ? '#fff' : '#b3cacd'}" ${on ? 'font-weight="600"' : ''}>${c.msg}</text><text x="1252" y="${y + 5}" text-anchor="end" font-size="13.5" fill="#8fb0b5">${c.hash}</text>`;
    });
    return `<div class="disk"><h2>Диск</h2><p>Папки, які ви бачите у Провіднику, в C:\\projects</p>
      <div class="bare">Ще є 2 гілки без папки: ${A.bare.map(w => `<button type="button" data-wt="${w.id}">${w.branch}</button>`).join(' і ')}${A.get(s.sel).bare ? `<div class="pop">${A.detail(s)}</div>` : ''}</div></div>
      <svg width="1280" height="760" font-family="IBM Plex Sans,sans-serif"><rect x="640" width="640" height="760" fill="#123840"/>
      <text x="690" y="52" font-size="28" font-weight="600" fill="#fff">Git</text><text x="690" y="78" font-size="15.5" fill="#b3cacd">Одна спільна історія комітів у kavarnia\\.git</text>
      <g fill="none" stroke-width="3">${graph}</g><g fill="none" stroke-linecap="round">${wires}</g>
      ${A.worktrees.map(w => `<circle cx="${LX(w.id)}" cy="${RY(rowOf[w.tip.hash])}" r="9" fill="${C[w.id]}" stroke="#fff" stroke-width="3"/>`).join('')}${text}</svg>
      <div class="rows">${rows}</div>`;
  }
  return { id: 'v03', name: 'Диск і Git, з’єднані дротами', idea: 'Ліворуч те, що лежить на диску, праворуч історія Git. Дріт показує, яка папка на якій гілці.',
    read: ['Ліва половина: справжні папки.', 'Права половина: коміти, новіші вгорі.', 'Дріт іде від папки до її останнього коміту.'],
    pros: ['Найчесніше показує, що таке worktree насправді', 'Коміти видно повністю, як у звичному Git-клієнті'], cons: ['Менше «картинки», більше тексту', 'Дроти перетинаються'],
    render, css: `
.v03{background:#fff;font-family:"IBM Plex Sans",sans-serif;color:#0c262b}
.v03 .disk{position:absolute;inset:0 640px 0 0;padding:20px 32px}.v03 .disk h2{font-size:28px;font-weight:600;line-height:1.5}.v03 .disk p{font-size:15.5px;color:#456166}
.v03>svg{position:absolute;inset:0;pointer-events:none}.v03>svg [data-wt]{pointer-events:all}
.v03 .row{position:absolute;left:24px;width:446px;border-bottom:1px solid #d3dedf}
.v03 .row>button{display:flex;gap:14px;align-items:center;width:100%;height:57px;padding:0 10px}
.v03 .row b{display:block;font-size:18px;font-weight:600;line-height:1.2}.v03 .row i{font-style:normal;font-size:14.5px;color:#456166}
.v03 .row.sel{background:#eaf1f2;box-shadow:inset 6px 0 var(--c);padding-left:6px}
.v03 .row em{position:absolute;right:14px;top:16px;background:#0c262b;color:#fff;font-style:normal;font-weight:500;font-size:14px;padding:3px 11px;border-radius:4px}
.v03 .row .d{padding:0 12px 0 62px;font-size:15px;line-height:1.35}.v03 .row .d-name,.v03 .row .d-what{display:none}
.v03 .d dl>div{display:grid;grid-template-columns:140px 1fr;padding:5px 0}.v03 .d dt{color:#456166}.v03 .d dd{font-weight:500}
.v03 .d-go{margin-top:10px;background:#0c262b!important;color:#fff;font-weight:500;padding:9px 16px!important;border-radius:4px}.v03 .d-here{margin-top:10px;font-weight:600}
.v03 .bare{position:absolute;left:32px;right:30px;bottom:26px;font-size:15px;color:#456166}.v03 .bare button{text-decoration:underline;font-weight:500;color:#0c262b}
.v03 .pop{position:absolute;left:0;bottom:34px;width:440px;background:#fff;border:2px solid #0c262b;padding:14px 18px;font-size:15px;line-height:1.35;color:#0c262b}.v03 .pop .d-name{font-size:19px;font-weight:600}` };
})());

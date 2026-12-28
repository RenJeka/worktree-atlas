Variants.push((() => {
  const A = Atlas, R = R2, ids = ['main', 'hotfix', 'cart', 'menu', 'logo'];
  const X = d => 60 + R.T(d) * 1160, rows = { main: 128, hotfix: 166, cart: 204, menu: 242, logo: 280, docs: 280, loyalty: 280 }, Y = id => rows[id];
  const live = s => {
    const p = s.time ?? 1000, now = p >= 999, d = now ? 0 : R.dayAt(p / 1000), x = 60 + p * 1.16;
    const alive = A.worktrees.filter(w => w.created <= d);
    return `<svg width="1280" height="330" font-family="Rubik,sans-serif"><rect width="1280" height="330" fill="#262f55"/><rect x="${x}" width="${1280 - x}" height="330" fill="#1d2445"/>
      <text x="36" y="42" font-size="25" font-weight="600" fill="#fff">${now ? 'Зараз' : d > -1 ? 'Сьогодні, раніше' : A.days(Math.round(-d)) + ' тому'}</text><text x="${now ? 122 : 262}" y="42" font-size="16.5" fill="#c4cdf0">на диску ${A.plural(alive.length, 'папка', 'папки', 'папок')}</text>
      ${R.ticks.map(([t, l], i) => `<text x="${X(t)}" y="100" text-anchor="${i ? 'middle' : 'start'}" font-size="13.5" fill="#aeb9e6">${l}</text>`).join('')}
      <g opacity=".22" pointer-events="none">${R.graph({ X, Y, col: R.D, s: { sel: '' }, ids: ['docs', 'loyalty', ...ids.slice().reverse()], ring: '#262f55' })}</g>
      ${R.graph({ X, Y, col: R.D, s, ids: ['docs', 'loyalty', ...ids.slice().reverse()], ring: '#262f55', until: d })}
      ${A.bare.map(w => `<g ${R.wtAttr(w, s)}><text x="${X(w.tip.day) - 4}" y="306" font-size="13.5" fill="#c4cdf0" text-anchor="middle">${w.branch}, без папки</text></g>`).join('')}
      <path d="M${x} 84V330" stroke="#ffc94d" stroke-width="3"/></svg>
      <div class="shelf">${ids.map(id => { const w = A.get(id), on = alive.includes(w), sel = s.sel === id; return `<div class="card ${on ? '' : 'off'} ${sel ? 'on' : ''}" ${R.wtAttr(w, s)} style="--c:${R.C[id]}">
        ${now && s.here === id ? '<span class="you" data-you>Ви тут</span>' : now && sel ? R.go(s) : ''}<header><b>${w.folder}</b><span>${on ? w.branch : 'папки ще немає'}</span></header>${on ? R.list(w, d) : `<p>Її створили пізніше, ${R.ago(w.created)}</p>`}</div>`; }).join('')}</div>
      ${A.get(s.sel).bare ? `<div class="over">${R.bareNote(A.get(s.sel))}</div>` : ''}`;
  };
  const render = s => `<div data-live>${live(s)}</div><input type="range" min="0" max="1000" step="2" value="${s.time ?? 1000}" data-time aria-label="Момент часу">`;
  return { id: 'v15', cls: 'r2', from: 3, name: 'Повзунок часу', idea: 'Тягніть жовту ручку і дивіться, як папки з’являються на диску, а файли в них додаються.',
    read: ['Жовта лінія: момент, на який ви дивитеся.', 'Картки внизу: папки, які тоді вже існували.', 'Відпустіть праворуч, щоб повернутися в «зараз».'],
    pros: ['Показує, як виник цей стан, а не лише сам стан', 'Добре пояснює worktree новачку'], cons: ['Для щоденної роботи повзунок потрібен рідко', 'Файли давніх днів доведеться читати з історії Git'],
    render, live, css: `
.v15{font-family:Rubik,sans-serif;background:#d9dff5}.v15 [data-live]{position:absolute;inset:0}
.v15 input{position:absolute;left:46px;top:56px;width:1188px;height:28px;margin:0;accent-color:#ffc94d;cursor:grab;appearance:none;background:linear-gradient(#5b68a3,#5b68a3) center/100% 6px no-repeat}
.v15 input::-webkit-slider-thumb{appearance:none;width:28px;height:28px;border-radius:50%;background:#ffc94d;border:4px solid #262f55}.v15 input::-moz-range-thumb{width:20px;height:20px;border-radius:50%;background:#ffc94d;border:4px solid #262f55}
.v15 .shelf{position:absolute;left:24px;right:24px;top:376px;display:grid;grid-template-columns:repeat(5,1fr);gap:12px}
.v15 .card{position:relative;height:366px;background:#fff;border-radius:3px 12px 6px 6px;border-top:8px solid var(--c)}.v15 .card.on{outline:3px solid var(--c)}.v15 .card.off{background:none;border:2px dashed #7d89bd;color:#4b5687}
.v15 header{padding:8px 14px 5px}.v15 header b{display:block;font-weight:600;font-size:17px;line-height:1.2}.v15 header span{font-size:14px;color:#4b5687}.v15 .card>p{padding:4px 14px}
.v15 .fl{padding:2px 14px}.v15 .f{height:20.8px;font-size:14px}.v15 .you,.v15 .card>.d-go{position:absolute;left:0;top:-42px;font-size:14px}.v15 .card>.d-go{padding:4px 11px!important}
.v15 .over{position:absolute;left:273px;top:520px;width:440px;background:#fff;padding:18px 22px;border:3px solid #6d7889;z-index:3}` };
})());

Variants.push((() => {
  const A = Atlas;
  const C = { main: '#3578c4', cart: '#d8432f', hotfix: '#d99a12', menu: '#3f9152', logo: '#8b5bb0' };
  const status = (w, s) => s.here === w.id ? ['Ви тут', 0] : w.idle > 30 ? ['Забута', 3] : w.id === 'main' ? ['Основа', 4] : !w.behind && !w.dirty.length ? ['Можна вливати', 1] : ['У роботі', 2];
  const bar = w => `<svg width="170" height="40" role="img" aria-label="${A.deltaText(w)}"><path d="M85 2V38" stroke="#2c3733" stroke-width="2"/>
    ${Array.from({ length: w.behind }, (_, i) => `<rect x="${70 - i * 16}" y="6" width="12" height="16" fill="none" stroke="#2c3733" stroke-width="2"/>`).join('')}${Array.from({ length: w.ahead }, (_, i) => `<rect x="${89 + i * 16}" y="5" width="13" height="18" fill="#2c3733"/>`).join('')}
    <text x="78" y="38" text-anchor="end" font-size="14">${w.behind ? '−' + w.behind : ''}</text><text x="91" y="38" font-size="14">${w.ahead ? '+' + w.ahead : ''}</text></svg>`;
  function render(s) {
    const list = A.worktrees.map(w => ({ w, st: status(w, s) })).sort((a, b) => a.st[1] - b.st[1]);
    const sw = A.get(s.sel);
    return `<header><h2>Диспетчерська kavarnia</h2><p>Порядок смужок — порядок уваги: спершу те, де ви зараз, далі готове, далі решта</p></header>
      <div class="heads"><span></span><span>Папка</span><span>Гілка</span><span>Відстає / нове</span><span>Без коміту</span><span>Останній коміт</span></div>
      ${list.map(({ w, st }) => { const sel = s.sel === w.id; return `<div class="strip ${sel ? 'sel' : ''} ${s.here === w.id ? 'here' : ''}" style="--c:${C[w.id]}">
        <button type="button" data-wt="${w.id}" aria-expanded="${sel}"><span class="st" ${s.here === w.id ? 'data-you' : ''}>${st[0]}</span><span class="fo">${w.folder}</span><span class="br">${w.branch}</span><span>${w.id === 'main' ? 'точка відліку' : bar(w)}</span>
        <span class="n">${w.dirty.length ? `<b>${w.dirty.length}</b> ${A.files(w.dirty.length).split(' ')[1]}` : 'чисто'}</span><span>${w.last}</span></button>
        ${sel ? `<div class="more"><div><small>Де лежить</small><b>${A.wrapPath(w.path)}</b><small>Навіщо</small><b>${w.about}</b></div><div><small>Коміти гілки</small>${(w.commits.length ? w.commits : A.mainCommits.slice(-3)).map(c => `<b>${c.msg}</b>`).join('')}</div><div><small>Файли без коміту</small>${w.dirty.length ? w.dirty.map(f => `<b>${f}</b>`).join('') : '<b>Немає</b>'}</div><div>${A.goButton(s)}</div></div>` : ''}</div>`; }).join('')}
      <div class="nofolder"><span>Гілки без папки</span>${A.bare.map(w => `<button type="button" data-wt="${w.id}" class="${s.sel === w.id ? 'on' : ''}">${w.branch}<i>+${w.ahead}, ${w.last}</i></button>`).join('')}</div>
      ${sw.bare ? `<div class="bareinfo">${A.detail(s)}</div>` : ''}`;
  }
  return { id: 'v07', name: 'Диспетчерська', idea: 'Смужки, як у авіадиспетчера: одна папка — один рядок, і одразу видно, що з нею робити.',
    read: ['Напис ліворуч: стан папки одним словом.', 'Порожні квадратики: чого бракує з main. Заповнені: ваші нові коміти.', 'Вибрана смужка розкривається.'],
    pros: ['Найшвидший для щоденної роботи', 'Витримає хоч 30 папок', 'Легко додати кнопки дій у рядок'], cons: ['Не показує, звідки ростуть гілки', 'Найменш «намальований»'],
    render, css: `
.v07{background:#54665f;font-family:"Sofia Sans Condensed",sans-serif;padding:30px 40px;color:#1f2825;font-size:19px;line-height:1.25}
.v07 header{color:#fff;margin-bottom:16px}.v07 h2{font-size:36px;font-weight:700;line-height:1.1}.v07 header p{font-size:18px;color:#dbe6e0}
.v07 .heads,.v07 .strip>button{display:grid;grid-template-columns:142px 235px 200px 210px 160px 1fr;align-items:center;column-gap:10px;width:100%}
.v07 .heads{color:#dbe6e0;font-size:16.5px;padding-bottom:6px}
.v07 .strip{background:#d5e4ea;margin-bottom:7px}.v07 .strip.here{background:#f7e59a}.v07 .strip>button{height:64px}
.v07 .st{align-self:stretch;display:flex;align-items:center;padding-left:14px;background:var(--c);color:#fff;font-weight:700;font-size:19px;text-shadow:0 1px 0 #0005}
.v07 .fo{font-size:25px;font-weight:700;padding-left:8px}.v07 .n b{font-size:27px}
.v07 .strip.sel{outline:4px solid #fff}
.v07 .more{display:grid;grid-template-columns:290px 220px 220px 1fr;gap:20px;padding:12px 24px 16px 160px;border-top:2px dashed #1f282555;min-height:128px}
.v07 .more small{display:block;font-size:16px;color:#46534e}.v07 .more b{display:block;font-weight:600}.v07 .more b+small{margin-top:9px}
.v07 .d-go{background:#1f2825!important;color:#fff;font-weight:700;padding:12px 18px!important;white-space:nowrap}.v07 .d-here{font-weight:700}
.v07 .nofolder{display:flex;gap:10px;align-items:center;color:#fff;margin-top:14px}.v07 .nofolder button{border:2px dashed #dbe6e0;padding:7px 14px;color:#fff}.v07 .nofolder button.on{background:#fff;color:#1f2825}.v07 .nofolder i{font-style:normal;margin-left:10px;opacity:.85}
.v07 .bareinfo{background:#fff;margin-top:10px;padding:14px 20px}.v07 .bareinfo dl{display:flex;gap:26px;margin-top:6px}.v07 .bareinfo dt{font-size:16px;color:#46534e}.v07 .bareinfo dd{font-weight:600}.v07 .bareinfo .d-name{font-weight:700;font-size:22px;float:left;margin-right:14px}.v07 .bareinfo dl{clear:both}` };
})());

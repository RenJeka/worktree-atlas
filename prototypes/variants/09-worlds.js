Variants.push((() => {
  const A = Atlas;
  const cup = c => `<svg width="54" height="54" viewBox="0 0 54 54"><path d="M9 18h30v14q0 12-12 12h-6q-12 0-12-12z" fill="${c}"/><path d="M39 22h4q5 0 5 6t-6 6h-4" fill="none" stroke="${c}" stroke-width="4"/><path d="M18 12q-3-4 0-8M28 12q-3-4 0-8" stroke="${c}" stroke-width="3" fill="none"/></svg>`;
  const diff = (t, body, cls = '') => `<div class="diff ${cls}">${body}<em>${t}</em></div>`;
  const rows = '<ul><li>Еспресо<b>45</b></li><li>Капучино<b>70</b></li><li>Лате<b>75</b></li><li>Какао<b>65</b></li></ul>';
  // Той самий сайт, як він виглядає у файлах кожної папки
  const site = id => {
    const brand = id === 'logo' ? diff('новий логотип', `<span class="lg new">${cup('#fff')}kava</span>`, 'inl') : `<span class="lg">${cup('#6b2f2a')}Кав’ярня</span>`;
    const main = {
      main: `<div class="col"><h4>Меню</h4>${rows}</div><div class="col"><h4>Де ми</h4><p>вул. Садова, 12</p><p>щодня з 8 до 20</p></div>`,
      cart: `<div class="col"><h4>Меню</h4>${rows}</div>${diff('кошик', '<div class="cartbox"><h4>Кошик</h4><p>Капучино × 2</p><p>Лате × 1</p><p class="sum">Разом 215</p></div>', 'col')}`,
      hotfix: `<div class="col"><h4>Замовлення</h4><p>Капучино, 70</p><p>Самовивіз о 9:30</p></div>${diff('оплата працює', '<div class="cartbox"><h4>Оплата</h4><p class="field">Номер картки</p><p class="pay">Оплатити 70</p></div>', 'col')}`,
      menu: diff('меню з фото', `<h4>Меню</h4><div class="photos">${[['Еспресо', '#5a2a1c'], ['Капучино', '#b9794a'], ['Лате', '#d7a878'], ['Какао', '#7c4333']].map(([n, c]) => `<div style="--p:${c}"><i></i>${n}</div>`).join('')}</div>`, 'wide'),
      logo: `<div class="col"><h4>Меню</h4>${rows}</div><div class="col"><h4>Де ми</h4><p>вул. Садова, 12</p><p>щодня з 8 до 20</p></div>`,
    }[id];
    return `<div class="site s-${id}"><div class="nav">${brand}<span>Меню</span><span>Адреса</span></div><div class="body">${main}</div></div>`;
  };
  function render(s) {
    const sw = A.get(s.sel), big = sw.bare ? A.get(s.here) : sw;
    const you = w => s.here === w.id ? '<span class="you" data-you>Ви тут</span>' : '';
    return `<div class="big"><div class="tb"><b>${big.path}</b><span>${big.branch}</span>${you(big)}</div><div class="shot">${site(big.id)}</div></div>
      <div class="info">${A.detail(s)}</div>
      <h2>Той самий сайт в інших папках</h2>
      ${A.worktrees.filter(w => w !== big).map((w, i) => `<div class="mini" ${A.pick(w, s)} style="left:${850 + (i % 2) * 203}px;top:${84 + (i >> 1) * 212}px"><div class="shot">${site(w.id)}</div><b>${w.folder}</b><span>${w.branch}</span>${you(w)}</div>`).join('')}
      <div class="same"><h3>Чому вони не заважають одна одній</h3><p>Файли в кожній папці свої, тому всі версії відкриті одночасно. Спільна тільки історія комітів у kavarnia\\.git.</p><h3>Гілки без папки</h3><p>${A.bare.map(w => `<button type="button" data-wt="${w.id}">${w.branch}</button>`).join(', ')}. Подивитися їх наживо не можна, доки немає папки.</p></div>`;
  }
  return { id: 'v09', name: 'Паралельні версії', idea: 'Видно не схему, а результат: як той самий проєкт виглядає в кожній папці просто зараз.',
    read: ['Велике вікно: вибрана папка.', 'Пунктирна рамка: чим ця версія відрізняється від main.', 'Малі вікна: інші папки, усі відкриті одночасно.'],
    pros: ['Миттєво зрозуміло, над чим кожна папка', 'Єдиний варіант, де видно сам продукт'], cons: ['Знімки потрібно десь брати: працює для сайтів, гірше для скриптів', 'Історії комітів майже немає'],
    render, css: `
.v09{background:#2743c4;font-family:"Golos Text",sans-serif;color:#14205c;font-size:16px;line-height:1.35}
.v09 .big{position:absolute;left:36px;top:32px;width:780px;height:478px;background:#fff;border-radius:10px;overflow:hidden}
.v09 .tb{height:46px;display:flex;align-items:center;gap:16px;padding:0 18px;background:#d9e0ff}.v09 .tb b{font-weight:600}.v09 .tb span{color:#3b4a94}
.v09 .you{background:#14205c;color:#fff!important;font-weight:600;font-size:14.5px;border-radius:5px;padding:3px 11px}.v09 .tb .you{margin-left:auto}
.v09 .shot{position:relative;overflow:hidden}.v09 .site{width:780px;height:432px;background:#fff6f2;color:#4a1f1b;font-size:22px;transform-origin:0 0}
.v09 .nav{display:flex;align-items:center;gap:34px;height:98px;padding:0 40px;background:#f7d3c8}.v09 .s-logo .nav{background:#cfe9e4}.v09 .lg{display:flex;align-items:center;gap:12px;font:34px "Yeseva One",serif;margin-right:auto}.v09 .nav>.diff{margin-right:auto}
.v09 .lg.new{background:#127a6b;color:#fff;padding:4px 20px 4px 12px;border-radius:34px;font:700 32px "Golos Text",sans-serif}
.v09 .body{display:flex;gap:44px;padding:28px 40px}.v09 .col{flex:1}.v09 h4{font:27px "Yeseva One",serif;margin:0 0 10px}
.v09 .site ul{margin:0}.v09 .site li{display:flex;justify-content:space-between;border-bottom:2px solid #f0cfc4;padding:7px 0}.v09 .site p{padding:5px 0}
.v09 .diff{position:relative;outline:4px dashed #2743c4;outline-offset:8px}.v09 .diff.wide{flex:1}.v09 .diff em{position:absolute;right:-12px;bottom:-24px;background:#2743c4;color:#fff;font:600 18px "Golos Text",sans-serif;padding:3px 13px;white-space:nowrap}.v09 .diff.inl em{right:auto;left:100%;bottom:12px;margin-left:12px}
.v09 .cartbox{background:#fff;padding:18px 24px 26px;height:100%}.v09 .sum{font-weight:700;border-top:2px solid #f0cfc4;margin-top:8px!important}.v09 .field{border:2px solid #d9b2a6;padding:9px 14px!important;color:#7d544c}.v09 .pay{background:#1c7c45;color:#fff;font-weight:600;padding:11px 16px!important;margin-top:14px!important;text-align:center}
.v09 .photos{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;text-align:center}.v09 .photos i{display:block;height:190px;margin-bottom:8px;background:radial-gradient(circle at 50% 52%,var(--p) 0 32%,#fff 33% 40%,#f0cfc4 41%)}
.v09 h2{position:absolute;left:850px;top:38px;font-size:20px;font-weight:600;color:#fff}
.v09 .mini{position:absolute;width:190px;color:#fff;line-height:1.3}.v09 .mini .shot{height:105px;border-radius:5px;margin-bottom:7px}.v09 .mini .site{scale:.2436;}.v09 .mini b{display:block;font-weight:600}.v09 .mini>span{color:#d0d9ff;font-size:14.5px}.v09 .mini:hover .shot{outline:3px solid #fff}.v09 .mini .you{position:absolute;left:8px;top:8px}
.v09 .info{position:absolute;left:36px;top:526px;width:780px;height:204px;background:#fff;border-radius:10px;padding:16px 22px}
.v09 .d{display:grid;grid-template-columns:215px 1fr;grid-template-rows:auto auto 1fr}.v09 .d-name{font-size:21px;font-weight:700;line-height:1.15}.v09 .d-what{margin-top:4px}
.v09 .d dl{grid-column:2;grid-row:1/4;display:grid;gap:6px}.v09 .d dl>div{display:grid;grid-template-columns:158px 1fr}.v09 .d dt{color:#4a588f}.v09 .d dd{font-weight:500}
.v09 .d-go{align-self:start;justify-self:start;margin-top:14px;background:#2743c4!important;color:#fff;font-weight:600;font-size:15px;padding:10px 14px!important;border-radius:6px}.v09 .d-here{margin-top:14px;font-weight:600}
.v09 .same{position:absolute;left:850px;top:526px;width:394px;color:#e3e8ff}.v09 .same h3{color:#fff;font-size:17px;font-weight:600;margin-bottom:4px}.v09 .same p+h3{margin-top:14px}.v09 .same button{color:#fff;text-decoration:underline}` };
})());

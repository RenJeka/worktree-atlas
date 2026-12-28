Variants.push((() => {
  const A = Atlas;
  const C = { main: ['#7fb2dd', '#6499c6'], cart: ['#f08a7b', '#d96c5c'], hotfix: ['#f4c64f', '#dba92b'], menu: ['#8ccb93', '#6fb077'], logo: ['#c0a3dc', '#a485c4'] };
  function render(s) {
    const sw = A.get(s.sel), front = sw.bare ? A.get(s.here) : sw;
    const rest = A.worktrees.filter(w => w !== front);
    const fold = (w, top, z, isFront) => { const i = A.worktrees.indexOf(w); return `<div class="fold" style="top:${top}px;z-index:${z};--c:${C[w.id][0]};--e:${C[w.id][1]}">
      <button type="button" class="tab" data-wt="${w.id}" style="left:${8 + i * 176}px" aria-pressed="${isFront}">${w.folder}</button>
      ${isFront ? '' : `<span class="peek" style="left:${20 + i * 176}px">${w.branch}</span>`}
      ${s.here === w.id ? `<span class="you" data-you style="left:${92 + i * 176}px">Ви тут</span>` : ''}</div>`; };
    const list = front.commits.length ? front.commits : A.mainCommits.slice(-4);
    return `<h2>Шухляда проєкту kavarnia</h2>
      ${rest.map((w, k) => fold(w, 134 + k * 48, k + 1)).join('')}${fold(front, 336, 8, true)}
      <div class="sheet left">${A.detail({ ...s, sel: front.id })}</div>
      <div class="sheet right"><h3>${front.commits.length ? 'Підшито: коміти гілки' : 'Підшито: останні коміти'}</h3><ol>${[...list].reverse().map(c => `<li>${c.msg}<i>${c.hash}</i></li>`).join('')}</ol>
        <h3>Не підшито: файли без коміту</h3>${front.dirty.length ? `<p class="loose">${front.dirty.map((f, i) => `<span style="rotate:${[-2, 1.5, -1, 2][i]}deg">${f}</span>`).join('')}</p>` : '<p>Нічого, усе підшито</p>'}</div>
      <aside><h3>Гілки без папки</h3>${A.bare.map(w => `<button type="button" class="card" data-wt="${w.id}" aria-pressed="${s.sel === w.id}"><b>${w.branch}</b>${w.about}<i>${A.plural(w.ahead, 'коміт', 'коміти', 'комітів')}, ${w.last}</i>${s.sel === w.id ? `<code>git worktree add ../kavarnia-${w.id} ${w.branch}</code>` : ''}</button>`).join('')}<p>Це картки з картотеки: робота записана, але папки з файлами для неї ще не завели.</p></aside>
      <div class="front"><span>kavarnia\\.git</span><p>Одна шухляда тримає всі папки: історія комітів у них спільна</p></div>`;
  }
  return { id: 'v08', name: 'Шухляда з папками', idea: 'Worktree — це папка, і тут вона виглядає як папка. Вибрану виймаєте наперед і бачите, що всередині.',
    read: ['Корінець: назва папки на диску.', 'Передня папка розкрита, решта чекають позаду.', 'Аркуші, що лежать криво: файли без коміту.'],
    pros: ['Знайомий предмет, нічого пояснювати', 'Перемикання відчувається фізично'], cons: ['Повністю видно лише одну папку', 'Зв’язок між гілками не показано'],
    render, css: `
.v08{background:#3f5c62;font-family:Podkova,serif;color:#1f2a2d;font-size:17px;line-height:1.35}
.v08 h2{position:absolute;left:44px;top:26px;font-size:32px;font-weight:700;color:#fff;line-height:1.2}
.v08 .fold{position:absolute;left:40px;width:900px;height:400px;background:var(--c);border-top:3px solid var(--e);border-radius:4px 4px 0 0}
.v08 .tab{position:absolute;top:-37px;width:172px;height:37px;background:var(--c)!important;border-top:3px solid var(--e)!important;border-radius:9px 9px 0 0;text-align:center!important;font:600 24px/32px Caveat,cursive;white-space:nowrap}
.v08 .peek{position:absolute;top:5px;font-size:16px}
.v08 .you{position:absolute;top:-61px;background:#1f2a2d;color:#fff;font-weight:700;font-size:15.5px;padding:2px 12px 3px;z-index:20}
.v08 .sheet{position:absolute;z-index:9;top:356px;height:320px;background:#fff;padding:16px 22px}
.v08 .left{left:62px;width:430px}.v08 .right{left:510px;width:408px}
.v08 .d-name{font-size:25px;font-weight:700;line-height:1.1}.v08 .left dl{margin:8px 0 10px}.v08 .left dl>div{display:grid;grid-template-columns:154px 1fr;padding:2.5px 0}.v08 dt{color:#53666b}.v08 dd{font-weight:500}
.v08 .d-go{background:#1f2a2d!important;color:#fff;font-weight:700;padding:8px 16px 9px!important}.v08 .d-here{font-weight:700}
.v08 h3{font-size:17.5px;font-weight:700}.v08 ol{list-style:none;margin:5px 0 16px;padding:0}.v08 li{display:flex;justify-content:space-between;border-bottom:1px solid #cfd9db;padding:5px 0}.v08 li i,.v08 .card i{font-style:normal;color:#53666b}
.v08 .loose{display:flex;flex-wrap:wrap;gap:9px;margin-top:9px}.v08 .loose span{background:#ffe88a;padding:4px 11px}
.v08 aside{position:absolute;left:976px;width:264px;top:98px;color:#fff}.v08 aside p{margin-top:16px;font-size:16px;color:#d9e5e7}
.v08 .card{display:block;width:100%;background:#fff!important;color:#1f2a2d;border-top:8px solid #9db0b4!important;padding:10px 14px 12px!important;margin-top:12px}.v08 .card[aria-pressed=true]{border-top-color:#f4c64f!important}.v08 .card b,.v08 .card i{display:block}.v08 .card b{font-size:19px}
.v08 .card code{display:block;font:500 15px/1.35 Podkova,serif;background:#e7edee;padding:7px 9px;margin-top:8px;overflow-wrap:anywhere}
.v08 .front{position:absolute;z-index:12;left:0;right:0;bottom:0;height:66px;background:#253a3f;color:#d9e5e7;display:flex;align-items:center;gap:22px;padding:0 44px}.v08 .front span{background:#fff;color:#1f2a2d;font-weight:700;padding:5px 16px}` };
})());

Variants.push((() => {
  const A = Atlas, R = R2, ids = ['main', 'hotfix', 'cart', 'menu', 'logo'];
  const X = d => 244 + R.T(d) * 880, NOW = X(0);
  function render(s) {
    const w = A.get(s.sel);
    const track = (id, y) => { const v = A.get(id), own = id === 'main' ? A.mainCommits : v.commits;
      const segs = [...(id === 'main' ? [] : A.mainCommits.slice(0, v.base + 1).map(c => ({ ...c, inh: true }))), ...own];
      return `<div class="trk ${s.sel === id ? 'on' : ''}" ${R.wtAttr(v, s)} style="top:${y}px;--c:${R.D[id]}"><div class="hd"><b>${v.folder}</b><span>${v.branch}</span></div>
        ${segs.map((c, i) => { const x = X(c.day), e = i < segs.length - 1 ? X(segs[i + 1].day) : NOW; return `<div class="clip ${c.inh ? 'inh' : ''}" data-tip="c:${c.hash}" style="left:${x}px;width:${Math.max(e - x - 2, 5)}px">${e - x > 58 ? `<span>${c.msg}</span>` : ''}</div>`; }).join('')}
        ${v.dirty.length ? `<div class="raw">${A.files(v.dirty.length)}</div>` : ''}${s.here === id ? '<span class="you" data-you>Ви тут</span>' : ''}</div>`; };
    const n = w.bare ? null : R.count(w);
    return `<section class="mon" style="--c:${R.D[s.sel]};--on:#20242e">${w.bare ? R.bareNote(w) : `<div class="info"><h2>${w.folder}</h2><p>${A.wrapPath(w.path)}</p><p>${w.about}</p><p>Є ${A.files(n.yes.length)}, немає ${n.no.length}</p>${R.go(s)}</div><div class="bin">${R.list(w)}</div>`}</section>
      <div class="ruler">${R.ticks.map(([d, t], i) => `<span style="left:${X(d)}px">${t}</span>`).join('')}<span class="now" style="left:${NOW}px">зараз</span><span style="left:${NOW + 70}px">без коміту</span></div>
      ${ids.map((id, i) => track(id, 360 + i * 60)).join('')}
      ${A.bare.map((v, i) => `<div class="trk thin ${s.sel === v.id ? 'on' : ''}" ${R.wtAttr(v, s)} style="top:${664 + i * 34}px;--c:${R.D[v.id]}"><div class="hd"><span>${v.branch}, без папки</span></div>${v.commits.map((c, k) => { const x = X(c.day), e = k < v.commits.length - 1 ? X(v.commits[k + 1].day) : NOW; return `<div class="clip" data-tip="c:${c.hash}" style="left:${x}px;width:${e - x - 2}px">${e - x > 60 ? c.msg : ''}</div>`; }).join('')}</div>`).join('')}
      <div class="head" style="left:${NOW}px"></div>${R.legend}`;
  }
  return { id: 'v17', cls: 'r2', from: 6, name: 'Монтажний стіл', idea: 'Як відеоредактор: папка — це доріжка, коміт — кліп, а вгорі «монітор» показує вміст вибраної папки.',
    read: ['Бліді кліпи: історія, успадкована від main.', 'Яскраві: коміти, зроблені в цій гілці.', 'Смугастий хвіст після «зараз»: файли без коміту.'],
    pros: ['Видно, що кожна папка містить і спільне, і своє', 'Назви комітів читаються прямо на доріжці'], cons: ['Короткі коміти одного дня стають вузькими кліпами', 'Виглядає складніше за інші'],
    render, css: `
.v17{font-family:"Golos Text",sans-serif;background:#363c4a;color:#eef1f7}
.v17 .mon{position:absolute;left:20px;right:20px;top:18px;height:254px;background:#232834;border-top:6px solid var(--c);display:grid;grid-template-columns:330px 1fr;padding:16px 24px}.v17 h2{font-size:24px;font-weight:600;line-height:1.2;margin-bottom:6px}.v17 .info p{font-size:15.5px;color:#c6cddb;padding:2px 0}.v17 .info .d-go{margin-top:12px;color:#20242e}.v17 .info .d-here{margin-top:10px;color:var(--c)}
.v17 .fl{display:grid;grid-template-columns:repeat(4,1fr);grid-auto-rows:50px;gap:6px 10px}.v17 .f{background:#363c4a;padding:0 12px;font-size:15px}.v17 .f-missing{background:none;outline:1.5px dashed #6b7488;outline-offset:-2px}.v17 .f .dot{margin-left:auto}
.v17 .legend{position:absolute;left:24px;top:282px;color:#c6cddb}.v17 .legend .s-changed,.v17 .legend .s-new{background:#c6cddb;color:#20242e}
.v17 .ruler{position:absolute;top:330px;left:0;right:0;font-size:13.5px;color:#c6cddb}.v17 .ruler span{position:absolute;transform:translateX(-50%);white-space:nowrap}.v17 .ruler span:first-child{transform:none}.v17 .ruler .now{color:#ffc94d;font-weight:600}
.v17 .trk{position:absolute;left:0;right:0;height:56px;background:#2b303c}.v17 .trk.on{background:#4d5568}.v17 .hd{position:absolute;left:0;top:0;bottom:0;width:232px;padding:7px 14px;border-left:8px solid var(--c)}.v17 .hd b{display:block;font-weight:600;font-size:16.5px;line-height:1.25}.v17 .hd span{font-size:14px;color:#c6cddb}
.v17 .clip{position:absolute;top:6px;bottom:6px;background:var(--c);color:#1b1f29;font-size:13.5px;font-weight:500;line-height:1.15;padding:5px 6px;overflow:hidden;border-radius:3px;}.v17 .clip span{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}.v17 .clip.inh{background:#5a7096;color:#fff;opacity:.62}.v17 .clip:hover{outline:2px solid #fff;opacity:1}
.v17 .raw{position:absolute;left:${NOW + 8}px;width:104px;top:6px;bottom:6px;border:2px solid #ff8a1f;border-radius:3px;background:repeating-linear-gradient(-45deg,#ff8a1f44 0 7px,transparent 7px 14px);font-size:14px;font-weight:600;display:grid;place-items:center}
.v17 .you{position:absolute;left:158px;top:-8px;background:#ffc94d;color:#20242e}.v17 .thin{height:30px}.v17 .thin .hd{padding:4px 14px}.v17 .thin .clip{top:3px;bottom:3px;padding:3px 6px}
.v17 .head{position:absolute;top:350px;bottom:0;width:3px;margin-left:-1px;background:#ffc94d;pointer-events:none}.v17 .barenote{grid-column:1/3;max-width:560px}` };
})());

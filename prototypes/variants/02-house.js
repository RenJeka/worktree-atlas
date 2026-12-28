Variants.push((() => {
  const A = Atlas;
  const C = { main: '#6fb1ff', cart: '#ff7d6b', hotfix: '#ffc13d', menu: '#6fd694', logo: '#c79bff', docs: '#9fb0d6', loyalty: '#9fb0d6' };
  const slots = { menu: [0, 0], logo: [1, 0], main: [0, 1], cart: [1, 1], hotfix: [2, 1] };
  const W = 270, H = 200, X0 = 56, Y0 = 122;

  function room(w, s) {
    const [c, r] = slots[w.id], x = X0 + c * W, y = Y0 + r * H;
    const lit = s.here === w.id, sel = s.sel === w.id;
    const wall = lit ? '#ffdf94' : '#4f6296', ink = lit ? '#1b2747' : '#fff', wood = lit ? '#a5673f' : '#34436f';
    const papers = w.dirty.map((f, i) => `<g transform="translate(${x + 148 + i * 22} ${y + 126 - (i % 2) * 6}) rotate(${[-12, 7, -4, 14][i]})"><title>${f}: без коміту</title><rect width="19" height="24" fill="#fff"/><path d="M4 7h11M4 12h11M4 17h7" stroke="#8a97b8" stroke-width="1.6"/></g>`).join('');
    const web = w.idle > 30 ? `<g stroke="#cfd8f2" stroke-width="1.3" fill="none"><path d="M${x + W - 8} ${y + 8}l-52 14M${x + W - 8} ${y + 8}l-38 38M${x + W - 8} ${y + 8}l-14 52"/><path d="M${x + W - 34} ${y + 15}q2 12 -2 20q10 0 21 5M${x + W - 50} ${y + 20}q6 16 4 28q14 0 27 10"/></g>` : '';
    return `<g ${A.pick(w, s)}><rect x="${x + 4}" y="${y + 4}" width="${W - 8}" height="${H - 8}" fill="${wall}" ${sel ? 'stroke="#fff" stroke-width="5"' : ''}/>
      <rect x="${x + 4}" y="${y + H - 22}" width="${W - 8}" height="18" fill="${wood}"/>
      <rect x="${x + 18}" y="${y + 18}" width="8" height="38" fill="${C[w.id]}"/>
      <text x="${x + 36}" y="${y + 35}" font-size="19" font-weight="600" fill="${ink}">${w.folder}</text><text x="${x + 36}" y="${y + 54}" font-size="14.5" fill="${ink}">${w.branch}</text>
      <path d="M${x + 132} ${y + 152}h120v7h-8v19h-7v-19h-90v19h-7v-19h-8z" fill="${lit ? '#7a4526' : '#223058'}"/>
      ${papers || `<rect x="${x + 170}" y="${y + 118}" width="46" height="30" rx="2" fill="${lit ? '#1b2747' : '#223058'}"/><rect x="${x + 174}" y="${y + 122}" width="38" height="22" fill="${C[w.id]}"/><path d="M${x + 186} ${y + 152}h14v-5h-14z" fill="#1b2747"/>`}
      ${lit ? `<path d="M${x + 192} ${y + 66}l-20 16h40z" fill="#d9542b"/><path d="M${x + 172} ${y + 82}h40l22 40h-84z" fill="#fff3c9" opacity=".7"/>` : ''}${web}</g>
      ${lit ? `<g data-you><circle cx="${x + 86}" cy="${y + 96}" r="14" fill="#1b2747"/><path d="M${x + 64} ${y + 178}v-42q0-22 22-22t22 22v42h-15v-28h-14v28z" fill="#1b2747"/><rect x="${x + 57}" y="${y + 62}" width="58" height="19" rx="9" fill="#1b2747"/><text x="${x + 86}" y="${y + 76}" text-anchor="middle" font-size="13.5" font-weight="600" fill="#fff">Ви тут</text></g>` : ''}`;
  }

  function render(s) {
    const fx = X0 + 2 * W, fy = Y0;
    const books = [...A.history].reverse().map((c, i) => `<g><title>${c.msg} (${c.hash})</title><rect x="${X0 + 34 + i * 46}" y="${606 - (i % 3) * 5}" width="34" height="${58 + (i % 3) * 5}" fill="${C[c.wt]}"/><path d="M${X0 + 40 + i * 46} 618h22" stroke="#141f3d" stroke-width="3"/></g>`).join('');
    const pipes = A.worktrees.map(w => { const [c, r] = slots[w.id], x = X0 + c * W + (r ? 12 : 5); return `<path d="M${x} ${Y0 + r * H + H - 13}V590" stroke="${C[w.id]}" stroke-width="5"/>`; }).join('');
    return `<svg width="1280" height="760" font-family="Rubik,sans-serif">
      <rect width="1280" height="760" fill="#223566"/><rect y="540" width="1280" height="220" fill="#141f3d"/>
      <path d="M${X0 - 24} ${Y0}L${X0 + 90} 50H${X0 + 3 * W - 90}L${X0 + 3 * W + 24} ${Y0}z" fill="#e4573d"/>
      <text x="${X0 + 1.5 * W}" y="98" text-anchor="middle" font-size="26" font-weight="600" fill="#fff">Будинок kavarnia</text>
      <rect x="${X0 - 6}" y="${Y0}" width="${3 * W + 12}" height="${2 * H + 20}" fill="#dfe7f7"/>
      ${A.worktrees.map(w => room(w, s)).join('')}
      <rect x="${fx + 6}" y="${fy + 6}" width="${W - 12}" height="${H - 12}" fill="#b9c6e4" stroke="#4f6296" stroke-width="2" stroke-dasharray="8 7"/>
      <text x="${fx + 22}" y="${fy + 36}" font-size="17" font-weight="600" fill="#1b2747">Ще без кімнати</text>
      ${A.bare.map((w, i) => `<g ${A.pick(w, s)}><rect x="${fx + 20}" y="${fy + 54 + i * 58}" width="230" height="46" fill="${s.sel === w.id ? '#fff' : '#d3ddf2'}"/><text x="${fx + 34}" y="${fy + 74 + i * 58}" font-size="15.5" font-weight="500" fill="#1b2747">${w.branch}</text><text x="${fx + 34}" y="${fy + 92 + i * 58}" font-size="13.5" fill="#33436f">гілка без папки</text></g>`).join('')}
      ${pipes}<rect x="${X0 - 6}" y="566" width="${3 * W + 12}" height="152" fill="#2c3d6e"/>
      <text x="${X0 + 34}" y="590" font-size="15.5" fill="#dfe7f7">Підвал .git: спільний архів, сюди потрапляє кожен коміт з кожної кімнати</text>${books}
      <rect x="${X0 + 20}" y="664" width="760" height="8" fill="#e4573d"/>
      <text x="${X0 + 34}" y="698" font-size="14.5" fill="#dfe7f7">Одна книжка — один коміт, колір — гілка. Старі ліворуч, нові праворуч.</text>
    </svg><div class="panel" style="--c:${C[s.sel]}">${A.detail(s)}</div>`;
  }
  return { id: 'v02', name: 'Будинок', idea: 'Кожна папка — окрема кімната, де робота лежить недоторкана, поки вас немає. Архів у підвалі спільний.',
    read: ['Світло горить там, де ви зараз.', 'Аркуші на столі: файли без коміту.', 'Павутина: до папки давно не заходили.', 'Підвал: спільна історія .git.'],
    pros: ['Найкраще пояснює, навіщо worktree: вийшли з кімнати, нічого не прибираючи', 'Одразу видно, де ви'], cons: ['Історія комітів другорядна', 'Для 15 папок потрібен багатоповерховий будинок'],
    render, css: `
.v02{font-family:Rubik,sans-serif}
.v02 .panel{position:absolute;right:36px;top:50px;width:314px;color:#fff;font-size:16px;line-height:1.35}
.v02 .d-name{font-size:28px;font-weight:600;line-height:1.1;padding-left:16px;border-left:8px solid var(--c)}.v02 .d-what{padding-left:24px;margin-top:6px;color:#cfdaf5}
.v02 dl{margin:24px 0;display:grid;gap:14px}.v02 dt{color:#a9b9e0;font-size:14.5px}.v02 dd{font-weight:500}
.v02 .d-go{background:#ffdf94;color:#1b2747;font-weight:600;padding:13px 22px;border-radius:30px}.v02 .d-here{color:#ffdf94;font-weight:600}` };
})());

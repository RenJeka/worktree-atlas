Variants.push((() => {
  const A = Atlas;
  // верх, лівий бік, правий бік
  const C = { main: ['#5aa9f0', '#2f7cc4', '#3f8fd9'], cart: ['#ff7f6e', '#cf4b3b', '#e76452'], hotfix: ['#ffc447', '#cf9212', '#e6a92a'], menu: ['#5fca8c', '#2f9a5e', '#46b374'], logo: ['#b88af0', '#8658bf', '#9f70d9'] };
  const U = 44, OX = 364, OY = 222;
  const P = (x, y, z) => [OX + (x - y) * .866 * U, OY + (x + y) * .5 * U - z * U].map(n => +n.toFixed(1));
  const poly = (pts, f, x = '') => `<polygon points="${pts.map(p => p.join()).join(' ')}" fill="${f}" ${x}/>`;
  const box = (x, y, z, w, d, h, [t, l, r], title) => `<g>${title ? `<title>${title}</title>` : ''}${poly([P(x, y + d, z + h), P(x + w, y + d, z + h), P(x + w, y + d, z), P(x, y + d, z)], l)}${poly([P(x + w, y, z + h), P(x + w, y + d, z + h), P(x + w, y + d, z), P(x + w, y, z)], r)}${poly([P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)], t)}</g>`;
  const spot = { logo: [.5, .5], cart: [4.2, .5], hotfix: [7.9, .5], menu: [.5, 4.1], main: [4.2, 4.1] };
  const bareSpot = { docs: [7.9, 4.1], loyalty: [9.6, 4.1] };
  const pale = ['#f7f4ff', '#c5bce6', '#dcd5f4'], dark = ['#4a3f86', '#2b2358', '#372d6d'];

  function render(s) {
    let blocks = '', tags = '', you = '';
    for (const id of ['logo', 'cart', 'menu', 'hotfix', 'main']) {
      const w = A.get(id), [x, y] = spot[id], sel = s.sel === id; let z = 0, b = '';
      for (const c of w.commits) { b += box(x + .1, y + .1, z, 2.4, 2.4, .42, C[id], `${c.msg} (${c.hash})`); z += .5; }
      b += box(x, y, z, 2.6, 2.6, .16, sel ? ['#fff', '#241c4d', '#241c4d'] : pale);
      z += .16;
      for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) { const n = r * 3 + q, f = w.dirty[n - 5], hot = !!f;
        b += box(x + .25 + q * .77, y + .25 + r * .77, z, .52, .52, hot ? .75 : .22, hot ? C[id] : ['#d9d0f5', '#a79bd3', '#beb3e4'], hot ? `${f}: без коміту` : ''); }
      blocks += `<g ${A.pick(w, s)}>${b}</g>`;
      const front = y > 3, [lx, ly] = front ? P(x + 1.3, y + 2.6, 0) : P(x + 1.3, y + 1.3, z + 1.05), tw = Math.max(w.folder.length * 11 + 24, 130);
      const cx = front ? lx - 14 : lx;
      // передні підписи опускаємо нижче краю плити, щоб не закривати крапки комітів
      const edge = OY + ((cx - OX) / (.866 * U) + 14.4) * .5 * U + .9 * U;
      const ty = front ? edge + 26 : ly - 74, left = front || id === 'logo' ? cx - tw + 20 : cx - 20, mid = left + tw / 2;
      tags += `<g ${A.pick(w, s)}><path d="M${front ? `${cx} ${ty}V${ly + 6}` : `${cx} ${ty + 46}V${ly + 14}`}" stroke="#241c4d" stroke-width="2"/><rect x="${left}" y="${ty}" width="${tw}" height="46" fill="${sel ? '#241c4d' : '#fff'}"/><text x="${mid}" y="${ty + 20}" text-anchor="middle" font-size="14.5" font-weight="600" fill="${sel ? '#fff' : '#241c4d'}">${w.folder}</text><text x="${mid}" y="${ty + 37}" text-anchor="middle" font-size="12.5" fill="${sel ? '#fff' : '#4b417d'}">${w.branch}</text></g>`;
      if (s.here === id) { const yy = front ? ty + 62 : ty - 16; you = `<g data-you><rect x="${mid - 40}" y="${yy - 14}" width="80" height="26" rx="13" fill="#ff5a3c"/><text x="${mid}" y="${yy + 4}" text-anchor="middle" font-size="13" font-weight="600" fill="#241c4d">Ви тут</text></g>`; }
    }
    const bare = A.bare.map(w => { const [x, y] = bareSpot[w.id], q = [P(x, y, 0), P(x + 1.4, y, 0), P(x + 1.4, y + 2.6, 0), P(x, y + 2.6, 0)], on = s.sel === w.id;
      return `<g ${A.pick(w, s)}>${poly(q, on ? '#fff' : '#5c509c', 'stroke="#cfc6f5" stroke-width="2" stroke-dasharray="6 5"')}<title>${w.branch}: гілка без папки</title></g>`; }).join('');
    const seams = A.history.map((c, i) => { const [x, y] = P(.6 + i * .67, 7.2, -.45); return `<g><title>${c.msg} (${c.hash})</title><circle cx="${x}" cy="${y}" r="6" fill="${(C[c.wt] || ['#cfc6f5'])[0]}"/></g>`; }).reverse().join('');
    return `<svg width="1280" height="760" font-family="Unbounded,sans-serif"><rect width="1280" height="760" fill="#ffc9bd"/>
      <text x="36" y="58" font-size="25" font-weight="600" fill="#241c4d">Макет kavarnia</text>
      ${box(0, 0, -.9, 11.5, 7.2, .9, dark)}${seams}${bare}${blocks}${tags}${you}
      <g font-size="13" fill="#241c4d"><text x="36" y="664">Темна плита .git: спільна історія, крапка — коміт</text><text x="36" y="688">Поверх під папкою: новий коміт гілки</text><text x="36" y="712">Високий кубик: файл без коміту</text></g>
      <g font-size="13" fill="#241c4d"><text x="652" y="664">Порожні ділянки, без папки:</text>${A.bare.map((w, i) => `<g ${A.pick(w, s)}><rect x="652" y="${674 + i * 25}" width="150" height="24" opacity="0"/><text x="652" y="${690 + i * 24}" font-weight="${s.sel === w.id ? 600 : 500}" text-decoration="underline">${w.branch}</text></g>`).join('')}</g>
    </svg><div class="panel">${A.detail(s)}</div>`;
  }
  return { id: 'v10', name: 'Макет у 3D', idea: 'Папки — будівлі на спільній плиті .git. Скільки поверхів, стільки нових комітів.',
    read: ['Плита внизу: спільна історія.', 'Поверхи: нові коміти гілки.', 'Високі кольорові кубики: файли без коміту.', 'Пунктирні ділянки: гілки без папки.'],
    pros: ['Найефектніший, запам’ятовується', 'Спільне і окреме розділено буквально висотою'], cons: ['Найдорожчий у розробці', 'Відставання від main видно лише в тексті'],
    render, css: `
.v10{font-family:Unbounded,sans-serif}
.v10 .panel{position:absolute;right:0;top:0;bottom:0;width:334px;background:#241c4d;color:#fff;padding:46px 30px;font-size:14.5px;line-height:1.45}
.v10 .d-name{font-size:23px;font-weight:600;line-height:1.2;overflow-wrap:anywhere}.v10 .d-what{margin-top:8px;color:#d9d0f5}
.v10 dl{margin:26px 0;display:grid;gap:16px}.v10 dt{color:#b3a7e0;font-size:13.5px}
.v10 .d-go{background:#ff5a3c;color:#241c4d;font-weight:600;padding:14px 20px}.v10 .d-here{color:#ff9d8a;font-weight:600}` };
})());

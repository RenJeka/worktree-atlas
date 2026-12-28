// Спільні дані й помічники. Усі 10 варіантів малюють той самий вигаданий проєкт.
const Variants = [];

const Atlas = (() => {
  const project = 'kavarnia';
  const root = 'C:\\projects\\';

  // day: скільки днів тому (0 = сьогодні)
  const mainCommits = [
    { hash: 'a1f03c2', msg: 'Перша версія сайту', day: -42, files: ['index.html', 'style.css', 'logo.svg'] },
    { hash: 'b77e910', msg: 'Сторінка меню', day: -36, files: ['menu.html'] },
    { hash: 'c04d5aa', msg: 'Адреса і графік', day: -24, files: ['contacts.html'] },
    { hash: 'd9126be', msg: 'Форма оплати', day: -15, files: ['pay.html', 'pay.js'] },
    { hash: 'e5c8f71', msg: 'Оновити ціни', day: -6, files: ['price.js', 'menu.html'] },
    { hash: 'f31b04d', msg: 'Виправити футер', day: -1, files: ['footer.css'] },
  ];

  // base: номер коміту main (з нуля), від якого відійшла гілка
  const worktrees = [
    { id: 'main', created: -42, folder: 'kavarnia', branch: 'main', about: 'Стабільна версія сайту', base: 5, commits: [], dirty: [], last: 'вчора' },
    { id: 'cart', created: -5.5, folder: 'kavarnia-cart', branch: 'feature/cart', about: 'Кошик для замовлень', base: 4, last: '2 години тому',
      commits: [ { hash: '1c9e2d0', msg: 'Кнопка «У кошик»', day: -5, files: ['menu.html', 'cart.js'] }, { hash: '2ab47f3', msg: 'Список товарів', day: -3, files: ['cart.css'] }, { hash: '38d10ce', msg: 'Підрахунок суми', day: -0.1, files: ['cart.js'] } ],
      dirty: ['cart.js', 'cart.css', 'index.html', 'price.js'] },
    { id: 'hotfix', created: -0.05, folder: 'kavarnia-hotfix', branch: 'hotfix/payment', about: 'Терміново: не працює оплата', base: 5, last: '30 хвилин тому',
      commits: [ { hash: '4fe66b1', msg: 'Полагодити оплату', day: -0.02, files: ['pay.js'] } ], dirty: [] },
    { id: 'menu', created: -21, folder: 'kavarnia-menu', branch: 'feature/new-menu', about: 'Меню з фотографіями', base: 2, last: '9 днів тому',
      commits: [ { hash: '5d02a9e', msg: 'Фото напоїв', day: -20, files: ['drinks.jpg'] }, { hash: '6b7c318', msg: 'Сітка карток', day: -9, files: ['grid.css', 'menu.html'] } ], dirty: ['menu.html'] },
    { id: 'logo', created: -35.5, folder: 'kavarnia-old-logo', branch: 'experiment/logo', about: 'Проба нового логотипа', base: 1, last: '35 днів тому',
      commits: [ { hash: '70e5dd4', msg: 'Ескіз логотипа', day: -35, files: ['logo.svg'] } ], dirty: ['logo.svg', 'header.css'] },
  ];

  const bare = [
    { id: 'docs', branch: 'docs/readme', about: 'Опис проєкту', base: 4, last: '4 дні тому', bare: true, dirty: [],
      commits: [ { hash: '8a3f55c', msg: 'Чернетка опису', day: -4, files: ['readme.md'] } ] },
    { id: 'loyalty', branch: 'feature/loyalty', about: 'Картка постійного гостя', base: 3, last: '12 днів тому', bare: true, dirty: [],
      commits: [ { hash: '9e81b20', msg: 'Модель бонусів', day: -13, files: ['bonus.js'] }, { hash: '9f4c7a6', msg: 'Сторінка картки', day: -12, files: ['card.html'] } ] },
  ];

  const all = [...worktrees, ...bare];
  for (const w of all) {
    w.ahead = w.commits.length;
    w.behind = mainCommits.length - 1 - w.base;
    w.tip = w.commits.at(-1) || mainCommits.at(-1);
    w.idle = Math.round(-w.tip.day);
    w.path = w.folder ? root + w.folder : null;
  }
  const get = id => all.find(w => w.id === id);

  // Усі коміти всіх гілок, від найновішого
  const history = [
    ...mainCommits.map((c, i) => ({ ...c, wt: 'main', i })),
    ...all.flatMap(w => w.commits.map((c, i) => ({ ...c, wt: w.id, i }))),
  ].sort((a, b) => b.day - a.day);

  const plural = (n, one, few, many) => {
    const d = n % 10, h = n % 100;
    return n + ' ' + (d === 1 && h !== 11 ? one : d >= 2 && d <= 4 && (h < 12 || h > 14) ? few : many);
  };
  const files = n => plural(n, 'файл', 'файли', 'файлів');
  const days = n => plural(n, 'день', 'дні', 'днів');
  const dirtyText = w => w.dirty.length ? `${files(w.dirty.length)} без коміту` : 'Усе в комітах';
  const deltaText = w => {
    if (w.id === 'main') return 'Це і є main';
    const a = plural(w.ahead, 'новий коміт', 'нові коміти', 'нових комітів');
    return w.behind ? `${a}, відстає на ${w.behind}` : `${a}, не відстає`;
  };
  const wrapPath = p => p.replaceAll('\\', '\\<wbr>');

  // Атрибути, які роблять елемент вибором папки чи гілки
  const pick = (w, state, label) =>
    `data-wt="${w.id}" role="button" tabindex="0" aria-pressed="${state.sel === w.id}" aria-label="${label || (w.folder ? 'Папка ' + w.folder : 'Гілка ' + w.branch + ', без папки')}"`;

  // Повна картка вибраного. Кожен варіант одягає її по-своєму через CSS.
  const detail = (state) => {
    const w = get(state.sel);
    if (w.bare) return `<div class="d">
      <p class="d-name">${w.branch}</p><p class="d-what">${w.about}</p>
      <dl>
        <div><dt>Папка на диску</dt><dd>Немає. Гілка існує тільки в історії</dd></div>
        <div><dt>Порівняно з main</dt><dd>${deltaText(w)}</dd></div>
        <div><dt>Останній коміт</dt><dd>${w.tip.msg}, ${w.last}</dd></div>
        <div><dt>Щоб дати їй папку</dt><dd class="d-path">git worktree add ../kavarnia-${w.id} ${w.branch}</dd></div>
      </dl></div>`;
    return `<div class="d">
      <p class="d-name">${w.folder}</p><p class="d-what">${w.about}</p>
      <dl>
        <div><dt>Папка на диску</dt><dd class="d-path">${wrapPath(w.path)}</dd></div>
        <div><dt>Гілка</dt><dd>${w.branch}</dd></div>
        <div><dt>Порівняно з main</dt><dd>${deltaText(w)}</dd></div>
        <div><dt>Останній коміт</dt><dd>${w.tip.msg}, ${w.last}</dd></div>
        <div><dt>Без коміту</dt><dd>${w.dirty.length ? w.dirty.join(', ') : 'Нічого, усе збережено'}</dd></div>
      </dl>
      ${goButton(state)}</div>`;
  };
  const goButton = state => state.here === state.sel
    ? '<p class="d-here">Ви зараз у цій папці</p>'
    : `<button class="d-go" type="button" data-go="${state.sel}">Перейти в цю папку</button>`;

  return { project, root, mainCommits, worktrees, bare, all, get, history, plural, files, days, dirtyText, deltaText, wrapPath, pick, detail, goButton };
})();

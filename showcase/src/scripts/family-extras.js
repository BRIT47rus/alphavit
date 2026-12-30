// Activities are suggestions for an adult. Only the selected profile's letters are used.
const games = {
  2: [
    ['Рисунок в воздухе','Нарисуйте большую букву пальцем в воздухе. Пусть ребёнок повторит за вами, а потом покажет сам. Получится начертить её локтем?'],
    ['Буква под ладошкой','Напишите букву на бумаге и прикройте часть ладонью. Спросите, что спряталось. Поменяйтесь ролями и попробуйте угадать сами.'],
    ['След на спине','Если ребёнку приятно, медленно нарисуйте букву пальцем у него на спине. Предложите повторить рисунок на вашей ладони.'],
    ['Быстрый сыщик','Возьмите книгу или упаковку с крупными надписями. Кто первым найдёт эту букву? Если её нет, вместе дорисуйте на листе.']
  ],
  5: [
    ['Мастерская букв','Выложите букву из шарфов или свёрнутых полотенец на полу. Уберите одну деталь, пока ребёнок не смотрит. Удастся вернуть её на место?'],
    ['Два портрета','Разделите лист пополам. Нарисуйте каждый свою букву, а затем превратите её в зверя или в дом. Придумайте, как они могут встретиться.'],
    ['Тайная почта','Напишите букву на трёх бумажных открытках. Спрячьте их в комнате и подсказывайте словами «ближе» и «дальше». Пусть ребёнок доставит почту любимым игрушкам.'],
    ['Маленький детектив','Нарисуйте букву два раза. Во второй раз нарочно пропустите один штрих. Сравните рисунки вместе и предложите маленькому детективу всё исправить.']
  ],
  10: [
    ['Сказка про букву','Нарисуйте букву в центре листа. Пусть ребёнок выберет, куда она отправится и кого встретит. По очереди добавляйте по одной детали и придумайте счастливый конец.'],
    ['Карта сокровищ','Нарисуйте комнату и пометьте этой буквой тайник с любимой игрушкой. Вместе пройдите по карте. Теперь пусть ребёнок спрячет игрушку и нарисует карту для вас.'],
    ['Книжка-гармошка','Сложите лист гармошкой. На первой страничке нарисуйте букву, на второй поселите рядом с ней зверя, на третьей придумайте ему дом. Покажите книжку игрушкам.'],
    ['Кукольная школа','Рассадите игрушки и вместе покажите им, как писать букву. Пусть одна игрушка перепутает штрих, а ребёнок поможет ей. Придумайте добрые слова для всех учеников.']
  ]
};

function startIdeas(panel, suffix) {
  panel.innerHTML = `
    <div class="fx-durations" role="group" aria-label="Сколько времени есть на игру">
      <button type="button" data-duration="2">2 минуты</button>
      <button type="button" data-duration="5">5 минут</button>
      <button type="button" data-duration="10">10 минут</button>
    </div>
    <div class="fx-game" aria-live="polite" aria-atomic="true">
      <div aria-hidden="true" class="fx-letter"></div>
      <div><small data-idea-source></small><h4 data-idea-name></h4><p data-idea-play></p></div>
    </div>
    <button type="button" data-idea-next>Другая игра <span aria-hidden="true">↻</span></button>`;
  const $ = sel => panel.querySelector(sel);
  const times = [...panel.querySelectorAll('[data-duration]')];
  let minutes = 2, turn = 0, letters;
  function paint() {
    const bank = letters || 'МАО';
    const letter = bank[turn % bank.length];
    const [name, rules] = games[minutes][turn % games[minutes].length];
    times.forEach(t => t.setAttribute('aria-pressed', String(+t.dataset.duration === minutes)));
    $('.fx-letter').textContent = letter;
    $('[data-idea-source]').textContent = (letters ? 'Из трекера букв' : 'Попробуйте для начала') + ' · буква ' + letter;
    $('[data-idea-name]').textContent = name;
    $('[data-idea-play]').textContent = rules;
  }
  for (const t of times) t.addEventListener('click', () => {
    if (+t.dataset.duration !== minutes) { minutes = +t.dataset.duration; turn = 0; paint(); }
  });
  $('[data-idea-next]').addEventListener('click', () => { turn++; paint(); });
  return data => {
    let alphabet = '';
    try {
      const known = JSON.parse(data['bukwosha_treker' + suffix] || '{}');
      alphabet = Object.keys(known).filter(l => /^[А-ЯЁ]$/.test(l)).join('');
    } catch { /* An empty tracker is fine. */ }
    if (alphabet !== letters) { letters = alphabet; paint(); }
  };
}

export function startExtras(root, suffix) {
  if (!root) return () => {};
  const buttons = [...root.querySelectorAll('[data-tool]')];
  const box = root.querySelector('[data-tool-window]');
  const title = root.querySelector('[data-tool-title]');
  const status = root.querySelector('[data-tool-status]');
  const panels = new Map(buttons.map(b => [b, root.querySelector('#' + b.getAttribute('aria-controls'))]));
  const initialized = new Map();
  let current, source = {}, update;
  function close() {
    if (!current) return;
    const previous = current;
    current = update = null;
    box.hidden = true;
    panels.get(previous).hidden = true;
    previous.setAttribute('aria-expanded','false');
    previous.focus({preventScroll:true});
    previous.scrollIntoView?.({block:'nearest'});
  }
  function refresh() {
    try { update?.(source); }
    catch { status.textContent = 'Не удалось показать занятие. Закройте карточку и откройте снова.'; }
  }
  async function toggle(button) {
    if (button === current) return close();
    current = button;
    update = null;
    for (const [b,panel] of panels) {
      b.setAttribute('aria-expanded', String(b === current));
      panel.hidden = b !== current;
    }
    box.hidden = false;
    title.textContent = button.querySelector('b').textContent;
    status.textContent = 'Открываем…';
    title.focus({preventScroll:true});
    box.scrollIntoView?.({block:'start'});
    const panel = panels.get(button);
    try {
      if (!initialized.has(button)) {
        const init = async () => {
          if (button.dataset.tool === 'sky') return (await import('./family-sky.js')).startSky(panel, suffix);
          if (button.dataset.tool === 'schedule') return (await import('./family-schedule.js')).startSchedule(panel);
          return startIdeas(panel, suffix);
        };
        initialized.set(button, init());
      }
      const render = await initialized.get(button);
      if (button !== current) return;
      status.textContent = '';
      update = render;
      refresh();
    } catch {
      initialized.delete(button);
      if (button === current) status.textContent = 'Не удалось загрузить. Проверьте связь и откройте ещё раз.';
    }
  }
  for (const b of buttons) b.addEventListener('click', () => toggle(b));
  root.querySelector('[data-tool-close]').addEventListener('click', close);
  root.addEventListener('keydown', e => {
    if (e.key === 'Escape' && current) { e.stopPropagation(); close(); }
  });
  return data => { source = data; refresh(); };
}

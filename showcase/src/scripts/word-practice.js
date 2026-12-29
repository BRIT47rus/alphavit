function shuffled(items) {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function element(tag, text, className) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (className) el.className = className;
  return el;
}

function button(label, action, primary = false) {
  const el = element('button', label, primary ? 'wp-main' : '');
  el.type = 'button';
  el.onclick = action;
  return el;
}

function printWords(title, words) {
  const sheets = element('div', '', 'wp-paper');
  const pages = Math.ceil(words.length / 10);
  const perPage = Math.ceil(words.length / pages);
  for (let i = 0; i < pages; i++) {
    const page = element('div', '', 'wp-sheet');
    const banner = element('div', '', 'wp-banner');
    const cat = element('img');
    cat.src = '/img/games/slovarnye-slova.webp';
    cat.alt = '';
    banner.append(cat, element('strong', title), element('span', (i + 1) + ' / ' + pages));
    page.append(banner, element('p', 'Имя _____________________________________      Дата ___________________'),
      element('p', 'Прочитай слово, закрой образец и вставь буквы. Затем закрой обе подсказки и напиши слово по памяти. Сверь с образцом.'));
    const table = element('table');
    const head = table.createTHead().insertRow();
    for (const label of ['Образец', 'Вставь буквы', 'Напиши по памяти']) head.append(element('th', label));
    const body = table.createTBody();
    for (const marked of words.slice(i * perPage, (i + 1) * perPage)) {
      const row = body.insertRow();
      const sample = row.insertCell(), gap = row.insertCell();
      row.insertCell().append(element('div', '', 'wp-line'));
      for (let k = 0; k < marked.length; k++) {
        if (marked[k] === '+') {
          sample.append(element('strong', marked[++k]));
          gap.append(element('span', '', 'wp-gap'));
        } else {
          sample.append(marked[k]);
          gap.append(marked[k]);
        }
      }
      if (sample.textContent.length > 10) row.className = 'wp-long';
    }
    page.append(table, element('p', 'Составь предложение с одним из слов.'), element('div', '', 'wp-line'),
      element('small', 'Буквоша   ·   Словарные слова   ·   bukwosha.ru'));
    sheets.append(page);
  }
  document.querySelector('.wp-paper')?.remove();
  document.body.append(sheets);
  document.body.classList.add('wp-print');
  window.addEventListener('afterprint', () => {
    document.body.classList.remove('wp-print');
    sheets.remove();
  }, { once: true });
  window.print();
}

function exerciseWords(rows) {
  return rows.map(([raw, key]) => raw.replaceAll('-', '').replace(key, key.replace(/./g, '+$&')));
}

function startPractice(root) {
  const { sets: wordSets, lists } = JSON.parse(document.getElementById('wp-data').textContent);
  const grades = root.dataset.grades.split(',');
  const modes = ['Запомни', 'Вставь букву', 'Собери слово', 'Диктант'];
  const settings = element('div');
  const panel = element('div', '', 'wp-panel');
  const audio = new Audio();
  let grade = grades[0], mode = 0, queue, missed, index;
  const group = (name, labels, change) => {
    const row = element('div', '', 'wp-row');
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', name);
    labels.forEach((label, i) => {
      const option = button(label, () => {
        if (option.getAttribute('aria-pressed') === 'true') return;
        for (const other of row.children) other.setAttribute('aria-pressed', String(other === option));
        change(i);
        restart();
      });
      option.setAttribute('aria-pressed', String(i === 0));
      row.append(option);
    });
    settings.append(row);
  };
  if (grades.length > 1) group('Класс', grades.map(n => n + ' класс'), i => { grade = grades[i]; });
  group('Тренажёр', modes, i => { mode = i; });
  const printing = element('div', '', 'wp-printing');
  printing.id = 'print-words';
  const options = element('select');
  options.setAttribute('aria-label', 'Слова для печати');
  const printButton = button('Распечатать А4', () => {
    audio.pause();
    const current = options.value === 'set';
    const words = current ? exerciseWords(queue) : options.value === 'missed' ? exerciseWords(missed) : lists[grade];
    const topic = current ? root.dataset.topic || 'Слова занятия' : options.value === 'missed' ? 'Трудные слова' : 'Словарные слова';
    printWords(topic + ' · ' + grade + ' класс', words);
  }, true);
  printing.append(element('strong', 'Лист для занятия'), options, printButton,
    element('small', 'Образец, пропуски и строки для письма. В окне печати можно сохранить PDF.'));
  root.replaceChildren(settings, panel, printing);
  document.addEventListener('visibilitychange', () => { if (document.hidden) audio.pause(); });
  window.addEventListener('pagehide', () => audio.pause());

  function restart(items = wordSets[grade]) {
    queue = shuffled(items);
    missed = [];
    index = 0;
    options.replaceChildren(new Option('Этот раунд · ' + queue.length + ' сл.', 'set'),
      new Option(grade + ' класс · все ' + lists[grade].length + ' сл.', 'grade'));
    render();
  }

  function render(moveFocus = false) {
    audio.pause();
    const status = element('div', '', 'wp-count');
    status.tabIndex = -1;
    panel.replaceChildren(status);
    if (index === queue.length) {
      status.textContent = 'Готово! Верно ' + (index - missed.length) + ' из ' + index;
      panel.append(element('strong', missed.length
        ? 'Ещё разок — ' + missed.map(([parts]) => parts.replaceAll('-', '')).join(', ')
        : 'Все слова написаны правильно!'));
      if (missed.length) panel.append(button('Повторить трудные слова', () => restart(missed), true));
      panel.append(button('Новый раунд', () => restart(), !missed.length));
      status.focus({ preventScroll: true });
      return;
    }
    const [parts, key, distractor, file] = queue[index];
    const word = parts.replaceAll('-', '');
    status.textContent = 'Слово ' + (index + 1) + ' из ' + queue.length;
    const steps = element('div', '', 'wp-dots');
    queue.forEach((_, i) => steps.append(element('span', '', i <= index ? 'wp-done' : '')));
    const prompt = element('div', '', 'wp-word');
    const start = word.indexOf(key);
    const reveal = () => prompt.replaceChildren(word.slice(0, start), element('mark', key), word.slice(start + key.length));
    const actions = element('div', '', 'wp-row');
    const feedback = element('div', '', 'wp-note');
    feedback.setAttribute('role', 'status');
    const listen = button('▶ Послушать', () => {
      audio.src = '/audio/vocab/' + file + '.mp3';
      audio.play().catch(error => {
        if (error.name !== 'AbortError') feedback.textContent = 'Запись недоступна. Попробуйте ещё раз или откройте ответ.';
      });
    });
    panel.append(steps, listen, prompt, actions, feedback);
    let answered = false;
    function answer(value) {
      if (answered) return;
      answered = true;
      const correct = value.trim().toLowerCase() === word;
      if (!correct) {
        missed.push(queue[index]);
        if (missed.length === 1) options.add(new Option('Только ошибки', 'missed'));
      }
      reveal();
      feedback.textContent = correct ? 'Верно!' : 'Запомни выделенные буквы. Слово можно повторить в конце.';
      const next = button(index + 1 === queue.length ? 'Мой результат' : 'Дальше →', () => {
        index++;
        render(true);
      }, true);
      actions.replaceChildren(next);
      next.focus({ preventScroll: true });
    }

    if (mode === 1) {
      const masked = word.replace(key, '…');
      prompt.textContent = masked;
      for (const option of shuffled([key, distractor])) {
        actions.append(button(option.toUpperCase(), () => answer(masked.replace('…', option))));
      }
    } else if (mode === 2) {
      const pieces = shuffled(parts.split('-'));
      if (pieces.join('') === word) pieces.reverse();
      const picked = [];
      const undo = button('↶ Назад', () => {
        picked.pop().disabled = false;
        update();
      });
      const check = button('Проверить', () => answer(prompt.textContent), true);
      function update() {
        prompt.textContent = picked.map(el => el.textContent).join('') || '…';
        undo.disabled = !picked.length;
        check.disabled = picked.length !== pieces.length;
      }
      for (const piece of pieces) {
        const tile = button(piece, () => {
          tile.disabled = true;
          picked.push(tile);
          update();
        });
        actions.append(tile);
      }
      const controls = element('div', '', 'wp-row');
      controls.append(undo, check);
      actions.append(controls);
      update();
    } else {
      const input = element('input');
      input.setAttribute('aria-label', 'Слово под диктовку');
      input.setAttribute('autocorrect', 'off');
      input.autocomplete = 'off';
      input.spellcheck = false;
      input.maxLength = 36;
      const check = button('Проверить', () => answer(input.value), true);
      check.disabled = true;
      input.oninput = () => { check.disabled = !input.value.trim(); };
      input.onkeydown = e => {
        if (e.key !== 'Enter' || e.isComposing) return;
        e.preventDefault();
        if (!check.disabled && !e.repeat) answer(input.value);
      };
      const typeAnswer = () => {
        prompt.textContent = 'Напиши слово';
        actions.replaceChildren(input, check, button('Показать ответ', () => answer('')));
      };
      if (mode === 0) {
        input.setAttribute('aria-label', 'Напиши по памяти');
        reveal();
        actions.append(button('Спрятать слово', () => {
          typeAnswer();
          input.focus();
        }, true));
      } else {
        typeAnswer();
      }
    }
    if (moveFocus) listen.focus({ preventScroll: true });
  }
  restart();
}

document.querySelectorAll('[data-grades]').forEach(startPractice);

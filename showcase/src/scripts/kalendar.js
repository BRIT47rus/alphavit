/* Календарь занятий на 30 дней (/poleznoe/kalendar-zanyatiy-30-dney/).
   Чек-лист в статичном HTML (индексируется), JS добавляет только:
   прогресс, сохранение галочек в localStorage, печать и сброс. */

const KEY = 'bukvosha-kalendar30';

const load = () => {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? new Set(JSON.parse(raw)) : new Set();
  } catch {
    return new Set();
  }
};

if (typeof document !== 'undefined') {
  const root = document.querySelector('[data-kalendar]');
  if (root) {
    const boxes = [...root.querySelectorAll('input[data-day]')];
    const progress = document.querySelector('[data-kalendar-progress]');
    const done = load();

    const save = () => {
      try {
        localStorage.setItem(KEY, JSON.stringify([...done]));
      } catch {
        /* приватный режим - просто не сохраняем */
      }
    };

    const render = () => {
      boxes.forEach((box) => {
        box.checked = done.has(box.dataset.day);
      });
      if (progress) progress.textContent = `Готово: ${done.size} из ${boxes.length}`;
    };

    boxes.forEach((box) => {
      box.addEventListener('change', () => {
        if (box.checked) {
          done.add(box.dataset.day);
        } else {
          done.delete(box.dataset.day);
        }
        save();
        render();
      });
    });

    document.querySelector('[data-kalendar-print]')?.addEventListener('click', () => window.print());
    document.querySelector('[data-kalendar-reset]')?.addEventListener('click', () => {
      done.clear();
      save();
      render();
    });

    render();
  }
}

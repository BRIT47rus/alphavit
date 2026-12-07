/* Именная пропись (/pechat/propisi-po-imeni/): тело листа по имени.
   Один и тот же модуль работает в браузере (живой превью) и в сборке
   (пример «МИША» без JS). Имя проходит normalizeName: только русские буквы,
   поэтому вставка в разметку безопасна. */

const NAME_RE = /^[А-ЯЁ]{1,10}$/;

/* Цель Метрики imya_name - имя впервые введено и лист собрался (один раз
   на визит; цель создаётся в интерфейсе, счётчик тот же, что в main.js). */
const YM_ID = 114364041;
let imyaGoalSent = false;
const goal = (name) => {
  if (typeof window !== 'undefined' && typeof window.ym === 'function') {
    window.ym(YM_ID, 'reachGoal', name);
  }
};

export const normalizeName = (raw) => {
  const name = String(raw ?? '').trim().toLocaleUpperCase('ru-RU');
  if (!name) return { ok: false, error: 'Напишите имя русскими буквами.' };
  if (!NAME_RE.test(name)) return { ok: false, error: 'Только русские буквы, не больше 10.' };
  return { ok: true, name };
};

const sizeClass = (n) => (n > 8 ? ' sheet__trace--xlong' : n > 5 ? ' sheet__trace--long' : n > 3 ? ' sheet__trace--mid' : '');

const hintLine = (letters) =>
  `<div class="wline">${letters.map((ch) => `<span class="wline__hint">${ch}</span>`).join('')}</div>`;

const scriptLine = (letters) =>
  `<div class="wline">${letters
    .map((ch, i) => `<span class="wline__hint wline__hint--script">${i === 0 ? ch : ch.toLowerCase()}</span>`)
    .join('')}</div>`;

export const imyaBody = (name) => {
  const letters = [...name];
  return `      <p class="sheet__title">Пропись: ${name}</p>
      <p class="sheet__sub">Обведи имя по контуру, затем напиши его сам на строчках</p>
      <div class="sheet__trace sheet__trace--name${sizeClass(letters.length)}" aria-hidden="true">${letters
        .map((ch) => `<span class="trace trace--outline">${ch}</span>`)
        .join('')}</div>
      <div class="sheet__lines" aria-label="Строчки для имени ${name}">
        ${hintLine(letters)}
        ${hintLine(letters)}
        ${scriptLine(letters)}
        ${scriptLine(letters)}
      </div>
      <div class="sheet__drawbox"><span class="sheet__hint">Нарисуй себя или любимую игрушку</span></div>`;
};

if (typeof document !== 'undefined') {
  const form = document.querySelector('[data-imya-form]');
  const sheet = document.querySelector('[data-imya-sheet]');
  if (form && sheet) {
    const input = form.querySelector('input[name="name"]');
    const error = form.querySelector('[data-imya-error]');
    const body = sheet.querySelector('.sheet__body');
    const tag = sheet.querySelector('.sheet__tag');

    const render = () => {
      const res = normalizeName(input.value);
      error.textContent = res.ok ? '' : res.error;
      if (!res.ok) return;
      body.innerHTML = imyaBody(res.name);
      tag.textContent = `Пропись · ${res.name}`;
      if (!imyaGoalSent) {
        imyaGoalSent = true;
        goal('imya_name');
      }
    };

    input.addEventListener('input', render);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      render();
    });
  }
}

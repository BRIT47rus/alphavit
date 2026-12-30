// Отметки взрослого и даты отчёта общие для /treker-bukv/ и /bukva/<slug>/.
import {award, currentProfile, profile, progress, read, write} from '/kot/src/book.js';

const key = 'bukwosha_treker';
const $ = selector => document.querySelector(selector);
const grid = $('[data-treker-grid]');
const boxes = Array.from(document.querySelectorAll('[data-treker-grid] input[data-letter]'));
const add = $('[data-collect-letter]');
const count = $('[data-treker-count]');
const sticker = $('[data-letter-sticker]');
const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)');

// Старые массивы без дат не должны попасть в недельный отчёт как новые отметки.
function marks() {
  const raw = read(key);
  const entries = Array.isArray(raw) ? raw.map(letter => [letter, null]) : Object.entries(raw);
  return Object.fromEntries(entries.filter(([letter]) => /^[А-ЯЁ]$/.test(letter))
    .map(([letter, day]) => [letter, typeof day === 'string' ? day : null]));
}

function sameFamily() {
  if (currentProfile() === profile) return true;
  location.reload();
  return false;
}

function render(known) {
  const letters = Object.keys(known);
  const marked = add && add.dataset.collectLetter in known;
  sticker.textContent = (marked ? add.dataset.collectLetter : letters.at(-1)) || '★';
  count.textContent = 'Отмечено ' + letters.length + ' из 33 букв';
  if (add) {
    add.hidden = false;
    add.setAttribute('aria-disabled', String(marked));
    add.firstChild.textContent = marked ? '✓ В коллекции ' : 'Добавить ';
    return;
  }
  $('[data-letter-case]').hidden = false;
  for (const box of boxes) {
    const letter = box.dataset.letter;
    box.checked = letter in known;
    box.setAttribute('aria-label', 'Буква ' + letter);
    box.closest('label').classList.toggle('treker__cell--on', box.checked);
  }
  const next = boxes.find(box => !box.checked);
  $('[data-treker-next]').hidden = !next;
  $('[data-treker-done]').hidden = !!next;
  if (!next) return;
  const {letter, slug} = next.dataset;
  $('[data-treker-next-letter]').textContent = letter;
  const practice = $('[data-treker-practice]');
  practice.href = '/bukva/' + slug + '/';
  practice.textContent = 'Занятия с буквой ' + letter;
  const sheet = $('[data-treker-next-link]');
  sheet.href = '/pechat/propisi/bukva-' + slug + '/';
  sheet.textContent = 'Пропись с буквой ' + letter;
}

// Один полёт за раз. Даже при отмене или уходе со страницы отметка уже записана.
let stop = () => {};
function collect(source, letter) {
  if (reduced?.matches || !sticker.animate) return;
  // За первую и несколько следующих букв котёнок открывает подарок поверх страницы.
  const dialog = document.querySelector('dialog[open]');
  if (dialog) {
    const after = () => collect(source, letter);
    dialog.addEventListener('close', after, {once:true});
    stop = () => dialog.removeEventListener('close', after);
    return;
  }
  const from = source.getBoundingClientRect();
  const to = sticker.getBoundingClientRect();
  if (!from.width || !to.width || to.bottom <= 0 || to.top >= window.innerHeight) return;
  const dx = from.left + from.width / 2 - to.left - to.width / 2;
  const dy = from.top + from.height / 2 - to.top - to.height / 2;
  const token = document.createElement('span');
  token.className = 'letter-sticker letter-flying';
  token.textContent = letter;
  token.setAttribute('aria-hidden', 'true');
  token.style.left = to.left + 'px';
  token.style.top = to.top + 'px';
  document.body.append(token);
  sticker.classList.add('letter-waiting');
  const flight = token.animate([
    {transform:`translate(${dx}px,${dy}px) scale(.65) rotate(-12deg)`},
    {transform:`translate(${dx}px,${dy-14}px) scale(1.12) rotate(9deg)`, offset:.23},
    {transform:`translate(${dx*.52}px,${dy*.52-42}px) rotate(-10deg)`, offset:.56},
    {transform:'translate(0,0) scale(.88)', offset:.84},
    {transform:'scale(1.08)', offset:.94},
    {transform:'scale(1)'}
  ], {duration:820, easing:'ease-in-out'});
  const clear = () => {
    token.remove();
    sticker.classList.remove('letter-waiting');
    stop = () => {};
  };
  flight.onfinish = clear;
  stop = () => { flight.cancel(); clear(); };
}

function change(letter, checked, source) {
  if (!sameFamily()) return;
  const known = marks();
  if (checked === (letter in known)) return render(known);
  stop();
  if (checked) {
    const date = new Date();
    known[letter] = new Date(+date - date.getTimezoneOffset()*60000).toISOString().slice(0, 10);
    // progress() объединяет игру и трекер. Проверяем до записи, иначе первый подарок потеряется.
    if (!progress().known.includes(letter)) award('letter', letter);
  } else delete known[letter];
  if (!save(known) || !checked) return;
  collect(source, letter);
  if (Object.keys(known).length === 33 && typeof window.ym === 'function') {
    window.ym(114364041, 'reachGoal', 'treker_all_letters');
  }
}

function save(known) {
  write(key, known);
  document.dispatchEvent(new window.Event('family:progress'));
  const actual = marks();
  render(actual);
  if (JSON.stringify(known) === JSON.stringify(actual)) return true;
  count.textContent = 'Не удалось сохранить. Проверьте доступ к памяти браузера.';
  return false;
}

grid?.addEventListener('change', event => {
  const box = event.target;
  if (boxes.includes(box)) change(box.dataset.letter, box.checked, box.nextElementSibling);
});
add?.addEventListener('click', () => change(add.dataset.collectLetter, true, add.querySelector('span')));
$('[data-treker-reset]')?.addEventListener('click', () => {
  if (sameFamily() && window.confirm('Сбросить все отметки букв?')) {
    stop();
    save({});
  }
});
function refresh() {
  stop();
  if (sameFamily()) render(marks());
}
window.addEventListener('pageshow', refresh);
window.addEventListener('storage', refresh);
for (const event of ['scroll', 'resize', 'pagehide']) {
  window.addEventListener(event, () => stop(), {passive:true});
}
reduced?.addEventListener?.('change', () => stop());
refresh();

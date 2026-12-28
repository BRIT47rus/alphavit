// Дополнительные листы строятся из того же выпуска, что и игра.
import { esc } from './pechat-pages.mjs';
import { GS_VOWELS } from '../src/data/glasnye-soglasnye.mjs';
import { MZ_COLORS } from '../src/data/volshebnaya-mozaika.mjs';

const upper = text => esc(text.toUpperCase());
const lines = '<div class="lg-lines"></div>';
const blank = '<span class="lg-blank"></span>';
const grid = (items, cols = 2) =>
  `<div class="lg-grid" style="--cols:${cols}">${items.map(text => `<div>${text}</div>`).join('')}</div>`;
const step = (title, body) => `<div><h3>${title}</h3>${body}</div>`;
const draw = (text) => step(text, '<div class="lg-draw"></div>');
const page = (label, title, content, key = '') => `<article class="lg-paper">
  <header><b>Буквоша · ${esc(label)}</b><span>Имя __________________</span></header>
  <h2>${esc(title)}</h2>${content}
  <footer>${key ? `<small>Для проверки · ${esc(key)}</small>` : ''}<b>Как получилось? Раскрась звёзды　☆ ☆ ☆</b><span>bukwosha.ru</span></footer>
</article>`;

const variants = (titles, pages) => `<label>Выбери лист
  <select data-lg-variant>${titles.map(t => `<option>${t}</option>`).join('')}</select></label>
  ${pages.map((body,i) => `<div data-lg-option${i ? ' hidden' : ''}>${body}</div>`).join('')}`;

function letterPages(b) {
  const l = b.letter;
  const words = b.readWords.map(i => i.word.toUpperCase());
  const titles = ['Буква-сыщик', 'Слова рассыпались', 'Пропавшие буквы', 'История в картинках'];
  const sheet = (i, content, key) => page('Буква ' + l + ' · ' + (i + 1), titles[i], content, key);
  return variants(titles, [
    sheet(0, step(`Обведи все буквы ${l} и ${l.toLowerCase()}.`, grid([...b.grid].reverse().map((c,i) => i%2 ? c.toLowerCase() : c),5)) +
      step('Сколько букв ты нашёл? Запиши число или нарисуй столько же точек.',lines) +
      step(`Найди и подчеркни ${l} в словах.`,grid(words)), b.grid.filter(c => c === l).length + ' в таблице'),
    sheet(1, step('Собери по слову из букв каждой строки. Запиши слова.',b.composeWords.map(x => grid([x.letters.join(' '),blank])).join('')) +
      step('Прочитай слоги. Обведи тот, который тебе нравится.',grid(b.syllables.slice(0,6),3)) +
      draw('Нарисуй одно из собранных слов.'),b.composeWords.map(x=>x.word).join(', ')),
    sheet(2, step(`Впиши букву ${l} на место каждого пропуска.`,grid(words.map(w=>w.replaceAll(l,'_')))) +
      step('Выбери самое длинное слово. Перепиши его.',lines) + draw('Преврати большую букву в рисунок.'),
      words.join(', ')),
    sheet(3, step('Выбери два слова и обведи их.',grid(words)) +
      step('Придумай историю с этими словами. Нарисуй начало и конец.',
        '<div class="lg-pair"><div class="lg-draw"></div><div class="lg-draw"></div></div>') +
      step('Расскажи историю. Попроси взрослого записать её.',lines+lines))
  ]);
}

function soundPage(block, letter) {
  const game = block.games[0];
  const samples = game.items?.filter(x => x.target !== false).map(x => x.say || x.word)
    || game.pairs?.map(x => x.say || x.left.word)
    || game.questions.map(q => q.imgSay || q.options.filter(o => !o.correct).map(o => o.text).join(', '));
  const prompts = samples.slice(0,6);
  return page('Звук ' + letter, block.title,
    step('Повтори за взрослым. За каждый повтор закрась кружок.',
      grid(prompts.map(s => `${esc(s)}<small>○　○　○</small>`))) +
    step('Взрослый закрывает одну карточку. Что пропало? Назови по памяти.',lines) +
    draw('Нарисуй свою подсказку к одной из карточек.'));
}

const makers = {
  letters: ['Четыре игры с буквой', letterPages],
  voice: ['Повтори и запомни', soundPage],
  key: ['Восстанови шифр', s => page(s.short,'Шифр наоборот',
    step('В каждом пароле пропали буквы. Первые буквы слов подскажут ответ.',
      grid(s.items.map(it => `<small>${it.clues.map(x=>esc(x.w)).join(' · ')}</small>${[...it.answer].map((c,i)=>i%2 ? c : '_').join(' ')}`))) +
    step('Загадай своё слово. Подбери к каждой букве слово-подсказку.',lines) +
    draw('Нарисуй одну из своих подсказок.'),s.items.map(i=>i.answer).join(', '))],
  syllables: ['Слоговые пары', s => page(s.short,'Поймай два слога',
    step('Подчеркни последние слоги в каждой паре. Запиши их вместе.',
      s.items.map(({a,b})=>grid([upper(a.syl.join('·'))+' + '+upper(b.syl.join('·')),blank])).join('')) +
    step('Раздели получившиеся слова на слоги хлопками. Нарисуй по точке за каждый хлопок.',lines) +
    draw('Нарисуй один из паролей и загадай его взрослому.'),s.items.map(i=>i.answer).join(', '))],
  magic: ['Буква исчезает', s => page(s.short,'Обратное волшебство',
    step('Зачеркни первую букву. Запиши новое слово справа.',
      s.items.map(it=>grid([upper(it.answer),blank])).join('')) +
    step('Перепиши зачёркнутые буквы. Назови ещё по слову с каждой из них.',lines) +
    draw('Нарисуй пару слов до и после превращения.'),s.items.map(i=>i.w).join(', '))],
  circles: ['Слоговое эхо', s => page(s.short,'Слоговое эхо',
    step('Произнеси слог на карточке, потом всё слово. Отметь хлопки по слогам кружочками.',
      grid(s.rows.map(x=>`${upper(x.syllable)} · ${upper(x.word)}<small>○　○　○　○　○</small>`))) +
    step('Соедини карточки с одинаковым слогом. Запиши эти слоги.',lines) +
    draw('Нарисуй слово, которое легко было произнести.'))],
  houses: ['Буквы на прогулке', s => page(s.short,'Буквы на прогулке',
    step('Обведи гласные кружком, а согласные возьми в квадрат.',grid([...s.letters].reverse(),s.letters.length/2)) +
    step('Составь пары из согласной и гласной. Запиши и прочитай их.',lines+lines) +
    draw('Придумай слово с одной из пар и нарисуй его.'),'Гласные — '+s.letters.filter(l=>GS_VOWELS.includes(l)).join(', '))],
  first: ['Слова без головы', s => page(s.short,'Куда делась первая буква?',
    step('Взрослый читает слова из ключа внизу. Впиши первые буквы.',
      grid(s.items.map(it=>'_ '+upper(it.word.slice(1))))) +
    step('Назови ещё по слову на первые три буквы. Запиши или попроси взрослого.',lines) +
    draw('Нарисуй два предмета, названия которых начинаются одинаково.'),s.items.map(i=>i.word).join(', '))],
  soft: ['Две команды', s => page(s.short,'Две команды',
    step('Прочитай с помощником. Обведи твёрдый первый согласный, подчеркни мягкий.',
      grid([...s.items].reverse().map(x=>upper(x.word || x.text)),s.items.length>6 ? 3 : 2)) +
    step('Запиши по одному примеру из каждой команды.',lines) +
    draw('Придумай имена двум героям. Пусть одно начинается с твёрдого звука, другое с мягкого. Нарисуй героев.'),
    [...s.items].reverse().map(x=>x.answer==='T'?'Т':'М').join(' · '))],
  mosaic: ['Мозаика в зеркале', s => page(s.short,'Мозаика в зеркале',
    step('Раскрась буквы по ключу. Букву '+upper(s.bg)+' оставь белой. Справа нарисуй отражение левой половины.',
      `<p>${s.legend.map(l=>upper(l.letter)+' — '+esc(MZ_COLORS[l.color].name)).join('　')}</p>
       <div class="lg-pixels">${s.rows.map(row=>[...row].map((c,i)=>`<b>${i <= 7 ? upper(c) : ''}</b>`).join('')).join('')}</div>`) +
    step('Сколько клеток каждого цвета? Запиши под рисунком.',lines))],
  dz: ['Дневник занятий', () => page('Домашнее задание','Моя неделя',
    step('После занятия закрась кружок в нужном столбце.',
    `<table class="lg-week"><thead><tr><th>Задание</th>${['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(d=>`<th>${d}</th>`).join('')}</tr></thead><tbody></tbody></table>`) +
    step('Что получилось лучше всего? Запиши вместе со взрослым.',lines) +
    draw('Нарисуй любимое задание.'))],
};

export function extraSheet(id, data, letter, first = true) {
  const [label, make] = makers[id];
  return `<details class="lg-bonus"${first ? ' id="lg-extra"' : ''}>
    <summary><b>+ Лист А4</b><span>${label}</span></summary>
    <div class="lg-preview">${make(data,letter)}</div>
    <button type="button" class="btn js-only" data-lg-print>Печать / сохранить PDF</button>
  </details>`;
}

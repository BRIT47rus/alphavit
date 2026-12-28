/* «Автоматизация звуков» (2026-12-22):
   /pechat/avtomatizatsiya-zvukov/ — хаб и 9 страниц звуков (Ф, К, В, З, Т, Л, Ш, Р, С).
   На каждой странице — блоки заданий: сначала игры с озвучкой на сайте
   (js/avto.js), затем печатный лист А4 на ту же тему. Данные — src/data/avtomatizatsiya.mjs,
   картинки — src/assets/avto/ (вырезаны из присланных логопедических листов). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  esc, HOME, SECTION, head, bodyHtml, crumbsHtml, breadcrumbLd, creativeLd,
  sheetFrame, printActions, audienceLd, relatedList, prevNextLinks,
} from './pechat-pages.mjs';
import { extraSheet } from './logogames-sheets.mjs';
import { GAME_URL } from '../src/config.mjs';
import { taskVoice } from './zadanie-voice.mjs';
import { AVTO_SOUNDS, validateAvto } from '../src/data/avtomatizatsiya.mjs';

const GAME_ROOT = GAME_URL.replace(/\/$/, '');
const BASE = '/pechat/avtomatizatsiya-zvukov/';
const HUB_CRUMB = { name: 'Автоматизация звуков', url: BASE };
const GAME_NOTE = `Играть в «Буквошу» бесплатно: <b>bukwosha.ru</b>`;
const ASSETS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'assets');
const AUDIO_DIR = path.join(ASSETS_DIR, 'audio');
const WORDS_DIR = path.join(AUDIO_DIR, 'words');
const SLOGI_DIR = path.join(AUDIO_DIR, 'slogi');

validateAvto();

/* Проверка картинок на сборке. */
const collectImgs = (obj, out = new Set()) => {
  if (!obj) return out;
  if (typeof obj === 'string') {
    if (obj.startsWith('avto/') && obj.endsWith('.webp')) out.add(obj);
  } else if (Array.isArray(obj)) {
    for (const x of obj) collectImgs(x, out);
  } else if (typeof obj === 'object') {
    for (const x of Object.values(obj)) collectImgs(x, out);
  }
  return out;
};
for (const sound of AVTO_SOUNDS) {
  for (const rel of collectImgs(sound)) {
    if (!fs.existsSync(path.join(ASSETS_DIR, rel))) {
      throw new Error(`avto: нет картинки src/assets/${rel}`);
    }
  }
  for (const b of sound.blocks) {
    for (const g of b.games) {
      for (const hand of g.hands || []) collectImgs(hand);
    }
  }
}

/* ── Озвучка: записи из игры, если есть; иначе браузерный синтез речи ── */
const RU_LAT = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'zh', з: 'z', и: 'i', й: 'j', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' };
const translit = (s) => [...s.toLowerCase()].map((c) => RU_LAT[c] ?? c).join('');
const AUDIO_ALIAS = {
  'заяц': 'zayaz', 'самолёт': 'samolet', 'котёнок': 'kotenok', 'конь': 'kon', 'сапог': '',
};
const audioFile = (dir, name) => {
  if (!name) return '';
  return fs.existsSync(path.join(dir, name + '.mp3')) ? `/audio/${path.basename(dir)}/${name}.mp3` : '';
};
const audioForWord = (word) => {
  const w = String(word || '').toLowerCase();
  if (!/^[а-яё-]+$/.test(w)) return '';
  const name = Object.prototype.hasOwnProperty.call(AUDIO_ALIAS, w) ? AUDIO_ALIAS[w] : translit(w);
  return audioFile(WORDS_DIR, name);
};
const audioForSyllable = (text) => {
  const t = String(text || '').toLowerCase();
  if (!/^[а-яё]+$/.test(t)) return '';
  return audioFile(SLOGI_DIR, translit(t));
};
const u = (rel) => `/img/${rel}`;

/* ── Конфигурация интерактива (уходит в JSON внутри .az-game) ── */
const cardItem = (it) => {
  const o = { word: it.word, label: it.label || it.word };
  if (it.text) o.text = it.text;
  if (it.img) o.img = u(it.img);
  if (it.emoji) o.emoji = it.emoji;
  if (it.shadow) o.shadow = true;
  if (it.syllable) {
    o.text = it.text || it.word;
    o.say = it.say || it.word;
    const a = audioForSyllable(o.say);
    if (a) o.audio = a;
  } else if (it.say) {
    o.say = it.say;
    if (it.audio) o.audio = it.audio;
  } else {
    const a = audioForWord(it.word);
    if (a) o.audio = a;
  }
  return o;
};

const gameConfig = (g) => {
  if (g.mode === 'cards') {
    return {
      mode: 'cards',
      gesture: !!g.gesture,
      hands: (g.hands || []).map((h) => ({ label: h.label, img: u(h.img) })),
      image: g.image ? u(g.image) : '',
      items: g.items.map(cardItem),
    };
  }
  if (g.mode === 'choice') {
    return {
      mode: 'choice',
      questions: g.questions.map((q) => {
        const options = q.options.map((o) => ({
          text: o.text,
          img: o.img ? u(o.img) : '',
          ...(o.correct ? { correct: true } : {}),
        }));
        let correct = options.findIndex((o) => o.correct);
        if (correct < 0) correct = q.correct || 0;
        options.forEach((o) => { delete o.correct; });
        const out = {
          prompt: q.prompt,
          options,
          correct,
          say: q.say || '',
        };
        if (q.img) out.img = u(q.img);
        if (q.imgSay) out.imgSay = q.imgSay;
        if (q.imgAudio) out.imgAudio = q.imgAudio;
        else if (q.imgSay) {
          const a = audioForWord(q.imgSay);
          if (a) out.imgAudio = a;
        }
        if (q.say) {
          const a = audioForWord(q.say);
          const low = q.say.toLowerCase();
          if (a && /^[а-яё-]+$/.test(low)) out.audio = a;
        }
        return out;
      }),
    };
  }
  if (g.mode === 'position') {
    return {
      mode: 'position',
      sound: g.sound || 'Л',
      items: g.items.map((it) => ({
        word: it.word,
        img: u(it.img),
        pos: it.pos,
        audio: audioForWord(it.word),
      })),
    };
  }
  if (g.mode === 'match') {
    return {
      mode: 'match',
      pairs: g.pairs.map((p) => {
        const sayAudio = p.say && /^[а-яё-]+$/.test(p.say) ? audioForWord(p.say) : '';
        return {
          left: {
            word: p.left.word,
            img: p.left.img ? u(p.left.img) : '',
            audio: p.left.word ? audioForWord(p.left.word) : '',
          },
          right: {
            word: p.right.word,
            text: p.right.text || p.right.word,
            img: p.right.img ? u(p.right.img) : '',
            shadow: !!p.right.shadow,
            audio: p.right.word ? audioForWord(p.right.word) : '',
          },
          say: p.say || '',
          ...(sayAudio ? { audio: sayAudio } : {}),
        };
      }),
      rightOrder: g.rightOrder || null,
    };
  }
  if (g.mode === 'find') {
    return {
      mode: 'find',
      items: g.items.map((it) => ({
        word: it.word,
        img: u(it.img),
        target: !!it.target,
        audio: audioForWord(it.word),
      })),
    };
  }
  throw new Error(`avto: неизвестный режим игры ${g.mode}`);
};

/* ── Общие куски печатных листов ── */
const pic = (rel, cls, word, { w = 160, h = 160 } = {}) =>
  `<img class="${cls}" src="${u(rel)}" width="${w}" height="${h}" loading="lazy" decoding="async" alt="${esc(word)}">`;

const sheetTitle = (p) => `${p.title ? `<h2 class="az-sheet__title">${esc(p.title)}</h2>` : ''}${p.instruction ? `<p class="az-sheet__sub">${esc(p.instruction)}</p>` : ''}`;
const taskLine = (text) => `<p class="az-sheet__task">${esc(text)}</p>`;
const outlineLetter = (letter, cls = '') => `<span class="az-trace-letter${cls ? ' ' + cls : ''}" aria-hidden="true">${esc(letter)}</span>`;
const dots = (n) => `<span class="az-dots" aria-hidden="true">${'<i></i>'.repeat(n)}</span>`;
const writeLine = () => `<span class="az-write-line" aria-hidden="true"></span>`;

const tomPath = (i) => {
  const d = i === 0
    ? 'M5 10 H92'
    : i === 1
      ? 'M5 11 C 15 1, 25 19, 36 10 S 58 1, 70 10 S 88 19, 95 10'
      : 'M5 13 L 15 4 L 25 16 L 35 4 L 45 16 L 55 4 L 65 16 L 75 4 L 85 16 L 95 5';
  return `<svg class="az-path" viewBox="0 0 100 20" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="4 3"/></svg>`;
};

/* ── Печатные листы по layout ── */
const sheetFor = (p, sound) => {
  switch (p.layout) {
    case 'words':
      return `<div class="az-sheet az-sheet--words">
        ${sheetTitle(p)}
        <div class="az-sheet__grid az-grid--3">
${p.items.map((it) => `          <div class="az-sheet__item">
            ${pic(it.img, 'az-sheet__pic', it.word, { w: 180, h: 180 })}
            <span class="az-sheet__word">${esc(it.word)}</span>
            ${p.repeat ? dots(p.repeat) : ''}
          </div>`).join('\n')}
        </div>
      </div>`;

    case 'cards12':
      return `<div class="az-sheet az-sheet--cards12">
        ${sheetTitle(p)}
        <div class="az-sheet__grid az-grid--3 az-grid--cards">
${p.items.map((it) => `          <div class="az-sheet__card">
            ${pic(it.img, 'az-sheet__pic', it.word, { w: 180, h: 140 })}
            <span class="az-sheet__cardcap">${esc(it.word)}</span>
          </div>`).join('\n')}
        </div>
      </div>`;

    case 'zina':
      return `<div class="az-sheet az-sheet--zina">
        ${sheetTitle(p)}
        <div class="az-zina-top">
          ${pic(p.image, 'az-zina-img', 'Зина с корзиной', { w: 220, h: 260 })}
          <p class="az-zina-line">У Зины в корзине …</p>
        </div>
        <div class="az-sheet__grid az-grid--4">
${p.items.map((it) => `          <div class="az-sheet__item">
            ${pic(it.img, 'az-sheet__pic', it.word, { w: 160, h: 160 })}
            <span class="az-sheet__word">${esc(it.word)}</span>
          </div>`).join('\n')}
        </div>
      </div>`;

    case 't-tom': {
      const right = [2, 0, 3, 1].map((i) => p.items[i]);
      return `<div class="az-sheet az-sheet--t-tom">
        ${p.title ? `<h2 class="az-sheet__title">${esc(p.title)}</h2>` : ''}
        <div class="az-tom-grid">
          <div class="az-tom-cell az-tom-cell--paths">
            ${taskLine('1. Помоги коту Тому дойти до слога.')}
            <div class="az-tom-paths">
${['ТА', 'ТЭ', 'ТЫ'].map((s, i) => `              <div class="az-tom-row">
                ${pic(p.cat, 'az-tom-cat', 'Кот Том', { w: 120, h: 120 })}
                ${tomPath(i)}
                <span class="az-syll-pill az-syll-pill--${i}">${s}</span>
              </div>`).join('\n')}
            </div>
          </div>
          <div class="az-tom-cell az-tom-cell--match">
            ${taskLine('2. Соедини картинки со звуком Т в начале слова с их тенью.')}
            <div class="az-tom-match">
              <div class="az-tom-col">
${p.items.map((it) => `                ${pic(it.img, 'az-tom-shadowpic', it.word, { w: 120, h: 120 })}`).join('\n')}
              </div>
              <div class="az-tom-col">
${right.map((it) => `                ${pic(it.shadow, 'az-tom-shadowpic', `Тень: ${it.word}`, { w: 120, h: 120 })}`).join('\n')}
              </div>
            </div>
          </div>
          <div class="az-tom-cell az-tom-cell--letter">
            ${taskLine('3. Раскрась букву Т.')}
            <div class="az-big-letter">${outlineLetter('Т')}</div>
          </div>
          <div class="az-tom-cell az-tom-cell--draw">
            ${taskLine('4. Дорисуй недостающие детали в картинках со звуком Т.')}
            <div class="az-tom-draw">
${p.draw.map((it) => pic(it.img, 'az-tom-drawpic', it.word, { w: 160, h: 120 })).join('\n')}
            </div>
          </div>
        </div>
      </div>`;
    }

    case 't-slova':
      return `<div class="az-sheet az-sheet--t-slova">
        ${p.title ? `<h2 class="az-sheet__title">${esc(p.title)}</h2>` : ''}
        ${taskLine('1. Автоматизация звука Т изолированно. Обведи букву Т.')}
        <div class="az-trace-row">${Array.from({ length: 8 }, () => outlineLetter('Т', 'az-trace-letter--sm')).join('')}</div>
        ${taskLine('2. Повтори слоги и назови слова.')}
        <div class="az-syl-list">
${p.syllWords.map((it) => `          <div class="az-syl-line">
            <span class="az-syl-reps">${Array.from({ length: 5 }, () => `<i>${it.syllable}</i>`).join('')}</span>
            ${pic(it.img, 'az-syl-pic', it.word, { w: 140, h: 100 })}
          </div>`).join('\n')}
        </div>
        ${taskLine('3. Обведи только те предметы, в которых есть звук Т.')}
        <div class="az-sheet__grid az-grid--4 az-grid--tight">
${p.items.map((it) => `<div class="az-sheet__item">${pic(it.img, 'az-sheet__pic', it.word, { w: 140, h: 110 })}</div>`).join('\n')}
        </div>
        ${taskLine('4. Составь предложение по картинкам.')}
        <div class="az-sheet__grid az-grid--4 az-grid--tight">
${p.panels.map((it) => `<div class="az-sheet__item">${pic(it.img, 'az-panel-pic', it.say, { w: 160, h: 110 })}${writeLine()}</div>`).join('\n')}
        </div>
      </div>`;

    case 'l-risuem':
      return `<div class="az-sheet az-sheet--l-risuem">
        ${p.title ? `<h2 class="az-sheet__title">${esc(p.title)}</h2>` : ''}
        ${taskLine('1. Произнеси правильно, дорисуй картинку.')}
        <div class="az-l-list">
${p.task1.map((it) => `          <div class="az-l-row">
            <span class="az-l-syll">${it.syll}</span>
            <span class="az-l-reps">${Array.from({ length: 5 }, () => `<i>${it.syll}</i>`).join('')}</span>
            ${pic(it.img, 'az-l-pic', it.word, { w: 140, h: 80 })}
          </div>`).join('\n')}
        </div>
        ${taskLine('2. На какой слог начинается слово?')}
        <div class="az-houses">
          <span class="az-house">ЛА</span><span class="az-house">ЛУ</span><span class="az-house">ЛО</span><span class="az-house">?</span>
        </div>
        <div class="az-sheet__grid az-grid--8">
${p.task2.map((it) => `<div class="az-sheet__item">${pic(it.img, 'az-sheet__pic az-sheet__pic--sm', it.word, { w: 120, h: 100 })}<span class="az-slot" aria-hidden="true"></span></div>`).join('\n')}
        </div>
        ${taskLine('3. Определи место звука Л в слове.')}
        <div class="az-sheet__grid az-grid--5">
${p.task3.map((it) => `<div class="az-sheet__item">${pic(it.img, 'az-sheet__pic az-sheet__pic--sm', it.word, { w: 120, h: 100 })}<span class="az-cells" aria-hidden="true"><i></i><i></i><i></i></span></div>`).join('\n')}
        </div>
        ${taskLine('4. Закончи предложение.')}
        <div class="az-l-task4">
          <div class="az-l-sentences">
${p.task4.map((it) => `<p>${esc(it.sentence.replace('…', '____________________.'))}</p>`).join('\n')}
          </div>
          <div class="az-l-task4-pics">
${p.task4.map((it) => `<div class="az-l-task4-item">${pic(it.img, 'az-l-task4-pic', it.word, { w: 120, h: 90 })}</div>`).join('\n')}
          </div>
        </div>
      </div>`;

    case 'l-maze':
      return `<div class="az-sheet az-sheet--l-maze">
        ${p.title ? `<h2 class="az-sheet__title">${esc(p.title)}</h2>` : ''}
        <ol class="az-sheet__tasks">
          <li>Пройди по лабиринту, назови слова правильно.</li>
          <li>Назови предметы ласково.</li>
          <li>Поиграй в «жадину»: «Моя колонна. Мой половник…»</li>
          <li>Переверни листок и вспомни, какие предметы были изображены.</li>
        </ol>
        ${pic(p.image, 'az-maze-img', 'Лабиринт со звуком Л', { w: 900, h: 1300 })}
      </div>`;

    case 'l-flowers':
      return `<div class="az-sheet az-sheet--l-flowers">
        ${sheetTitle(p)}
        <div class="az-duo">
          ${pic(p.image, 'az-duo-img az-duo-img--flower', 'Светлана собирает цветы', { w: 220, h: 220 })}
          <p class="az-duo-text">Светлана собирала на лугу …</p>
        </div>
        <div class="az-sheet__grid az-grid--3 az-grid--tight">
${p.items.map((it) => `          <div class="az-sheet__item">
            ${pic(it.img, 'az-flower-pic', it.word, { w: 140, h: 110 })}
            <span class="az-sheet__word">${esc(it.word)}</span>
            <span class="az-checkpair" aria-hidden="true">Л / Л’</span>
          </div>`).join('\n')}
        </div>
      </div>`;

    case 'l-space':
      return `<div class="az-sheet az-sheet--l-space">
        ${sheetTitle(p)}
        <div class="az-duo az-duo--space">
          ${pic(p.image, 'az-duo-img az-duo-img--astronaut', 'Космонавт Володя', { w: 180, h: 200 })}
          <p class="az-duo-text">В космосе Володя увидел …</p>
        </div>
        <div class="az-sheet__grid az-grid--3 az-grid--tight">
${p.items.map((it) => `          <div class="az-sheet__item">
            ${pic(it.img, 'az-space-pic', it.word, { w: 140, h: 100 })}
            <span class="az-sheet__word">${esc(it.word)}</span>
            ${writeLine()}
          </div>`).join('\n')}
        </div>
      </div>`;

    case 'l-shelf':
      return `<div class="az-sheet az-sheet--l-shelf">
        ${sheetTitle(p)}
        ${pic(p.image, 'az-shelf-img', 'Полка с предметами', { w: 700, h: 960 })}
      </div>`;

    case 'l-sentences':
      return `<div class="az-sheet az-sheet--l-sentences">
        ${sheetTitle(p)}
        <div class="az-sheet__grid az-grid--5 az-grid--tight">
${p.items.map((it) => `          <div class="az-sheet__item">
            ${pic(it.img, 'az-panel-pic', it.say, { w: 180, h: 140 })}
            ${writeLine()}
          </div>`).join('\n')}
        </div>
      </div>`;

    case 'l-schema': {
      const refs = p.items.map((x) => x.word).join(', ');
      return `<div class="az-sheet az-sheet--l-schema">
        ${sheetTitle(p)}
        <div class="az-schema-cols">
          <div class="az-schema-col"><span class="az-schema-cap">звук в начале слова</span><span class="az-schema-cells"><i class="is-on"></i><i></i><i></i></span></div>
          <div class="az-schema-col"><span class="az-schema-cap">звук в середине слова</span><span class="az-schema-cells"><i></i><i class="is-on"></i><i></i></span></div>
          <div class="az-schema-col"><span class="az-schema-cap">звук в конце слова</span><span class="az-schema-cells"><i></i><i></i><i class="is-on"></i></span></div>
        </div>
        <div class="az-sheet__grid az-grid--4 az-grid--tight">
${p.items.map((it) => `<div class="az-sheet__item">${pic(it.img, 'az-schema-pic', it.word, { w: 140, h: 110 })}</div>`).join('\n')}
        </div>
        <p class="az-refwords"><b>Слова для справок:</b> ${esc(refs)}.</p>
      </div>`;
    }

    case 'ritm':
      return `<div class="az-sheet az-sheet--ritm">
        ${sheetTitle(p)}
        <div class="az-ritm-layout">
          <div class="az-ritm-grid">
${p.items.map((it) => `            <div class="az-ritm-item">
              <span class="az-ritm-circle">${pic(it.img, 'az-ritm-pic', it.word, { w: 140, h: 140 })}</span>
              <span class="az-sheet__word">${esc(it.word)}</span>
            </div>`).join('\n')}
          </div>
          <div class="az-ritm-hands">
${p.hands.map((h) => `            <div class="az-ritm-hand">${pic(h.img, 'az-hand-pic', h.label, { w: 140, h: 140 })}<span>${esc(h.label)}</span></div>`).join('\n')}
          </div>
        </div>
      </div>`;

    case 'sh-prepositions': {
      const preps = ['в', 'на', 'к', 'под', 'между', 'за', 'у', 'от'];
      const blank = (s) => {
        for (const prep of ['между', 'под', 'на', 'за', 'от', 'к', 'в', 'у']) {
          const re = new RegExp(`(^|\\s)${prep}(?=\\s|$)`, 'u');
          if (re.test(s)) return s.replace(re, '$1____');
        }
        return s;
      };
      return `<div class="az-sheet az-sheet--sh-preps">
        ${sheetTitle(p)}
        ${pic(p.image, 'az-preps-img', 'Кошка и шкаф: предлоги', { w: 1000, h: 560 })}
        <div class="az-preps-list">
${p.sentences.map((s, i) => `<p><b>${i + 1}.</b> ${esc(blank(s))}</p>`).join('\n')}
        </div>
        <p class="az-refwords"><b>Слова для справок:</b> ${preps.join(', ')}.</p>
      </div>`;
    }

    case 'r-raya':
      return `<div class="az-sheet az-sheet--r-raya">
        ${sheetTitle(p)}
        <div class="az-duo">
          ${pic(p.image, 'az-duo-img az-duo-img--raya', 'Девочка Рая', { w: 220, h: 240 })}
          <p class="az-duo-text">Рая рада …</p>
        </div>
        <div class="az-sheet__grid az-grid--4 az-grid--tight">
${p.items.map((it) => `          <div class="az-sheet__item">
            ${pic(it.img, 'az-sheet__pic az-sheet__pic--sm', it.word, { w: 140, h: 120 })}
            <span class="az-sheet__word">${esc(it.word)}</span>
            ${writeLine()}
          </div>`).join('\n')}
        </div>
      </div>`;

    case 'r-extra':
      return `<div class="az-sheet az-sheet--r-extra">
        ${sheetTitle(p)}
        <div class="az-extra-rows">
${p.rows.map((row) => `          <div class="az-extra-row">
${row.map((it) => `<span class="az-extra-cell">${pic(it.img, 'az-extra-pic', it.word, { w: 150, h: 120 })}</span>`).join('\n')}
          </div>`).join('\n')}
        </div>
      </div>`;

    case 's-pairs': {
      const rightOrder = p.rightOrder || p.items.map((_, i) => i);
      return `<div class="az-sheet az-sheet--s-pairs">
        ${sheetTitle(p)}
        <div class="az-pairs-cols">
          <div class="az-pairs-col">
${p.items.map((it) => `            <div class="az-pair-left">${pic(it.img, 'az-pair-pic', it.one, { w: 100, h: 100 })}<span>${esc(it.one)}</span></div>`).join('\n')}
          </div>
          <div class="az-pairs-col az-pairs-col--right">
${rightOrder.map((i) => `            <div class="az-pair-right">${esc(p.items[i].many)}</div>`).join('\n')}
          </div>
        </div>
      </div>`;
    }

    case 's-laskovo':
      return `<div class="az-sheet az-sheet--s-laskovo">
        ${sheetTitle(p)}
        <div class="az-duo az-duo--owls">
          ${pic(p.image, 'az-duo-img az-duo-img--owls', 'Сова и совёнок', { w: 220, h: 200 })}
          <p class="az-duo-text">У совы сахар, у совёнка сахарок.</p>
        </div>
        <div class="az-lask-grid">
${p.items.map((it) => `          <div class="az-lask-cell">
            <div class="az-lask-pics">
              ${pic(it.imgBig, 'az-lask-big', it.big, { w: 120, h: 100 })}
              <span class="az-lask-arrow" aria-hidden="true">→</span>
              ${pic(it.imgSmall, 'az-lask-small', it.small, { w: 120, h: 100 })}
            </div>
            <p class="az-lask-sentence">У совы ____________, у совёнка ____________.</p>
          </div>`).join('\n')}
        </div>
        <p class="az-refwords"><b>Слова для справок:</b> ${esc(p.items.map((x) => `${x.big} — ${x.small}`).join(', '))}.</p>
      </div>`;

    default:
      throw new Error(`avto: неизвестный layout ${p.layout}`);
  }
};

const AVTO_OG = '/img/og/og-avtomatizatsiya-zvukov.jpg';
const AVTO_OG_ALT = 'Автоматизация звуков: игры с озвучкой и листы А4 для детей';

/* ── Склонения ── */
const plural = (n, one, few, many) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? one : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? few : many}`;
const pluralBlocks = (n) => plural(n, 'блок', 'блока', 'блоков');
const pluralIssues = (n) => plural(n, 'выпуск', 'выпуска', 'выпусков');

/* ── Выпуски: блоки звука собираются в выпуски (sound.issues); по умолчанию — один выпуск ── */
const issuesFor = (sound) => {
  const src = sound.issues || [{ title: `Задания на звук ${sound.letter}`, lead: '', blocks: sound.blocks.map((b) => b.id) }];
  const seen = new Set();
  const out = src.map((iss, i) => {
    const blocks = iss.blocks.map((id) => {
      const b = sound.blocks.find((x) => x.id === id);
      if (!b) throw new Error(`avto: в выпуске ${sound.slug} нет блока ${id}`);
      if (seen.has(id)) throw new Error(`avto: блок ${id} в ${sound.slug} попал в два выпуска`);
      seen.add(id);
      return b;
    });
    return { n: i + 1, title: iss.title, lead: iss.lead || '', url: `${BASE}${sound.slug}/vypusk-${i + 1}/`, blocks };
  });
  if (seen.size !== sound.blocks.length) throw new Error(`avto: не все блоки ${sound.slug} попали в выпуски`);
  return out;
};
const blockKey = (sound, b) => `${sound.slug}/${b.id}`;
const doneList = (sound, blocks) => esc(JSON.stringify(blocks.map((b) => [blockKey(sound, b), b.games.length])));

/* Один блок: игры на сайте, затем лист для печати. */
const blockHtml = (sound, b, withVoiceScript) => {
  const gamesHtml = b.games.map((g, gi) => {
    const cfg = JSON.stringify(gameConfig(g)).replace(/</g, '\\u003c');
    return `          <div class="az-game-wrap">
            <h3 class="az-game__title">${esc(g.title)}</h3>
            <p class="az-game__hint">${esc(g.hint || '')}</p>
            <div class="az-game" data-az-game data-az-gi="${gi}" data-mode="${g.mode}">
              <script type="application/json" data-az-config>${cfg}</script>
              <noscript><p class="subscribe__note">Игра работает с включённым JavaScript. Печатный лист — ниже на этой странице.</p></noscript>
            </div>
          </div>`;
  }).join('\n');
  return `      <section class="az-block" id="az-${b.id}" data-az-block-key="${blockKey(sound, b)}" data-az-games="${b.games.length}">
        <div class="section-card accent-edge--gold az-block__game" aria-labelledby="az-${b.id}-title">
          <div class="az-block__head">
            <h2 id="az-${b.id}-title">${esc(b.title)}</h2>
            <span class="az-block__done" data-az-blockdone="${blockKey(sound, b)}" data-az-games="${b.games.length}" hidden>★ Блок пройден</span>
          </div>
          <p class="pb-lead">${esc(b.lead)}</p>
${gamesHtml}
          ${taskVoice(`zadanie-avto-${sound.slug}-${b.id}`, b.taskVoice, withVoiceScript)}
        </div>

        ${extraSheet('voice', b, sound.letter, withVoiceScript)}

        <section class="section-card az-sheet-holder" aria-label="Лист для печати: ${esc(b.title)}">
          <h2 class="visually-hidden">Лист для печати</h2>
          <div class="az-variant" role="group" aria-label="Вариант листа для печати">
            <span class="az-variant__label">Лист для печати:</span>
            <button class="btn btn--outline is-active" type="button" data-az-variant="color" aria-pressed="true">🎨 Цветной</button>
            <button class="btn btn--outline" type="button" data-az-variant="bw" aria-pressed="false">✏️ Чёрно-белый</button>
          </div>
          ${sheetFrame(`Логопедия · звук ${sound.letter}`, sheetFor(b.print, sound), GAME_ROOT, GAME_NOTE)}
          <div class="pechat-actions">
            <button class="btn js-only" type="button" data-az-print>Распечатать этот лист</button>
            <button class="btn btn--outline js-only" type="button" data-share>Поделиться</button>
            <a class="btn btn-cta" href="${GAME_ROOT}" target="_blank" rel="noopener">Открыть игру «Буквоша»</a>
          </div>
          <p class="subscribe__note">В окне печати выберите «Сохранить как PDF», чтобы скачать лист файлом.</p>
        </section>
      </section>`;
};

const pagerHtml = ({ heading, prevUrl, prevLabel, nextUrl, nextLabel, allUrl, allLabel }) => `
      <section class="section-card accent-edge--gold" aria-labelledby="az-more">
        <h2 id="az-more">${esc(heading)}</h2>
        <div class="btn-row">
          ${prevUrl ? `<a class="btn btn--outline" href="${prevUrl}">← ${esc(prevLabel)}</a>` : ''}
          <a class="btn" href="${allUrl}">${esc(allLabel)}</a>
          ${nextUrl ? `<a class="btn btn--outline" href="${nextUrl}">${esc(nextLabel)} →</a>` : ''}
        </div>
      </section>`;

/* ── Страница выпуска: /pechat/avtomatizatsiya-zvukov/<звук>/vypusk-N/ ── */
const issuePage = (site, sound, issue, issues) => {
  const { url } = issue;
  const soundUrl = `${BASE}${sound.slug}/`;
  const items = [HOME, SECTION, HUB_CRUMB, { name: sound.short, url: soundUrl }, { name: `Выпуск ${issue.n}`, url }];
  const title = `${sound.short}. Выпуск ${issue.n}: ${issue.title} | Буквоша`;
  const description = `${sound.title}, выпуск ${issue.n} «${issue.title}»: ${pluralBlocks(issue.blocks.length)}. Игры с озвучкой и листы А4 для детей 4–7 лет. Пройденные блоки зажигают гирлянду.`;
  const prev = issues[issue.n - 2];
  const next = issues[issue.n];
  const lights = issue.blocks.map((b) => `<i class="az-light" data-az-light="${blockKey(sound, b)}" data-az-games="${b.games.length}" title="${esc(b.title)}" aria-hidden="true"></i>`).join('');
  const anchors = issue.blocks.map((b, i) => `<a href="#az-${b.id}">${i + 1}. ${esc(b.title)}</a>`).join('\n          ');
  const blocksHtml = issue.blocks.map((b, i) => blockHtml(sound, b, i === 0)).join('\n\n');
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel az-hero az-hero--issue" data-az-issue-blocks="${doneList(sound, issue.blocks)}">
        <span class="az-hero__letter" aria-hidden="true">${esc(sound.letter)}</span>
        <p class="az-issue-tag">${esc(sound.title)} · выпуск ${issue.n}</p>
        <h1>${esc(issue.title)}</h1>
        <p class="lead">${esc(issue.lead || sound.lead)}</p>
        <div class="az-garland" role="img" aria-label="Гирлянда: пройденные блоки выпуска">${lights}</div>
        <p class="az-garland__count" data-az-count-text></p>
        <p class="az-sticker" data-az-sticker hidden>🏅 Выпуск ${issue.n} пройден! Наклейка твоя</p>
        <div class="btn-row">
          <a class="btn btn-cta" href="#az-${issue.blocks[0].id}">Начать блок 1</a>
          <a class="btn btn--outline" href="${soundUrl}">Все выпуски</a>
        </div>
      </div>

      <nav class="section-card az-block-nav" aria-label="Блоки выпуска ${issue.n}">
        <h2 class="visually-hidden">Блоки выпуска</h2>
        <p class="az-block-nav__title">Блоки выпуска ${issue.n}:</p>
        <div class="az-block-nav__links">
          ${anchors}
        </div>
      </nav>

${blocksHtml}
${pagerHtml({
    heading: `Выпуски звука ${sound.letter}`,
    prevUrl: prev && prev.url, prevLabel: prev && `Выпуск ${prev.n}`,
    nextUrl: next && next.url, nextLabel: next && `Выпуск ${next.n}`,
    allUrl: soundUrl, allLabel: 'Все выпуски',
  })}

${relatedList([
    [BASE, 'Автоматизация звуков: все звуки', '9 звуков, игры с озвучкой и листы А4'],
    ['/pechat/logopediya/', 'Логопедия: все материалы', 'гимнастика, чистоговорки, слова и кружочки'],
    ['/pechat/kruzhochki/', 'Логопедические кружочки', 'слоги и картинки для звуков Р, Л, С, Ш'],
    ['/pechat/pervyj-zvuk/', 'Определи первый звук по картинке', 'онлайн-игра и листы А4 на звуки'],
  ])}

      <section class="section-card section-card--dark" aria-labelledby="az-note">
        <h2 id="az-note">Важно знать</h2>
        <p>Материалы подходят для домашних занятий и «речевой зарядки». Они не заменяют логопеда: если звук не получается после месяца занятий, ребёнку больше 5,5–6 лет или вас что-то беспокоит — покажите ребёнка специалисту.</p>
        <div class="btn-row">
          <a class="btn btn-cta" href="/bukvosha/">Играть в «Буквошу»</a>
          <a class="btn btn--outline" href="/pechat/">Все материалы для печати</a>
        </div>
      </section>`;

  return {
    url,
    dist: `pechat/avtomatizatsiya-zvukov/${sound.slug}/vypusk-${issue.n}/index.html`,
    html: head({
      site, url, title, description,
      keywords: `автоматизация звука ${sound.letter.toLowerCase()}, выпуск ${issue.n} звук ${sound.letter.toLowerCase()}, игры со звуком ${sound.letter.toLowerCase()}, лист а4 звук ${sound.letter.toLowerCase()}`,
      ogType: 'article',
      ogImage: AVTO_OG, ogAlt: AVTO_OG_ALT,
      links: prevNextLinks(site, prev && prev.url, next && next.url),
      jsonld: [
        creativeLd(site, url, `${sound.title}. Выпуск ${issue.n}`, description, null),
        breadcrumbLd(site, items),
        {
          '@context': 'https://schema.org', '@type': 'ItemList',
          itemListElement: issue.blocks.map((b, i) => ({
            '@type': 'ListItem', position: i + 1, name: b.title, url: `${site}${url}#az-${b.id}`,
          })),
        },
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/avto.js" defer></script>\n  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── Страница звука: оглавление выпусков ── */
const soundPage = (site, sound, idx) => {
  const url = `${BASE}${sound.slug}/`;
  const prev = idx > 0 ? `${BASE}${AVTO_SOUNDS[idx - 1].slug}/` : '';
  const next = idx < AVTO_SOUNDS.length - 1 ? `${BASE}${AVTO_SOUNDS[idx + 1].slug}/` : '';
  const issues = issuesFor(sound);
  const nBlocks = sound.blocks.length;
  const items = [HOME, SECTION, HUB_CRUMB, { name: sound.short, url }];
  const title = `${sound.title}: выпуски, игры и печать А4 | Буквоша`;
  const description = `Автоматизация звука ${sound.letter}: ${pluralIssues(issues.length)}, ${pluralBlocks(nBlocks)}. Игры с озвучкой на сайте и печатные листы А4 для детей 4–7 лет — слоги, слова и предложения.`;
  const cards = issues.map((iss) => `
          <li class="az-issue-card" data-az-issue-blocks="${doneList(sound, iss.blocks)}">
            <a class="az-issue-card__link" href="${iss.url}">
              <span class="az-issue-card__num" aria-hidden="true">${iss.n}</span>
              <span class="az-issue-card__body">
                <b class="az-issue-card__title">Выпуск ${iss.n}. ${esc(iss.title)}</b>
                <span class="az-issue-card__note">${esc(iss.lead || iss.blocks.map((b) => b.title).join(' · '))}</span>
                <span class="az-issue-card__meta">${pluralBlocks(iss.blocks.length)} · игры и печать А4</span>
                <span class="az-issue-card__bar" aria-hidden="true"><i data-az-issue-fill></i></span>
              </span>
              <span class="az-issue-card__stamp" data-az-issue-stamp hidden aria-hidden="true">🏅</span>
            </a>
          </li>`).join('\n');
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel az-hero">
        <span class="az-hero__letter" aria-hidden="true">${esc(sound.letter)}</span>
        <h1>${esc(sound.title)}</h1>
        <p class="lead">${esc(sound.lead)}</p>
        <p class="pechat-hero__chips" aria-label="Коротко о странице">
          <span>${pluralIssues(issues.length)}</span>
          <span>${pluralBlocks(nBlocks)}</span>
          <span>печать А4</span>
        </p>
        <div class="btn-row">
          <a class="btn btn-cta" href="${issues[0].url}">Начать выпуск 1</a>
          <a class="btn btn--outline" href="${BASE}">Все звуки</a>
        </div>
      </div>

      <section class="section-card accent-edge--gold" id="issues" aria-labelledby="issues-title">
        <h2 id="issues-title">Выпуски звука ${esc(sound.letter)}</h2>
        <p class="pb-lead">Каждый выпуск — набор блоков. В блоке сначала игра на сайте с озвучкой, потом лист для печати. Пройденные блоки и выпуски отмечаются наклейками.</p>
        <ul class="az-issue-list">${cards}
        </ul>
      </section>

${pagerHtml({
    heading: 'Другие звуки',
    prevUrl: prev, prevLabel: prev ? AVTO_SOUNDS[idx - 1].short : '',
    nextUrl: next, nextLabel: next ? AVTO_SOUNDS[idx + 1].short : '',
    allUrl: BASE, allLabel: 'Все звуки',
  })}

${relatedList([
    [BASE, 'Автоматизация звуков: все звуки', '9 звуков, игры с озвучкой и листы А4'],
    ['/pechat/logopediya/', 'Логопедия: все материалы', 'гимнастика, чистоговорки, слова и кружочки'],
    ['/pechat/kruzhochki/', 'Логопедические кружочки', 'слоги и картинки для звуков Р, Л, С, Ш'],
    ['/pechat/pervyj-zvuk/', 'Определи первый звук по картинке', 'онлайн-игра и листы А4 на звуки'],
  ])}

      <section class="section-card section-card--dark" aria-labelledby="az-note">
        <h2 id="az-note">Важно знать</h2>
        <p>Материалы подходят для домашних занятий и «речевой зарядки». Они не заменяют логопеда: если звук не получается после месяца занятий, ребёнку больше 5,5–6 лет или вас что-то беспокоит — покажите ребёнка специалисту.</p>
        <div class="btn-row">
          <a class="btn btn-cta" href="/bukvosha/">Играть в «Буквошу»</a>
          <a class="btn btn--outline" href="/pechat/">Все материалы для печати</a>
        </div>
      </section>`;

  return {
    url,
    dist: `pechat/avtomatizatsiya-zvukov/${sound.slug}/index.html`,
    html: head({
      site, url, title, description,
      keywords: `автоматизация звука ${sound.letter.toLowerCase()}, игры со звуком ${sound.letter.toLowerCase()}, логопедические задания на звук ${sound.letter.toLowerCase()}, лист а4 звук ${sound.letter.toLowerCase()}, ${sound.short.toLowerCase()} задания для детей`,
      ogType: 'article',
      ogImage: AVTO_OG, ogAlt: AVTO_OG_ALT,
      links: prevNextLinks(site, prev, next),
      jsonld: [
        creativeLd(site, url, sound.title, description, null),
        breadcrumbLd(site, items),
        {
          '@context': 'https://schema.org', '@type': 'ItemList',
          itemListElement: issues.map((iss, i) => ({ '@type': 'ListItem', position: i + 1, name: iss.title, url: site + iss.url })),
        },
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/avto.js" defer></script>\n  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── Хаб /pechat/avtomatizatsiya-zvukov/ ── */
const hubPage = (site) => {
  const items = [HOME, SECTION, HUB_CRUMB];
  const totalBlocks = AVTO_SOUNDS.reduce((n, s) => n + s.blocks.length, 0);
  const title = 'Автоматизация звуков: игры и листы А4 | Буквоша';
  const description = 'Автоматизация звуков Ф, К, В, З, Т, Л, Ш, Р, С: выпуски с играми с озвучкой на сайте и печатными листами А4 для детей 4–7 лет. Слоги, слова, предложения.';
  const cards = AVTO_SOUNDS.map((s) => {
    const issues = issuesFor(s);
    const firstImg = (() => {
      const g = s.blocks[0].games[0];
      const it = g.items?.[0];
      if (it?.img) return it.img;
      const p = s.blocks[0].print;
      if (p.image) return p.image;
      if (p.items?.[0]?.img) return p.items[0].img;
      if (p.rows?.[0]?.[0]?.img) return p.rows[0][0].img;
      return '';
    })();
    return `          <li class="az-sound-card">
            <a class="az-sound-card__link" href="${BASE}${s.slug}/">
              <span class="az-sound-card__badge" aria-hidden="true">${esc(s.letter)}</span>
              <span class="az-sound-card__body">
                <b class="az-sound-card__title">${esc(s.title)}</b>
                <span class="az-sound-card__note">${esc(s.note)}</span>
                <span class="az-sound-card__meta">${pluralIssues(issues.length)} · ${pluralBlocks(s.blocks.length)} · игры и печать А4</span>
              </span>
              ${firstImg ? `<img class="az-sound-card__img" src="${u(firstImg)}" width="160" height="160" loading="lazy" decoding="async" alt="">` : ''}
            </a>
          </li>`;
  }).join('\n');

  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel az-hero az-hero--hub">
        <div class="az-hero__letters" aria-hidden="true">Ф К В З Т Л Ш Р С</div>
        <h1>Автоматизация звуков: игры и листы А4</h1>
        <p class="lead">Девять целевых звуков — Ф, К, В, З, Т, Л, Ш, Р, С. Задания собраны в выпуски: сначала играем и слушаем слова на сайте, потом закрепляем на печатном листе А4.</p>
        <p class="pechat-hero__chips" aria-label="Коротко о разделе">
          <span>9 звуков</span>
          <span>${pluralBlocks(totalBlocks)} заданий</span>
          <span class="az-total" data-az-total="${esc(JSON.stringify(AVTO_SOUNDS.flatMap((s) => s.blocks.map((b) => [`${s.slug}/${b.id}`, b.games.length]))))}">★ Пройдено блоков: 0 из ${totalBlocks}</span>
          <span>озвучка и печать</span>
        </p>
        <div class="btn-row">
          <a class="btn btn-cta" href="${BASE}${AVTO_SOUNDS[0].slug}/">Начать со звука ${esc(AVTO_SOUNDS[0].letter)}</a>
          <a class="btn btn--outline" href="#list">Все звуки</a>
        </div>
      </div>

      <section class="section-card accent-edge--gold" id="list" aria-labelledby="list-title">
        <h2 id="list-title">Звуки и выпуски</h2>
        <p class="pb-lead">Выберите звук: внутри — выпуски, в каждом выпуске блоки. Блок: игра на сайте, затем лист для печати на ту же тему.</p>
        <ul class="az-sounds">
${cards}
        </ul>
      </section>

      <div class="mascot-wrap">
      <section class="section-card accent-edge--blue has-mascot" aria-labelledby="about">
        <h2 id="about">Как устроены занятия</h2>
        <p>Каждый блок — это маленькая речевая зарядка. Ребёнок называет слово или предложение, слышит образец и повторяет его несколько раз. На сайте картинки можно нажимать: сайт произнесёт слово записью или синтезом речи. На печатном листе то же задание можно обвести, раскрасить, соединить линией или записать.</p>
        <p>Занимайтесь по 5–10 минут. Начинайте со звуков, которые ребёнок уже умеет произносить отдельно, и переходите от слогов и слов к предложениям.</p>
        <p>Хотите продолжить на экране? <a href="/bukvosha/">Откройте игру «Буквоша»</a> — там буквы, слоги и первые слова.</p>
      </section>
        <span class="mascot-sticker mascot-top"><img src="/img/mascot/cat-peek-right-pencil-5.webp" width="180" height="152" loading="lazy" decoding="async" alt="" aria-hidden="true"></span>
      </div>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как заниматься по выпускам</h2>
        <ol>
          <li><strong>Игра на сайте.</strong> Нажмите на картинку или карточку — услышите слово. Повторите его вместе с ребёнком 2–3 раза.</li>
          <li><strong>Печатный лист.</strong> Переключите цветной или чёрно-белый вариант и распечатайте лист А4. На листе — задания по теме блока.</li>
          <li><strong>Наклейки.</strong> Пройденные блоки зажигают гирлянду, а целый выпуск получает наклейку 🏅 — прогресс хранится в этом браузере.</li>
          <li><strong>Закрепление.</strong> Возвращайтесь к одному выпуску несколько дней, пока звук не станет получаться сам.</li>
        </ol>
        <p class="subscribe__note">Другие материалы для речи — в разделе <a href="/pechat/logopediya/">«Логопедия»</a>, а игра «Определи первый звук» — в <a href="/pechat/pervyj-zvuk/">разделе «Первый звук»</a>.</p>
      </section>

      <section class="section-card accent-edge--purple" aria-labelledby="next">
        <h2 id="next">Что ещё почитать и поиграть</h2>
        <ul>
          <li><a href="/pechat/logopediya/">Логопедия: гимнастика, чистоговорки и слова</a> — материалы для занятий речью дома.</li>
          <li><a href="/pechat/kruzhochki/">Логопедические кружочки</a> — закрашивай кружочки, называй слоги и картинки.</li>
          <li><a href="/pechat/pervyj-zvuk/">Определи первый звук по картинке</a> — онлайн-игра и листы А4 на звуки.</li>
          <li><a href="/poleznoe/">Полезное для родителей</a> — статьи о буквах, чтении и развитии речи.</li>
        </ul>
        <div class="btn-row">
          <a class="btn btn-cta" href="/bukvosha/">Играть в «Буквошу»</a>
          <a class="btn btn--outline" href="/pechat/">Все материалы для печати</a>
        </div>
      </section>

      <section class="section-card section-card--dark" aria-labelledby="note">
        <h2 id="note">Важно знать</h2>
        <p>Материалы раздела — для домашних занятий и «речевой зарядки». Они не заменяют логопеда: если звук не получается после месяца занятий, ребёнку больше 5,5–6 лет или вас что-то беспокоит — покажите ребёнка специалисту.</p>
      </section>`;

  return {
    url: BASE,
    dist: 'pechat/avtomatizatsiya-zvukov/index.html',
    html: head({
      site, url: BASE, title, description,
      keywords: 'автоматизация звуков, логопедические игры онлайн, задания на звук л, звук р, звук ш, звук с, звук т, звук к, звук в, звук з, звук ф, карточки со звуками распечатать а4',
      ogType: 'website',
      ogImage: AVTO_OG, ogAlt: AVTO_OG_ALT,
      jsonld: [
        { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, url: site + BASE, inLanguage: 'ru', audience: audienceLd },
        {
          '@context': 'https://schema.org', '@type': 'ItemList',
          itemListElement: AVTO_SOUNDS.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.title, url: site + BASE + s.slug + '/' })),
        },
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/avto.js" defer></script>\n'),
  };
};

export function avtomatizatsiyaPages(site) {
  const pages = [hubPage(site)];
  AVTO_SOUNDS.forEach((s, idx) => {
    pages.push(soundPage(site, s, idx));
    for (const iss of issuesFor(s)) pages.push(issuePage(site, s, iss, issuesFor(s)));
  });
  return pages;
}

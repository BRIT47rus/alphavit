/* «Рабочие листы по буквам» (2026-12-22):
   /pechat/logopediya/bukvy/ — хаб с русским алфавитом и 31 страница
   /pechat/logopediya/bukvy/<slug>/ (все буквы со звуком; Ъ и Ь пропущены).
   На странице буквы: онлайн-задания (проверка, озвучка, прогресс) и два
   печатных листа А4: «Буква и звук» и «Читаем и пишем».
   Данные и проверки — src/data/bukvyZadaniya.mjs, интерактив —
   src/scripts/bukvy-zadaniya.js, стили — блок .bz-* в pechat.css. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  esc, HOME, SECTION, head, bodyHtml, crumbsHtml, breadcrumbLd, creativeLd,
  sheetFrame, printActions, audienceLd, relatedList, prevNextLinks,
} from './pechat-pages.mjs';
import { extraSheet } from './logogames-sheets.mjs';
import { GAME_URL } from '../src/config.mjs';
import { syllabifyChunk } from './syllables.mjs';
import { LETTER_NOTES } from '../src/data/letterNotes.mjs';
import { SYLLABLE_AUDIO } from '../src/data/kruzhochki.mjs';
import {
  BUKVY_ZADANIYA, BUKVY_BY_LETTER, BZ_ALPHABET, BZ_WORDS,
  BZ_ALWAYS_HARD, BZ_ALWAYS_SOFT, BZ_IOTATED, BZ_VOICE_PAIR,
  validateBukvyZadaniya, bzPosLabel,
} from '../src/data/bukvyZadaniya.mjs';

const GAME_ROOT = GAME_URL.replace(/\/$/, '');
const BASE = '/pechat/logopediya/bukvy/';
const HUB_CRUMB = { name: 'Рабочие листы по буквам', url: BASE };
const GAME_NOTE = `Играть в «Буквошу» бесплатно: <b>bukwosha.ru</b>`;
const ASSETS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'assets');
const AUDIO_DIR = path.join(ASSETS_DIR, 'audio');
const WORDS_DIR = path.join(AUDIO_DIR, 'words');

validateBukvyZadaniya();

/* Картинки и озвучка слов проверяются на сборке: битых путей не будет. */
for (const [word, meta] of Object.entries(BZ_WORDS)) {
  if (meta.img && !fs.existsSync(path.join(ASSETS_DIR, meta.img + '.webp'))) {
    throw new Error(`bukvy-zadaniya: нет картинки src/assets/${meta.img}.webp (слово «${word}»)`);
  }
  if (meta.audio && !fs.existsSync(path.join(WORDS_DIR, meta.audio + '.mp3'))) {
    throw new Error(`bukvy-zadaniya: нет записи src/assets/audio/words/${meta.audio}.mp3 (слово «${word}»)`);
  }
}
for (const b of BUKVY_ZADANIYA) {
  if (b.raskraskiId && !fs.existsSync(path.join(ASSETS_DIR, 'raskraski', b.raskraskiId + '.webp'))) {
    throw new Error(`bukvy-zadaniya: нет раскраски src/assets/raskraski/${b.raskraskiId}.webp (буква ${b.letter})`);
  }
}

/* ── Мелкие помощники ── */
/* Имя файла озвучки = транслит (ba.mp3, babochka.mp3). Если записи нет,
   возвращаем пусто → браузер озвучит синтезом ru-RU. Положил файл — подключится. */
const RU_LAT = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'zh', з: 'z', и: 'i', й: 'j', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' };
const translit = (s) => [...s.toLowerCase()].map((c) => RU_LAT[c] ?? c).join('');
/* Имена файлов игры отличаются от транслита сайта (ж→j, х→h, ц→c,
   э→e в начале слова и т.п.) — берём их из карты WORD_AUDIO игры. */
const WORD_AUDIO_ALIAS = {
  хлеб: 'hleb', черепаха: 'cherepaha', чай: 'chay', эскимо: 'eskomo',
  этаж: 'etaj', хомяк: 'homyak', мышка: 'mishka', солнце: 'solnce',
  цыплёнок: 'cyplenok', курица: 'kurica', юбка: 'ybka', жук: 'juk',
  жаба: 'jaba', жираф: 'jiraf',
};
const wordAudio = (word) => {
  const key = String(word).toLowerCase();
  const name = BZ_WORDS[word].audio || WORD_AUDIO_ALIAS[key] || translit(word);
  return fs.existsSync(path.join(WORDS_DIR, name + '.mp3')) ? `/audio/words/${name}.mp3` : '';
};
const wordImg = (word) => BZ_WORDS[word].img || '';
const wordEmoji = (word) => BZ_WORDS[word].emoji;
const wordUpper = (word) => word.toUpperCase();

const picHtml = (word, cls, { eager = false } = {}) => {
  const loading = eager ? ' loading="eager"' : ' loading="lazy"';
  const img = wordImg(word);
  if (img) {
    return `<img class="${cls}__img" src="/img/${img}.webp" width="256" height="256"${loading} decoding="async" alt="">`;
  }
  return `<span class="${cls}__emoji" aria-hidden="true">${wordEmoji(word)}</span>`;
};

const sayAttrs = (word) => {
  const a = wordAudio(word);
  return `data-bz-say data-say="${esc(word)}"${a ? ` data-audio="${a}"` : ''}`;
};

const syllableAudioUrl = (syl) => {
  const key = syl.toLowerCase();
  const name = SYLLABLE_AUDIO[key] || translit(key);
  return fs.existsSync(path.join(AUDIO_DIR, 'slogi', name + '.mp3')) ? `/audio/slogi/${name}.mp3` : '';
};

/* ── Голос задания (2026-12-24): записи из игры в /audio/frazy и /audio/bukvi.
   Шаги склеиваются на клиенте (bukvy-zadaniya.js): массив URL через «|». ── */
const FRAZY_DIR = path.join(AUDIO_DIR, 'frazy');
const frazyUrl = (name) => (
  name && fs.existsSync(path.join(FRAZY_DIR, name + '.mp3')) ? `/audio/frazy/${name}.mp3` : ''
);
const LETTER_NAME_FILE = {
  'А': 'a', 'Б': 'b', 'В': 'v', 'Г': 'g', 'Д': 'd', 'Е': 'e', 'Ё': 'yo', 'Ж': 'je',
  'З': 'ze', 'И': 'i', 'Й': 'iii', 'К': 'ka', 'Л': 'l', 'М': 'm', 'Н': 'n', 'О': 'o',
  'П': 'pe', 'Р': 'r', 'С': 's', 'Т': 't', 'У': 'u', 'Ф': 'f', 'Х': 'kh', 'Ц': 'ts',
  'Ч': 'ch', 'Ш': 'sha', 'Щ': 'sh', 'Ы': 'iu', 'Э': 'eu', 'Ю': 'yu', 'Я': 'ya',
};
const letterNameAudio = (letter) => {
  const file = LETTER_NAME_FILE[String(letter).toUpperCase()];
  return file && fs.existsSync(path.join(AUDIO_DIR, 'bukvi', file + '.mp3'))
    ? `/audio/bukvi/${file}.mp3`
    : '';
};
const CHAR_NOTE_SLUGS = new Set([
  'b', 'v', 'd', 'e', 'zh', 'z', 'j', 'k', 'l', 'm',
  'n', 'p', 'r', 's', 't', 'f', 'kh', 'ts', 'ch', 'sh', 'shch', 'y', 'yu', 'ya',
]);
const VOWEL_NOTE_LETTERS = new Set(['А', 'И', 'О', 'У', 'Э']);
const charNoteAudio = (b) => {
  if (VOWEL_NOTE_LETTERS.has(b.letter)) return frazyUrl('logopediya-bukvy-char-note-vowel');
  if (CHAR_NOTE_SLUGS.has(b.slug)) return frazyUrl(`logopediya-bukvy-char-note-${b.slug}`);
  return '';
};
/* position-title записаны не для всех букв — где файла нет, кнопки голоса нет. */
const POSITION_TITLE_SLUGS = new Set([
  'a', 'ch', 'e', 'eh', 'i', 'o', 'sh', 'shch', 't', 'ts', 'u', 'y', 'ya', 'yo', 'yu',
]);
const taskVoiceBtn = (urls) => {
  const list = (urls || []).filter(Boolean);
  if (!list.length) return '';
  return `<button class="bz-task__voice" type="button" data-bz-voice="${esc(list.join('|'))}" aria-label="Послушать задание" title="Послушать задание">🔊</button>`;
};

const syllHtml = (word, letter) => {
  const parts = syllabifyChunk(word).toUpperCase().split('-');
  const up = letter.toUpperCase();
  return parts.map((part) => Array.from(part).map((ch) => (
    ch === up ? `<b class="bz-hl">${esc(ch)}</b>` : esc(ch)
  )).join('')).join('-');
};

const faceSvg = (kind) => {
  const mouth = kind === 'happy'
    ? '<path d="M15 28 Q24 38 33 28" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>'
    : kind === 'sad'
      ? '<path d="M15 35 Q24 26 33 35" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>'
      : '<path d="M16 31 H32" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>';
  return `<svg class="bz-face-svg" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><circle cx="24" cy="24" r="20" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="17" cy="19" r="2.2" fill="currentColor"/><circle cx="31" cy="19" r="2.2" fill="currentColor"/>${mouth}</svg>`;
};

const cheeseSvg = `<svg class="bz-cheese" viewBox="0 0 140 96" role="img" aria-label="Сыр"><path d="M10 76 L50 20 L130 40 L130 84 L10 84 Z" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/><circle cx="44" cy="60" r="8" fill="none" stroke="currentColor" stroke-width="3.5"/><circle cx="82" cy="50" r="5.5" fill="none" stroke="currentColor" stroke-width="3.5"/><circle cx="104" cy="68" r="9" fill="none" stroke="currentColor" stroke-width="3.5"/><circle cx="66" cy="74" r="4" fill="none" stroke="currentColor" stroke-width="3.5"/></svg>`;

const paneWrap = (frame, pane, attrs = '') => frame.replace(
  '<div class="sheet-wrap">',
  `<div class="sheet-wrap bz-pane" data-bz-sheet-pane="${pane}"${attrs}>`,
);

/* ── Тексты заданий ── */
const taskTexts = (b) => {
  const L = b.letter;
  const unit = b.unit === 'letter' ? `буква ${L}` : `звук ${b.soundLabel}`;
  const vowel = b.kind === 'vowel';
  const paired = b.hardness === 'both';
  const hardOnly = b.hardness === 'hard';
  const softOnly = b.hardness === 'soft';
  const color = b.circleColor;
  const presenceColor = vowel
    ? 'Кружок красим красным цветом.'
    : hardOnly
      ? 'Кружок красим синим цветом.'
      : softOnly
        ? 'Кружок красим зелёным цветом.'
        : `Раскрась кружок: синим — твёрдый [${L}], зелёным — мягкий [${L}’].`;
  const presenceTitle = b.unit === 'letter'
    ? `В каком слове есть буква ${L}?`
    : `В каком слове есть звук ${b.soundLabel}?`;
  const positionTitle = b.unit === 'letter'
    ? `Где в слове буква ${L}?`
    : paired
      ? `Где слышится звук [${L}] или [${L}’]?`
      : `Где слышится ${b.soundLabel}?`;
  return {
    unit,
    presenceTitle,
    presenceInstruction: `Назови картинку. ${presenceColor}`,
    presenceHint: `Нажми на картинку — сайт назовёт слово. Раскрась кружок, если в слове есть ${unit}. ${presenceColor}`,
    positionTitle,
    positionInstruction: 'Назови картинку и раскрась квадратик: начало, середина или конец слова.',
    positionHint: 'Нажми на картинку — услышишь слово. Затем выбери квадратик: звук в начале, в середине или в конце слова?',
    hardSoftTitle: `Твёрдый или мягкий? [${L}] или [${L}’]`,
    hardSoftHint: `Назови слово. Какой звук слышится — твёрдый [${L}] или мягкий [${L}’]? Выбери Т или М.`,
    traceTitle: `Обведи букву ${L}`,
    traceHint: `Нажми на карточку с буквой ${L} — откроется поле. Обведи букву пальцем или мышкой по пунктиру, чтобы она закрасилась.`,
    syllablesTitle: 'Прочитай слоги',
    syllablesHint: 'Нажми на слог — сайт прочитает его вслух. Прочитанный слог закрасится.',
    readTitle: 'Прочитай слова',
    readHint: 'Нажми на слово — услышишь его. Слова с дефисом читай по слогам.',
    composeTitle: 'Составь и запиши слова',
    composeHint: 'Посмотри на картинку и нажми на буквы по порядку — слово соберётся в клеточках.',
    analysisTitle: 'Звукобуквенный анализ слова',
    analysisHint: 'Выбери цвет: гласный — красный, твёрдый согласный — синий, мягкий согласный — зелёный. Затем раскрась клетки со звуками слова.',
  };
};

/* ── Характеристика звука: строки для онлайна и листа ── */
const charRows = (b) => {
  const L = b.letter;
  const voice = b.voiced ? 'звонкий' : 'глухой';
  const bell = b.voiced ? '🔔' : '🔕';
  if (b.kind === 'vowel') {
    return [{
      word: b.charWord,
      sound: b.soundLabel,
      soundSay: L.toLowerCase(),
      voice: 'voiced',
      bell,
      tags: b.unit === 'letter' ? ['гласный', 'два звука в начале'] : ['гласный', 'поётся'],
      color: 'red',
    }];
  }
  if (b.hardness === 'both') {
    const hardW = b.hardSoft.find((x) => x.hard === 'hard').word;
    const softW = b.hardSoft.find((x) => x.hard === 'soft').word;
    return [
      { word: hardW, sound: `[${L}]`, soundSay: L.toLowerCase(), voice: b.voiced ? 'voiced' : 'voiceless', bell, tags: ['согласный', voice, 'твёрдый'], color: 'blue' },
      { word: softW, sound: `[${L}’]`, soundSay: L.toLowerCase(), voice: b.voiced ? 'voiced' : 'voiceless', bell, tags: ['согласный', voice, 'мягкий'], color: 'green' },
    ];
  }
  const hard = b.hardness === 'hard';
  return [{
    word: b.charWord,
    sound: b.soundLabel,
    soundSay: L.toLowerCase(),
    voice: b.voiced ? 'voiced' : 'voiceless',
    bell,
    tags: ['согласный', voice, hard ? 'всегда твёрдый' : 'всегда мягкий'],
    color: hard ? 'blue' : 'green',
  }];
};

const charNote = (b) => {
  if (b.kind === 'vowel') {
    if (BZ_IOTATED.includes(b.letter)) {
      return `Гласный звук. В начале слова и после гласной буква ${b.letter} обозначает два звука — ${b.soundLabel}; после согласного смягчает его.`;
    }
    if (b.letter === 'Ы') return 'Гласный звук [Ы]. Буква Ы не бывает в начале слова — она живёт только внутри или в конце.';
    return 'Гласный звук: голос звучит свободно, преграды нет — его можно долго пропеть.';
  }
  const voiceText = b.voiced
    ? 'Звонкий: горлышко дрожит, голос участвует.'
    : 'Глухой: горлышко молчит, голос не участвует.';
  const pair = BZ_VOICE_PAIR[b.letter];
  const pairText = pair ? ` Пара по звонкости-глухости: ${b.letter} — ${pair}.` : ' Пары по звонкости-глухости нет.';
  if (b.hardness === 'both') {
    return `${b.letter} — парный по твёрдости-мягкости: бывает твёрдым [${b.letter}] и мягким [${b.letter}’]. ${voiceText}${pairText}`;
  }
  if (BZ_ALWAYS_HARD.includes(b.letter)) {
    return `${b.letter} — согласный, всегда твёрдый. ${voiceText}${pairText}`;
  }
  return `${b.letter} — согласный, всегда мягкий. ${voiceText}${pairText}`;
};

/* ── Онлайн: блоки заданий ── */
const taskHead = (num, title, star = false, voice = '') => `        <div class="bz-task__head">
          <h3 class="bz-task__title"><span class="bz-task__num" aria-hidden="true">${num}</span> ${title}</h3>
          <span class="bz-task__tools">${star ? '\n          <span class="bz-task__star" data-bz-star aria-hidden="true">☆</span>' : ''}${voice ? `\n          ${voice}` : ''}</span>
        </div>`;

const onlineCharBlock = (b, n) => {
  const rows = charRows(b).map((r) => {
    return `            <div class="bz-char__row" data-color="${r.color}">
              <button class="bz-char__pic" type="button" ${sayAttrs(r.word)} aria-label="Послушать слово ${esc(r.word)}">
                ${picHtml(r.word, 'bz-char__pic')}
              </button>
              <span class="bz-char__word">${esc(wordUpper(r.word))}</span>
              <span class="bz-char__arrow" aria-hidden="true">→</span>
              <span class="bz-char__sound bz-soundbox">${esc(r.sound)}</span>
              <span class="bz-char__arrow" aria-hidden="true">→</span>
              <span class="bz-char__tags"><span class="bz-chip">${esc(r.bell)} ${esc(r.tags.join(' · '))}</span></span>
              <span class="bz-char__arrow" aria-hidden="true">→</span>
              <span class="bz-dot bz-dot--${r.color}" aria-hidden="true"></span>
            </div>`;
  }).join('\n');
  const noteAudio = charNoteAudio(b);
  const voice = noteAudio ? taskVoiceBtn([frazyUrl('logopediya-bukvy-char'), noteAudio]) : '';
  return `      <div class="bz-task bz-task--ref" data-bz-task="char">
${taskHead(n, 'Характеристика звука', false, voice)}
        <div class="bz-char bz-char--${b.kind}">
          <div class="bz-char__big" style="color: var(--letter-deep-${b.slug})" aria-hidden="true">${b.letter}${b.letter.toLowerCase()}</div>
          <div class="bz-char__rows">
${rows}
          </div>
        </div>
        <p class="bz-char__note">${esc(charNote(b))}</p>
      </div>`;
};

const targetColorFor = (b, word) => {
  if (b.kind === 'vowel') return 'red';
  if (b.hardness === 'hard') return 'blue';
  if (b.hardness === 'soft') return 'green';
  // парный согласный: цвет по твёрдости в конкретном слове
  const idx = b.hardSoft.findIndex((x) => x.word === word);
  if (idx !== -1) return b.hardSoft[idx].hard === 'hard' ? 'blue' : 'green';
  const w = word.toLowerCase();
  const pos = w.indexOf(b.letter.toLowerCase());
  const next = w[pos + 1] || '';
  return next && 'еёиюяь'.includes(next) ? 'green' : 'blue';
};

const onlinePresenceBlock = (b, n, t) => {
  const cards = b.soundWords.map((it) => {
    const color = it.has ? targetColorFor(b, it.word) : 'blue';
    return `          <div class="bz-wordcard" data-bz-word data-word="${esc(it.word)}" data-bz-has="${it.has ? '1' : '0'}" data-bz-color="${color}">
            <button class="bz-wordcard__pic" type="button" ${sayAttrs(it.word)} aria-label="Послушать слово ${esc(it.word)}">
              ${picHtml(it.word, 'bz-wordcard__pic')}
              <span class="bz-sayicon" aria-hidden="true">🔊</span>
            </button>
            <button class="bz-wordcard__circle" type="button" data-bz-mark aria-pressed="false" aria-label="Раскрасить кружок: слово ${esc(it.word)}"></button>
          </div>`;
  }).join('\n');
  const voice = taskVoiceBtn([
    frazyUrl(`logopediya-bukvy-presence-title-${b.slug}`),
    frazyUrl(b.unit === 'letter' ? 'logopediya-bukvy-presence-hint-letter' : 'logopediya-bukvy-presence'),
  ]);
  return `      <div class="bz-task" data-bz-task="presence" data-bz-game>
${taskHead(n, t.presenceTitle, true, voice)}
        <p class="bz-task__hint">${esc(t.presenceHint)}</p>
        <div class="bz-presence" data-bz-presence>
${cards}
        </div>
        <p class="bz-task__status" data-bz-status role="status" aria-live="polite"></p>
      </div>`;
};

const onlineTracePicBlock = (b, n) => {
  const hasRaskraska = Boolean(b.raskraskiId);
  const art = hasRaskraska
    ? `<img src="/img/raskraski/${b.raskraskiId}.webp" width="1024" height="1024" loading="lazy" decoding="async" alt="Контурная картинка: ${esc(b.keyword)}">`
    : cheeseSvg;
  const link = hasRaskraska
    ? `<a class="btn btn--outline" href="/raskraski/bukva-${b.slug}/">🎨 Раскрасить онлайн</a>`
    : `<a class="btn btn--outline" href="/pechat/propisi/bukva-${b.slug}/">✏️ Пропись буквы ${b.letter}</a>`;
  const voice = taskVoiceBtn([
    frazyUrl('logopediya-bukvy-tracepic'),
    BZ_WORDS[b.keyword] ? wordAudio(b.keyword) : '',
  ]);
  return `      <div class="bz-task bz-task--ref" data-bz-task="tracepic">
${taskHead(n, 'Обведи и раскрась', false, voice)}
        <div class="bz-tracepic">
          <button class="bz-tracepic__img" type="button" ${sayAttrs(b.keyword)} aria-label="Послушать слово ${esc(b.keyword)}">
            ${art}
          </button>
          <div class="bz-tracepic__side">
            <p class="bz-tracepic__word">${esc(wordUpper(b.keyword))}</p>
            <p class="bz-task__hint">На листе обведи картинку по контуру, раскрась её и назови слово вслух.</p>
            <div class="btn-row">
              <button class="btn btn--outline" type="button" ${sayAttrs(b.keyword)}>🔊 Послушать слово</button>
              ${link}
            </div>
          </div>
        </div>
      </div>`;
};

const onlineFindBlock = (b, n) => {
  const cells = b.grid.map((ch) => (
    `          <button class="bz-findcell" type="button" data-bz-find="${ch === b.letter ? '1' : '0'}" data-letter="${esc(ch)}" aria-pressed="false" aria-label="Буква ${esc(ch)}">${esc(ch)}</button>`
  )).join('\n');
  const voice = taskVoiceBtn([
    frazyUrl('logopediya-bukvy-find-before'), letterNameAudio(b.letter),
    frazyUrl('logopediya-bukvy-find-mid'), letterNameAudio(b.letter),
    frazyUrl('logopediya-bukvy-find-after'),
  ]);
  return `      <div class="bz-task" data-bz-task="find" data-bz-game>
${taskHead(n, `Найди и обведи все буквы ${b.letter}`, true, voice)}
        <p class="bz-task__hint">Нажимай на буквы ${b.letter} — они обведутся. Другие буквы не трогай: найди все пять.</p>
        <div class="bz-findgrid" role="group" aria-label="Найди все буквы ${b.letter}">
${cells}
        </div>
        <p class="bz-task__status" data-bz-status role="status" aria-live="polite"></p>
      </div>`;
};

const onlinePositionBlock = (b, n, t) => {
  const boxes = (word) => {
    const labels = ['начало', 'середина', 'конец'];
    return [0, 1, 2].map((i) => (
      `<button class="bz-posbox" type="button" data-bz-pos="${i}" aria-label="${labels[i]} слова ${esc(word)}"></button>`
    )).join('\n              ');
  };
  const cards = b.positionWords.map((it) => {
    const color = targetColorFor(b, it.word);
    return `          <div class="bz-poscard" data-bz-word data-bz-pos-word data-word="${esc(it.word)}" data-pos="${it.pos}" data-bz-color="${color}">
            <button class="bz-poscard__pic" type="button" ${sayAttrs(it.word)} aria-label="Послушать слово ${esc(it.word)}">
              ${picHtml(it.word, 'bz-poscard__pic')}
              <span class="bz-sayicon" aria-hidden="true">🔊</span>
            </button>
            <div class="bz-posboxes" role="group" aria-label="Место звука в слове ${esc(it.word)}: начало, середина или конец">
              ${boxes(it.word)}
            </div>
          </div>`;
  }).join('\n');
  const voice = POSITION_TITLE_SLUGS.has(b.slug)
    ? taskVoiceBtn([frazyUrl(`logopediya-bukvy-position-title-${b.slug}`), frazyUrl('logopediya-bukvy-position')])
    : '';
  return `      <div class="bz-task" data-bz-task="position" data-bz-game>
${taskHead(n, t.positionTitle, true, voice)}
        <p class="bz-task__hint">${esc(t.positionHint)}</p>
        <div class="bz-position" data-bz-position>
${cards}
        </div>
        <p class="bz-position__legend" aria-hidden="true">Квадратики слева направо: начало · середина · конец</p>
        <p class="bz-task__status" data-bz-status role="status" aria-live="polite"></p>
      </div>`;
};

const onlineHardSoftBlock = (b, n, t) => {
  const cards = b.hardSoft.map((it) => `          <div class="bz-hscard" data-bz-hs data-word="${esc(it.word)}" data-h="${it.hard}">
            <button class="bz-hscard__pic" type="button" ${sayAttrs(it.word)} aria-label="Послушать слово ${esc(it.word)}">
              ${picHtml(it.word, 'bz-hscard__pic')}
              <span class="bz-sayicon" aria-hidden="true">🔊</span>
            </button>
            <span class="bz-hscard__word">${esc(wordUpper(it.word))}</span>
            <div class="bz-hschoices" role="group" aria-label="Звук в слове ${esc(it.word)}: твёрдый или мягкий">
              <button class="bz-hsbtn bz-hsbtn--hard" type="button" data-bz-hs-choice="hard" aria-pressed="false" aria-label="Т — твёрдый звук"><b>Т</b><span>твёрдый</span></button>
              <button class="bz-hsbtn bz-hsbtn--soft" type="button" data-bz-hs-choice="soft" aria-pressed="false" aria-label="М — мягкий звук"><b>М</b><span>мягкий</span></button>
            </div>
          </div>`).join('\n');
  const voice = taskVoiceBtn([frazyUrl('logopediya-bukvy-hardsoft')]);
  return `      <div class="bz-task" data-bz-task="hardsoft" data-bz-game>
${taskHead(n, t.hardSoftTitle, true, voice)}
        <p class="bz-task__hint">${esc(t.hardSoftHint)}</p>
        <div class="bz-hslist" data-bz-hslist>
${cards}
        </div>
        <p class="bz-task__status" data-bz-status role="status" aria-live="polite"></p>
      </div>`;
};

const onlineTraceBlock = (b, n, t) => {
  const card = (ch, kind) => `          <button class="bz-tracecard" type="button" data-bz-trace-letter="${esc(ch)}" data-bz-trace-open="${esc(ch)}" aria-label="Обвести букву ${esc(ch)}: ${kind}">
            <span class="bz-tracecard__ghost" aria-hidden="true">${esc(ch)}</span>
            <span class="bz-tracecard__kind">${kind}</span>
            <span class="bz-tracecard__cta" aria-hidden="true">✏️ Обвести</span>
            <span class="bz-tracecard__check" aria-hidden="true">✓</span>
          </button>`;
  const voice = taskVoiceBtn([
    frazyUrl('logopediya-bukvy-trace-before'), letterNameAudio(b.letter),
    frazyUrl('logopediya-bukvy-trace-after'),
  ]);
  return `      <div class="bz-task" data-bz-task="trace" data-bz-game>
${taskHead(n, t.traceTitle, true, voice)}
        <p class="bz-task__hint">${esc(t.traceHint)}</p>
        <div class="bz-trace" data-bz-trace style="--bz-letter-color: var(--letter-deep-${b.slug})">
${card(b.letter, 'заглавная')}
${card(b.letter.toLowerCase(), 'строчная')}
        </div>
        <p class="bz-task__status" data-bz-status role="status" aria-live="polite"></p>
        <div class="bz-modal" data-bz-modal hidden role="dialog" aria-modal="true" aria-labelledby="bz-modal-title">
          <div class="bz-modal__box">
            <div class="bz-modal__top">
              <h3 class="bz-modal__title" id="bz-modal-title" data-bz-modal-title></h3>
              <button class="bz-modal__close" type="button" data-bz-modal-close aria-label="Закрыть">✕</button>
            </div>
            <p class="bz-modal__hint">Води пальцем или мышкой по пунктирному контуру. Заполни букву целиком!</p>
            <div class="bz-modal__pad">
              <canvas class="bz-modal__canvas" data-bz-canvas width="360" height="360" aria-label="Поле для обводки буквы"></canvas>
            </div>
            <div class="bz-modal__meter" aria-hidden="true"><span class="bz-modal__fill" data-bz-modal-fill></span></div>
            <p class="bz-modal__status" data-bz-modal-status role="status" aria-live="polite"></p>
            <div class="bz-modal__actions">
              <button class="btn btn--outline" type="button" data-bz-modal-clear>🧽 Стереть</button>
            </div>
          </div>
        </div>
      </div>`;
};

const onlineSyllablesBlock = (b, n, t) => {
  const items = b.syllables.map((s) => {
    const audio = syllableAudioUrl(s);
    return `          <button class="bz-syl" type="button" data-bz-syl data-bz-say data-say="${esc(s.toLowerCase())}"${audio ? ` data-audio="${audio}"` : ''} aria-pressed="false" aria-label="Прочитать слог ${esc(s.toLowerCase())}">${esc(s)}</button>`;
  }).join('\n');
  const voice = taskVoiceBtn([frazyUrl('logopediya-bukvy-syllables')]);
  return `      <div class="bz-task" data-bz-task="syllables" data-bz-game>
${taskHead(n, t.syllablesTitle, true, voice)}
        <p class="bz-task__hint">${esc(t.syllablesHint)}</p>
        <div class="bz-syllables" data-bz-syllables>
${items}
        </div>
        <p class="bz-task__status" data-bz-status role="status" aria-live="polite"></p>
      </div>`;
};

/* Онлайн «Сосчитай слоги»: нажми картинку — прочитается; выбери число слогов,
   и к поезду прицепится вагончик. Слова — те же, что на листе 4. */
const onlineTrainBlock = (b, n) => {
  const { words } = bzTrainWords(b);
  const cards = words.map((w) => {
    const count = bzSylCount(w);
    const buttons = [1, 2, 3].map((k) => `<button class="bz-tcount__btn" type="button" data-bz-count-btn="${k}" aria-pressed="false" aria-label="${k} ${k === 1 ? 'слог' : 'слога'}">${k}</button>`).join('');
    return `          <div class="bz-tcard" data-bz-tcard data-count="${count}">
            <span class="bz-tcard__pic" ${sayAttrs(w)}>${picHtml(w, 'bz-tcard__pic')}</span>
            <span class="bz-tcard__word">${esc(w)}</span>
            <div class="bz-tcount" role="group" aria-label="Сколько слогов в слове ${esc(w)}">${buttons}</div>
          </div>`;
  }).join('\n');
  const voice = taskVoiceBtn([frazyUrl('logopediya-bukvy-train')]);
  return `      <div class="bz-task" data-bz-task="train" data-bz-game>
${taskHead(n, 'Сосчитай слоги — едем на поезде', true, voice)}
        <p class="bz-task__hint">Нажми на картинку — слово прочитается. Хлопни в ладоши на каждый слог и выбери число: за верный ответ к поезду прицепится вагончик.</p>
        <div class="bz-tcards" data-bz-tcards>
${cards}
        </div>
        <div class="bz-track" data-bz-track aria-hidden="true"><span class="bz-track__loco">🚂</span></div>
        <p class="bz-task__status" data-bz-status role="status" aria-live="polite"></p>
      </div>`;
};

/* Онлайн-лабиринт: провести пальцем от «старта» до «финиша» по буквам.
   Тот же лабиринт, что на листе 4 (bzMazeData). Клетки — с стенками-классами
   is-n/is-e/is-s/is-w; путь помечен data-path="1". */
const onlineMazeBlock = (b, n) => {
  const { cells, path } = bzMazeData(b.letter);
  const distract = bzMazeDistract(b);
  const finishIdx = cells.length - 1;
  let k = 0;
  const cellHtml = cells.map((c) => {
    const onPath = path.has(c);
    const ch = onPath ? b.letter : distract[k++ % distract.length];
    const walls = [c.n && 'is-n', c.e && 'is-e', c.s && 'is-s', c.w && 'is-w'].filter(Boolean).join(' ');
    const attrs = c.idx === 0 ? ' data-start="1"' : c.idx === finishIdx ? ' data-finish="1"' : '';
    const tag = c.idx === 0 ? '<span class="bz-mz__tag">старт</span>' : c.idx === finishIdx ? '<span class="bz-mz__tag">финиш</span>' : '';
    const token = c.idx === 0 ? '<span class="bz-mz__token" aria-hidden="true">🐱</span>' : '';
    return `            <div class="bz-mz__cell${walls ? ' ' + walls : ''}" data-bz-mz data-i="${c.idx}" data-x="${c.x}" data-y="${c.y}" data-path="${onPath ? 1 : 0}"${attrs}>${tag}${token}<span class="bz-mz__letter">${esc(ch)}</span></div>`;
  }).join('\n');
  const voice = taskVoiceBtn([
    frazyUrl('logopediya-bukvy-maze-before'), letterNameAudio(b.letter),
    frazyUrl('logopediya-bukvy-maze-after'),
  ]);
  return `      <div class="bz-task" data-bz-task="maze" data-bz-game>
${taskHead(n, 'Пройди лабиринт пальцем', true, voice)}
        <p class="bz-task__hint">Проведи пальцем от старта до финиша только по буквам ${esc(b.letter)}. Заехал на другую букву — путь начнётся сначала.</p>
        <div class="bz-mz">
          <div class="bz-mz__grid" data-bz-mz-grid role="group" aria-label="Лабиринт: от старта до финиша по буквам ${esc(b.letter)}">
${cellHtml}
          </div>
        </div>
        <p class="bz-task__status" data-bz-status role="status" aria-live="polite"></p>
      </div>`;
};

/* Наклейка буквы — картинка слова на букву (альбом на хабе, награда, диплом). */
const letterSticker = (letter) => {
  const a = BZ_ALPHABET.find((x) => x.letter === letter);
  const w = a && BZ_WORDS[a.word.toLowerCase()];
  return w ? w.emoji : '⭐';
};

/* Диплом «Буква освоена» для печати: имя ребёнка вводится прямо на листе. */
const diplomaBody = (b) => `      <div class="bz-diploma">
        <p class="bz-diploma__top">Диплом</p>
        <p class="bz-diploma__title">Буква ${esc(b.letter)} освоена!</p>
        <p class="bz-diploma__sticker" aria-hidden="true">${letterSticker(b.letter)}</p>
        <p class="bz-diploma__text">Награждается</p>
        <label class="bz-diploma__name"><input type="text" data-bz-name maxlength="30" autocomplete="off" placeholder="имя ребёнка" aria-label="Имя ребёнка"></label>
        <p class="bz-diploma__text">за знакомство со звуком <b>${esc(b.soundLabel)}</b> и буквой <b>${esc(b.letter)}</b>: пройдены все задания и четыре рабочих листа.</p>
        <div class="bz-diploma__foot">
          <span>Дата: <span data-bz-date>__.__.____</span></span>
          <span>Подпись: ______________</span>
        </div>
      </div>`;

const onlineReadBlock = (b, n, t) => {
  const items = b.readWords.map((it) => {
    const audio = wordAudio(it.word);
    return `          <button class="bz-readword" type="button" data-bz-read data-bz-say data-say="${esc(it.word)}"${audio ? ` data-audio="${audio}"` : ''} aria-pressed="false" aria-label="Прочитать слово ${esc(it.word)}">${syllHtml(it.word, b.letter)}</button>`;
  }).join('\n');
  const voice = taskVoiceBtn([frazyUrl('logopediya-bukvy-readwords')]);
  return `      <div class="bz-task" data-bz-task="readwords" data-bz-game>
${taskHead(n, t.readTitle, true, voice)}
        <p class="bz-task__hint">${esc(t.readHint)}</p>
        <div class="bz-readwords" data-bz-readwords>
${items}
        </div>
        <p class="bz-task__status" data-bz-status role="status" aria-live="polite"></p>
      </div>`;
};

const onlineComposeBlock = (b, n, t) => {
  const cards = b.composeWords.map((it) => {
    const slots = it.word.split('').map(() => '<span class="bz-slot" data-bz-slot></span>').join('');
    const tiles = it.letters.map((ch, i) => (
      `<button class="bz-tile" type="button" data-bz-tile="${esc(ch)}" data-tile-idx="${i}">${esc(ch)}</button>`
    )).join('\n              ');
    return `          <div class="bz-compose" data-bz-compose data-word="${esc(it.word)}">
            <button class="bz-compose__pic" type="button" ${sayAttrs(it.word)} aria-label="Послушать слово ${esc(it.word)}">
              ${picHtml(it.word, 'bz-compose__pic')}
              <span class="bz-sayicon" aria-hidden="true">🔊</span>
            </button>
            <div class="bz-compose__play">
              <div class="bz-compose__slots" data-bz-slots aria-label="Собери слово ${esc(it.word)}">${slots}</div>
              <div class="bz-compose__tiles" data-bz-tiles>
              ${tiles}
              </div>
              <p class="bz-compose__status" data-bz-compose-status></p>
            </div>
          </div>`;
  }).join('\n');
  const voice = taskVoiceBtn([frazyUrl('logopediya-bukvy-compose')]);
  return `      <div class="bz-task" data-bz-task="compose" data-bz-game>
${taskHead(n, t.composeTitle, true, voice)}
        <p class="bz-task__hint">${esc(t.composeHint)}</p>
        <div class="bz-compose-list" data-bz-compose-list>
${cards}
        </div>
        <p class="bz-task__status" data-bz-status role="status" aria-live="polite"></p>
      </div>`;
};

const onlineAnalysisBlock = (b, n, t) => {
  const cards = b.analysisWords.map((it) => {
    const cells = it.word.split('').map((ch, i) => (
      `<button class="bz-ancell" type="button" data-bz-an-cell data-color="${it.scheme[i]}" data-idx="${i}" aria-pressed="false" aria-label="Буква ${esc(ch)}: выбери цвет звука">${esc(ch.toUpperCase())}</button>`
    )).join('');
    return `          <div class="bz-ancard" data-bz-an data-word="${esc(it.word)}">
            <button class="bz-ancard__pic" type="button" ${sayAttrs(it.word)} aria-label="Послушать слово ${esc(it.word)}">
              ${picHtml(it.word, 'bz-ancard__pic')}
              <span class="bz-sayicon" aria-hidden="true">🔊</span>
            </button>
            <p class="bz-ancard__word">${esc(wordUpper(it.word))}</p>
            <div class="bz-ancard__cells" role="group" aria-label="Звуки слова ${esc(it.word)}">
              ${cells}
            </div>
          </div>`;
  }).join('\n');
  const voice = taskVoiceBtn([frazyUrl('logopediya-bukvy-analysis')]);
  return `      <div class="bz-task" data-bz-task="analysis" data-bz-game>
${taskHead(n, t.analysisTitle, true, voice)}
        <p class="bz-task__hint">${esc(t.analysisHint)}</p>
        <div class="bz-analysis" data-bz-analysis>
          <div class="bz-palette" role="group" aria-label="Цвет звука">
            <button class="bz-palette__btn bz-palette__btn--vowel" type="button" data-bz-color-btn="vowel" aria-pressed="false"><span class="bz-dot bz-dot--red" aria-hidden="true"></span> гласный</button>
            <button class="bz-palette__btn bz-palette__btn--hard" type="button" data-bz-color-btn="hard" aria-pressed="false"><span class="bz-dot bz-dot--blue" aria-hidden="true"></span> твёрдый согласный</button>
            <button class="bz-palette__btn bz-palette__btn--soft" type="button" data-bz-color-btn="soft" aria-pressed="false"><span class="bz-dot bz-dot--green" aria-hidden="true"></span> мягкий согласный</button>
          </div>
          <div class="bz-analysis__list">
${cards}
          </div>
        </div>
        <p class="bz-task__status" data-bz-status role="status" aria-live="polite"></p>
      </div>`;
};

const onlineSelfBlock = () => `      <div class="bz-self" data-bz-self>
        <div class="bz-self__head">
          <div>
            <h3 class="bz-self__title">Оцени себя</h3>
            <p class="bz-self__sub">Как ты справился с заданиями? Выбери смайлик.</p>
          </div>
          ${taskVoiceBtn([frazyUrl('logopediya-bukvy-self')])}
        </div>
        <div class="bz-self__faces" role="group" aria-label="Оцени себя">
          <button class="bz-face bz-face--sad" type="button" data-bz-face="sad" aria-pressed="false">${faceSvg('sad')}<span>Трудно</span></button>
          <button class="bz-face bz-face--neutral" type="button" data-bz-face="neutral" aria-pressed="false">${faceSvg('neutral')}<span>Нормально</span></button>
          <button class="bz-face bz-face--happy" type="button" data-bz-face="happy" aria-pressed="false">${faceSvg('happy')}<span>Получилось!</span></button>
        </div>
        <p class="bz-self__status" data-bz-self-status role="status" aria-live="polite"></p>
      </div>`;

/* ── Печатные листы ── */
const sheetHead = (n, title) => `<p class="bz-sheet__h"><span class="bz-num">${n}</span> ${title}</p>`;

const sheetPic = (word, cls) => {
  const img = wordImg(word);
  return img
    ? `<img class="${cls}__img" src="/img/${img}.webp" width="256" height="256" loading="lazy" decoding="async" alt="">`
    : `<span class="${cls}__emoji" aria-hidden="true">${wordEmoji(word)}</span>`;
};

const sheetCharBody = (b, n) => {
  const rows = charRows(b).map((r) => `        <div class="bz-sheet__charrow">
          <span class="bz-sheet__charpic">${sheetPic(r.word, 'bz-sheet__charpic')}</span>
          <span class="bz-sheet__chararrow" aria-hidden="true">→</span>
          <span class="bz-sheet__sound">${esc(r.sound)}</span>
          <span class="bz-sheet__chararrow" aria-hidden="true">→</span>
          <span class="bz-sheet__chartags"><span class="bz-sheet__bell" aria-hidden="true">${r.bell}</span> ${esc(r.tags.join(' · '))}</span>
          <span class="bz-sheet__chararrow" aria-hidden="true">→</span>
          <span class="bz-sheet__circle" aria-hidden="true"></span>
        </div>`).join('\n');
  return `${sheetHead(n, 'Характеристика звука.')}
      <div class="bz-sheet__char${b.hardness === 'both' ? ' bz-sheet__char--two' : ''}">
${rows}
        <p class="bz-sheet__legend">Кружок: гласный — красный, твёрдый согласный — синий, мягкий — зелёный.</p>
      </div>`;
};

const sheetPresenceTask = (b, n, t) => {
  const cards = b.soundWords.map((it) => `        <div class="bz-sheet__wcard">
          <span class="bz-sheet__pic">${sheetPic(it.word, 'bz-sheet__pic')}</span>
          <span class="bz-sheet__circle" aria-hidden="true"></span>
        </div>`).join('\n');
  return `    <div class="bz-sheet__task">
      ${sheetHead(n, `${esc(t.presenceTitle)} ${esc(t.presenceInstruction)}`)}
      <div class="bz-sheet__words">
${cards}
      </div>
    </div>`;
};

const sheetTracePicTask = (b, n) => {
  const art = b.raskraskiId
    ? `<img class="bz-sheet__raskraska" src="/img/raskraski/${b.raskraskiId}.webp" width="1024" height="1024" loading="lazy" decoding="async" alt="">`
    : `<span class="bz-sheet__cheese" aria-hidden="true">${cheeseSvg}</span>`;
  return `      <div class="bz-sheet__midcol bz-sheet__midcol--pic">
        ${sheetHead(n, 'Обведи и раскрась.')}
        <div class="bz-sheet__picbox">
          ${art}
          <span class="bz-sheet__picword">${esc(wordUpper(b.keyword))}</span>
        </div>
      </div>`;
};

const sheetFindTask = (b, n) => {
  const cells = b.grid.map((ch) => `<span class="bz-sheet__gridcell">${esc(ch)}</span>`).join('');
  return `      <div class="bz-sheet__midcol">
        ${sheetHead(n, `Найди и обведи все буквы ${b.letter}.`)}
        <div class="bz-sheet__grid">${cells}</div>
      </div>`;
};

const sheetPositionTask = (b, n, t) => {
  const cards = b.positionWords.map((it) => `        <div class="bz-sheet__poscard">
          <span class="bz-sheet__pic">${sheetPic(it.word, 'bz-sheet__pic')}</span>
          <span class="bz-sheet__boxes" aria-hidden="true"><span class="bz-sheet__box"></span><span class="bz-sheet__box"></span><span class="bz-sheet__box"></span></span>
        </div>`).join('\n');
  return `    <div class="bz-sheet__task">
      ${sheetHead(n, `${esc(t.positionTitle)} Раскрась квадратик.`)}
      <div class="bz-sheet__pos">
${cards}
      </div>
    </div>`;
};

const sheetHardSoftTask = (b, n) => {
  const cards = b.hardSoft.map((it) => `        <div class="bz-sheet__hscard">
          <span class="bz-sheet__pic">${sheetPic(it.word, 'bz-sheet__pic')}</span>
          <span class="bz-sheet__hsword">${esc(wordUpper(it.word))}</span>
          <span class="bz-sheet__hsmarks" aria-hidden="true"><span class="bz-sheet__tmark">Т</span><span class="bz-sheet__tmark">М</span></span>
        </div>`).join('\n');
  return `    <div class="bz-sheet__task">
      ${sheetHead(n, `Твёрдый или мягкий? Обведи Т (твёрдый) или М (мягкий).`)}
      <div class="bz-sheet__hs">
${cards}
      </div>
    </div>`;
};

const sheetTraceTask = (b, n, t) => {
  const row = (ch) => {
    const letters = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
      i === 0
        ? `<span class="bz-sheet__trace-letter bz-sheet__trace-letter--solid">${esc(ch)}</span>`
        : `<span class="bz-sheet__trace-letter bz-sheet__trace-letter--outline">${esc(ch)}</span>`
    )).join('');
    return `        <div class="bz-sheet__trace-row">${letters}</div>`;
  };
  return `    <div class="bz-sheet__task">
      ${sheetHead(n, `${esc(t.traceTitle)}.`)}
      <div class="bz-sheet__trace">
${row(b.letter)}
${row(b.letter.toLowerCase())}
      </div>
    </div>`;
};

const sheetSelf = () => `    <div class="bz-sheet__self">
      <p>Оцени себя. Раскрась смайлик.</p>
      <span class="bz-sheet__faces" aria-hidden="true">${['sad', 'neutral', 'happy'].map((k) => `<span class="bz-sheet__face bz-sheet__face--${k}">${faceSvg(k)}</span>`).join('')}</span>
    </div>`;

const sheet1Body = (b, nums, t) => {
  const keyPresence = b.soundWords.filter((x) => x.has).map((x) => x.word).join(', ');
  const keyPosition = b.positionWords.map((x) => `${x.word} — ${bzPosLabel(x.pos)}`).join(', ');
  const keyHardSoft = b.hardSoft
    ? `; №${nums.hardsoft}: ${b.hardSoft.map((x) => `${x.word} — ${x.hard === 'hard' ? 'Т' : 'М'}`).join(', ')}`
    : '';
  return `      <div class="bz-sheet${b.hardSoft ? ' bz-sheet--paired' : ''}">
        <div class="bz-sheet__top">
          <p class="bz-sheet__bigletter" aria-hidden="true">${b.letter}${b.letter.toLowerCase()}</p>
          <div class="bz-sheet__charwrap">
            ${sheetCharBody(b, nums.char)}
          </div>
        </div>
${sheetPresenceTask(b, nums.presence, t)}
    <div class="bz-sheet__mid">
${sheetTracePicTask(b, nums.tracePic)}
${sheetFindTask(b, nums.find)}
    </div>
${sheetPositionTask(b, nums.position, t)}
${b.hardSoft ? sheetHardSoftTask(b, nums.hardsoft) : ''}
${sheetTraceTask(b, nums.trace, t)}
${sheetSelf()}
        <p class="bz-sheet__key">Для взрослых. №${nums.presence}: ${esc(keyPresence)}. №${nums.position}: ${esc(keyPosition)}${esc(keyHardSoft)}.</p>
      </div>`;
};

/* ── Листы 3–4 «Звук и буква»: новые задания ──
   Опираются на те же слова BZ_WORDS и данные буквы. Слова для новых заданий
   подбираются детерминированно, чтобы листы были одинаковыми при каждой сборке. */
const BZ_CONFUSE = {
  'А': 'ЛДМ', 'Б': 'ВДЬ', 'В': 'БЗФ', 'Г': 'ТПК', 'Д': 'АЛБ', 'Е': 'ЁЗС', 'Ё': 'ЕЗО',
  'Ж': 'ХКШ', 'З': 'ЭВС', 'И': 'ЙНМ', 'Й': 'ИН', 'К': 'ЖХГ', 'Л': 'АИМ', 'М': 'ЛИН',
  'Н': 'ИМП', 'О': 'СЭЮ', 'П': 'НТГ', 'Р': 'ВЬФ', 'С': 'ЭЗО', 'Т': 'ГПН', 'У': 'ЧИО',
  'Ф': 'ВРБ', 'Х': 'ЖКС', 'Ц': 'ЩШЧ', 'Ч': 'УИШ', 'Ш': 'ЩЦЖ', 'Щ': 'ШЦЧ', 'Ы': 'ЬИЭ',
  'Э': 'ЗСО', 'Ю': 'ОИУ', 'Я': 'РАЛ',
};

const bzRng = (seed) => {
  let h = 2166136261;
  for (const ch of seed) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const bzShuffle = (arr, seed) => {
  const rnd = bzRng(seed);
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const bzUniq = (arr) => [...new Set(arr)];
const bzSylCount = (w) => syllabifyChunk(w).split('-').length;

/* Картинки для «Обведи картинки, в которых есть звук»: 4 с буквой + 2 без,
   по возможности новые (не из задания 2 листа 1). */
const BZ_COMMON_WORDS = ['дом', 'кот', 'мак', 'лиса', 'нос', 'сыр', 'луна', 'мяч', 'рука', 'лес', 'сова', 'рыба', 'море', 'стул', 'окно', 'утка'];
const bzPresenceWords = (b) => {
  const lower = b.letter.toLowerCase();
  const old = new Set(b.soundWords.map((x) => x.word));
  const all = Object.keys(BZ_WORDS);
  const hasAll = all.filter((w) => w.includes(lower));
  const fresh = bzShuffle(hasAll.filter((w) => !old.has(w)), b.letter + '-new-presence-has');
  const fallback = bzShuffle(hasAll.filter((w) => old.has(w)), b.letter + '-new-presence-fb');
  const has = bzUniq([...fresh, ...fallback, ...hasAll]).slice(0, 4);
  const noPool = bzShuffle(BZ_COMMON_WORDS.filter((w) => BZ_WORDS[w] && !w.includes(lower) && !has.includes(w)), b.letter + '-new-presence-no');
  const no = noPool.slice(0, 2);
  for (const w of all) {
    if (no.length >= 2) break;
    if (!w.includes(lower) && !has.includes(w) && !no.includes(w) && BZ_WORDS[w]) no.push(w);
  }
  return bzShuffle([...has, ...no], b.letter + '-new-presence');
};

/* Крупные буквы для «Обведи только буквы»: 5 целевых + 3 похожих. */
const bzOutlineLetters = (b) => {
  const active = BZ_ALPHABET.filter((a) => a.active).map((a) => a.letter);
  const dist = (BZ_CONFUSE[b.letter] || '').split('').filter((c) => active.includes(c) && c !== b.letter).slice(0, 3);
  for (const c of bzShuffle(active.filter((c) => c !== b.letter), b.letter + '-outline-fill')) {
    if (dist.length >= 3) break;
    if (!dist.includes(c)) dist.push(c);
  }
  return bzShuffle([...Array(5).fill(b.letter), ...dist], b.letter + '-outline');
};

/* Слова для вагончиков: 5–6 слов с 1–3 слогами, в которых есть буква. */
const bzTrainWords = (b) => {
  const lower = b.letter.toLowerCase();
  const preferred = bzUniq([...b.readWords.map((x) => x.word), ...b.soundWords.filter((x) => x.has).map((x) => x.word)]);
  const all = bzUniq([...preferred, ...Object.keys(BZ_WORDS).filter((w) => w.includes(lower))]);
  const groups = { 1: [], 2: [], 3: [] };
  for (const w of all) {
    const n = bzSylCount(w);
    if (n >= 1 && n <= 3 && !groups[n].includes(w)) groups[n].push(w);
  }
  const chosen = [];
  const used = new Set();
  const add = (w) => { if (w && chosen.length < 6 && !used.has(w)) { used.add(w); chosen.push(w); } };
  for (const pass of [0, 1]) {
    for (const n of [1, 2, 3]) add(groups[n][pass]);
  }
  for (const w of all) {
    if (chosen.length >= 6) break;
    if (bzSylCount(w) >= 1 && bzSylCount(w) <= 3) add(w);
  }
  const counts = bzUniq(chosen.map((w) => bzSylCount(w))).sort((x, y) => x - y);
  return { words: chosen, counts };
};

const bzTrainSvg = (counts) => {
  const label = (n) => (n === 1 ? '1 слог' : n === 2 ? '2 слога' : '3 слога');
  const wW = 142;
  const gap = 14;
  const locoW = 166;
  const margin = 8;
  const W = margin + locoW + 14 + counts.length * (wW + gap);
  const H = 112;
  const wagon = (n, i) => {
    const x = margin + locoW + 14 + i * (wW + gap);
    return `<g transform="translate(${x} 18)">
      <rect x="0" y="0" width="${wW}" height="56" rx="10" fill="none" stroke="currentColor" stroke-width="3"/>
      <line x1="0" y1="17" x2="${wW}" y2="17" stroke="currentColor" stroke-width="2.5"/>
      <text x="${wW / 2}" y="41" text-anchor="middle" font-size="24" font-weight="800" fill="currentColor">${label(n)}</text>
      <line x1="0" y1="56" x2="0" y2="66" stroke="currentColor" stroke-width="3"/>
      <line x1="${wW}" y1="56" x2="${wW}" y2="66" stroke="currentColor" stroke-width="3"/>
      <circle cx="32" cy="72" r="11" fill="none" stroke="currentColor" stroke-width="3"/>
      <circle cx="${wW - 32}" cy="72" r="11" fill="none" stroke="currentColor" stroke-width="3"/>
      <circle cx="32" cy="72" r="3" fill="currentColor"/>
      <circle cx="${wW - 32}" cy="72" r="3" fill="currentColor"/>
    </g>`;
  };
  /* Паровоз смотрит влево (вагоны справа, как прицеп за поездом). */
  const loco = `<g transform="translate(${margin + locoW} 14) scale(-1 1)">
    <rect x="16" y="22" width="66" height="56" rx="7" fill="none" stroke="currentColor" stroke-width="3"/>
    <rect x="28" y="34" width="34" height="26" rx="4" fill="none" stroke="currentColor" stroke-width="2.5"/>
    <rect x="82" y="34" width="66" height="44" rx="6" fill="none" stroke="currentColor" stroke-width="3"/>
    <rect x="98" y="8" width="22" height="28" rx="4" fill="none" stroke="currentColor" stroke-width="3"/>
    <path d="M102 4 C97 0 106 2 102 -2" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M118 4 C113 0 122 2 118 -2" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
    <rect x="148" y="48" width="14" height="30" rx="4" fill="none" stroke="currentColor" stroke-width="3"/>
    <line x1="48" y1="78" x2="140" y2="78" stroke="currentColor" stroke-width="3"/>
    <circle cx="44" cy="86" r="12" fill="none" stroke="currentColor" stroke-width="3"/>
    <circle cx="102" cy="86" r="12" fill="none" stroke="currentColor" stroke-width="3"/>
    <circle cx="146" cy="86" r="10" fill="none" stroke="currentColor" stroke-width="3"/>
    <circle cx="44" cy="86" r="3.5" fill="currentColor"/>
    <circle cx="102" cy="86" r="3.5" fill="currentColor"/>
    <circle cx="146" cy="86" r="3" fill="currentColor"/>
    <line x1="140" y1="78" x2="170" y2="78" stroke="currentColor" stroke-width="3"/>
  </g>`;
  return `<svg class="bz-train-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Паровозик с вагонами: ${counts.map(label).join(', ')}">${loco}${counts.map(wagon).join('')}</svg>`;
};

/* Лабиринт 5×4: идеальный лабиринт (DFS), единственный путь от старта
   до финиша; на пути — буква, в тупиках — похожие буквы. */
const BZ_MAZE_COLS = 5;
const BZ_MAZE_ROWS = 4;
const bzMazeData = (letter) => {
  const rnd = bzRng(letter + '-maze');
  const cells = Array.from({ length: BZ_MAZE_COLS * BZ_MAZE_ROWS }, (_, i) => ({
    idx: i, x: i % BZ_MAZE_COLS, y: Math.floor(i / BZ_MAZE_COLS),
    n: true, e: true, s: true, w: true, visited: false,
  }));
  const at = (x, y) => cells[y * BZ_MAZE_COLS + x];
  const start = at(0, 0);
  const stack = [start];
  start.visited = true;
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const dirs = [
      { dx: 0, dy: -1, wall: 'n', opp: 's' },
      { dx: 1, dy: 0, wall: 'e', opp: 'w' },
      { dx: 0, dy: 1, wall: 's', opp: 'n' },
      { dx: -1, dy: 0, wall: 'w', opp: 'e' },
    ].filter((d) => {
      const nx = cur.x + d.dx;
      const ny = cur.y + d.dy;
      return nx >= 0 && nx < BZ_MAZE_COLS && ny >= 0 && ny < BZ_MAZE_ROWS && !at(nx, ny).visited;
    });
    if (dirs.length) {
      const d = dirs[Math.floor(rnd() * dirs.length)];
      const nxt = at(cur.x + d.dx, cur.y + d.dy);
      cur[d.wall] = false;
      nxt[d.opp] = false;
      nxt.visited = true;
      stack.push(nxt);
    } else stack.pop();
  }
  const nexts = (c) => {
    const out = [];
    if (!c.n) out.push(at(c.x, c.y - 1));
    if (!c.e) out.push(at(c.x + 1, c.y));
    if (!c.s) out.push(at(c.x, c.y + 1));
    if (!c.w) out.push(at(c.x - 1, c.y));
    return out;
  };
  const finish = at(BZ_MAZE_COLS - 1, BZ_MAZE_ROWS - 1);
  const prev = new Map();
  const seen = new Set([start]);
  const queue = [start];
  while (queue.length) {
    const cur = queue.shift();
    if (cur === finish) break;
    for (const nxt of nexts(cur)) {
      if (!seen.has(nxt)) { seen.add(nxt); prev.set(nxt, cur); queue.push(nxt); }
    }
  }
  const path = new Set();
  let cur = finish;
  while (cur) { path.add(cur); cur = prev.get(cur); }
  /* Вход и выход: открываем стенки старта (сверху) и финиша (снизу). */
  start.n = false;
  finish.s = false;
  return { cells, path };
};

const bzMazeDistract = (b) => {
  const active = BZ_ALPHABET.filter((a) => a.active).map((a) => a.letter);
  const conf = (BZ_CONFUSE[b.letter] || '').split('').filter((c) => active.includes(c) && c !== b.letter);
  const distract = bzUniq(conf.length ? conf : bzShuffle(active.filter((c) => c !== b.letter), b.letter + '-maze-d'));
  if (!distract.length) distract.push('А');
  return distract;
};

const bzMazeSvg = (b) => {
  const { cells, path } = bzMazeData(b.letter);
  const distract = bzMazeDistract(b);
  const CELL = 58;
  const PAD = 14;
  const TOP = 28;
  const BOTTOM = 12;
  const W = BZ_MAZE_COLS * CELL + PAD * 2;
  const H = BZ_MAZE_ROWS * CELL + PAD + TOP + BOTTOM;
  const x0 = PAD;
  const y0 = TOP;
  let n = 0;
  const letters = cells.map((c) => {
    const ch = path.has(c) ? b.letter : distract[n++ % distract.length];
    const cx = x0 + c.x * CELL + CELL / 2;
    const cy = y0 + c.y * CELL + CELL / 2;
    return `<text x="${cx}" y="${cy + 1}" text-anchor="middle" dominant-baseline="middle" font-size="30" font-weight="900" fill="currentColor">${esc(ch)}</text>`;
  }).join('');
  const lines = [];
  for (const c of cells) {
    const x = x0 + c.x * CELL;
    const y = y0 + c.y * CELL;
    if (c.n) lines.push(`M${x} ${y}h${CELL}`);
    if (c.w) lines.push(`M${x} ${y}v${CELL}`);
    if (c.x === BZ_MAZE_COLS - 1 && c.e) lines.push(`M${x + CELL} ${y}v${CELL}`);
    if (c.y === BZ_MAZE_ROWS - 1 && c.s) lines.push(`M${x} ${y + CELL}h${CELL}`);
  }
  return `<svg class="bz-maze" viewBox="0 0 ${W} ${H}" role="img" aria-label="Лабиринт: пройди от старта к финишу по буквам ${esc(b.letter)}">
      <text x="${x0}" y="18" font-size="16" font-weight="800" fill="currentColor">Старт →</text>
      <text x="${W - x0}" y="${H - 1}" text-anchor="end" font-size="16" font-weight="800" fill="currentColor">→ Финиш</text>
      ${letters}
      <path d="${lines.join(' ')}" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/>
    </svg>`;
};

const bzDottedRowSvg = (letter, count = 4) => {
  const step = 420 / count;
  const xs = Array.from({ length: count }, (_, i) => Math.round(step * (i + 0.5)));
  const marks = xs.map((x) => `<text x="${x}" y="70" text-anchor="middle" font-size="66" font-weight="900" fill="none" stroke="currentColor" stroke-width="2.4" stroke-dasharray="4 5" stroke-linecap="round">${esc(letter)}</text>`).join('');
  return `<svg class="bz-write__dotted" viewBox="0 0 420 84" aria-hidden="true" focusable="false">${marks}<line x1="8" y1="78" x2="412" y2="78" stroke="currentColor" stroke-width="2"/></svg>`;
};

const sheet3Body = (b, nums) => {
  const L = b.letter;
  const phrase = b.unit === 'letter' ? `буква ${L}` : `звук ${b.soundLabel}`;
  const words = bzPresenceWords(b);
  const outline = bzOutlineLetters(b);
  return `      <div class="bz-sheet bz-sheet--write">
        <div class="bz-writehead">
          <p class="bz-sheet__title">Звук и буква ${esc(L)}</p>
          <p class="bz-sheet__sub">Лист 3 · пишем, находим, рисуем</p>
        </div>
        <div class="bz-sheet__task">
          ${sheetHead(nums.write, `Напиши букву, обозначающую звук ${esc(b.soundLabel)}.`)}
          <div class="bz-write">
            <div class="bz-write__letterbox" aria-hidden="true"><span class="bz-write__letter">${esc(L)}</span><span class="bz-write__small">${esc(L.toLowerCase())}</span></div>
            <div class="bz-write__lines">${bzDottedRowSvg(L, 4)}<span class="bz-write__line"></span><span class="bz-write__line"></span></div>
          </div>
        </div>
        <div class="bz-sheet__task">
          ${sheetHead(nums.circleLetters, `Обведи только буквы ${esc(L)}.`)}
          <div class="bz-outline-row" aria-hidden="true">${outline.map((ch) => `<span class="bz-outline-letter">${esc(ch)}</span>`).join('')}</div>
        </div>
        <div class="bz-sheet__task">
          ${sheetHead(nums.circlePics, `Обведи картинки, в которых есть ${esc(phrase)}.`)}
          <div class="bz-sheet__pictures">${words.map((w) => `<span class="bz-sheet__pic">${sheetPic(w, 'bz-sheet__pic')}</span>`).join('')}</div>
        </div>
        <div class="bz-sheet__task bz-sheet__task--draw">
          ${sheetHead(nums.draw, `Нарисуй предмет, в котором есть ${esc(phrase)}.`)}
          <div class="bz-sheet__drawbox"><span class="bz-sheet__drawhint">Место для рисунка</span></div>
        </div>
        <p class="bz-sheet__key">Для взрослых. №${nums.circlePics}: обвести картинки с ${b.unit === 'letter' ? 'буквой' : 'звуком'} — ${words.filter((w) => w.includes(L.toLowerCase())).join(', ')}.</p>
      </div>`;
};

const bzSentenceWords = (b) => {
  const words = b.readWords.map((x) => x.word);
  const count = words.length >= 6 ? 6 : 4;
  return words.slice(0, count);
};

const sheet4Body = (b, nums) => {
  const L = b.letter;
  const train = bzTrainWords(b);
  const sentenceWords = bzSentenceWords(b);
  const pairs = [];
  for (let i = 0; i < sentenceWords.length; i += 2) pairs.push(sentenceWords.slice(i, i + 2));
  const sentenceCards = pairs.map((pair) => `          <div class="bz-sentencecard">
            <div class="bz-sentencecard__pics">${pair.map((w) => `<span class="bz-sentencepic">${sheetPic(w, 'bz-sentencepic')}</span>`).join('')}</div>
            <span class="bz-sentenceline"></span>
            <span class="bz-sentenceline"></span>
          </div>`).join('\n');
  const trainKey = train.words.map((w) => `${w} — ${bzSylCount(w)}`).join(', ');
  return `      <div class="bz-sheet bz-sheet--play">
        <div class="bz-writehead">
          <p class="bz-sheet__title">Звук и буква ${esc(L)}</p>
          <p class="bz-sheet__sub">Лист 4 · слоги, лабиринт и предложение</p>
        </div>
        <div class="bz-sheet__task">
          ${sheetHead(nums.syllableTrain, 'Сосчитай слоги. Запиши число в кружок под картинкой.')}
          <div class="bz-sheet__pictures bz-sheet__pictures--train" style="grid-template-columns: repeat(${train.words.length}, minmax(0, 1fr))">${train.words.map((w) => `<span class="bz-sheet__picbox"><span class="bz-sheet__pic">${sheetPic(w, 'bz-sheet__pic')}</span><span class="bz-count-circle" aria-hidden="true"></span></span>`).join('')}</div>
          ${bzTrainSvg(train.counts)}
        </div>
        <div class="bz-sheet__task bz-sheet__task--maze">
          ${sheetHead(nums.maze, `Пройди лабиринт: двигайся только по буквам ${esc(L)}.`)}
          ${bzMazeSvg(b)}
        </div>
        <div class="bz-sheet__task">
          ${sheetHead(nums.sentence, 'Составь и запиши предложение.')}
          <div class="bz-sentences" style="grid-template-columns: repeat(${pairs.length}, minmax(0, 1fr))">
${sentenceCards}
          </div>
        </div>
        <p class="bz-sheet__key">Для взрослых. №${nums.syllableTrain}: ${esc(trainKey)}. №${nums.maze}: путь — только по буквам ${esc(L)}. №${nums.sentence}: картинки для предложений — ${esc(sentenceWords.join(', '))}.</p>
      </div>`;
};

const sheet2Body = (b, nums) => {
  const anCards = b.analysisWords.map((it) => {
    const boxes = it.word.split('').map(() => '<span class="bz-sheet__anbox"></span>').join('');
    return `        <div class="bz-sheet__ancard">
          <span class="bz-sheet__anpic">${sheetPic(it.word, 'bz-sheet__anpic')}</span>
          <span class="bz-sheet__anword">${esc(wordUpper(it.word))}</span>
          <span class="bz-sheet__anboxes" aria-hidden="true">${boxes}</span>
        </div>`;
  }).join('\n');
  const sylls = b.syllables.map((s) => `<span class="bz-sheet__syl">${esc(s)}</span>`).join('');
  const readWords = b.readWords.map((it) => {
    const raw = syllabifyChunk(it.word).toUpperCase();
    const cls = raw.length >= 10 ? ' bz-sheet__readword--xl' : raw.length === 9 ? ' bz-sheet__readword--long' : raw.length === 8 ? ' bz-sheet__readword--mid' : '';
    return `<span class="bz-sheet__readword${cls}">${syllHtml(it.word, b.letter)}</span>`;
  }).join('');
  const compose = b.composeWords.map((it) => {
    const tiles = it.letters.map((ch) => `<span class="bz-sheet__tile">${esc(ch)}</span>`).join('');
    return `        <div class="bz-sheet__composecard">
          <span class="bz-sheet__composepic">${sheetPic(it.word, 'bz-sheet__composepic')}</span>
          <div class="bz-sheet__composeplay">
            <span class="bz-sheet__tiles" aria-hidden="true">${tiles}</span>
            <span class="bz-sheet__writeline" aria-hidden="true"></span>
            <span class="bz-sheet__writeline" aria-hidden="true"></span>
          </div>
        </div>`;
  }).join('\n');
  const anKey = b.analysisWords.map((it) => `${it.word} — ${it.scheme.map((c) => ({ vowel: 'красный', hard: 'синий', soft: 'зелёный' }[c])).join(', ')}`).join('; ');
  const composeKey = b.composeWords.map((it) => it.word).join(', ');
  return `      <div class="bz-sheet bz-sheet--read">
        <div class="bz-sheet__readhead">
          <p class="bz-sheet__bigletter bz-sheet__bigletter--small" aria-hidden="true">${b.letter}${b.letter.toLowerCase()}</p>
          <div>
            <p class="bz-sheet__title">Буква ${esc(b.letter)}. Читаем и пишем</p>
            <p class="bz-sheet__sub">Лист 2 · для детей, которые уже учатся читать слоги</p>
          </div>
        </div>
    <div class="bz-sheet__task">
      ${sheetHead(nums.analysis, 'Выполни звукобуквенный анализ слова.')}
      <p class="bz-sheet__sub">Впиши буквы в клетки и раскрась звуки: гласный — красный, твёрдый согласный — синий, мягкий — зелёный.</p>
      <div class="bz-sheet__analysis">
${anCards}
      </div>
    </div>
    <div class="bz-sheet__task">
      ${sheetHead(nums.syllables, 'Прочитай слоги.')}
      <div class="bz-sheet__syls">${sylls}</div>
    </div>
    <div class="bz-sheet__task">
      ${sheetHead(nums.read, 'Прочитай слова.')}
      <div class="bz-sheet__readwords">${readWords}</div>
    </div>
    <div class="bz-sheet__task">
      ${sheetHead(nums.compose, 'Составь и запиши слова.')}
      <div class="bz-sheet__compose">
${compose}
      </div>
    </div>
        <p class="bz-sheet__key">Для взрослых. Анализ: ${esc(anKey)}. Слова для составления: ${esc(composeKey)}.</p>
      </div>`;
};

/* ── Страница буквы ── */
const letterPage = (site, b, idx) => {
  const url = `${BASE}${b.slug}/`;
  const prev = idx > 0 ? BUKVY_ZADANIYA[idx - 1] : null;
  const next = idx < BUKVY_ZADANIYA.length - 1 ? BUKVY_ZADANIYA[idx + 1] : null;
  const prevUrl = prev ? `${BASE}${prev.slug}/` : '';
  const nextUrl = next ? `${BASE}${next.slug}/` : '';
  const items = [HOME, SECTION, { name: 'Логопедия', url: '/pechat/logopediya/' }, HUB_CRUMB, { name: `Буква ${b.letter}`, url }];
  const t = taskTexts(b);
  const nums = b.hardSoft
    ? { char: 1, presence: 2, tracePic: 3, find: 4, position: 5, hardsoft: 6, trace: 7, analysis: 8, syllables: 9, train: 10, maze: 11, read: 12, compose: 13 }
    : { char: 1, presence: 2, tracePic: 3, find: 4, position: 5, hardsoft: null, trace: 6, analysis: 7, syllables: 8, train: 9, maze: 10, read: 11, compose: 12 };
  const nums3 = { write: 1, circleLetters: 2, circlePics: 3, draw: 4 };
  const nums4 = { syllableTrain: 1, maze: 2, sentence: 3 };
  const totalGames = 10 + (b.hardSoft ? 1 : 0); // presence, find, position, (hardsoft), trace, анализ, слоги, поезд, лабиринт, слова, compose
  const notes = LETTER_NOTES[b.letter];

  const title = `Буква ${b.letter}: задания для детей — играть и распечатать | Буквоша`;
  const description = `Задания на букву ${b.letter} для дошкольников: характеристика звука, поиск буквы, место звука в слове, слоги, слова, лабиринт и предложение. Онлайн и 4 листа А4.`;
  const keywords = `буква ${b.letter.toLowerCase()} задания, задания на букву ${b.letter.toLowerCase()} для дошкольников, рабочий лист буква ${b.letter.toLowerCase()}, звук ${b.letter.toLowerCase()} задания, ${b.letter.toLowerCase()} прописи и чтение, логопедические задания распечатать`;
  const charSummary = b.kind === 'vowel'
    ? 'гласный'
    : `согласный, ${b.voiced ? 'звонкий' : 'глухой'}, ${b.hardness === 'both' ? 'твёрдый и мягкий' : b.hardness === 'hard' ? 'всегда твёрдый' : 'всегда мягкий'}`;

  const onlineBlocks = [
    onlineCharBlock(b, nums.char),
    onlinePresenceBlock(b, nums.presence, t),
    onlineTracePicBlock(b, nums.tracePic),
    onlineFindBlock(b, nums.find),
    onlinePositionBlock(b, nums.position, t),
    b.hardSoft ? onlineHardSoftBlock(b, nums.hardsoft, t) : '',
    onlineTraceBlock(b, nums.trace, t),
    onlineAnalysisBlock(b, nums.analysis, t),
    onlineSyllablesBlock(b, nums.syllables, t),
    onlineTrainBlock(b, nums.train),
    onlineMazeBlock(b, nums.maze),
    onlineReadBlock(b, nums.read, t),
    onlineComposeBlock(b, nums.compose, t),
  ].filter(Boolean).join('\n');


  const sheet1 = paneWrap(
    sheetFrame('Логопедия · буква ' + b.letter, sheet1Body(b, nums, t), null, ''),
    1,
    ` id="bz-pane-1" role="tabpanel" aria-labelledby="bz-tab-1"`,
  );
  const sheet2 = paneWrap(
    sheetFrame('Логопедия · буква ' + b.letter, sheet2Body(b, nums), null, ''),
    2,
    ` id="bz-pane-2" role="tabpanel" aria-labelledby="bz-tab-2" hidden`,
  );
  const sheet3 = paneWrap(
    sheetFrame('Логопедия · буква ' + b.letter, sheet3Body(b, nums3), null, ''),
    3,
    ` id="bz-pane-3" role="tabpanel" aria-labelledby="bz-tab-3" hidden`,
  );
  const sheet4 = paneWrap(
    sheetFrame('Логопедия · буква ' + b.letter, sheet4Body(b, nums4), null, ''),
    4,
    ` id="bz-pane-4" role="tabpanel" aria-labelledby="bz-tab-4" hidden`,
  );
  const sheet5 = paneWrap(
    sheetFrame('Диплом · буква ' + b.letter, diplomaBody(b), null, '', { header: false }),
    5,
    ` id="bz-pane-5" role="tabpanel" aria-labelledby="bz-tab-5" hidden`,
  );

  const lk = `/pechat/logopediya/`;
  const extraLinks = [
    [`/bukva/${b.slug}/`, `Всё о букве ${b.letter}`, 'стих, загадка, слова, факты и все материалы на одной странице'],
    [`/pechat/propisi/bukva-${b.slug}/`, `Пропись буквы ${b.letter}`, 'обвести букву по контуру и потренироваться на строчках'],
    ['/pechat/logopediya/', 'Логопедия: все материалы', 'гимнастика, чистоговорки, слова и звуки'],
    ['/pechat/kruzhochki/', 'Логопедические кружочки', 'слоги и картинки на звуки Р, Л, С и Ш'],
    ['/pechat/pervyj-zvuk/', 'Определи первый звук', 'назови картинку и запиши первую букву'],
    ['/pechat/tverdye-i-myagkie/', 'Твёрдый или мягкий?', 'согласные звуки в словах и слогах'],
    ['/parovozik-zvukov/', 'Паровозик звуков', 'онлайн-игра: где спрятался звук в слове'],
    ['/poleznoe/fonematicheskiy-sluh-igry/', 'Фонематический слух: 15 игр', 'как слышать звуки в словах - играя'],
  ];

  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel bz-hero">
        <p class="bz-hero__letter" style="color: var(--letter-deep-${b.slug})" aria-hidden="true">${b.letter}${b.letter.toLowerCase()}</p>
        <h1>Буква ${esc(b.letter)}: задания для дошкольников</h1>
        <p class="lead">${esc(b.soundLabel)} — ${esc(charSummary)}. ${esc(b.letter)} — ${idx + 1}-я буква русского алфавита. На этой странице — онлайн-задания с проверкой и четыре рабочих листа А4: «Буква и звук», «Читаем и пишем», «Звук и буква» и «Слоги и рассказ».</p>
        <div class="btn-row btn-row--spaced">
          <a class="btn btn-cta" href="#game">▶ Играть на сайте</a>
        </div>
      </div>

      <section class="section-card accent-edge--blue" id="game" aria-labelledby="game-title">
        <h2 id="game-title">Поиграй на сайте</h2>
        <p class="pb-lead">Выполняй задания по порядку: сайт проверит ответ, назовёт слова и покажет, сколько заданий уже пройдено. Ошибка не страшна — попробуй ещё раз.</p>
        <div class="bz-game" data-bz data-bz-letter="${esc(b.letter)}" data-bz-slug="${esc(b.slug)}"${letterNameAudio(b.letter) ? ` data-bz-letter-audio="${letterNameAudio(b.letter)}"` : ''}>
          <div class="bz-gamebar" data-bz-bar>
            <div class="pb-progress">
              <div class="pb-progress__track" role="progressbar" aria-label="Пройдено заданий" aria-valuemin="0" aria-valuemax="${totalGames}" aria-valuenow="0">
                <span class="pb-progress__fill" data-bz-fill></span>
              </div>
              <p class="pb-progress__text" data-bz-count>Пройдено заданий: 0 из ${totalGames}</p>
            </div>
            <button class="btn btn--outline" type="button" data-bz-reset>↺ Пройти заново</button>
          </div>
          <div class="pb-fx" data-bz-fx aria-hidden="true"></div>
${onlineBlocks}
${onlineSelfBlock()}
          <div class="pb-win" data-bz-win hidden>
            <img class="pb-win__cat" src="/img/mascot/cat-peek-top-star-d1.webp" width="96" height="96" alt="" aria-hidden="true" loading="lazy" decoding="async">
            <div class="pb-win__sticker" aria-hidden="true">${letterSticker(b.letter)}</div>
            <p><b>Молодец!</b> Все задания на букву ${esc(b.letter)} пройдены. Наклейка уже в твоём альбоме на странице букв. Забери диплом с именем и распечатай его.</p>
            <button class="btn btn-cta" type="button" data-bz-open-diploma>🏅 Получить диплом</button>
          </div>
          <noscript><p class="subscribe__note">Игры с проверкой работают с включённым JavaScript. Листы для печати — ниже на этой странице.</p></noscript>
        </div>
      </section>

      ${extraSheet('letters', b)}

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="bz-sheets-title">Распечатай и занимайся</h2>
        <p class="pb-lead">Четыре листа А4 для чёрно-белой печати. <b>Лист 1</b> — знакомство с буквой и звуком: характеристика, поиск звука, обводка, место в слове, прописи и самооценка. <b>Лист 2</b> — для читающих: звукобуквенный анализ, слоги, слова и составление слов. <b>Лист 3</b> — пишем букву, обводим нужные буквы и картинки, рисуем предмет. <b>Лист 4</b> — слоги с вагончиками, лабиринт по буквам и предложение по картинкам. Переключите лист и нажмите «Распечатать». После всех онлайн-заданий открывается <b>диплом</b> с именем ребёнка.</p>
        <div class="bz-sheet-tabs js-only" role="tablist" aria-label="Лист для печати">
          <button class="btn btn--outline is-active" type="button" role="tab" id="bz-tab-1" aria-selected="true" aria-controls="bz-pane-1" data-bz-sheet-tab="1">📄 Лист 1. Буква и звук</button>
          <button class="btn btn--outline" type="button" role="tab" id="bz-tab-2" aria-selected="false" aria-controls="bz-pane-2" data-bz-sheet-tab="2">📖 Лист 2. Читаем и пишем</button>
          <button class="btn btn--outline" type="button" role="tab" id="bz-tab-3" aria-selected="false" aria-controls="bz-pane-3" data-bz-sheet-tab="3">✏️ Лист 3. Звук и буква</button>
          <button class="btn btn--outline" type="button" role="tab" id="bz-tab-4" aria-selected="false" aria-controls="bz-pane-4" data-bz-sheet-tab="4">🚂 Лист 4. Слоги и рассказ</button>
          <button class="btn btn--outline" type="button" role="tab" id="bz-tab-5" aria-selected="false" aria-controls="bz-pane-5" data-bz-sheet-tab="5" data-bz-diploma-tab hidden>🏅 Диплом</button>
        </div>
        ${sheet1}
        ${sheet2}
        ${sheet3}
        ${sheet4}
        ${sheet5}
        ${printActions(GAME_ROOT, 'Открыть игру «Буквоша»')}
        <noscript><p class="subscribe__note">Переключатель листов работает с JavaScript. Первый лист доступен для печати и без него.</p></noscript>
      </section>

      <section class="section-card accent-edge--gold" aria-labelledby="how">
        <h2 id="how">Как заниматься по листу</h2>
        <ol class="bz-how">
          <li><strong>Послушай и назови.</strong> Сначала выполните задания на сайте: нажимайте на картинки — сайт называет слова. Попросите ребёнка повторить слово и выделить ${b.unit === 'letter' ? `букву ${b.letter}` : `звук ${b.soundLabel}`}.</li>
          <li><strong>Заполни лист 1.</strong> Раскрасьте кружок в характеристике звука, отметьте слова, где есть ${b.unit === 'letter' ? `буква ${b.letter}` : `звук ${b.soundLabel}`}, обведите картинку и буквы. На каждое задание — 2–3 минуты, всё сразу делать не нужно.</li>
          <li><strong>Переходи к чтению.</strong> Лист 2 — когда ребёнок уже пробует читать слоги: прочитайте слоги и слова по строчкам, раскрасьте звуки в словах и составьте слова из букв.</li>
          <li><strong>Потренируй руку и речь.</strong> Лист 3 — напиши букву, обведи нужные буквы и картинки, нарисуй предмет. Лист 4 — посчитай слоги вместе с вагончиками, пройди лабиринт по буквам и составь предложение по картинкам.</li>
          <li><strong>Похвали и оцени.</strong> В конце ребёнок сам раскрашивает смайлик. Занимайтесь по 5–10 минут; если устал — вернитесь к букве завтра.</li>
        </ol>
        ${notes ? `<p><strong>Что сказать про букву ${esc(b.letter)}.</strong> ${esc(notes.focus)} <strong>Частая ошибка:</strong> ${esc(notes.mistake)} <strong>Как проверить:</strong> ${esc(notes.check)}</p>` : ''}
        <p class="subscribe__note">Материалы — для домашних занятий и «речевой зарядки». Они не заменяют логопеда: если звук не получается после месяца занятий или вас что-то беспокоит — покажите ребёнка специалисту. Все материалы раздела — в <a href="${lk}">«Логопедии»</a>.</p>
      </section>

      <section class="section-card accent-edge--gold" aria-labelledby="more">
        <h2 id="more">Другие буквы</h2>
        <div class="btn-row">
          ${prev ? `<a class="btn btn--outline" href="${prevUrl}">← ${prev.letter}, ${esc(prev.keyword)}</a>` : ''}
          <a class="btn" href="${BASE}">Все буквы</a>
          ${next ? `<a class="btn btn--outline" href="${nextUrl}" data-next>${next.letter}, ${esc(next.keyword)} →</a>` : ''}
        </div>
      </section>

${relatedList(extraLinks)}`;

  return {
    url,
    dist: `pechat/logopediya/bukvy/${b.slug}/index.html`,
    html: head({
      site, url, title, description, keywords,
      ogType: 'article',
      links: prevNextLinks(site, prevUrl, nextUrl),
      jsonld: [
        creativeLd(site, url, `Буква ${b.letter}: рабочие листы и онлайн-задания`, description, b.letter),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/bukvy-zadaniya.js" defer></script>\n  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── Хаб /pechat/logopediya/bukvy/ ── */
const hubPage = (site) => {
  const items = [HOME, SECTION, { name: 'Логопедия', url: '/pechat/logopediya/' }, HUB_CRUMB];
  const title = 'Задания по буквам: 4 листа А4 на каждую букву | Буквоша';
  const description = 'Задания на каждую букву для детей 4–7 лет: 4 рабочих листа — звук, буквы, место в слове, слоги, слова, прописи, лабиринт и предложение. Онлайн и А4.';
  const active = BUKVY_ZADANIYA;
  const tiles = BZ_ALPHABET.map((a) => {
    if (!a.active) {
      return `            <li class="bz-alpha__item bz-alpha__item--skip">
              <span class="bz-alpha__letter">${a.letter}</span>
              <span class="bz-alpha__word">без звука</span>
            </li>`;
    }
    return `            <li class="bz-alpha__item" data-bz-card="${a.slug}">
              <a class="bz-alpha__link" href="${BASE}${a.slug}/" aria-label="Буква ${a.letter}: задания для детей">
                <span class="bz-alpha__letter" style="color: var(--letter-deep-${a.slug})">${a.letter}</span>
                <span class="bz-alpha__word">${esc(a.word)}</span>
                <span class="bz-alpha__done" data-bz-done hidden>${letterSticker(a.letter)}</span>
              </a>
            </li>`;
  }).join('\n');

  const features = [
    ['1', '🔤', 'Характеристика звука', 'Гласный или согласный, звонкий или глухой, твёрдый или мягкий — с картинкой-примером и кружком-подсказкой.'],
    ['2', '🖼️', 'Есть ли звук в слове?', 'Шесть картинок: ребёнок называет слово и раскрашивает кружок, если в нём есть нужный звук.'],
    ['3', '✏️', 'Обведи и раскрась', 'Контурная картинка со словом на эту букву — обводим по контуру и раскрашиваем.'],
    ['4', '🔍', 'Найди и обведи букву', 'Сетка из 20 букв: найди все пять нужных букв среди похожих.'],
    ['5', '📍', 'Место звука в слове', 'Начало, середина или конец: пять слов и три квадратика под каждым.'],
    ['6', '🎭', 'Твёрдый или мягкий?', 'Для парных согласных — отдельное упражнение: выбери Т или М для четырёх слов.'],
    ['7', '✍️', 'Обведи букву', 'Две строки-прописи: заглавная и строчная буква по контуру.'],
    ['8', '📖', 'Слоги, слова и анализ', 'Лист 2 для читающих: прочитай слоги и слова, раскрась звуки в слове и составь слова из букв.'],
    ['9', '🖊️', 'Пишем букву', 'Лист 3: напиши букву по образцу, обведи только нужные буквы и картинки со звуком, нарисуй предмет.'],
    ['10', '🚂', 'Слоги, лабиринт, предложение', 'Лист 4: посчитай слоги и соедини с вагончиком, пройди лабиринт по буквам, составь предложение по картинкам.'],
  ];

  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel bz-hero bz-hero--hub">
        <div class="bz-hub-demo" role="img" aria-label="Пример: буква А, звук [А], задания — найди букву, место звука, слоги и слова">
          <span class="bz-hub-demo__letter">Аа</span>
          <span class="bz-soundbox">[А]</span>
          <span class="bz-dot bz-dot--red" aria-hidden="true"></span>
          <span class="bz-hub-demo__task">🔍 Найди букву</span>
          <span class="bz-hub-demo__task">📍 Место звука</span>
          <span class="bz-hub-demo__task">📖 Слоги и слова</span>
          <span class="bz-hub-demo__task">🧩 Составь слово</span>
        </div>
        <h1>Задания по буквам: рабочие листы на каждую букву</h1>
        <img class="bz-hub-cover" src="/img/og/og-bukvy-zadaniya.webp" width="1200" height="630" loading="eager" decoding="async" alt="Котёнок Буквоша с рабочими листами по буквам: русский алфавит, задания и прописи">
        <p class="lead">124 рабочих листа по грамоте — по четыре на каждую букву, у которой есть звук. Ребёнок знакомится со звуком, ищет его в словах, обводит букву и картинку, читает слоги и слова, составляет слова из букв, пишет букву, проходит лабиринт и придумывает предложение. Каждое задание можно выполнить <strong>онлайн с проверкой и озвучкой</strong> и <strong>распечатать на А4</strong> — чёрно-белый лист удобно обводить и раскрашивать.</p>
        <p class="lead">Внутри — четыре листа: «Буква и звук» для знакомства (4–6 лет), «Читаем и пишем» для тех, кто уже пробует читать (6–7 лет), «Звук и буква» для письма, поиска и рисования и «Слоги и рассказ» со слогами, лабиринтом и предложением.</p>
        <p class="bz-hub-progress" data-bz-hub-progress hidden></p>
        <div class="btn-row">
          <a class="btn btn-cta" href="#alphabet">Выбрать букву</a>
          <a class="btn btn--outline" href="#how">Как заниматься</a>
        </div>
      </div>

      <section class="section-card accent-edge--blue" id="alphabet" aria-labelledby="alpha-title">
        <h2 id="alpha-title">Русский алфавит: выбери букву</h2>
        <p class="pb-lead">Нажмите на букву — откроются её задания и печатные листы. Буквы <strong>Ъ</strong> и <strong>Ь</strong> звука не обозначают, поэтому заданий на них нет — только <a href="/pechat/propisi/bukva-tvyordyj-znak/">пропись Ъ</a> и <a href="/pechat/propisi/bukva-myagkij-znak/">пропись Ь</a>.</p>
        <ul class="bz-alpha">
${tiles}
        </ul>
      </section>

      <section class="section-card accent-edge--gold" aria-labelledby="what-title">
        <h2 id="what-title">Что на каждом листе</h2>
        <ul class="bz-features">
${features.map(([n, icon, name, desc]) => `          <li class="bz-feature"><span class="bz-feature__num">${n}</span><span class="bz-feature__icon" aria-hidden="true">${icon}</span><div><b>${name}</b><span>${esc(desc)}</span></div></li>`).join('\n')}
        </ul>
        <p class="subscribe__note">Итог: звук на слух, место в слове, обводка, поиск буквы, прописи, слоги, слова, звукобуквенный анализ, лабиринт и предложение — всё в одном месте, без регистрации.</p>
      </section>

      <div class="mascot-wrap">
      <section class="section-card accent-edge--blue has-mascot" aria-labelledby="how-title">
        <h2 id="how-title">Как заниматься</h2>
        <ol class="bz-how">
          <li><strong>Онлайн — сначала.</strong> Откройте букву и пройдите задания на сайте: ребёнок слышит слово, видит подсказку и сразу получает проверку. Это 5–7 минут.</li>
          <li><strong>Печать — потом.</strong> На странице буквы переключите лист и нажмите «Распечатать / сохранить PDF». Лист 1 — знакомство со звуком и буквой; Лист 2 — чтение и звукобуквенный анализ; Лист 3 — письмо, поиск букв и рисунок; Лист 4 — слоги, лабиринт и предложение.</li>
          <li><strong>Коротко и регулярно.</strong> По 5–10 минут в день лучше, чем один длинный вечер. Начинайте с гласных А, О, У, И, затем берите согласные М, Н, П, Т, К.</li>
          <li><strong>Хвалите за попытку.</strong> Если звук пока не получается, не торопите: вернитесь к нему через пару дней. Занятия дома не заменяют логопеда.</li>
        </ol>
        <p class="subscribe__note">Больше материалов по речи — в разделе <a href="/pechat/logopediya/">«Логопедия»</a> и в игре <a href="/bukvosha/">«Буквоша»</a>.</p>
      </section>
        <span class="mascot-sticker mascot-top"><img src="/img/mascot/cat-peek-right-pencil-5.webp" width="180" height="152" loading="lazy" decoding="async" alt="" aria-hidden="true"></span>
      </div>

${relatedList([
    ['/pechat/logopediya/', 'Логопедия: все материалы', 'гимнастика, чистоговорки, слова и звуки'],
    ['/pechat/kruzhochki/', 'Логопедические кружочки', 'слоги и картинки на звуки Р, Л, С и Ш'],
    ['/pechat/pervyj-zvuk/', 'Определи первый звук', 'назови картинку и запиши первую букву'],
    ['/pechat/tverdye-i-myagkie/', 'Твёрдый или мягкий?', 'согласные звуки в словах и слогах'],
    ['/pechat/glasnye-i-soglasnye/', 'Гласные и согласные', 'распредели буквы по двум домикам'],
    ['/parovozik-zvukov/', 'Паровозик звуков', 'онлайн-игра на фонематический слух'],
    ['/pechat/propisi/', 'Прописи всех букв', '66 листов с буквами и словами, 7 зимних прописей'],
    ['/bukva/', 'Всё о буквах', 'стихи, загадки, факты и материалы для каждой буквы'],
  ])}`;

  return {
    url: BASE,
    dist: 'pechat/logopediya/bukvy/index.html',
    html: head({
      site, url: BASE, title, description,
      keywords: 'задания по буквам, рабочие листы по грамоте, задания на букву для дошкольников, звук и буква задания, обучение грамоте распечатать, онлайн задания буквы, логопедические задания а4',
      ogType: 'website',
      jsonld: [
        { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, url: site + BASE, inLanguage: 'ru', audience: audienceLd },
        {
          '@context': 'https://schema.org', '@type': 'ItemList',
          itemListElement: active.map((b, i) => ({
            '@type': 'ListItem', position: i + 1,
            name: `Буква ${b.letter}: задания и рабочие листы`,
            url: site + BASE + b.slug + '/',
          })),
        },
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/bukvy-zadaniya.js" defer></script>\n'),
  };
};

export function bukvyZadaniyaPages(site) {
  return [hubPage(site), ...BUKVY_ZADANIYA.map((b, idx) => letterPage(site, b, idx))];
}

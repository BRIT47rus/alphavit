/* «Волшебная буква» (2026-12-18): /pechat/volshebnaya-bukva/ — хаб и 9
   листов по 4 задания. Задание: добавить одну букву в начале слова, чтобы
   получилось новое слово: рот + К = крот, ель + М = мель. На каждом листе —
   интерактивная проверка на сайте (js/volshebnaya-bukva.js) и печатный лист
   А4 с ответами. Данные и проверка — src/data/volshebnaya-bukva.mjs;
   картинки — src/assets/volshebnaya-bukva (если файла нет, показывается
   эмодзи-заглушка). Озвучка: нажатие на картинку — слово-основа из
   /audio/words/<slug>.mp3 (если запись есть), победа — frazy/molodec.mp3;
   иначе синтез речи. */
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
import { VB_SHEETS, validateVolshebnayaBukva } from '../src/data/volshebnaya-bukva.mjs';

const GAME_ROOT = GAME_URL.replace(/\/$/, '');
const BASE = '/pechat/volshebnaya-bukva/';
const HUB_CRUMB = { name: 'Волшебная буква', url: BASE };
const GAME_NOTE = `Играть в «Буквошу» бесплатно: <b>bukwosha.ru</b>`;
const ASSETS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'assets');
const IMG_DIR = path.join(ASSETS_DIR, 'volshebnaya-bukva');
const IMG_EXT = ['.webp', '.png', '.jpg', '.jpeg'];
const AUDIO_DIR = path.join(ASSETS_DIR, 'audio', 'words');

validateVolshebnayaBukva();

/* Озвучка слова-основы: файл в /audio/words, если он есть (slug = имя файла;
   у «ухи» в игре файл ukha.mp3 — транслит х→kh, как в bukvi/). */
const AUDIO_ALIAS = { uha: 'ukha' };
const wordAudio = (slug) => {
  const name = AUDIO_ALIAS[slug] || slug;
  return fs.existsSync(path.join(AUDIO_DIR, name + '.mp3')) ? `/audio/words/${name}.mp3` : '';
};

const imageExt = (slug) => IMG_EXT.find((ext) => fs.existsSync(path.join(IMG_DIR, slug + ext))) || '';

/* Картинка слова: рисованная из src/assets/volshebnaya-bukva, пока файла нет — эмодзи. */
const picture = (item) => {
  const ext = imageExt(item.slug);
  if (ext) {
    return `<img class="vb-pic__img" src="/img/volshebnaya-bukva/${item.slug}${ext}" width="512" height="512" alt="">`;
  }
  return `<span class="vb-emoji" aria-hidden="true">${item.emoji}</span>`;
};

const accepts = (item) => [
  { add: item.add, word: item.answer, emoji: item.resultEmoji },
  ...(item.alts || []),
];

/* Строка для data-ok: «К:крот:🐁|Г:грот:🕳️» — читает volshebnaya-bukva.js. */
const okAttr = (item) => accepts(item).map((a) => `${a.add}:${a.word}:${a.emoji}`).join('|');

/* ── Интерактивное задание (на сайте) ── */
const gameRow = (item, i) => {
  const more = item.alts && item.alts.length
    ? ' <span class="vb-hint__more">Есть и другие настоящие слова — попробуй!</span>'
    : '';
  const audio = wordAudio(item.slug);
  return `        <div class="vb-row" data-vb-row data-ok="${esc(okAttr(item))}" role="group" aria-label="Задание ${i + 1}: добавь букву к слову ${esc(item.w)}">
          <span class="vb-num" aria-hidden="true">${i + 1}</span>
          <div class="vb-pic" data-vb-say data-say="${esc(item.w)}"${audio ? ` data-audio="${audio}"` : ''} role="button" tabindex="0" title="Послушать слово ${esc(item.w)}" aria-label="Послушать слово ${esc(item.w)}">${picture(item)}<span class="vb-pic__icon" aria-hidden="true">🔊</span></div>
          <div class="vb-line">
            <div class="vb-input-wrap">
              <input class="vb-input" type="text" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="1" placeholder="?" data-vb-input aria-label="Буква перед словом ${esc(item.w)}">
              <span class="vb-mark" data-vb-mark aria-hidden="true"></span>
            </div>
            <span class="vb-word">${esc(item.w)}</span>
          </div>
          <p class="vb-result" data-vb-result hidden></p>
          <p class="vb-hint" data-vb-hint hidden>Подсказка: добавь букву <b>${esc(item.add)}</b> — получится <b>${esc(item.answer)}</b> ${item.resultEmoji}.${more}</p>
        </div>`;
};

const gameBlock = (sheet) => `<div class="vb-game" data-vb>
      <div class="vb-progress">
        <div class="vb-progress__track" role="progressbar" aria-label="Разгадано превращений" aria-valuemin="0" aria-valuemax="${sheet.items.length}" aria-valuenow="0">
          <span class="vb-progress__fill" data-vb-fill></span>
        </div>
        <p class="vb-progress__text" data-vb-count>Разгадано 0 из ${sheet.items.length}</p>
      </div>
      <div class="vb-fx" data-vb-fx aria-hidden="true"></div>
      <div class="vb-list vb-list--game">
${sheet.items.map(gameRow).join('\n')}
      </div>
      <div class="vb-tray js-only" data-vb-tray role="group" aria-label="Буквы для ответа"></div>
      <div class="vb-controls">
        <button class="btn btn-cta vb-controls__main" type="button" data-vb-check>✨ Проверить</button>
        <div class="vb-controls__aux">
          <button class="btn btn--outline" type="button" data-vb-hint-btn>💡 Подсказка</button>
          <button class="btn btn--outline" type="button" data-vb-reveal>👀 Показать ответы</button>
          <button class="btn btn--outline" type="button" data-vb-reset>↺ Заново</button>
        </div>
      </div>
      <p class="vb-status" data-vb-status role="status" aria-live="polite"></p>
      <div class="vb-win" data-vb-win hidden>
        <img class="vb-win__cat" src="/img/mascot/cat-peek-top-star-d1.webp" width="96" height="96" alt="" aria-hidden="true" loading="lazy" decoding="async">
        <p><b>Волшебство получилось!</b> Все слова превращены. Придумай своё превращение: возьми любое слово и добавь букву в начале.</p>
      </div>
      <noscript><p class="subscribe__note">Проверка работает с включённым JavaScript. Лист для печати с ответами — ниже на этой странице.</p></noscript>
    </div>`;

/* ── Печатный лист А4 ── */
const sheetCard = (item) => `        <div class="vb-card">
          <div class="vb-card__pic">${picture(item)}</div>
          <div class="vb-card__word"><span class="vb-blank" aria-hidden="true"></span><span class="vb-word">${esc(item.w)}</span></div>
        </div>`;

const keyPart = (item) => accepts(item).map((a) => `${a.word} (${a.add})`).join(' / ');

const sheetBody = (sheet) => `      <div class="vb-sheet">
        <div class="vb-banner">
          <p class="sheet__title">Добавь одну букву в начале — получится новое слово!</p>
        </div>
        <p class="sheet__sub">Например: ___ рот + К = крот. Подойдёт и другая буква, если получается настоящее слово: ___ рот + Г = грот.</p>
        <div class="vb-grid vb-grid--sheet">
${sheet.items.map(sheetCard).join('\n')}
        </div>
        <p class="vb-key">Ответы: ${esc(sheet.items.map(keyPart).join(' · '))}</p>
      </div>`;

// Вопросы для совместного чтения. Они подсказывают смысл нового слова,
// а кнопка «Подсказка» в самой игре уже показывает готовую букву.
const clues = {
  крот: 'Кто роет подземные ходы и оставляет на лужайке холмики земли?',
  мель: 'Как называется место, где лодка может задеть дно?',
  бусы: 'Что можно собрать из разноцветных шариков на нитке и надеть на шею?',
  гроза: 'Как называют непогоду с громом и молнией?',
  зрачок: 'Как называется тёмный кружок в середине глаза?',
  коса: 'Что получится, если переплести три пряди волос?',
  беда: 'Каким коротким словом можно назвать большую неприятность?',
  плуг: 'Что тянет за собой трактор, когда пашет поле?',
  клещ: 'Кто сидит на травинке и может прицепиться к шерсти собаки?',
  клён: 'У какого дерева резные листья похожи на ладошки, а семена кружатся как вертолётики?',
  нива: 'Как ещё называют поле, на котором растёт хлеб?',
  хлев: 'Как называется сарай, где живут коровы или поросята?',
  муж: 'Кем приходится жене мужчина, с которым она в браке?',
  лось: 'У какого лесного великана широкие рога похожи на лопаты?',
  атом: 'Как называется крошечная частица, из которой можно собрать молекулу?',
  фрак: 'Как называется нарядный чёрный пиджак с двумя длинными хвостами сзади?',
  огород: 'Где во дворе растут на грядках морковь и огурцы?',
  экран: 'На какой части телевизора появляется картинка?',
  спорт: 'Что объединяет футбол, хоккей и плавание?',
  сцена: 'Как называется часть театра, на которой играют актёры?',
  спутник: 'Как называют того, кто идёт с тобой в путешествие?',
  марка: 'Что наклеивают на конверт перед отправкой письма?',
  жара: 'Как одним словом назвать очень жаркую погоду?',
  шпион: 'Кто тайком собирает чужие секреты?',
  муха: 'Кто жужжит у окна и умеет ходить по потолку?',
  шутка: 'Что можно рассказать друзьям, чтобы они рассмеялись?',
  точки: 'Какие маленькие знаки ставят в конце обычных предложений?',
  кролик: 'Какой ушастый сосед зайца живёт у людей и любит грызть морковь?',
  склад: 'Где хранят коробки с товарами, прежде чем отправить их в магазин?',
  комар: 'Кто тоненько пищит над ухом летней ночью и кусается?',
  угол: 'Как называется место, где встречаются две стены комнаты?',
  смех: 'Что слышно в зале, когда клоун очень смешно падает?',
  скот: 'Как одним словом называют коров, овец и коз на ферме?',
  сурок: 'Какой зверёк живёт в норе и спит всю зиму? Его имя спряталось в школьном слове.',
  лямка: 'Какая часть рюкзака лежит на плече?',
  ирис: 'Какой цветок носит то же имя, что и тягучая конфета, но с другим ударением?',
};
const extraQuestions = {
  'vypusk-1': ['Два слова из одной ели', 'Прикройте первую букву в слове «мель». Снова получилась ель. Добавьте Ц, затем Щ. Какое слово обозначает узкое отверстие, а какое подойдёт к фразе «Попасть в …»?'],
  'vypusk-2': ['Что осталось на траве?', 'Сначала превратите осу в причёску. Теперь замените первую букву так, чтобы получились капли воды на утренней траве. Сочините предложение, где встретятся коса и роса.'],
  'vypusk-3': ['Дерево и поле', 'Прочитайте «лён» и «клён». Что из них растёт на поле, а у чего есть ствол? Найдите среди ответов другое название поля. Какие две буквы вы добавили?'],
  'vypusk-4': ['Наряд для лесного гостя', 'Найдите среди ответов лесного зверя и праздничную одежду. Придумайте, куда мог отправиться лось во фраке. Уберите первые буквы у обоих слов и снова прочитайте их.'],
  'vypusk-5': ['Две одинаковые буквы', 'Положите рядом карточки «порт» и «цена». Добавьте к обеим одну и ту же букву. На какое из новых слов укажет футболист, а на какое — актёр?'],
  'vypusk-6': ['Три превращения попугая', 'У попугая ара сразу три превращения. По очереди поставьте перед его именем Ж, Ф и П. Что светит на машине, что бывает летом и как назвать два одинаковых носка?'],
  'vypusk-7': ['Кто попал в сказку?', 'Найдите среди ответов насекомое и длинноухого зверька. Придумайте, какую шутку муха рассказала кролику. Какая птица появится, если убрать Ш из слова «шутка»?'],
  'vypusk-8': ['Спрятанное слово', 'Произнесите «склад» и «смех». Уберите у обоих слов одну и ту же букву. Что можно найти по старой карте, а что согревает зверя зимой?'],
  'vypusk-9': ['Цветок или конфета?', 'Прочитайте «и́рис» и «ири́с», выделяя голосом то первый, то второй слог. Что посадим на клумбе, а что завернём в фантик? Уберите первую букву. Какую крупу вы прочитали?'],
};

function sheetHints(sheet) {
  const [heading, prompt] = extraQuestions[sheet.slug];
  const hints = sheet.items.map(item => {
    const clue = clues[item.answer];
    if (!clue) throw new Error('Волшебная буква — нет вопроса для ' + item.w);
    return `          <li><b>${esc(item.w)}</b> — ${esc(clue)}</li>`;
  });
  return `      <section class="section-card accent-edge--blue" aria-labelledby="how">
        <h2 id="how">Подсказки без ответов</h2>
        <p>Прочитайте ребёнку вопрос к нужной картинке. Пусть он назовёт новое слово и покажет, какую букву добавил.</p>
        <ul class="vb-clues">
${hints.join('\n')}
        </ul>
        <a class="btn btn--outline" href="#game">К картинкам</a>
        <h3>${esc(heading)}</h3>
        <p>${esc(prompt)}</p>
      </section>`;
}

/* ── Страница выпуска ── */
const sheetPage = (site, sheet, idx) => {
  const url = `${BASE}${sheet.slug}/`;
  const prev = idx > 0 ? `${BASE}${VB_SHEETS[idx - 1].slug}/` : '';
  const next = idx < VB_SHEETS.length - 1 ? `${BASE}${VB_SHEETS[idx + 1].slug}/` : '';
  const items = [HOME, SECTION, HUB_CRUMB, { name: sheet.short, url }];
  const words = sheet.items.map(it => it.w).join(', ');
  const title = `Волшебная буква №${idx + 1} — ${words} | Буквоша`;
  const description = `Добавь букву в начало каждого слова — ${words}. Четыре загадки с картинками, проверка ответов онлайн и лист А4 для печати. Выпуск ${idx + 1}.`;
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>${esc(sheet.title)}</h1>
        <p class="lead">Преврати слова <b>${esc(words)}</b> в новые. Добавь по одной букве в начале. Можно играть здесь или <a href="#sheet">распечатать лист</a>.</p>
      </div>

      <section class="section-card accent-edge--purple" aria-labelledby="game">
        <h2 id="game">Реши на сайте</h2>
        <p class="vb-lead">Выбери окошко перед словом и нажми букву внизу. Если трудно, попроси взрослого прочитать <a href="#how">вопрос к картинке</a>.</p>
        ${gameBlock(sheet)}
        ${taskVoice('zadanie-vb', `Прочитай слова: ${sheet.items.map((it) => it.w).join(', ')}. Добавь к каждому слову одну букву в начале — получится новое слово.`)}
      </section>

      ${extraSheet('magic', sheet)}

      <section class="section-card" data-sheet-holder aria-labelledby="sheet">
        <h2 id="sheet" class="visually-hidden">Лист для печати</h2>
        ${sheetFrame('Волшебная буква', sheetBody(sheet), GAME_ROOT, GAME_NOTE)}
        ${printActions(`${GAME_ROOT}/logopediya-volshebnaya-bukva`, 'Играть в «Буквоше»')}
      </section>

${sheetHints(sheet)}

      <section class="section-card accent-edge--gold" aria-labelledby="more">
        <h2 id="more">Другие выпуски</h2>
        <div class="btn-row">
          ${prev ? `<a class="btn btn--outline" href="${prev}">← ${esc(VB_SHEETS[idx - 1].short)}</a>` : ''}
          <a class="btn" href="${BASE}">Все выпуски</a>
          ${next ? `<a class="btn btn--outline" href="${next}">${esc(VB_SHEETS[idx + 1].short)} →</a>` : ''}
        </div>
      </section>

${relatedList([
    ['/pechat/parol-iz-slogov/', 'Секретный пароль из слогов', 'последние слоги: Лиса + Халат = САЛАТ'],
    ['/pechat/piramidki-slov/', 'Слоговые пирамидки', 'слово растёт по буквам: К - КО - КОТ'],
    ['/pechat/slogi/', 'Слоговые таблицы и карточки', 'склады, карточки для вырезания'],
    ['/pechat/kartochki-svoi-slova/', 'Карточки из своих слов', 'впишите слова — получите карточки для чтения'],
  ])}`;

  return {
    url,
    dist: `pechat/volshebnaya-bukva/${sheet.slug}/index.html`,
    html: head({
      site, url, title, description,
      keywords: 'волшебная буква, добавь одну букву, играем со словами, звуковой анализ слова, задания для детей 5-7 лет распечатать, чтение и письмо а4',
      ogType: 'article',
      links: prevNextLinks(site, prev, next),
      jsonld: [
        creativeLd(site, url, sheet.title + ' — ' + words, description, null),
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner, '  <script src="/js/volshebnaya-bukva.js" defer></script>\n  <script src="/js/pechat.js" defer></script>\n'),
  };
};

/* ── Хаб /pechat/volshebnaya-bukva/ ── */
const hubPage = (site) => {
  const items = [HOME, SECTION, HUB_CRUMB];
  const title = 'Волшебная буква: добавь букву — получи новое слово | Буквоша';
  const description = 'Волшебная буква: добавьте одну букву в начале слова — и получится новое. 36 заданий на 9 листах А4: решайте на сайте с проверкой или печатайте.';
  const total = VB_SHEETS.reduce((sum, s) => sum + s.items.length, 0);
  const perSheet = VB_SHEETS[0].items.length;
  const inner = `      ${crumbsHtml(items)}
      <div class="page-panel hero-panel">
        <h1>Волшебная буква</h1>
        <p class="vb-demo" role="img" aria-label="Пример: добавь к слову рот букву К, получится крот"><span class="vb-demo__add" aria-hidden="true">К</span><span class="vb-demo__word" aria-hidden="true">рот</span></p>
        <p class="lead">Как из «рта» сделать «крота», а из «ели» — «мель»? Очень просто: добавить всего одну букву в начале! ✨</p>
        <p class="lead">${VB_SHEETS.length} листов по ${perSheet} задания — ${total} превращений. Можно решать прямо на сайте с проверкой или распечатать лист А4 с ответами. Озвучка не нужна: ребёнок читает слово и подбирает букву сам.</p>
        <div class="btn-row">
          <a class="btn btn-cta" href="${BASE}${VB_SHEETS[0].slug}/">Начать с выпуска 1</a>
          <a class="btn btn--outline" href="#vypuski">Все выпуски</a>
        </div>
      </div>

      <section class="section-card accent-edge--gold" id="vypuski" aria-labelledby="vypuski-title">
        <h2 id="vypuski-title">Выпуски заданий</h2>
        <ul class="pechat-links">
${VB_SHEETS.map((s) => `          <li class="pechat-link"><a href="${BASE}${s.slug}/"><b>${esc(s.title)}</b><span>${esc(s.note)} · ${s.items.length} задания</span></a></li>`).join('\n')}
        </ul>
      </section>

      <div class="mascot-wrap">
      <section class="section-card accent-edge--blue has-mascot" aria-labelledby="about">
        <h2 id="about">Зачем это нужно</h2>
        <p>Задание — отличный тренажёр для будущих первоклассников. Оно учит ребёнка <strong>слышать и выделять звуки в словах</strong>, понимать разницу между звуком и буквой и быть внимательным к тому, как устроено слово.</p>
        <p>А ещё каждое превращение обогащает словарный запас: «рот» — «крот», «ель» — «мель», «роза» — «гроза». Обязательно спросите, что значит новое слово, и предложите придумать с ним предложение.</p>
        <p>Хотите продолжение на экране? <a href="/bukvosha/">Откройте игру «Буквоша»</a> — там буквы, слоги и первые слова со звуком.</p>
      </section>
        <span class="mascot-sticker mascot-top"><img src="/img/mascot/cat-peek-right-pencil-5.webp" width="180" height="152" loading="lazy" decoding="async" alt="" aria-hidden="true"></span>
      </div>

      <section class="section-card" aria-labelledby="how">
        <h2 id="how">Как играть</h2>
        <ol>
          <li><strong>Прочитайте слово.</strong> Покажите картинку и назовите слово: «рот».</li>
          <li><strong>Спросите про букву.</strong> «Какую букву нужно добавить в начале, чтобы получилось новое слово?» — «К» — получится «крот».</li>
          <li><strong>Объясните новое слово.</strong> Попросите ребёнка сказать, что оно значит, и придумать с ним предложение.</li>
        </ol>
        <p>Подойдёт любое настоящее слово: к «рот» можно добавить К (<b>крот</b>) или Г (<b>грот</b>), к «ель» — М (<b>мель</b>), Ц (<b>цель</b>) или Щ (<b>щель</b>). На сайте принимаются все детские варианты, а на печатном листе внизу — ответы для проверки.</p>
      </section>

      <section class="section-card" aria-labelledby="next">
        <h2 id="next">Что ещё почитать и поиграть</h2>
        <ul>
          <li><a href="/pechat/parol-iz-slogov/">Секретный пароль из слогов</a> — сложи слово из последних слогов.</li>
          <li><a href="/pechat/volshebnaya-mozaika/">Волшебная мозаика</a> — раскрась буквы и увидишь картинку: ёлка, домик, грибок, ракета.</li>
          <li><a href="/pechat/piramidki-slov/">Слоговые пирамидки</a> — слово растёт по одной букве.</li>
          <li><a href="/pechat/slogi/">Слоговые таблицы и карточки</a> — склады и слоги для вырезания.</li>
          <li><a href="/pechat/kartochki-svoi-slova/">Карточки из своих слов</a> — впишите слова и получите карточки для чтения.</li>
        </ul>
        <div class="btn-row">
          <a class="btn btn-cta" href="/bukvosha/">Играть в «Буквошу»</a>
          <a class="btn btn--outline" href="/pechat/">Все материалы для печати</a>
        </div>
      </section>`;

  return {
    url: BASE,
    dist: 'pechat/volshebnaya-bukva/index.html',
    html: head({
      site, url: BASE, title, description,
      keywords: 'волшебная буква, добавь одну букву, играем со словами, из рта крот, из ели мель, звуковой анализ, задания для детей 5-7 лет, распечатать задания',
      ogType: 'website',
      jsonld: [
        { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, url: site + BASE, inLanguage: 'ru', audience: audienceLd },
        {
          '@context': 'https://schema.org', '@type': 'ItemList',
          itemListElement: VB_SHEETS.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.title, url: site + BASE + s.slug + '/' })),
        },
        breadcrumbLd(site, items),
      ],
    }) + '\n' + bodyHtml(inner),
  };
};

export function volshebnayaBukvaPages(site) {
  return [hubPage(site), ...VB_SHEETS.map((s, idx) => sheetPage(site, s, idx))];
}

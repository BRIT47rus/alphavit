/**
 * «Автоматизация звуков» (/pechat/avtomatizatsiya-zvukov/): 9 целевых звуков
 * (Ф, К, В, З, Т, Л, Ш, Р, С) и 21 блок заданий по мотивам присланных
 * логопедических листов. В каждом блоке — игры на сайте и печатный лист А4.
 *
 * Поля:
 *   AVTO_SOUNDS[]:
 *     slug, letter, short, title, note, lead, blocks[]
 *   block:
 *     id, title, lead, games[], print{...}, taskVoice
 * Каждая картинка лежит в showcase/src/assets/<img> (img начинается с avto/).
 */

const AV = 'avto/';
const img = (rel) => AV + rel;

/* Детерминированно переставляем варианты ответа, чтобы правильный не был всегда первым. */
const arrange = (correctOpt, wrongOpts, seed = 0) => {
  const arr = [{ ...correctOpt, correct: true }, ...wrongOpts.map((o) => ({ ...o, correct: false }))];
  const shift = ((seed % arr.length) + arr.length) % arr.length;
  return arr.slice(shift).concat(arr.slice(0, shift));
};

/* ── Ф ── */
const F_ITEMS = [
  ['фен', 'f/fen'], ['фикус', 'f/fikus'], ['фото', 'f/foto'],
  ['финик', 'f/finik'], ['фея', 'f/feya'], ['фазан', 'f/fazan'],
  ['фантик', 'f/fantik'], ['фара', 'f/fara'], ['фасоль', 'f/fasol'],
].map(([word, path]) => ({ word, img: img(path + '.webp') }));

/* ── К ── */
const K_ITEMS = [
  ['капитан', 'k/kapitan'], ['кит', 'k/kit'], ['кабан', 'k/kaban'],
  ['кофе', 'k/kofe'], ['кот', 'k/kot'], ['канат', 'k/kanat'],
  ['коса', 'k/kosa'], ['конь', 'k/kon'], ['капуста', 'k/kapusta'],
].map(([word, path]) => ({ word, img: img(path + '.webp') }));

const K_PARY = [
  ['kot_v_kepke', 'Кот в кепке'],
  ['kubik_i_kot', 'Кубик и кот'],
  ['kapitan_i_kok', 'Капитан и кок'],
  ['kot_i_kaban', 'Кот и кабан'],
  ['kotenok_i_kot', 'Котёнок и кот'],
  ['kit_i_kakadu', 'Кит и какаду'],
  ['kubik_i_kaban', 'Кубик и кабан'],
  ['kamen_i_kot', 'Камень и кот'],
  ['kotenok_i_kaban', 'Котёнок и кабан'],
  ['kepka_i_kakadu', 'Кепка и какаду'],
  ['kaktus_i_kot', 'Кактус и кот'],
  ['kot_i_kakadu', 'Кот и какаду'],
].map(([slug, word]) => ({ word, slug, img: img(`k/pary/${slug}.webp`) }));

/* ── В ── */
const V_ITEMS = [
  ['вода', 'v/voda'], ['вагон', 'v/vagon'], ['ваза', 'v/vaza'],
  ['веник', 'v/venik'], ['Вова', 'v/vova'], ['весы', 'v/vesy'],
  ['венок', 'v/venok'], ['вата', 'v/vata'], ['вилка', 'v/vilka'],
].map(([word, path]) => ({ word, img: img(path + '.webp') }));

/* ── З ── */
const Z_ITEMS = [
  ['зонт', 'z/zont'], ['заяц', 'z/zayats'], ['звезда', 'z/zvezda'],
  ['замок', 'z/zamok'], ['заколка', 'z/zakolka'], ['зеркало', 'z/zerkalo'],
  ['земляника', 'z/zemlyanika'], ['звонок', 'z/zvonok'],
].map(([word, path]) => ({
  word,
  img: img(path + '.webp'),
  say: `У Зины в корзине ${word}.`,
}));
const Z_ZINA = img('z/zina.webp');

/* ── Т ── */
const T1_SHADOW = [
  ['таз', 'taz'], ['такси', 'taksi'], ['тапки', 'tapki'], ['Таня', 'tanya'],
];
const T1_ITEMS = T1_SHADOW.map(([word, slug]) => ({
  word,
  img: img(`t/labirint/${slug}.webp`),
  shadow: img(`t/labirint/${slug}_shadow.webp`),
}));
const T1_DRAW = [
  ['танк', 't/labirint/tank'], ['тыква', 't/labirint/tykva'], ['туча', 't/labirint/tucha'],
].map(([word, path]) => ({ word, img: img(path + '.webp') }));

const T2_ITEMS = [
  ['тарелка', 't/slova/tarelka', true],
  ['стол', 't/slova/stol', true],
  ['каша', 't/slova/kasha', false],
  ['домик', 't/slova/domik', false],
  ['светофор', 't/slova/svetofor', true],
  ['кот', 't/slova/kot', true],
  ['торт', 't/slova/tort', true],
  ['тапки', 't/slova/tapki_blue', true],
].map(([word, path, target]) => ({
  word,
  img: img(path + '.webp'),
  target,
}));
const T2_PANELS = [
  { word: 'Кот сидит на тумбочке.', say: 'Кот сидит на тумбочке.', img: img('t/slova/panel1.webp') },
  { word: 'У Тани новые тапки.', say: 'У Тани новые тапки.', img: img('t/slova/panel2.webp') },
  { word: 'У дедушки тыква.', say: 'У дедушки тыква.', img: img('t/slova/panel3.webp') },
  { word: 'Таня моет тарелку.', say: 'Таня моет тарелку.', img: img('t/slova/panel4.webp') },
];
const T_SYLL_WORDS = [
  { word: 'таз', img: img('t/labirint/taz.webp'), syllable: 'ТА' },
  { word: 'тыква', img: img('t/labirint/tykva.webp'), syllable: 'ТЫ' },
  { word: 'туча', img: img('t/labirint/tucha.webp'), syllable: 'ТУ' },
];

/* ── Л ── */
const L1_TASK1 = [
  { word: 'лама', img: img('l/risuem/lama.webp'), syll: 'ЛА' },
  { word: 'палатка', img: img('l/risuem/palatka.webp'), syll: 'ЛА' },
  { word: 'лыжи', img: img('l/risuem/lyzhi.webp'), syll: 'ЛЫ' },
  { word: 'глобус', img: img('l/risuem/globus.webp'), syll: 'ЛО' },
  { word: 'ложка', img: img('l/risuem/lozhka.webp'), syll: 'ЛО' },
];
const L1_TASK2 = [
  { word: 'лошадь', img: img('l/risuem/loshad.webp'), syll: 'ЛО' },
  { word: 'лужа', img: img('l/risuem/luzha.webp'), syll: 'ЛУ' },
  { word: 'лупа', img: img('l/risuem/lupa.webp'), syll: 'ЛУ' },
  { word: 'лапа', img: img('l/risuem/lapa.webp'), syll: 'ЛА' },
  { word: 'ласточка', img: img('l/risuem/lastochka.webp'), syll: 'ЛА' },
  { word: 'ландыш', img: img('l/risuem/landysh.webp'), syll: 'ЛА' },
  { word: 'ласты', img: img('l/risuem/lasty.webp'), syll: 'ЛА' },
  { word: 'лыжник', img: img('l/risuem/lyzhnik.webp'), syll: 'ЛЫ' },
];
const L1_TASK3 = [
  { word: 'мыло', img: img('l/risuem/mylo.webp'), pos: 'mid' },
  { word: 'пчела', img: img('l/risuem/pchela.webp'), pos: 'mid' },
  { word: 'ласточка', img: img('l/risuem/lastochka.webp'), pos: 'start' },
  { word: 'факел', img: img('l/risuem/fakel.webp'), pos: 'end' },
  { word: 'клоун', img: img('l/risuem/kloun.webp'), pos: 'mid' },
];
const L1_TASK4 = [
  { sentence: 'Мальчик положил в рюкзак …', word: 'пенал', img: img('l/risuem/penal.webp'), wrong: ['стул', 'бал'] },
  { sentence: 'Котёнок запрыгнул на высокий …', word: 'стул', img: img('l/risuem/stul.webp'), wrong: ['пенал', 'клоун'] },
  { sentence: 'На празднике был весёлый шумный …', word: 'бал', img: img('l/risuem/bal.webp'), wrong: ['факел', 'шприц'] },
  { sentence: 'Врач малышу поставил …', word: 'укол', img: img('l/risuem/shprits.webp'), wrong: ['бал', 'стул'] },
];

const L2_ITEMS = [
  ['колонна', 'kolonna'], ['половник', 'polovnik'], ['кинжал', 'kinzhal'],
  ['лапти', 'lapti'], ['локоть', 'lokot'], ['весло', 'veslo'],
  ['палатка', 'palatka'], ['молния', 'molniya'], ['молоко', 'moloko'],
  ['болонка', 'bolonka'], ['болото', 'boloto'], ['трава', 'trava'],
].map(([word, slug]) => ({ word, img: img(`l/labirint/${slug}.webp`) }));

const L3_ITEMS = [
  ['колокольчики', 'kolokolchiki'], ['подсолнухи', 'podsolnukhi'], ['фиалки', 'fialki'],
  ['ландыши', 'landyshi'], ['гладиолусы', 'gladiolusy'], ['тюльпаны', 'tyulpany'],
  ['лилии', 'lilii'], ['лаванда', 'lavanda'], ['лютики', 'lyutiki'],
].map(([word, slug]) => ({
  word,
  img: img(`l/tsvety/${slug}.webp`),
  say: `Светлана собирала на лугу ${word}.`,
}));
const L3_SVETLANA = img('l/tsvety/svetlana.webp');

const L4_ITEMS = [
  ['луна', 'luna', 'В космосе Володя увидел луну.'],
  ['луноход', 'lunokhod', 'В космосе Володя увидел луноход.'],
  ['солнце', 'solntse', 'В космосе Володя увидел солнце.'],
  ['планеты', 'planety', 'В космосе Володя увидел планеты.'],
  ['галактика', 'galaktika', 'В космосе Володя увидел галактику.'],
  ['инопланетяне', 'inoplanetyane', 'В космосе Володя увидел инопланетян.'],
  ['облако пыли и газа', 'oblako_gaza', 'В космосе Володя увидел облако пыли и газа.'],
  ['Плутон', 'pluton', 'В космосе Володя увидел Плутон.'],
  ['корабль «Аполлон»', 'korabl', 'В космосе Володя увидел корабль «Аполлон».'],
].map(([word, slug, say]) => ({ word, img: img(`l/kosmos/${slug}.webp`), say }));
const L4_ASTRONAVT = img('l/kosmos/astronavt.webp');

const L5_ITEMS = [
  ['лампа', '💡'], ['юла', '🪀'], ['лупа', '🔍'], ['молоко', '🥛'],
  ['слон', '🐘'], ['пенал', '✏️'], ['пила', '🪚'], ['кукла', '👧'],
  ['лошадь', '🐴'], ['самолёт', '✈️'], ['луковица', '🧅'], ['стул', '🪑'],
  ['лодка', '⛵'], ['мел', '🖍️'], ['лук', '🏹'],
].map(([word, emoji]) => ({ word, emoji }));
const L5_POLKA = img('l/polka/polka.webp');

const L6_PANELS = [
  ['l1', 'Лодка с лыжами.'],
  ['l2', 'Лодка с лупой.'],
  ['l3', 'Лодка с ламой.'],
  ['l4', 'Лодка с луком.'],
  ['l5', 'Лодка с лаптями.'],
  ['lamp1', 'Лампа с мелом.'],
  ['lamp2', 'Лампа с пеналом.'],
  ['lamp3', 'Лампа с факелом.'],
  ['lamp4', 'Лампа с бокалом.'],
  ['lamp5', 'Лампа с котелком.'],
  ['stol1', 'Стол с ласточкой.'],
  ['stol2', 'Стол с куклой.'],
  ['stol3', 'Стол с юлой.'],
  ['stol4', 'Стол с колосом.'],
  ['stol5', 'Стол с лампочкой.'],
].map(([slug, say]) => ({ word: say, say, img: img(`l/predlozh/${slug}.webp`) }));

const L7_ITEMS = [
  ['волосы', 'volosy', 'mid'], ['голова', 'golova', 'mid'],
  ['молоко', 'moloko', 'mid'], ['лапти', 'lapti', 'start'],
  ['пенал', 'penal', 'end'], ['ластик', 'lastik', 'start'],
  ['юла', 'yula', 'mid'], ['факел', 'fakel', 'end'],
  ['котёл', 'kotel', 'end'], ['клоун', 'kloun', 'mid'],
  ['колобок', 'kolobok', 'mid'], ['колонка', 'kolonka', 'mid'],
  ['плакат', 'plakat', 'mid'], ['журнал', 'zhurnal', 'end'],
  ['ломик', 'lomik', 'start'], ['ломтик', 'lomtik', 'start'],
].map(([word, slug, pos]) => ({ word, img: img(`l/shema/${slug}.webp`), pos }));

/* ── Ш ── */
const SH1_ITEMS = [
  ['шайба', 'shayba'], ['шалун', 'shalun'], ['шакал', 'shakal'], ['шило', 'shilo'], ['шифер', 'shifer'],
  ['мышонок', 'myshonok'], ['петушок', 'petushok'], ['кувшинка', 'kuvshinka'], ['ошейник', 'osheynik'], ['мишень', 'mishen'],
  ['карандаш', 'karandash'], ['малыш', 'malysh'], ['мышь', 'mysh'], ['камыш', 'kamysh'], ['душ', 'dush'],
].map(([word, slug]) => ({ word, img: img(`sh/ritm/${slug}.webp`) }));
const SH_HANDS = [
  { label: 'Кулак', img: img('sh/ritm/kulak.webp') },
  { label: 'Ребро ладони', img: img('sh/ritm/rebro.webp') },
  { label: 'Ладонь', img: img('sh/ritm/ladon.webp') },
];

const SH2_SENTENCES = [
  'Кошка в шкафу.',
  'Кошка на шкафу.',
  'Кошка идёт к шкафу.',
  'Кошка лежит под шкафом.',
  'Кошка между шкафом и мешком.',
  'Кошка за шкафом.',
  'Кошка у шкафа.',
  'Кошка отходит от шкафа.',
];
const SH2_ILL = img('sh/predlogi/predlogi.webp');

/* ── Р ── */
const R1_ITEMS = [
  ['роза', 'roza'], ['русалка', 'rusalka'], ['радуга', 'raduga'], ['ранец', 'ranets'], ['рысь', 'rys'],
  ['поросёнок', 'porosenok'], ['пират', 'pirat'], ['сковорода', 'skovoroda'], ['город', 'gorod'], ['ворота', 'vorota'],
  ['топор', 'topor'], ['комар', 'komar'], ['мухомор', 'mukhomor'], ['забор', 'zabor'], ['сыр', 'syr'],
].map(([word, slug]) => ({ word, img: img(`r/ritm/${slug}.webp`) }));
const R_HANDS = [
  { label: 'Кулак', img: img('r/ritm/kulak.webp') },
  { label: 'Ребро ладони', img: img('r/ritm/rebro.webp') },
  { label: 'Ладонь', img: img('r/ritm/ladon.webp') },
];

const R2_ITEMS = [
  ['рак', 'rak', 'Рая рада раку.'],
  ['роза', 'roza', 'Рая рада розе.'],
  ['робот', 'robot', 'Рая рада роботу.'],
  ['радуга', 'raduga', 'Рая рада радуге.'],
  ['корыто', 'koryto', 'Рая рада корыту.'],
  ['сарафан', 'sarafan', 'Рая рада сарафану.'],
  ['пирог', 'pirog', 'Рая рада пирогу.'],
  ['рыба', 'ryba', 'Рая рада рыбе.'],
].map(([word, slug, say]) => ({ word, img: img(`r/raya/${slug}.webp`), say }));
const R2_RAYA = img('r/raya/raya.webp');

const R3_ROWS = [
  [
    { word: 'ракета', img: img('r/lishnij/raketa.webp'), extra: false },
    { word: 'радуга', img: img('r/lishnij/raduga.webp'), extra: false },
    { word: 'рыба', img: img('r/lishnij/ryba.webp'), extra: false },
    { word: 'чашка', img: img('r/lishnij/chashka.webp'), extra: true },
  ],
  [
    { word: 'роза', img: img('r/lishnij/roza.webp'), extra: false },
    { word: 'яблоко', img: img('r/lishnij/yabloko.webp'), extra: true },
    { word: 'рукавица', img: img('r/lishnij/rukavitsa.webp'), extra: false },
    { word: 'расчёска', img: img('r/lishnij/rascheska.webp'), extra: false },
  ],
  [
    { word: 'гайка', img: img('r/lishnij/gayka.webp'), extra: true },
    { word: 'рояль', img: img('r/lishnij/royal.webp'), extra: false },
    { word: 'робот', img: img('r/lishnij/robot.webp'), extra: false },
    { word: 'рукав', img: img('r/lishnij/rukav.webp'), extra: false },
  ],
  [
    { word: 'рубашка', img: img('r/lishnij/rubashka.webp'), extra: false },
    { word: 'рынок', img: img('r/lishnij/rynok.webp'), extra: false },
    { word: 'котёл', img: img('r/lishnij/kotel.webp'), extra: true },
    { word: 'рояль', img: img('r/lishnij/royal2.webp'), extra: false },
  ],
];

/* ── С ── */
const S1_PAIRS = [
  ['самокат', 'самокаты', 'samokat'],
  ['сова', 'совы', 'sova'],
  ['лиса', 'лисы', 'lisa'],
  ['самолёт', 'самолёты', 'samolyot'],
  ['солдат', 'солдаты', 'soldat'],
  ['посылка', 'посылки', 'posylka'],
  ['кактус', 'кактусы', 'kaktus'],
  ['автобус', 'автобусы', 'avtobus'],
  ['стол', 'столы', 'stol'],
  ['сапог', 'сапоги', 'sapog'],
  ['колесо', 'колёса', 'koleso'],
  ['слон', 'слоны', 'slon'],
  ['суп', 'супы', 'sup'],
].map(([one, many, slug]) => ({
  one,
  many,
  img: img(`s/pary/${slug}.webp`),
  say: `${one} — ${many}.`,
}));
const S1_RIGHT_ORDER = [1, 6, 0, 3, 2, 4, 5, 8, 7, 11, 10, 12, 9];

const S2_PAIRS = [
  ['сахар', 'сахарок', 'sahar', 'saharok'],
  ['бусы', 'бусики', 'busy', 'busiki'],
  ['сом', 'сомик', 'som', 'somik'],
  ['стол', 'столик', 'stol', 'stolik'],
  ['стул', 'стульчик', 'stul', 'stulchik'],
  ['самолёт', 'самолётик', 'samolyot', 'samolyotik'],
  ['посуда', 'посудка', 'posuda', 'posudka'],
].map(([big, small, bigSlug, smallSlug]) => ({
  big,
  small,
  imgBig: img(`s/laskovo/${bigSlug}.webp`),
  imgSmall: img(`s/laskovo/${smallSlug}.webp`),
  say: `У совы ${big}, у совёнка ${small}.`,
}));
const S2_OWLS = img('s/laskovo/sovy.webp');

/* ── Голоса заданий ── */
const echo = (arr) => arr.join(', ');

export const AVTO_SOUNDS = [
  {
    slug: 'zvuk-f',
    letter: 'Ф',
    short: 'Звук Ф',
    title: 'Автоматизация звука Ф',
    note: 'Слова со звуком Ф: фен, фикус, фото, финик, фея, фазан, фантик, фара, фасоль.',
    lead: 'Звук [Ф] — глухой согласный: губы и зубы встречают воздух, голос не звенит. В этом разделе — картинки-слова со звуком Ф, игра с озвучкой и печатный лист А4.',
    blocks: [
      {
        id: 'slova',
        title: 'Слова со звуком Ф',
        lead: 'Рассмотри картинки, назови каждое слово и повтори его 2–3 раза. На сайте нажимай на карточку — услышишь слово; на печатном листе закрашивай кружочек за каждым повтором.',
        games: [{
          mode: 'cards',
          title: 'Называй слова',
          hint: 'Нажимай на картинку — сайт назовёт слово. Повтори его и переходи к следующей карточке.',
          items: F_ITEMS,
        }],
        print: { layout: 'words', title: 'Слова со звуком Ф', instruction: 'Назови предмет. Повтори слово 3 раза — закрась три кружочка.', items: F_ITEMS, repeat: 3 },
        taskVoice: `Назови картинки со звуком Ф: ${echo(F_ITEMS.map((x) => x.word))}.`,
      },
    ],
  },
  {
    slug: 'zvuk-k',
    letter: 'К',
    short: 'Звук К',
    title: 'Автоматизация звука К',
    note: 'Слова со звуком К: капитан, кит, кабан, кофе, кот, канат, коса, конь, капуста — и 12 карточек-пар «Кот в кепке».',
    lead: 'Звук [К] — глухой согласный: задняя часть языка поднимается к нёбу, воздух выходит толчком. Сначала — слова со звуком К, потом — весёлые пары и предложения.',
    blocks: [
      {
        id: 'slova',
        title: 'Слова со звуком К',
        lead: 'Назови каждую картинку. Следи, чтобы звук [К] звучал чётко: в начале, в середине или в конце слова.',
        games: [{
          mode: 'cards',
          title: 'Называй слова',
          hint: 'Нажимай на картинку — услышишь слово. Повтори слово 2–3 раза и закрась карточку.',
          items: K_ITEMS,
        }],
        print: { layout: 'words', title: 'Слова со звуком К', instruction: 'Назови предмет. Повтори слово 3 раза — закрась три кружочка.', items: K_ITEMS, repeat: 3 },
        taskVoice: `Назови картинки со звуком К: ${echo(K_ITEMS.map((x) => x.word))}.`,
      },
      {
        id: 'pary',
        title: 'Карточки «Кот в кепке»',
        lead: '12 картинок-пар: кот, капитан, кабан, кит, какаду и другие слова со звуком К. Прочитай подпись и составь предложение по картинке.',
        games: [{
          mode: 'cards',
          title: 'Читай и называй',
          hint: 'Нажми на карточку — сайт прочитает подпись. Повтори фразу и придумай с ней предложение.',
          items: K_PARY.map((x) => ({ word: x.word, say: x.word, img: x.img })),
        }],
        print: { layout: 'cards12', title: 'Карточки со звуком К', instruction: 'Прочитай и назови, кто или что на картинке. Составь предложение со звуком К.', items: K_PARY },
        taskVoice: `Прочитай и назови: ${K_PARY.map((x) => x.word).join('; ')}.`,
      },
    ],
  },
  {
    slug: 'zvuk-v',
    letter: 'В',
    short: 'Звук В',
    title: 'Автоматизация звука В',
    note: 'Слова со звуком В: вода, вагон, ваза, веник, Вова, весы, венок, вата, вилка.',
    lead: 'Звук [В] — звонкий согласный: губы образуют «ворота», а голосок звенит. Называй картинки, слушай слово и повторяй его.',
    blocks: [
      {
        id: 'slova',
        title: 'Слова со звуком В',
        lead: 'Рассмотри картинки и назови слова. Проверь: звук [В] слышится и в начале слова (вода), и в середине (Вова).',
        games: [{
          mode: 'cards',
          title: 'Называй слова',
          hint: 'Нажимай на картинку — услышишь слово. Повтори его 2–3 раза и закрась карточку.',
          items: V_ITEMS,
        }],
        print: { layout: 'words', title: 'Слова со звуком В', instruction: 'Назови предмет. Повтори слово 3 раза — закрась три кружочка.', items: V_ITEMS, repeat: 3 },
        taskVoice: `Назови картинки со звуком В: ${echo(V_ITEMS.map((x) => x.word))}.`,
      },
    ],
  },
  {
    slug: 'zvuk-z',
    letter: 'З',
    short: 'Звук З',
    title: 'Автоматизация звука З',
    note: 'У Зины в корзине: зонт, заяц, звезда, замок, заколка, зеркало, земляника, звонок.',
    lead: 'Звук [З] — звонкий свистящий согласный: губы улыбаются, язык за нижними зубами, голосок звенит. Помоги Зине назвать всё, что лежит в корзине.',
    blocks: [
      {
        id: 'korzina',
        title: 'У Зины в корзине',
        lead: 'Назови предметы в корзине Зины и составь предложение: «У Зины в корзине …». На сайте нажми на карточку — услышишь всё предложение.',
        games: [{
          mode: 'cards',
          title: 'Что у Зины в корзине?',
          hint: 'Нажимай на картинку — сайт произнесёт предложение. Повтори его и переходи к следующему предмету.',
          items: Z_ITEMS,
        }],
        print: { layout: 'zina', title: 'У Зины в корзине', instruction: 'Назови, что лежит у Зины в корзине. Составь предложение: «У Зины в корзине …».', items: Z_ITEMS, image: Z_ZINA },
        taskVoice: `У Зины в корзине: ${echo(Z_ITEMS.map((x) => x.word))}. Назови предметы и составь предложения.`,
      },
    ],
  },
  {
    slug: 'zvuk-t',
    letter: 'Т',
    short: 'Звук Т',
    title: 'Автоматизация звука Т',
    note: 'Кот Том, слоги ТА-ТЭ-ТЫ, тень, предметы со звуком Т и предложения по картинкам.',
    lead: 'Звук [Т] — глухой согласный: кончик языка стучит по верхним зубам. Сначала потренируем слоги и тень вместе с котом Томом, потом найдём звук Т в словах и составим предложения.',
    blocks: [
      {
        id: 'tom',
        title: 'Кот Том: слоги, тень и рисунки',
        lead: 'Помоги коту Тому дойти до слогов ТА, ТЭ и ТЫ, соедини картинки с тенью, раскрась букву Т и дорисуй картинки со звуком Т.',
        games: [
          {
            mode: 'cards',
            title: 'Слоги ТА, ТЭ, ТЫ',
            hint: 'Нажимай на слог — услышишь его. Повтори слог за котом Томом.',
            image: img('t/labirint/tom_run.webp'),
            items: [
              { word: 'ТА', text: 'ТА', say: 'та', syllable: true },
              { word: 'ТЭ', text: 'ТЭ', say: 'тэ', syllable: true },
              { word: 'ТЫ', text: 'ТЫ', say: 'ты', syllable: true },
            ],
          },
          {
            mode: 'match',
            title: 'Картинка и тень',
            hint: 'Зажми картинку и перетащи её на подходящую тень — держи, пока не почувствуешь «толчок». Или просто нажми сначала на картинку, потом на тень. Скажи слово: таз, такси, тапки, Таня.',
            pairs: T1_ITEMS.map((x) => ({
              left: { word: x.word, img: x.img },
              right: { word: x.word, img: x.shadow, shadow: true },
              say: x.word,
            })),
            rightOrder: [2, 0, 3, 1],
          },
        ],
        print: { layout: 't-tom', title: 'Автоматизация звука Т. Кот Том', instruction: '', items: T1_ITEMS, draw: T1_DRAW, cat: img('t/labirint/tom_run.webp') },
        taskVoice: 'Помоги коту Тому. Повтори слоги: та, тэ, ты. Соедини картинки с тенью: таз, такси, тапки, Таня. Раскрась букву Т и дорисуй танк, тыкву и тучу.',
      },
      {
        id: 'slova',
        title: 'Слоги, звук Т в словах и предложения',
        lead: 'Повтори слоги с картинками, обведи только предметы со звуком Т и составь предложения по картинкам.',
        games: [
          {
            mode: 'find',
            title: 'Найди предметы со звуком Т',
            hint: 'Нажимай на картинки, в которых есть звук Т. Правильные обведутся, а остальные покачают головой.',
            items: T2_ITEMS,
          },
          {
            mode: 'cards',
            title: 'Составь предложения',
            hint: 'Нажми на картинку — услышишь предложение. Повтори его и придумай своё.',
            items: T2_PANELS,
          },
        ],
        print: { layout: 't-slova', title: 'Автоматизация звука Т', instruction: '', items: T2_ITEMS, panels: T2_PANELS, syllWords: T_SYLL_WORDS },
        taskVoice: 'Повтори слоги: та, ты, ту. Назови картинки. Обведи только те предметы, в которых есть звук Т. Составь предложения по картинкам.',
      },
    ],
  },
  {
    slug: 'zvuk-l',
    letter: 'Л',
    short: 'Звук Л',
    title: 'Автоматизация звука Л',
    note: 'Семь блоков со звуком Л: слоги и слова, лабиринт, цветы, космос, полка, предложения и схемы.',
    lead: 'Звук [Л] — звонкий согласный: кончик языка упирается в верхние зубы, губы улыбаются. Здесь много заданий: от слогов и слов до лабиринта, предложений и схем. Играйте по блокам: сначала игра на сайте, потом печатный лист.',
    blocks: [
      {
        id: 'risuem',
        title: 'Слоги, слова и предложения со звуком Л',
        lead: 'Произнеси слоги, назови слова, определи место звука Л и закончи предложения. В печатном листе картинки можно дорисовать.',
        games: [
          {
            mode: 'choice',
            title: 'Произнеси слово',
            hint: 'Назови картинку и выбери первый слог: ЛА, ЛО, ЛУ или ЛЫ.',
            questions: L1_TASK1.map((x, i) => {
              const wrongs = ['ЛА', 'ЛО', 'ЛУ', 'ЛЫ'].filter((s) => s !== x.syll).slice(0, 2);
              return {
                prompt: `Какой первый слог в слове «${x.word}»?`,
                img: x.img,
                imgSay: x.word,
                options: arrange({ text: x.syll }, wrongs.map((text) => ({ text })), i + 1),
                say: x.word,
              };
            }),
          },
          {
            mode: 'choice',
            title: 'На какой слог начинается слово?',
            hint: 'Назови картинку и выбери первый слог слова.',
            questions: L1_TASK2.map((x, i) => {
              const wrongs = ['ЛА', 'ЛО', 'ЛУ', 'ЛЫ'].filter((s) => s !== x.syll).slice(0, 2);
              return {
                prompt: `На какой слог начинается слово «${x.word}»?`,
                img: x.img,
                imgSay: x.word,
                options: arrange({ text: x.syll }, wrongs.map((text) => ({ text })), i + 2),
                say: x.word,
              };
            }),
          },
          {
            mode: 'position',
            title: 'Где звук Л?',
            hint: 'Назови слово и определи, где слышится звук Л: в начале, в середине или в конце.',
            sound: 'Л',
            items: L1_TASK3,
          },
          {
            mode: 'choice',
            title: 'Закончи предложение',
            hint: 'Прочитай предложение и выбери подходящую картинку-слово.',
            questions: L1_TASK4.map((x, i) => ({
              prompt: x.sentence,
              options: arrange({ text: x.word }, x.wrong.map((text) => ({ text })), i + 1),
              say: x.sentence.replace('…', x.word),
            })),
          },
        ],
        print: { layout: 'l-risuem', title: 'Автоматизация звука Л', instruction: '', task1: L1_TASK1, task2: L1_TASK2, task3: L1_TASK3, task4: L1_TASK4 },
        taskVoice: 'Произнеси слова и назови первый слог. Определи место звука Л: мыло, пчела, ласточка, факел, клоун. Закончи предложения.',
      },
      {
        id: 'labirint',
        title: 'Игра-лабиринт',
        lead: 'Пройди по лабиринту, назови слова правильно, назови предметы ласково и поиграй в «жадину».',
        games: [{
          mode: 'cards',
          title: 'Слова из лабиринта',
          hint: 'Нажимай на карточки — услышишь слова. На печатном листе пройди по лабиринту и назови их по порядку.',
          items: L2_ITEMS,
        }],
        print: { layout: 'l-maze', title: 'Автоматизация звука Л. Игра-лабиринт', image: img('l/labirint/labirint.webp'), items: L2_ITEMS },
        taskVoice: `Пройди по лабиринту и назови слова: ${echo(L2_ITEMS.map((x) => x.word))}.`,
      },
      {
        id: 'tsvety',
        title: 'Цветы на лугу',
        lead: 'Составь предложение «Светлана собирала на лугу …» и определи, твёрдый Л или мягкий Л’ в названии цветка.',
        games: [{
          mode: 'cards',
          title: 'Цветы Светланы',
          hint: 'Нажимай на цветок — сайт назовёт предложение. Повтори его и назови цветок.',
          items: L3_ITEMS,
        }],
        print: { layout: 'l-flowers', title: 'Автоматизация звука Л в предложении. Дифференциация Л — Л’', instruction: 'Составь предложение «Светлана собирала на лугу…». Определи в названии цветов Л или Л’.', items: L3_ITEMS, image: L3_SVETLANA },
        taskVoice: `Светлана собирала на лугу цветы: ${echo(L3_ITEMS.map((x) => x.word))}. Назови их и определи, твёрдый звук Л или мягкий.`,
      },
      {
        id: 'kosmos',
        title: 'В космосе',
        lead: 'Составь предложение «В космосе Володя увидел …» по каждой картинке.',
        games: [{
          mode: 'cards',
          title: 'Что увидел Володя?',
          hint: 'Нажимай на картинку — сайт произнесёт предложение. Повтори его.',
          items: L4_ITEMS,
        }],
        print: { layout: 'l-space', title: 'Автоматизация звука Л в предложении. Космос', instruction: 'Составь предложение «В космосе Володя увидел …» по каждой картинке.', items: L4_ITEMS, image: L4_ASTRONAVT },
        taskVoice: `В космосе Володя увидел: ${echo(L4_ITEMS.map((x) => x.word))}. Составь предложения.`,
      },
      {
        id: 'polka',
        title: 'Отправь на полку',
        lead: 'Найди на полке все предметы со звуком Л и составь предложение: «Лодку на полку» и т. д.',
        games: [{
          mode: 'cards',
          title: 'Предметы со звуком Л',
          hint: 'Нажимай на карточки — услышишь слова. На печатном листе соедини их с полкой линией.',
          items: L5_ITEMS,
        }],
        print: { layout: 'l-shelf', title: 'Автоматизация звука Л. Полка', instruction: 'Все предметы со звуком Л отправь на полку (соедини линией). Составь предложение: «Лодку на полку» и т. д.', image: L5_POLKA, items: L5_ITEMS },
        taskVoice: 'Найди на полке предметы со звуком Л и составь предложения: лодку на полку, лампу на полку, лошадь на полку.',
      },
      {
        id: 'predlozh',
        title: 'Составь предложения',
        lead: 'Рассмотри картинки и составь предложения: «Лодка с лыжами», «Лампа с пеналом», «Стол с куклой» и другие.',
        games: [{
          mode: 'cards',
          title: 'Предложения по картинкам',
          hint: 'Нажми на картинку — услышишь предложение. Повтори его и придумай своё.',
          items: L6_PANELS,
        }],
        print: { layout: 'l-sentences', title: 'Автоматизация звука Л. Составь предложения', instruction: 'Составь предложение по каждой картинке и запиши его на строчке.', items: L6_PANELS },
        taskVoice: 'Составь предложения по картинкам. Например: лодка с лыжами, лампа с пеналом, стол с куклой.',
      },
      {
        id: 'shema',
        title: 'Соедини слово со схемой',
        lead: 'Назови картинки и определи, где находится звук Л: в начале, в середине или в конце слова.',
        games: [{
          mode: 'position',
          title: 'Где звук Л в слове?',
          hint: 'Назови слово и выбери место звука Л: начало, середина или конец.',
          sound: 'Л',
          items: L7_ITEMS,
        }],
        print: { layout: 'l-schema', title: 'Автоматизация звука Л. Схемы', instruction: 'Назови правильно, соедини слово со схемой.', items: L7_ITEMS },
        taskVoice: `Назови картинки и определи место звука Л: ${echo(L7_ITEMS.map((x) => x.word))}.`,
      },
    ],
    issues: [
      { title: 'Слоги, слова и лабиринт', lead: 'Слоги и слова со звуком Л, предложения-рисунки и игра-лабиринт.', blocks: ['risuem', 'labirint'] },
      { title: 'Цветы и космос', lead: 'Светлана собирает цветы на лугу, Володя летит в космос: составляем предложения.', blocks: ['tsvety', 'kosmos'] },
      { title: 'Полка, предложения и схемы', lead: 'Отправляем предметы на полку, составляем предложения по картинкам и разбираем схемы звука Л.', blocks: ['polka', 'predlozh', 'shema'] },
    ],
  },
  {
    slug: 'zvuk-sh',
    letter: 'Ш',
    short: 'Звук Ш',
    title: 'Автоматизация звука Ш',
    note: 'Кулак-ребро-ладонь: 15 слов со звуком Ш; предлоги: кошка в шкафу, на шкафу, за шкафом.',
    lead: 'Звук [Ш] — глухой шипящий согласный: губы «рупором», язык чашечкой, воздух тёплый. Тренируем слова с движением рук, а потом предлоги.',
    blocks: [
      {
        id: 'ritm',
        title: 'Кулак, ребро, ладонь',
        lead: 'Называй слова со звуком Ш и меняй положение руки после каждого слова: кулак → ребро ладони → ладонь.',
        games: [{
          mode: 'cards',
          title: 'Слова со звуком Ш',
          hint: 'Нажимай на карточку — услышишь слово. Повтори слово и меняй положение руки, как показывает подсказка.',
          gesture: true,
          hands: SH_HANDS,
          items: SH1_ITEMS,
        }],
        print: { layout: 'ritm', title: 'Автоматизация звука Ш. Кулак, ребро, ладонь', instruction: 'Называй предмет и меняй положение руки: кулак → ребро ладони → ладонь.', items: SH1_ITEMS, hands: SH_HANDS },
        taskVoice: `Кулак, ребро, ладонь. Называй слова со звуком Ш: ${echo(SH1_ITEMS.map((x) => x.word))}.`,
      },
      {
        id: 'predlogi',
        title: 'Предлоги: где кошка?',
        lead: 'Рассмотри картинку и составь предложение, правильно употребляя предлоги: в, на, к, под, между, за, у, от.',
        games: [{
          mode: 'cards',
          title: 'Составь предложение',
          hint: 'Нажимай на карточку — сайт произнесёт предложение. Повтори его и покажи кошку на картинке.',
          image: SH2_ILL,
          items: SH2_SENTENCES.map((s) => ({ word: s, say: s })),
        }],
        print: { layout: 'sh-prepositions', title: 'Автоматизация звука Ш. Предлоги', instruction: 'Составь предложение, правильно употребляя предлоги. Впиши подходящий предлог.', image: SH2_ILL, sentences: SH2_SENTENCES },
        taskVoice: 'Составь предложения, правильно употребляя предлоги: Кошка в шкафу. Кошка на шкафу. Кошка идёт к шкафу.',
      },
    ],
  },
  {
    slug: 'zvuk-r',
    letter: 'Р',
    short: 'Звук Р',
    title: 'Автоматизация звука Р',
    note: 'Кулак-ребро-ладонь: 15 слов со звуком Р; «Чему рада Рая?»; найди лишний предмет.',
    lead: 'Звук [Р] — звонкий дрожащий согласный: кончик языка дрожит за верхними зубами. Сначала слова с ритмом рук, потом предложения с Раей и игра «Найди лишнее».',
    blocks: [
      {
        id: 'ritm',
        title: 'Кулак, ребро, ладонь',
        lead: 'Называй слова со звуком Р и меняй положение руки после каждого слова: кулак → ребро ладони → ладонь.',
        games: [{
          mode: 'cards',
          title: 'Слова со звуком Р',
          hint: 'Нажимай на карточку — услышишь слово. Повтори слово и меняй положение руки, как показывает подсказка.',
          gesture: true,
          hands: R_HANDS,
          items: R1_ITEMS,
        }],
        print: { layout: 'ritm', title: 'Автоматизация звука Р. Кулак, ребро, ладонь', instruction: 'Называй предмет и меняй положение руки: кулак → ребро ладони → ладонь.', items: R1_ITEMS, hands: R_HANDS },
        taskVoice: `Кулак, ребро, ладонь. Называй слова со звуком Р: ${echo(R1_ITEMS.map((x) => x.word))}.`,
      },
      {
        id: 'raya',
        title: 'Чему рада Рая?',
        lead: 'Рая рада разным предметам. Составь предложение: «Рая рада …» и назови предмет со звуком Р.',
        games: [{
          mode: 'cards',
          title: 'Рая рада…',
          hint: 'Нажимай на картинку — услышишь предложение. Повтори его.',
          items: R2_ITEMS,
        }],
        print: { layout: 'r-raya', title: 'Автоматизация звука Р в предложении. Чему рада Рая?', instruction: 'Назови предмет и составь предложение: «Рая рада …».', items: R2_ITEMS, image: R2_RAYA },
        taskVoice: `Чему рада Рая? Называй: ${echo(R2_ITEMS.map((x) => x.word))}.`,
      },
      {
        id: 'lishnij',
        title: 'Найди лишний предмет',
        lead: 'В каждом ряду четыре картинки, но одна лишняя — в её слове нет звука Р. Найди и обведи её.',
        games: [{
          mode: 'choice',
          title: 'Что лишнее?',
          hint: 'Назови все картинки ряда и нажми на ту, в слове которой нет звука Р.',
          questions: R3_ROWS.map((row) => {
            const idx = row.findIndex((x) => x.extra);
            return {
              prompt: 'Найди лишний предмет: в каком слове нет звука Р?',
              options: row.map((x, i) => ({ text: x.word, img: x.img, correct: i === idx })),
              correct: idx,
              say: `Лишний предмет — ${row[idx].word}. В этом слове нет звука Р.`,
            };
          }),
        }],
        print: { layout: 'r-extra', title: 'Автоматизация звука Р. Найди лишний предмет', instruction: 'Найди лишний предмет в каждом ряду. Обведи его.', rows: R3_ROWS },
        taskVoice: 'Найди лишний предмет в каждом ряду. В каком слове нет звука Р?',
      },
    ],
  },
  {
    slug: 'zvuk-s',
    letter: 'С',
    short: 'Звук С',
    title: 'Автоматизация звука С',
    note: 'Самокат — самокаты: 13 пар единственного и множественного числа; «У совы сахар, у совёнка сахарок».',
    lead: 'Звук [С] — глухой свистящий согласный: губы улыбаются, язык за нижними зубами, воздух холодный. Сначала пары «один — много», потом ласковые слова со звуком С.',
    blocks: [
      {
        id: 'pary',
        title: 'Самокат — самокаты',
        lead: 'Назови предмет в единственном числе и во множественном: «Самокат — самокаты». На сайте соедини картинку с подходящим словом.',
        games: [{
          mode: 'match',
          title: 'Найди пару',
          hint: 'Нажми на картинку слева, затем на подходящее слово справа. Сайт назовёт пару.',
          pairs: S1_PAIRS.map((x) => ({
            left: { word: x.one, img: x.img },
            right: { word: x.many, text: x.many },
            say: x.say,
          })),
          rightOrder: S1_RIGHT_ORDER,
        }],
        print: { layout: 's-pairs', title: 'Автоматизация звука С. Самокат — самокаты', instruction: 'Назови предмет и соедини его с подходящим словом во множественном числе.', items: S1_PAIRS, rightOrder: S1_RIGHT_ORDER },
        taskVoice: `Самокат — самокаты. Называй предметы: ${echo(S1_PAIRS.map((x) => x.one + ' — ' + x.many))}.`,
      },
      {
        id: 'laskovo',
        title: 'У совы… у совёнка…',
        lead: 'Назови большой предмет и ласково маленький: «У совы сахар, у совёнка сахарок».',
        games: [{
          mode: 'choice',
          title: 'Как назвать ласково?',
          hint: 'Посмотри на большой предмет и выбери подходящее маленькое слово.',
          questions: S2_PAIRS.map((p, idx, all) => {
            const wrongs = all.filter((_, i) => i !== idx).slice(0, 2).map((q) => ({ text: q.small, img: q.imgSmall }));
            return {
              prompt: `«${p.big}» — как назвать ласково?`,
              img: p.imgBig,
              imgSay: p.big,
              options: arrange({ text: p.small, img: p.imgSmall }, wrongs, idx + 1),
              say: p.say,
            };
          }),
        }],
        print: { layout: 's-laskovo', title: 'Автоматизация звука С. Ласковые слова', instruction: 'Составь предложение по образцу: «У совы сахар, у совёнка сахарок».', items: S2_PAIRS, image: S2_OWLS },
        taskVoice: 'Назови ласково: сахар — сахарок, бусы — бусики, сом — сомик, стол — столик, стул — стульчик, самолёт — самолётик, посуда — посудка.',
      },
    ],
  },
];

/** Проверка данных при сборке. */
export const validateAvto = () => {
  const seenSound = new Set();
  for (const s of AVTO_SOUNDS) {
    if (seenSound.has(s.slug)) throw new Error(`avto: повторяется звук ${s.slug}`);
    seenSound.add(s.slug);
    if (!/^[a-z0-9-]+$/.test(s.slug)) throw new Error(`avto: slug «${s.slug}» не латиницей`);
    const seenBlock = new Set();
    for (const b of s.blocks) {
      if (seenBlock.has(b.id)) throw new Error(`avto: повторяется блок ${s.slug}/${b.id}`);
      seenBlock.add(b.id);
      if (!b.games || !b.games.length) throw new Error(`avto: нет игр в ${s.slug}/${b.id}`);
      if (!b.print || !b.print.layout) throw new Error(`avto: нет печатного листа ${s.slug}/${b.id}`);
    }
  }
  return AVTO_SOUNDS;
};

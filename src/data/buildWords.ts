/**
 * Слова для игры «Собери слово» (build-word.tsx).
 *
 * Деление на слоги - по гласным (школьное). `sound` - что произносит TTS для отдельного слога
 * (строчными, чтобы речь звучала естественно). Полное слово - `text` (озвучивается целиком).
 * `verse` - короткий стих-двустишие про слово: кнопка «🎵 Стих» после победы.
 *
 * Пулы:
 *  - BUILD_WORDS_EASY - 1-сложные («лёгкий старт»). В основной игре НЕ используются:
 *    с ними раунд тривиален (один тап - победа). Подключение - флагом родительской зоны (в планах).
 *  - BUILD_WORDS_MAIN - основной пул, только 2+ слога: исходные слова + слова с картинками
 *    из LETTER_VARIANTS (src/data/alphabet.ts), добавлены 2026-10-22.
 *  - BUILD_WORDS - то, что игра использует по умолчанию (= MAIN).
 */

export type BuildSyllable = { text: string; sound: string };

export type BuildWord = {
  /** Слово целиком (для озвучки и показа на карточке после сборки) */
  text: string;
  emoji: string;
  syllables: BuildSyllable[];
  /** Короткий стих про слово (озвучивается кнопкой «🎵 Стих» после победы) */
  verse?: string;
};

/** 1-сложные слова - «лёгкий старт». В основной игре не используются (см. шапку файла). */
export const BUILD_WORDS_EASY: BuildWord[] = [
  // ─── Один слог ───────────────────────────────────────────
  {
    text: 'ДОМ',
    emoji: '🏠',
    verse: 'Вот стоит уютный дом,\nДружно мы живём в нём.',
    syllables: [{ text: 'ДОМ', sound: 'дом' }],
  },
  {
    text: 'ЕЛЬ',
    emoji: '🌲',
    verse: 'Колючая, зелёная ель,\nМашет веткой: добрый день!',
    syllables: [{ text: 'ЕЛЬ', sound: 'ель' }],
  },
  {
    text: 'МЯЧ',
    emoji: '🏀',
    verse: 'Прыг-скок, прыг-скок -\nВесёлый мячик, мой дружок!',
    syllables: [{ text: 'МЯЧ', sound: 'мяч' }],
  },
  {
    text: 'КИТ',
    emoji: '🐳',
    verse: 'В синем море кит плывёт,\nВсем малышам привет шлёт.',
    syllables: [{ text: 'КИТ', sound: 'кит' }],
  },
  {
    text: 'ЛЕВ',
    emoji: '🦁',
    verse: 'Лев - могучий царь зверей,\nРычит громко всех смелей.',
    syllables: [{ text: 'ЛЕВ', sound: 'лев' }],
  },
  {
    text: 'СЛОН',
    emoji: '🐘',
    verse: 'Слон ушастый, как гора,\nХобот тянет с утра.',
    syllables: [{ text: 'СЛОН', sound: 'слон' }],
  },
  {
    text: 'СЫР',
    emoji: '🧀',
    verse: 'Сыр с дырочками - объедение,\nМышки любят угощение.',
    syllables: [{ text: 'СЫР', sound: 'сыр' }],
  },
  {
    text: 'ТОРТ',
    emoji: '🎂',
    verse: 'Свечки на торте зажжём,\nПесню праздника споём.',
    syllables: [{ text: 'ТОРТ', sound: 'торт' }],
  },

];

/** Основной пул - только слова из 2+ слогов. */
export const BUILD_WORDS_MAIN: BuildWord[] = [
  // ─── Два слога ───────────────────────────────────────────
  {
    text: 'АРБУЗ',
    emoji: '🍉',
    verse: 'Как арбуз большой и крут,\nСъешь кусочек - сладость тут!',
    syllables: [{ text: 'АР', sound: 'ар' }, { text: 'БУЗ', sound: 'буз' }],
  },
  {
    text: 'РЫБА',
    emoji: '🐟',
    verse: 'Рыба в речке плескалась,\nХвостиком нам улыбалась.',
    syllables: [{ text: 'РЫ', sound: 'ры' }, { text: 'БА', sound: 'ба' }],
  },
  {
    text: 'ЛУНА',
    emoji: '🌙',
    verse: 'Луна взошла - укрылись сны,\nСветят звёзды с высоты.',
    syllables: [{ text: 'ЛУ', sound: 'лу' }, { text: 'НА', sound: 'на' }],
  },
  {
    text: 'КОШКА',
    emoji: '🐱',
    verse: 'Кошка молочко пила,\nИ мурлыкать начала.',
    syllables: [{ text: 'КОШ', sound: 'кош' }, { text: 'КА', sound: 'ка' }],
  },
  {
    text: 'РОЗА',
    emoji: '🌹',
    verse: 'Алая роза - красавица,\nКапелькой росы умывается.',
    syllables: [{ text: 'РО', sound: 'ро' }, { text: 'ЗА', sound: 'за' }],
  },
  {
    text: 'ВИШНЯ',
    emoji: '🍒',
    verse: 'Спелая вишенка - как серёжка,\nСорви и съешь - совсем немножко!',
    syllables: [{ text: 'ВИШ', sound: 'виш' }, { text: 'НЯ', sound: 'ня' }],
  },
  {
    text: 'ЁЖИК',
    emoji: '🦔',
    verse: 'Ёжик по лесу идёт,\nГрибы на спине несёт.',
    syllables: [{ text: 'Ё', sound: 'ё' }, { text: 'ЖИК', sound: 'жик' }],
  },
  {
    text: 'ЗЕБРА',
    emoji: '🦓',
    verse: 'Зебра - как пешеходный переход,\nЧёрно-белые полоски - вперёд!',
    syllables: [{ text: 'ЗЕБ', sound: 'зеб' }, { text: 'РА', sound: 'ра' }],
  },
  {
    text: 'ЛИСА',
    emoji: '🦊',
    verse: 'Хитрая лиса - рыжий бок,\nПо тропинке - скок-поскок!',
    syllables: [{ text: 'ЛИ', sound: 'ли' }, { text: 'СА', sound: 'са' }],
  },
  {
    text: 'ЛОЖКА',
    emoji: '🥄',
    verse: 'Ложкой суп я помешаю,\nКашу ложкою съедаю.',
    syllables: [{ text: 'ЛОЖ', sound: 'лож' }, { text: 'КА', sound: 'ка' }],
  },
  {
    text: 'ЧАШКА',
    emoji: '☕',
    verse: 'Чашка - чайку налей,\nГостей скорей согрей.',
    syllables: [{ text: 'ЧАШ', sound: 'чаш' }, { text: 'КА', sound: 'ка' }],
  },
  {
    text: 'ЗИМА',
    emoji: '❄️',
    verse: 'Зима пришла - снежок идёт,\nСанки катать детвора зовёт.',
    syllables: [{ text: 'ЗИ', sound: 'зи' }, { text: 'МА', sound: 'ма' }],
  },
  {
    text: 'ГРУША',
    emoji: '🍐',
    verse: 'Груша спелая висит,\nСочным боком манит.',
    syllables: [{ text: 'ГРУ', sound: 'гру' }, { text: 'ША', sound: 'ша' }],
  },
  {
    text: 'БАНАН',
    emoji: '🍌',
    verse: 'Банан - как жёлтый месяц, улыбка,\nОчистим и съедим без запинки.',
    syllables: [{ text: 'БА', sound: 'ба' }, { text: 'НАН', sound: 'нан' }],
  },
  {
    text: 'МОРКОВЬ',
    emoji: '🥕',
    verse: 'Зайка морковку тянет: «Ура!»,\nХрустит оранжевым с утра.',
    syllables: [{ text: 'МОР', sound: 'мор' }, { text: 'КОВЬ', sound: 'ковь' }],
  },
  {
    text: 'ЦВЕТОК',
    emoji: '🌸',
    verse: 'Расцвёл на клумбе цветок,\nПчёлке - сладкий медок.',
    syllables: [{ text: 'ЦВЕ', sound: 'цве' }, { text: 'ТОК', sound: 'ток' }],
  },
  {
    text: 'ПОЕЗД',
    emoji: '🚂',
    verse: 'Паровоз, паровоз,\nЧто в себе ты нам привёз?',
    syllables: [{ text: 'ПО', sound: 'по' }, { text: 'ЕЗД', sound: 'езд' }],
  },
  {
    text: 'ПЧЕЛА',
    emoji: '🐝',
    verse: 'Жу-жу-жу, жу-жу-жу,\nМёд цветочный я несу.',
    syllables: [{ text: 'ПЧЕ', sound: 'пче' }, { text: 'ЛА', sound: 'ла' }],
  },
  {
    text: 'КРОЛИК',
    emoji: '🐰',
    verse: 'Пушистый кролик - прыг-скок,\nМорковку съел - за уголок.',
    syllables: [{ text: 'КРО', sound: 'кро' }, { text: 'ЛИК', sound: 'лик' }],
  },
  {
    text: 'МЕДВЕДЬ',
    emoji: '🐻',
    verse: 'Мишка косолапый по лесу идёт,\nШишки собирает, песенку поёт.',
    syllables: [{ text: 'МЕД', sound: 'мед' }, { text: 'ВЕДЬ', sound: 'ведь' }],
  },

  // ─── Три слога ───────────────────────────────────────────
  {
    text: 'МАШИНА',
    emoji: '🚗',
    verse: 'Би-би! Машина мчится,\nКуда угодно домчится!',
    syllables: [{ text: 'МА', sound: 'ма' }, { text: 'ШИ', sound: 'ши' }, { text: 'НА', sound: 'на' }],
  },
  {
    text: 'МОЛОКО',
    emoji: '🥛',
    verse: 'Молочко в тарелке кота,\nМурчит от радости - красота!',
    syllables: [{ text: 'МО', sound: 'мо' }, { text: 'ЛО', sound: 'ло' }, { text: 'КО', sound: 'ко' }],
  },
  {
    text: 'КОРОВА',
    emoji: '🐄',
    verse: 'Корова травку жуёт,\nМолока много даёт.',
    syllables: [{ text: 'КО', sound: 'ко' }, { text: 'РО', sound: 'ро' }, { text: 'ВА', sound: 'ва' }],
  },
  {
    text: 'СОБАКА',
    emoji: '🐶',
    verse: 'Собака - храбрый пёс,\nГав-гав - и кости принёс!',
    syllables: [{ text: 'СО', sound: 'со' }, { text: 'БА', sound: 'ба' }, { text: 'КА', sound: 'ка' }],
  },
  {
    text: 'КУРИЦА',
    emoji: '🐔',
    verse: 'Ко-ко-ко, курица-ряба,\nСнесла яичко - забава!',
    syllables: [{ text: 'КУ', sound: 'ку' }, { text: 'РИ', sound: 'ри' }, { text: 'ЦА', sound: 'ца' }],
  },
  {
    text: 'КАРТИНА',
    emoji: '🖼️',
    verse: 'На стене картина - красота:\nЛес, река и высота!',
    syllables: [{ text: 'КАР', sound: 'кар' }, { text: 'ТИ', sound: 'ти' }, { text: 'НА', sound: 'на' }],
  },
  {
    text: 'РАКЕТА',
    emoji: '🚀',
    verse: 'Ракета - вжух - в небеса,\nК звёздам - прямо с места!',
    syllables: [{ text: 'РА', sound: 'ра' }, { text: 'КЕ', sound: 'ке' }, { text: 'ТА', sound: 'та' }],
  },
  {
    text: 'ЯБЛОКО',
    emoji: '🍎',
    verse: 'Яблоко - наливное,\nСочное, золотое!',
    syllables: [{ text: 'ЯБ', sound: 'яб' }, { text: 'ЛО', sound: 'ло' }, { text: 'КО', sound: 'ко' }],
  },
  {
    text: 'САМОЛЁТ',
    emoji: '✈️',
    verse: 'У-у-у - самолёт летит,\nПропеллер весело шумит.',
    syllables: [{ text: 'СА', sound: 'са' }, { text: 'МО', sound: 'мо' }, { text: 'ЛЁТ', sound: 'лёт' }],
  },
  {
    text: 'БАБОЧКА',
    emoji: '🦋',
    verse: 'Бабочка порхает - цветам рада,\nНарядилась как для парада!',
    syllables: [{ text: 'БА', sound: 'ба' }, { text: 'БОЧ', sound: 'боч' }, { text: 'КА', sound: 'ка' }],
  },
  {
    text: 'ЛЯГУШКА',
    emoji: '🐸',
    verse: 'Ква-ква-ква - на болоте лягушка,\nЛовит комаров на охоте!',
    syllables: [{ text: 'ЛЯ', sound: 'ля' }, { text: 'ГУШ', sound: 'гуш' }, { text: 'КА', sound: 'ка' }],
  },
  {
    text: 'ПОДАРОК',
    emoji: '🎁',
    verse: 'Подарок - бантик и бант,\nВнутри сюрприз для ребят!',
    syllables: [{ text: 'ПО', sound: 'по' }, { text: 'ДА', sound: 'да' }, { text: 'РОК', sound: 'рок' }],
  },

  // ─── Два слога: добор из LETTER_VARIANTS (слова с картинками) ──
  {
    text: 'ЮЛА',
    emoji: '🪀',
    verse: 'Юла по полу бежит,\nВесело она жужжит.',
    syllables: [{ text: 'Ю', sound: 'ю' }, { text: 'ЛА', sound: 'ла' }],
  },
  {
    text: 'ЕНОТ',
    emoji: '🦝',
    verse: 'Енот - забавный полоскун:\nВсё моет в речке, мой дружок!',
    syllables: [{ text: 'Е', sound: 'е' }, { text: 'НОТ', sound: 'нот' }],
  },
  {
    text: 'СОВА',
    emoji: '🦉',
    verse: 'Сова на суке сидит,\nВо весь лес она глядит.',
    syllables: [{ text: 'СО', sound: 'со' }, { text: 'ВА', sound: 'ва' }],
  },
  {
    text: 'ЗАЯЦ',
    emoji: '🐇',
    verse: 'Заяц серенький сидит,\nМорковку с капустой грызёт.',
    syllables: [{ text: 'ЗА', sound: 'за' }, { text: 'ЯЦ', sound: 'яц' }],
  },
  {
    text: 'ЧАСЫ',
    emoji: '⏰',
    verse: 'Часы идут: тик-так!\nСчитают время так.',
    syllables: [{ text: 'ЧА', sound: 'ча' }, { text: 'СЫ', sound: 'сы' }],
  },
  {
    text: 'ЖАБА',
    emoji: '🐸',
    verse: 'Жаба квакает в пруду:\nКва-ква-ква! Я ждать не могу!',
    syllables: [{ text: 'ЖА', sound: 'жа' }, { text: 'БА', sound: 'ба' }],
  },
  {
    text: 'ЮБКА',
    emoji: '👗',
    verse: 'Юбка - с оборкой, с воланом,\nКружусь в ней, как на карнавале!',
    syllables: [{ text: 'ЮБ', sound: 'юб' }, { text: 'КА', sound: 'ка' }],
  },
  {
    text: 'ЗМЕЯ',
    emoji: '🐍',
    verse: 'Змея по песку ползёт,\nСвой длинный хвостик ведёт.',
    syllables: [{ text: 'ЗМЕ', sound: 'зме' }, { text: 'Я', sound: 'я' }],
  },
  {
    text: 'ЁЛКА',
    emoji: '🎄',
    verse: 'Ёлка в шарах и огнях,\nПраздник живёт в её ветвях!',
    syllables: [{ text: 'ЁЛ', sound: 'ёл' }, { text: 'КА', sound: 'ка' }],
  },
  {
    text: 'ЩУКА',
    emoji: '🐠',
    verse: 'Щука в речке живёт,\nНа рыбалку нас зовёт.',
    syllables: [{ text: 'ЩУ', sound: 'щу' }, { text: 'КА', sound: 'ка' }],
  },
  {
    text: 'МЫШКА',
    emoji: '🐭',
    verse: 'Мышка в норку забежала,\nКрошки там все собирала.',
    syllables: [{ text: 'МЫШ', sound: 'мыш' }, { text: 'КА', sound: 'ка' }],
  },
  {
    text: 'ЖИРАФ',
    emoji: '🦒',
    verse: 'Жираф шейкой до небес\nДостаёт листву с деревьев.',
    syllables: [{ text: 'ЖИ', sound: 'жи' }, { text: 'РАФ', sound: 'раф' }],
  },
  {
    text: 'НОСКИ',
    emoji: '🧦',
    verse: 'Носки - парные братишки:\nЛевый, правый - на ножки!',
    syllables: [{ text: 'НОС', sound: 'нос' }, { text: 'КИ', sound: 'ки' }],
  },
  {
    text: 'ОЛЕНЬ',
    emoji: '🦌',
    verse: 'Олень по лесу шагает,\nВетвистые рога расправляет.',
    syllables: [{ text: 'О', sound: 'о' }, { text: 'ЛЕНЬ', sound: 'лень' }],
  },
  {
    text: 'ПЕТУХ',
    emoji: '🐓',
    verse: 'Петушок на заре встаёт,\nГолосисто песню поёт.',
    syllables: [{ text: 'ПЕ', sound: 'пе' }, { text: 'ТУХ', sound: 'тух' }],
  },
  {
    text: 'ЧАЙНИК',
    emoji: '🫖',
    verse: 'Чайник пыхтит: пых-пых!\nЧай наливает - на двоих.',
    syllables: [{ text: 'ЧАЙ', sound: 'чай' }, { text: 'НИК', sound: 'ник' }],
  },
  {
    text: 'ЛИМОН',
    emoji: '🍋',
    verse: 'Лимон - жёлтый и кислый,\nЗато в чае - полезный!',
    syllables: [{ text: 'ЛИ', sound: 'ли' }, { text: 'МОН', sound: 'мон' }],
  },
  {
    text: 'ГОЛУБЬ',
    emoji: '🕊️',
    verse: 'Голубь - вестник мира,\nЛетит к окошку быстро.',
    syllables: [{ text: 'ГО', sound: 'го' }, { text: 'ЛУБЬ', sound: 'лубь' }],
  },
  {
    text: 'ИНДЮК',
    emoji: '🦃',
    verse: 'Индюк важно шагает,\nСвоим хвостом качает.',
    syllables: [{ text: 'ИН', sound: 'ин' }, { text: 'ДЮК', sound: 'дюк' }],
  },
  {
    text: 'ЙОГУРТ',
    emoji: '🍶',
    verse: 'Йогурт вкусный, сладкий-сладкий,\nЛожка за ложкой - всё в порядке!',
    syllables: [{ text: 'ЙО', sound: 'йо' }, { text: 'ГУРТ', sound: 'гурт' }],
  },
  {
    text: 'ЙОГА',
    emoji: '🧘',
    verse: 'Йога - тихая зарядка:\nПотянулись - всё в порядке!',
    syllables: [{ text: 'ЙО', sound: 'йо' }, { text: 'ГА', sound: 'га' }],
  },
  {
    text: 'ДЕЛЬФИН',
    emoji: '🐬',
    verse: 'Дельфин в волнах играет,\nФонтанчиком нас встречает!',
    syllables: [{ text: 'ДЕЛЬ', sound: 'дель' }, { text: 'ФИН', sound: 'фин' }],
  },
  {
    text: 'ТРАКТОР',
    emoji: '🚜',
    verse: 'Трактор пашет: др-др-др!\nВ поле нет его быстрей!',
    syllables: [{ text: 'ТРАК', sound: 'трак' }, { text: 'ТОР', sound: 'тор' }],
  },
  {
    text: 'ФОНАРЬ',
    emoji: '🏮',
    verse: 'Фонарь зажёгся в вечер,\nТёплым светом всех встречает.',
    syllables: [{ text: 'ФО', sound: 'фо' }, { text: 'НАРЬ', sound: 'нарь' }],
  },

  // ─── Три слога: добор из LETTER_VARIANTS ──
  {
    text: 'ОБЛАКО',
    emoji: '☁️',
    verse: 'Облачко плывёт, плывёт,\nДождик скоро прольёт!',
    syllables: [{ text: 'ОБ', sound: 'об' }, { text: 'ЛА', sound: 'ла' }, { text: 'КО', sound: 'ко' }],
  },
  {
    text: 'ЭСКИМО',
    emoji: '🍦',
    verse: 'Эскимо сладкое - в жару,\nСъешь - и скажешь: «Ура!»',
    syllables: [{ text: 'ЭС', sound: 'эс' }, { text: 'КИ', sound: 'ки' }, { text: 'МО', sound: 'мо' }],
  },
  {
    text: 'УЛИТКА',
    emoji: '🐌',
    verse: 'Улитка - домик на спине,\nПолзёт неспешно по тропе.',
    syllables: [{ text: 'У', sound: 'у' }, { text: 'ЛИТ', sound: 'лит' }, { text: 'КА', sound: 'ка' }],
  },
  {
    text: 'АНАНАС',
    emoji: '🍍',
    verse: 'Ананас - колючий снаружи,\nВнутри слаще всех, он лучший!',
    syllables: [{ text: 'А', sound: 'а' }, { text: 'НА', sound: 'на' }, { text: 'НАС', sound: 'нас' }],
  },
  {
    text: 'ВИНОГРАД',
    emoji: '🍇',
    verse: 'Виноград на ветке висит,\nБусинами сладкими блестит.',
    syllables: [{ text: 'ВИ', sound: 'ви' }, { text: 'НО', sound: 'но' }, { text: 'ГРАД', sound: 'град' }],
  },
  {
    text: 'ВЕРТОЛЁТ',
    emoji: '🚁',
    verse: 'Вертолёт: вжж-вжж! - летит,\nВинтом над полем гудит.',
    syllables: [{ text: 'ВЕР', sound: 'вер' }, { text: 'ТО', sound: 'то' }, { text: 'ЛЁТ', sound: 'лёт' }],
  },
  {
    text: 'ДЕРЕВО',
    emoji: '🌳',
    verse: 'Дерево растёт в лесу,\nДаёт тень и красоту.',
    syllables: [{ text: 'ДЕ', sound: 'де' }, { text: 'РЕ', sound: 'ре' }, { text: 'ВО', sound: 'во' }],
  },
  {
    text: 'ГОРИЛЛА',
    emoji: '🦍',
    verse: 'Горилла в джунглях живёт,\nБананы с веток рвёт.',
    syllables: [{ text: 'ГО', sound: 'го' }, { text: 'РИЛ', sound: 'рил' }, { text: 'ЛА', sound: 'ла' }],
  },
  {
    text: 'ИГРУШКА',
    emoji: '🧸',
    verse: 'Игрушка - плюшевый мишка,\nДружу с ним, как с братишкой!',
    syllables: [{ text: 'ИГ', sound: 'иг' }, { text: 'РУШ', sound: 'руш' }, { text: 'КА', sound: 'ка' }],
  },
  {
    text: 'КОАЛА',
    emoji: '🐨',
    verse: 'Коала на ветке сидит,\nЭвкалипт она хрустит.',
    syllables: [{ text: 'КО', sound: 'ко' }, { text: 'А', sound: 'а' }, { text: 'ЛА', sound: 'ла' }],
  },
  {
    text: 'ЛЕОПАРД',
    emoji: '🐆',
    verse: 'Леопард - в пятнышках, бегом\nОбгонит ветер с облаком!',
    syllables: [{ text: 'ЛЕ', sound: 'ле' }, { text: 'О', sound: 'о' }, { text: 'ПАРД', sound: 'пард' }],
  },
  {
    text: 'НОСОРОГ',
    emoji: '🦏',
    verse: 'Носорог большой и сильный,\nНа носу рожок - вооружён!',
    syllables: [{ text: 'НО', sound: 'но' }, { text: 'СО', sound: 'со' }, { text: 'РОГ', sound: 'рог' }],
  },
  {
    text: 'НОЖНИЦЫ',
    emoji: '✂️',
    verse: 'Ножницы - два ушка-кольца,\nРежут бумагу до конца!',
    syllables: [{ text: 'НОЖ', sound: 'нож' }, { text: 'НИ', sound: 'ни' }, { text: 'ЦЫ', sound: 'цы' }],
  },
  {
    text: 'ОСЬМИНОГ',
    emoji: '🐙',
    verse: 'Осьминог - восемь ног,\nПо морскому дну - шлёп-шлёп!',
    syllables: [{ text: 'ОСЬ', sound: 'ось' }, { text: 'МИ', sound: 'ми' }, { text: 'НОГ', sound: 'ног' }],
  },
  {
    text: 'ПИНГВИН',
    emoji: '🐧',
    verse: 'Пингвин - в чёрном смокинге,\nХодит важно на льдине!',
    syllables: [{ text: 'ПИН', sound: 'пин' }, { text: 'ГВИН', sound: 'гвин' }],
  },
  {
    text: 'ПОМИДОР',
    emoji: '🍅',
    verse: 'Помидор - красный бок,\nВ салате он - знаток!',
    syllables: [{ text: 'ПО', sound: 'по' }, { text: 'МИ', sound: 'ми' }, { text: 'ДОР', sound: 'дор' }],
  },
  {
    text: 'РОМАШКА',
    emoji: '🌼',
    verse: 'Ромашка - белая, как снег,\nЛепестков - на букет для всех!',
    syllables: [{ text: 'РО', sound: 'ро' }, { text: 'МАШ', sound: 'маш' }, { text: 'КА', sound: 'ка' }],
  },
  {
    text: 'УТЁНОК',
    emoji: '🦆',
    verse: 'Утёнок за мамой: кря-кря!\nИдут купаться - вся семья!',
    syllables: [{ text: 'У', sound: 'у' }, { text: 'ТЁ', sound: 'тё' }, { text: 'НОК', sound: 'нок' }],
  },
  {
    text: 'ФЛАМИНГО',
    emoji: '🦩',
    verse: 'Фламинго - на одной ноге,\nКак розовое облако в воде!',
    syllables: [{ text: 'ФЛА', sound: 'фла' }, { text: 'МИН', sound: 'мин' }, { text: 'ГО', sound: 'го' }],
  },
  {
    text: 'ЦЫПЛЁНОК',
    emoji: '🐥',
    verse: 'Цыплёнок - жёлтый комочек,\nПи-пи-пи - и за бочок!',
    syllables: [{ text: 'ЦЫП', sound: 'цып' }, { text: 'ЛЁ', sound: 'лё' }, { text: 'НОК', sound: 'нок' }],
  },
  {
    text: 'ШАПКА',
    emoji: '🧢',
    verse: 'Шапка тёплая - на голове,\nУшки не мёрзнут в холоде!',
    syllables: [{ text: 'ШАП', sound: 'шап' }, { text: 'КА', sound: 'ка' }],
  },
  {
    text: 'ЩЁТКА',
    emoji: '🧹',
    verse: 'Щётка чисто подметает,\nПыль и мусор убирает.',
    syllables: [{ text: 'ЩЁТ', sound: 'щёт' }, { text: 'КА', sound: 'ка' }],
  },

  // ─── Четыре слога: добор из LETTER_VARIANTS ──
  {
    text: 'ЕДИНОРОГ',
    emoji: '🦄',
    verse: 'Единорог - как радуга,\nМчится через лес и луг!',
    syllables: [{ text: 'Е', sound: 'е' }, { text: 'ДИ', sound: 'ди' }, { text: 'НО', sound: 'но' }, { text: 'РОГ', sound: 'рог' }],
  },
  {
    text: 'ЧЕРЕПАХА',
    emoji: '🐢',
    verse: 'Черепаха не спешит,\nСвой домик на спине хранит.',
    syllables: [{ text: 'ЧЕ', sound: 'че' }, { text: 'РЕ', sound: 'ре' }, { text: 'ПА', sound: 'па' }, { text: 'ХА', sound: 'ха' }],
  },
  {
    text: 'ЯЩЕРИЦА',
    emoji: '🦎',
    verse: 'Ящерица на солнце грелась,\nХвостик сбросила - умчалась!',
    syllables: [{ text: 'Я', sound: 'я' }, { text: 'ЩЕ', sound: 'ще' }, { text: 'РИ', sound: 'ри' }, { text: 'ЦА', sound: 'ца' }],
  },
];

/** Пул по умолчанию = основной (только 2+ слога). */
export const BUILD_WORDS: BuildWord[] = BUILD_WORDS_MAIN;

/**
 * Индексы слов, разрешённых настройкой «Сложность слов» (родзона: 2/3/4 слога).
 * Пустой фильтр или отсутствие подходящих слов → весь пул: игра не должна
 * остаться без слов (например, в MAIN три 4-сложных, но фильтр может прийти битым).
 */
export function indicesForSyllableCounts(counts: readonly number[] | undefined): number[] {
  const all = BUILD_WORDS.map((_, i) => i);
  if (!counts || counts.length === 0) return all;
  const allowed = all.filter((i) => counts.includes(BUILD_WORDS[i].syllables.length));
  return allowed.length > 0 ? allowed : all;
}

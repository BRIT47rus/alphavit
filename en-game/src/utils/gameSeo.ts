/**
 * SEO для game.bukwosha.ru: динамические title/description/OG на игровых
 * экранах (SPA). Устанавливается центрально из `_layout` по pathname; на нативе
 * и без `document` - no-op. Значения - тексты витринных страниц игр
 * (showcase/src/pages/igry/*.html), чтобы тексты в поиске и ИИ совпадали.
 */

const BASE = 'https://game.bukwosha.ru/en';
const LOGO = `${BASE}/main-logo.png`;

const GAME_SEO: Record<string, { title: string; description: string }> = {
  study: {
    title: 'English Alphabet онлайн - игра «Буквоша EN»',
    description: 'Английский алфавит онлайн: буквы A–Z с картинками и озвучкой, задания на русском. Бесплатная игра «Буквоша EN» в браузере, без регистрации.',
  },
  bubbles: {
    title: 'Игра «Шарики» - учим английские буквы | Буквоша EN',
    description: 'Игра «Шарики» онлайн: лопаем шарики с английскими буквами. Задания на русском, бесплатно в браузере, без регистрации. Телефон и компьютер.',
  },
  match3: {
    title: 'Игра «3 в ряд» онлайн для детей - играть бесплатно',
    description: 'Игра «3 в ряд» онлайн: соединяем три одинаковые игрушки. Бесплатно в браузере, без регистрации, для детей 2–7 лет. Играть можно на телефоне и компьютере.',
  },
  game: {
    title: 'Найди английскую букву онлайн - игра для малышей',
    description: 'Игра «Найди букву» онлайн: слушаем задание по-русски и находим английскую букву. Бесплатно в браузере, с озвучкой, без регистрации.',
  },
  'missing-letter': {
    title: 'Буква потерялась - английские слова для детей | Буквоша EN',
    description: 'Игра «Буква потерялась» онлайн: угадываем пропущенную букву в английском слове. Задания на русском, бесплатно, без регистрации.',
  },
  memory: {
    title: 'Игра «Мемори» онлайн - найди пару карточек | Буквоша EN',
    description: 'Игра «Мемори» онлайн: открываем карточки и ищем пары английских слов. Бесплатно в браузере, без регистрации, для детей 2–7 лет.',
  },
  'trace-letter': {
    title: 'Нарисуй букву онлайн - учимся писать буквы | Буквоша EN',
    description: 'Игра «Нарисуй букву» онлайн: рисуем английскую букву пальцем или мышкой с подсказкой. Бесплатно в браузере, без регистрации.',
  },
  snake: {
    title: 'Змейка онлайн - собираем английские слова | Буквоша EN',
    description: 'Игра «Змейка» онлайн: змейка собирает английские буквы, а найденные слова попадают в альбом. Задания на русском, бесплатно.',
  },
  mosaic: {
    title: 'Мозаика онлайн для детей - собираем картинку',
    description: 'Игра «Мозаика» онлайн: перетаскиваем кусочки и собираем картинку. Бесплатно в браузере, без регистрации. Играть можно на телефоне и компьютере.',
  },
  'spot-it': {
    title: 'Найди и покажи - игра на внимание для детей | Буквоша EN',
    description: 'Игра «Найди и покажи» онлайн: ищем предмет на картинке по заданию. Бесплатно в браузере, с озвучкой. Играть можно на телефоне и компьютере.',
  },
  'draw-letter': {
    title: 'Рисовалка онлайн - обводим английские буквы | Буквоша EN',
    description: 'Игра «Рисовалка» онлайн: обводим английские буквы по контуру и рисуем штампы. Бесплатно в браузере, без регистрации.',
  },
  'words-play': {
    title: 'Английские слова с картинками онлайн для детей | Буквоша EN',
    description: 'Игра «Слова с картинками» онлайн: выбираем английское слово к картинке или русское слово к английскому. Бесплатно в браузере, без регистрации.',
  },
};

/** Текущий маршрут (без ведущего «/», первый сегмент). */
function routeOf(pathname: string): string {
  return pathname.replace(/^\//, '').split('/')[0] ?? '';
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  const el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (el) {
    el.setAttribute('content', content);
    return;
  }
  const created = document.createElement('meta');
  created.setAttribute(attr, key);
  created.setAttribute('content', content);
  document.head.appendChild(created);
}

function upsertCanonical(url: string): void {
  const el = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (el) {
    el.setAttribute('href', url);
    return;
  }
  const created = document.createElement('link');
  created.setAttribute('rel', 'canonical');
  created.setAttribute('href', url);
  document.head.appendChild(created);
}

/**
 * Устанавливает title/description/OG/твиттер-теги на экран игр.
 * Вызывать по pathname (см. интеграцию в `_layout.tsx`). На нативе - no-op.
 */
export function setGameSeo(pathname: string): void {
  if (typeof document === 'undefined') return;
  const seo = GAME_SEO[routeOf(pathname)];
  if (!seo) return;

  document.title = seo.title;
  upsertMeta('name', 'description', seo.description);
  upsertMeta('property', 'og:title', seo.title);
  upsertMeta('property', 'og:description', seo.description);
  upsertMeta('property', 'og:type', 'website');
  upsertMeta('property', 'og:url', `${BASE}${pathname}`);
  upsertMeta('property', 'og:image', LOGO);
  upsertMeta('property', 'og:image:alt', 'Логотип игры «Буквоша»');
  upsertMeta('property', 'og:locale', 'ru_RU');
  upsertMeta('property', 'og:site_name', 'Буквоша');
  upsertMeta('property', 'twitter:card', 'summary_large_image');
  upsertMeta('property', 'twitter:title', seo.title);
  upsertMeta('property', 'twitter:description', seo.description);
  upsertMeta('property', 'twitter:image', LOGO);
  upsertCanonical(`${BASE}${pathname}`);
}

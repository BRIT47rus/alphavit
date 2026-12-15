/**
 * SEO для game.bukwosha.ru: динамические title/description/OG на игровых
 * экранах (SPA). Устанавливается центрально из `_layout` по pathname; на нативе
 * и без `document` - no-op. Значения - тексты витринных страниц игр
 * (showcase/src/pages/igry/*.html), чтобы тексты в поиске и ИИ совпадали.
 */

import { IS_VK_BUILD } from '../config/platform';

const BASE = 'https://game.bukwosha.ru';
const LOGO = `${BASE}/main-logo.png`;

const GAME_SEO: Record<string, { title: string; description: string }> = {
  study: {
    title: 'Алфавит онлайн для детей 3–5 лет - игра «Буквоша»',
    description: 'Русский алфавит онлайн: буквы с картинками, видео и озвучкой. Бесплатная игра «Буквоша» в браузере, без регистрации. Играть можно на телефоне и компьютере.',
  },
  bubbles: {
    title: 'Игра «Шарики» - учим буквы онлайн | Буквоша',
    description: 'Игра «Шарики» онлайн: лопаем шарики с буквами и заданиями. Бесплатно в браузере, без регистрации, с озвучкой. Играть можно на телефоне и компьютере.',
  },
  match3: {
    title: 'Игра «3 в ряд» онлайн для детей - играть бесплатно',
    description: 'Игра «3 в ряд» онлайн: соединяем три одинаковые игрушки. Бесплатно в браузере, без регистрации, для детей 2–7 лет. Играть можно на телефоне и компьютере.',
  },
  game: {
    title: 'Найди букву онлайн - игра для малышей | Буквоша',
    description: 'Игра «Найди букву» онлайн: слушаем название буквы и находим её на экране. Бесплатно в браузере, с озвучкой. Играть можно на телефоне и компьютере.',
  },
  'build-word': {
    title: 'Собери слово онлайн - игра по слогам | Буквоша',
    description: 'Игра «Собери слово» онлайн: складываем слова из слогов и слышим, как они звучат. Бесплатно, без регистрации. Играть можно на телефоне и компьютере.',
  },
  'build-sentence': {
    title: 'Собери предложение онлайн - игра для чтения | Буквоша',
    description: 'Игра «Собери предложение» онлайн: расставляем слова по порядку и читаем фразы. Бесплатно в браузере. Играть можно на телефоне и компьютере.',
  },
  'missing-letter': {
    title: 'Буква потерялась - игра на угадывание букв | Буквоша',
    description: 'Игра «Буква потерялась» онлайн: угадываем пропущенную букву в слове. Бесплатно, с озвучкой, без регистрации. Играть можно на телефоне и компьютере.',
  },
  memory: {
    title: 'Игра «Мемори» онлайн - найди пару карточек | Буквоша',
    description: 'Игра «Мемори» онлайн: открываем карточки и ищем пары. Бесплатно в браузере, без регистрации, для детей 2–7 лет. Играть можно на телефоне и компьютере.',
  },
  'trace-letter': {
    title: 'Нарисуй букву онлайн - учимся писать буквы | Буквоша',
    description: 'Игра «Нарисуй букву» онлайн: рисуем букву пальцем или мышкой с подсказкой. Бесплатно в браузере, без регистрации. Играть можно на телефоне и компьютере.',
  },
  snake: {
    title: 'Змейка онлайн - собираем буквы и слова | Буквоша',
    description: 'Игра «Змейка» онлайн: змейка собирает буквы, а найденные слова попадают в альбом. Бесплатно, с озвучкой. Играть можно на телефоне и компьютере.',
  },
  mosaic: {
    title: 'Мозаика онлайн для детей - собираем картинку',
    description: 'Игра «Мозаика» онлайн: перетаскиваем кусочки и собираем картинку. Бесплатно в браузере, без регистрации. Играть можно на телефоне и компьютере.',
  },
  'zaitsev-cubes': {
    title: 'Кубики Зайцева онлайн - играть бесплатно | Буквоша',
    description: 'Кубики Зайцева онлайн в браузере: собираем слова из слогов под картинкой. Бесплатно, без регистрации, с озвучкой. Играть можно на телефоне и компьютере.',
  },
  'spot-it': {
    title: 'Найди и покажи - игра на внимание для детей | Буквоша',
    description: 'Игра «Найди и покажи» онлайн: ищем предмет на картинке по заданию. Бесплатно в браузере, с озвучкой. Играть можно на телефоне и компьютере.',
  },
  'draw-letter': {
    title: 'Рисовалка онлайн - обводим буквы пальцем | Буквоша',
    description: 'Игра «Рисовалка» онлайн: обводим буквы по контуру и рисуем штампы. Бесплатно в браузере, без регистрации. Играть можно на телефоне и компьютере.',
  },
  'letter-piano': {
    title: 'Учимся читать по слогам онлайн - игра «Слоги»',
    description: 'Слоговое пианино онлайн: нажимаем клавиши и слышим слоги. Игра «Буквоша» в браузере, бесплатно и без регистрации. Играть можно на телефоне и компьютере.',
  },
  'slovarnye-slova-beta': {
    title: 'Словарные слова 1–4 класс — тренажёр-игра онлайн | Буквоша',
    description: 'Тренажёр словарных слов для 1–4 класса: вставь букву, найди ошибку, собери слово и напиши диктант. 327 слов, играть в браузере бесплатно, без регистрации.',
  },
  rebus: {
    title: 'Ребусы в картинках для детей 5–7 лет - игра онлайн | Буквоша',
    description: 'Ребусы в картинках онлайн: кот плюс ё плюс нок - какое слово получилось? Ребёнок слушает шифр и находит слово. Бесплатно в браузере, с озвучкой.',
  },
  dorozhka: {
    title: 'Тренажёр слияния слогов онлайн - игра «Тянем дорожку» | Буквоша',
    description: 'Учим ребёнка читать по слогам: веди котёнка по дорожке к гласной, слог склеивается на глазах. Тренажёр слияния МА-МО-МИ, НА-НО-НУ и других слогов онлайн, бесплатно, с озвучкой.',
  },
  'parovozik-zvukov': {
    title: 'Паровозик звуков онлайн - где спрятался звук | Буквоша',
    description: 'Игра «Паровозик звуков» онлайн: где звук в слове - в начале, в середине или в конце? Ребёнок кладёт груз в нужный вагон. Фонематический слух для 4–6 лет, бесплатно, с озвучкой.',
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
  if (IS_VK_BUILD) return;
  if (typeof document === 'undefined') return;
  const seo = GAME_SEO[routeOf(pathname)];
  if (!seo) return;

  document.title = seo.title;  upsertMeta('name', 'description', seo.description);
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

/**
 * Title маршрута для `<Head>` в `_layout`. Императивный `document.title` из
 * `setGameSeo` живёт до первого ре-рендера Head-менеджера (expo-router/head
 * переустанавливает свой `<title>` и затирает наш) - поэтому источник правды
 * для тега делаем сам `<Head>`: он ре-рендерится по pathname и переустанавливает
 * уже МАРШРУТНЫЙ title (находка SEO-волны 2026-12-04: у игровых экранов в
 * выдаче был дефолтный «Буквоша - от буквы к слову, играя» вместо титла игры).
 * Нет маршрута в GAME_SEО - null (в _layout подставится дефолт).
 */
export function gameSeoTitle(pathname: string): string | null {
  const seo = GAME_SEO[routeOf(pathname)];
  return seo ? seo.title : null;
}

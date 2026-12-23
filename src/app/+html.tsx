import { ScrollViewStyleReset } from 'expo-router/html';
import { type PropsWithChildren } from 'react';
import { getThemePalette, THEME_CSS } from '../utils/theme';
import { YM_ALL_COUNTER_IDS } from '../utils/metrikaConfig';
import { RSY_HOST } from '../utils/rsyConfig';
import { IS_VK_BUILD } from '../config/platform';

const APP_THEME = getThemePalette('light');

// ─────────────────────────────────────────────────────────
// Корневой HTML для веб-версии (генерируется при expo export --platform web).
//
// Файл исполняется только в Node.js на этапе сборки: здесь НЕЛЬЗЯ
// использовать DOM, хуки и импортировать глобальный CSS.
// Всё, что нужно в браузере, подключается тегами ниже.
//
// Зачем он нужен:
// • Yandex Games SDK - без него window.YaGames отсутствует и реклама/
//   лидерборды уходят в fallback-заглушки (см. src/utils/yandex.ts).
// • Мета-теги для мобильного веба и фиксированная раскладка под iframe
//   Яндекс Игр (body overflow: hidden делает ScrollViewStyleReset).
// ─────────────────────────────────────────────────────────

/**
 * Относительный путь - рекомендуемый способ для игр, загруженных на серверы
 * Яндекса (п. 1.19.1: «используется актуальный лоадер»). Абсолютный
 * `https://yandex.ru/games/sdk/v2` остаётся запасным вариантом для своего
 * домена - его подключает `ensureSdkScript()` в utils/yandex.ts.
 */
const YANDEX_SDK_URL = '/sdk.js';

/**
 * Статичный веб-лоадер (сплэш). Пока грузится бандл, облачный бутстрап и
 * «стартовый минимум» медиа (логотипы, 33 буквы, первый трек музыки - до 8 с,
 * прогресс пишет `_layout` в `#boot-splash-bar`), ребёнок видит фон приложения
 * и прозрачный логотип «Буквоша» на фоне приложения - вместо белого экрана. Разметка
 * CSS-only: она есть в HTML до бандла, а `_layout` добавляет ей `.hide`,
 * когда первый экран готов. Цвета - только из `APP_THEME`, фон - как у
 * `BG_GRADIENT`.
 */
const SPLASH_CSS = `
  #boot-splash {
    position: fixed;
    inset: 0;
    z-index: 9999;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 18px;
    background: linear-gradient(
      180deg,
      ${APP_THEME.backgroundGradient.colors[0]} 0%,
      ${APP_THEME.backgroundGradient.colors[1]} 50%,
      ${APP_THEME.backgroundGradient.colors[2]} 100%
    );
    transition: opacity .35s ease;
  }
  #boot-splash.hide {
    opacity: 0;
    pointer-events: none;
  }
  #boot-splash .boot-splash__badge {
    width: clamp(180px, 24vh, 260px);
    height: clamp(180px, 24vh, 260px);
    border-radius: clamp(28px, 5vh, 48px);
    padding: 0;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  /* Логотип (прозрачный PNG) растягивается в область значка: width/height
     100% + object-fit contain держит пропорции, display block снимает
     baseline-gap. Прозрачный фон оставляет видимым градиент сплэша. */
  #boot-splash .boot-splash__badge img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    display: block;
  }
  #boot-splash .boot-splash__dots {
    display: flex;
    gap: 10px;
  }
  /* Прогресс стартового минимума (логотипы + буквы + первый трек музыки).
     Ширину fill пишет _layout по колбэку preloadStartup; до JS - 6%. */
  #boot-splash .boot-splash__bar {
    width: clamp(160px, 30vh, 260px);
    height: 12px;
    border-radius: 999px;
    background: ${APP_THEME.glassLight};
    overflow: hidden;
  }
  #boot-splash .boot-splash__bar-fill {
    width: 6%;
    height: 100%;
    border-radius: 999px;
    background: ${APP_THEME.accentViolet};
    transition: width .25s ease;
  }
  #boot-splash .boot-splash__dots span {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: ${APP_THEME.accentPeriwinkle};
    animation: boot-splash-dot 1.1s ease-in-out infinite;
  }
  #boot-splash .boot-splash__dots span:nth-child(2) { animation-delay: .15s; }
  #boot-splash .boot-splash__dots span:nth-child(3) { animation-delay: .3s; }
  @keyframes boot-splash-dot {
    0%, 100% { transform: translateY(0); opacity: .45; }
    50% { transform: translateY(-8px); opacity: 1; }
  }
  @media (prefers-reduced-motion: reduce) {
    #boot-splash .boot-splash__dots span { animation: none; opacity: .8; }
    #boot-splash .boot-splash__bar-fill { transition: none; }
  }
`;

/**
 * Брендовый шрифт Nunito (волна стиля 2026-12-07). Округлый, тёплый, с
 * полной кириллицей - «сказочный» вид вместо системного Arial.
 * • Файлы локальные (public/fonts, кириллица+латиница, woff2 ~22 КБ/вес,
 *   итого ~89 КБ): без внешних CDN - офлайн-iframe Яндекс Игр не ходит
 *   в сеть за шрифтом, и блокировщики не ломают типографику.
 * • font-display: swap - первый кадр системным шрифтом, Nunito подменяет
 *   без блокировки рендера (сплэш-лоадер текста не содержит).
 * • RNW 0.21 не даёт задать дефолтный шрифт «глобально»: Text получает
 *   атомарный класс системного стека. Переопределяем его с большей
 *   специфичностью (ID в селекторе). Хеш класса стабилен для pinned
 *   версии RNW ~0.21.0 (prod: css-146c3p1, dev: r-1qd0xha); апгрейд RNW
 *   молча вернёт системный шрифт (graceful) - проверить при bump.
 * • Весов четыре (400/600/700/900) - все fontWeight проекта покрыты;
 *   800 синтезируется браузером между 700 и 900.
 */
const FONT_CSS = `
  @font-face {
    font-family: 'Nunito';
    src: url('/fonts/nunito-v32-cyrillic_latin-regular.woff2') format('woff2');
    font-weight: 400;
    font-style: normal;
    font-display: swap;
  }
  @font-face {
    font-family: 'Nunito';
    src: url('/fonts/nunito-v32-cyrillic_latin-600.woff2') format('woff2');
    font-weight: 600;
    font-style: normal;
    font-display: swap;
  }
  @font-face {
    font-family: 'Nunito';
    src: url('/fonts/nunito-v32-cyrillic_latin-700.woff2') format('woff2');
    font-weight: 700;
    font-style: normal;
    font-display: swap;
  }
  @font-face {
    font-family: 'Nunito';
    src: url('/fonts/nunito-v32-cyrillic_latin-900.woff2') format('woff2');
    font-weight: 900;
    font-style: normal;
    font-display: swap;
  }
  #root .css-146c3p1,
  #root .r-1qd0xha {
    font-family: 'Nunito', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;
  }
`;

export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="ru">
      <head>
        {/* Тема оформления: CSS-переменные + ранний выбор сохранённой темы до
            первой отрисовки (иначе при тёмной теме мигнёт светлый сплэш). */}
        <style dangerouslySetInnerHTML={{ __html: THEME_CSS }} />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{if(localStorage.getItem('@alphabet_theme')==='night'){document.documentElement.classList.add('theme-night');}}catch(e){}})();`,
          }}
        />
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        {/*
          Игра - фиксированный landscape-экран, поэтому зум запрещён:
          ребёнок 2–7 лет жмёт постоянно, двойной тап масштабировал страницу,
          а вернуть масштаб пальцами он не умеет (iOS игнорирует
          user-scalable=no, для него работает touch-action в style ниже).
        */}
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, shrink-to-fit=no, viewport-fit=cover"
        />

        <meta
          name="description"
          content="Буквоша - спокойная детская игра для знакомства с буквами и чтением: азбука, тренажёр и 15 мини-игр с озвучкой. Для детей 2–7 лет."
        />

        <meta
          name="keywords"
          content="азбука, алфавит, буквы, чтение, дети, обучение чтению, игры для детей, детская игра"
        />

        {/* Open Graph / Twitter Card (домен game.bukwosha.ru реальный, GAME_URL в showcase/src/config.mjs указывает на него) */}
        <meta property="og:title" content="Буквоша - от буквы к слову, играя" />
        <meta
          property="og:description"
          content="Буквоша - спокойная детская игра для знакомства с буквами и чтением: азбука, тренажёр и 15 мини-игр с озвучкой. Для детей 2–7 лет."
        />
        <meta property="og:type" content="website" />
        {!IS_VK_BUILD && <meta property="og:url" content="https://game.bukwosha.ru/" />}
        {!IS_VK_BUILD && <meta property="og:image" content="https://game.bukwosha.ru/main-logo.png" />}
        <meta property="og:locale" content="ru_RU" />

        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Буквоша - от буквы к слову, играя" />
        <meta
          name="twitter:description"
          content="Буквоша - спокойная детская игра для знакомства с буквами и чтением: азбука, тренажёр и 15 мини-игр с озвучкой. Для детей 2–7 лет."
        />
        {!IS_VK_BUILD && <meta name="twitter:image" content="https://game.bukwosha.ru/main-logo.png" />}

        {!IS_VK_BUILD && <link rel="canonical" href="https://game.bukwosha.ru/" />}
        {/* Игра не для поиска: текста мало, в выдаче её должна заменять витрина bukwosha.ru */}
        <meta name="robots" content="noindex, follow" />

        {/* JSON-LD: SoftwareApplication + PeopleAudience (2–7 лет). */}
        {!IS_VK_BUILD && <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'SoftwareApplication',
              name: 'Буквоша',
              operatingSystem: 'Web',
              applicationCategory: 'GameApplication',
              genre: 'Educational',
              description:
                'Буквоша - спокойная детская игра для знакомства с буквами и чтением: 17 разделов, азбука, тренажёр и 15 мини-игр. Для детей 2–7 лет.',
              inLanguage: 'ru',
              offers: {
                '@type': 'Offer',
                price: '0',
                priceCurrency: 'RUB',
              },
              audience: {
                '@type': 'PeopleAudience',
                requiredMinAge: 2,
                requiredMaxAge: 7,
                suggestedMinAge: 2,
                suggestedMaxAge: 7,
              },
              image: 'https://game.bukwosha.ru/main-logo.png',
              url: 'https://game.bukwosha.ru/',
            }),
          }}
        />}

        {/* Мобильный веб: полноэкранный режим без адресной строки */}
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        {/* Цвет адресной строки Chrome (пока строка видна - до fullscreen) */}
        <meta name="theme-color" content={APP_THEME.backgroundGradient.colors[0]} />
        {/*
          PWA-манифест: «Добавить на экран “Домой”» открывает standalone-окно
          без адресной строки - единственный полноценный путь на iOS Safari
          (Fullscreen API там не работает). Android дублирует fullscreen API.
        */}
        {/* VK Mini Apps: приложение должно работать в портрете и не просить
            повернуть экран - в VK-сборке манифест без orientation: landscape. */}
        <link rel="manifest" href={IS_VK_BUILD ? '/manifest-vk.webmanifest' : '/manifest.webmanifest'} />
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />

        {/*
          Мобильный веб, продолжение (проверять пальцем на телефоне):
          • touch-action: manipulation - двойной тап не зумит (iOS/Android);
          • overscroll-behavior - свайп вниз у кромки не вызывает
            pull-to-refresh Chrome (это перезагрузка посреди раунда);
          • user-select / touch-callout - долгий тап не открывает системное
            меню выделения текста поверх игры;
          • tap-highlight - без серой вспышки на каждом нажатии (Android).
          Поля ввода (ответ в родительской зоне) остаются выделяемыми,
          иначе на iOS в них нельзя поставить курсор.
        */}
        <style
          dangerouslySetInnerHTML={{
            __html: `
              html, body {
                overscroll-behavior: none;
                touch-action: manipulation;
                -webkit-user-select: none;
                user-select: none;
                -webkit-touch-callout: none;
                -webkit-tap-highlight-color: transparent;
                background: linear-gradient(
                  180deg,
                  var(--bk-bg-top) 0%,
                  var(--bk-bg-mid) 50%,
                  var(--bk-bg-bottom) 100%
                );
                background-color: var(--bk-bg-top);
              }
              html.theme-night, html.theme-night body {
                background: linear-gradient(
                  180deg,
                  var(--bk-bg-top) 0%,
                  var(--bk-bg-mid) 50%,
                  var(--bk-bg-bottom) 100%
                );
                background-color: var(--bk-bg-top);
              }
              html.theme-night #boot-splash {
                background: linear-gradient(
                  180deg,
                  var(--bk-bg-top) 0%,
                  var(--bk-bg-mid) 50%,
                  var(--bk-bg-bottom) 100%
                );
              }
              #root, body, html {
                min-height: 100%;
              }
              /* iPhone с «полоской-домиком» (PWA/добавить на экран Домой,
                 2026-12-07): нижние кнопки не уходят под системную зону.
                 В iframe Яндекс Игр env() = 0 - правило тихо неактивно. */
              body {
                padding-bottom: env(safe-area-inset-bottom, 0px);
              }
              input, textarea {
                -webkit-user-select: text;
                user-select: text;
              }
              /* Волна 2026-11-16: видимый фокус с клавиатуры (a11y) - обводка
                 accentBlue вокруг любой кнопки. Именно :focus-visible, поэтому
                 клик мышью и тап обводку не показывают. */
              [role="button"]:focus-visible {
                outline: 3px solid ${APP_THEME.accentBlue};
                outline-offset: 1px;
              }
            `,
          }}
        />

        {/* Отключает прокрутку body - ScrollView ведёт себя как на native */}
        <ScrollViewStyleReset />

        {/* Статичный веб-лоадер: фон + буква «А», снимается из `_layout` */}
        <style dangerouslySetInnerHTML={{ __html: SPLASH_CSS }} />

        {/* Брендовый шрифт Nunito (локальные woff2 из public/fonts) */}
        <style dangerouslySetInnerHTML={{ __html: FONT_CSS }} />

        {/*
          VK mini app: нативная шапка ВК (vkuiPanelHeader) рисуется поверх webview
          и перекрывает верх контента. Даём отступ сверху, чтобы наши кнопки/шапка
          были ниже неё. Нижний safe-area оставляем системному env().
        */}
        {IS_VK_BUILD && (
          <style
            dangerouslySetInnerHTML={{
              __html: `
                body {
                  padding-top: max(56px, env(safe-area-inset-top, 0px));
                  padding-bottom: env(safe-area-inset-bottom, 0px);
                  box-sizing: border-box;
                }
              `,
            }}
          />
        )}

        {/*
          Yandex Games SDK. Подключается синхронно (до бандла приложения,
          который идёт в конце body), поэтому window.YaGames уже существует
          к моменту initYandexSDK() - без гонки и повторных попыток.

          Только внутри iframe Яндекса / на домене Яндекса: вне платформы
          SDK не находит parent-окно и сыпет ошибками в консоль при каждом
          локальном запуске. document.write здесь - единственный способ
          подгрузить внешний скрипт синхронно по условию.
        */}
        {!IS_VK_BUILD && <script
          dangerouslySetInnerHTML={{
            __html: `
              (function () {
                var onYandex = /(^|\\.)yandex\\.(ru|net|com)$/i.test(location.hostname);
                if (window.parent === window && !onYandex) return;
                document.write('<script src="${YANDEX_SDK_URL}"><\\/script>');
              })();
            `,
          }}
        />}

        {/*
          Яндекс Метрика игры + счётчики РСЯ (аудитории для таргетинга, решение
          владельца 2026-11-27). Минимум данных о ребёнке: только просмотры страниц
          и цели (ошибки). Карта кликов, отслеживание ссылок и вебвизор выключены.
          На localhost не грузится, чтобы разработка не портила статистику.
        */}
        {!IS_VK_BUILD && <script
          dangerouslySetInnerHTML={{
            __html: `
              (function (m, e, t, r, i, k, a) {
                if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') return;
                m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); };
                m[i].l = 1 * new Date();
                k = e.createElement(t); a = e.getElementsByTagName(t)[0];
                k.async = 1; k.src = r; a.parentNode.insertBefore(k, a);
              })(window, document, 'script', 'https://mc.yandex.ru/metrika/tag.js', 'ym');
              ${JSON.stringify(YM_ALL_COUNTER_IDS)}.forEach(function (id) {
                if (typeof ym === 'function') ym(id, 'init', { clickmap: false, trackLinks: false, accurateTrackBounce: true, webvisor: false });
              });
            `,
          }}
        />}

        {/*
          Загрузчик РСЯ - только на собственном домене игры (см. utils/rsyConfig.ts).
          В Яндекс Играх (iframe на чужом домене) не грузится.
        */}
        {!IS_VK_BUILD && <script
          dangerouslySetInnerHTML={{
            __html: `
              (function () {
                if (location.hostname !== '${RSY_HOST}') return;
                window.yaContextCb = window.yaContextCb || [];
                var s = document.createElement('script');
                s.src = 'https://yandex.ru/ads/system/context.js';
                s.async = true;
                document.head.appendChild(s);
              })();
            `,
          }}
        />}
      </head>
      <body>
        {children}
        {/*
          Сплэш веб-сборки. `aria-hidden` - декоративная картинка: озвучивать
          «загрузка» ребёнку 2–7 лет незачем. Снимает его `_layout`, когда
          прочитаны сохранения и первый экран готов.
        */}
        <div id="boot-splash" aria-hidden="true">
          <div className="boot-splash__badge">
            <img src="/main-logo.png" alt="" />
          </div>
          <div className="boot-splash__bar">
            <div className="boot-splash__bar-fill" id="boot-splash-bar" />
          </div>
          <div className="boot-splash__dots">
            <span />
            <span />
            <span />
          </div>
        </div>
      </body>
    </html>
  );
}

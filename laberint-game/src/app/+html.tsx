import { brandLetters } from '../utils/brandTitle';
import { ScrollViewStyleReset } from 'expo-router/html';
import { type PropsWithChildren } from 'react';
import { APP_THEME } from '../utils/theme';
import { YM_COUNTER_ID } from '../utils/metrikaConfig';
import { RSY_HOST } from '../utils/rsyConfig';

// Один загрузчик на документ. Явные hit в _layout учитывают и первую страницу.
// Встраивание в чужой сайт, нативная сборка и локальный просмотр без запросов.
const SERVICES = `
(function (w, d) {
  if (w.top !== w.self || w.location.protocol !== 'https:' ||
      w.location.hostname !== '${RSY_HOST}' || w.__mazeServices) return;
  w.__mazeServices = true;
  function load(src) {
    var tag = d.createElement('script');
    tag.async = true;
    tag.src = src;
    d.head.appendChild(tag);
  }
  if (!w.ym) {
    w.ym = function () { (w.ym.a = w.ym.a || []).push(arguments); };
    w.ym.l = Date.now();
    load('https://mc.yandex.ru/metrika/tag.js');
  }
  try {
    w.ym(${YM_COUNTER_ID}, 'init', {
      defer: true, clickmap: false, trackLinks: false, accurateTrackBounce: true, webvisor: false
    });
  } catch (e) { /* Сбой Метрики не мешает загрузке игры и баннеров. */ }
  w.yaContextCb = w.yaContextCb || [];
  w.__mazeLoadAds = function () {
    if (w.__mazeAds || (w.Ya && w.Ya.Context && w.Ya.Context.AdvManager)) return;
    w.__mazeAds = true;
    load('https://yandex.ru/ads/system/context.js');
  };
})(window, document);
`;

// Рисунок загружается параллельно с JS. Заголовок виден даже без сети.
const splashLogo = '/laberint/maze-splash.webp';
const t = APP_THEME;
const SPLASH_CSS = `
  #boot-splash {
    position: fixed; inset: 0; z-index: 9999; overflow: hidden;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    background:
      radial-gradient(ellipse 75% 23% at 15% 109%, ${t.accentGreen} 99%, transparent 100%),
      radial-gradient(ellipse 85% 30% at 88% 110%, ${t.accentEmerald} 99%, transparent 100%),
      radial-gradient(ellipse closest-side, ${t.parchment}, transparent),
      linear-gradient(${t.accentCyan}, ${t.backgroundGradient.colors[1]} 66%, ${t.surfaceLight});
    transition: opacity .32s ease;
  }
  #boot-splash.hide { opacity: 0; pointer-events: none; }
  #boot-splash::before, #boot-splash::after {
    content: ''; position: absolute; width: 40vmin; height: 18vmin; opacity: .58;
    background:
      radial-gradient(ellipse 24% 39% at 26% 61%, ${t.surface} 98%, transparent),
      radial-gradient(ellipse 26% 55% at 53% 55%, ${t.surface} 98%, transparent),
      radial-gradient(ellipse 25% 35% at 75% 65%, ${t.surface} 98%, transparent);
  }
  #boot-splash::before { left: -9vmin; top: 8%; }
  #boot-splash::after { right: -12vmin; top: 38%; transform: scale(.8); }
  #boot-splash > * { position: relative; z-index: 1; }
  #boot-splash img { width: min(74vw,49vh,340px); height: min(74vw,49vh,340px); }
  #boot-splash svg { width: min(88vw,74vh,492px); height: auto; margin-top: -1.6vmin; }
  #boot-splash .boot-trail { display: flex; gap: .75em; margin: 3.2vmin 0 2vmin; font-size: clamp(8px,1.65vmin,13px); }
  #boot-splash .boot-trail span {
    width: 1em; height: 1em; background: ${t.lagoon};
    clip-path: polygon(50% 0,65% 32%,100% 38%,74% 64%,80% 100%,50% 82%,20% 100%,26% 64%,0 38%,35% 32%);
    animation: boot-step 1.4s ease-in-out infinite;
  }
  @keyframes boot-step {
    0%, 60%, 100% { opacity: .55; }
    30% { opacity: 1; transform: translateY(-.46em) scale(1.35); background: ${t.accentGold}; }
  }
  @media (prefers-reduced-motion: reduce) {
    #boot-splash .boot-trail span { animation: none; }
    #boot-splash { transition: none; }
  }
`;

export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="ru">
      <head>
        <meta charSet="utf-8" />
        <link rel="preload" as="image" href={splashLogo} />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        {/*
          Ребёнок 2–7 лет жмёт постоянно: двойной тап не должен зумить
          страницу (user-scalable=no + touch-action ниже), свайп у кромки -
          не вызывать pull-to-refresh (overscroll-behavior).
        */}
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, shrink-to-fit=no, viewport-fit=cover"
        />

        <meta
          name="description"
          content="Лабиринты Буквоша: проведи котёнка через лабиринт, собери буквы слова и дойди до звезды. Игра для детей 2–7 лет."
        />

        <meta
          name="keywords"
          content="лабиринты для детей, буквы, азбука, слова, игра для детей, обучение чтению"
        />

        {/* Индексацию включаем отдельно при публикации. */}
        <meta name="robots" content="noindex, follow" />

        <meta property="og:title" content="Лабиринты — Буквоша" />
        <meta
          property="og:description"
          content="Проведи котёнка через лабиринт, собери буквы слова и дойди до звезды. Для детей 2–7 лет."
        />
        <link rel="apple-touch-icon" sizes="180x180" href="/laberint/maze-touch.png" />
        <meta property="og:image" content="https://game.bukwosha.ru/laberint/maze-cover.jpg" />
        <meta property="og:image:width" content="1600" />
        <meta property="og:image:height" content="900" />
        <meta property="og:image:alt" content="Котёнок и щенок ищут золотую звезду в лабиринте" />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://game.bukwosha.ru/laberint" />
        <meta property="og:locale" content="ru_RU" />

        {/* Мобильный веб: полноэкранный режим без адресной строки */}
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        {/* Цвет адресной строки Chrome (пока строка видна - до fullscreen) */}
        <meta name="theme-color" content={APP_THEME.backgroundGradient.colors[0]} />

        {/*
          Мобильный веб (проверять пальцем на телефоне):
          • touch-action: manipulation - двойной тап не зумит (iOS/Android);
          • overscroll-behavior - свайп вниз у кромки не вызывает
            pull-to-refresh Chrome (это перезагрузка посреди раунда);
          • user-select / touch-callout - долгий тап не открывает системное
            меню выделения поверх игры;
          • tap-highlight - без серой вспышки на каждом нажатии.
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
              }
              input, textarea {
                -webkit-user-select: text;
                user-select: text;
              }
              /* Видимый фокус с клавиатуры (a11y) - обводка accentBlue.
                 Именно :focus-visible: клик мышью и тап обводку не показывают. */
              [role="button"]:focus-visible {
                outline: 3px solid ${APP_THEME.accentBlue};
                outline-offset: 1px;
              }
            `,
          }}
        />

        {/* Отключает прокрутку body - ScrollView ведёт себя как на native */}
        <ScrollViewStyleReset />
        <script dangerouslySetInnerHTML={{ __html: SERVICES }} />

        {/* Статичный веб-лоадер: фон + котёнок, снимается из `_layout` */}
        <style dangerouslySetInnerHTML={{ __html: SPLASH_CSS }} />
      </head>
      <body>
        {children}
        {/*
          Сплэш веб-сборки. `aria-hidden` - декоративная разметка.
          Снимает его `_layout`, когда первый экран готов.
        */}
        <div id="boot-splash" aria-hidden="true">
          <img src={splashLogo} width="512" height="512" alt="" />
          <svg viewBox="0 0 760 136" fontFamily="Arial,sans-serif" fontSize="100" fontWeight="900" textAnchor="middle">
            {[8, 3, 0].map(dy => (
              <g key={dy} transform={`translate(0 ${dy})`} strokeLinejoin="round" strokeWidth={dy === 8 ? 18 : dy ? 11 : 2}>
                {brandLetters.map(({ char, x, y, transform, color }) => (
                  <text key={x} x={x} y={y} transform={transform} fill={dy ? t.lagoonEdge : color}
                    stroke={dy === 8 ? t.lagoonEdge : dy ? t.surface : color}>{char}</text>
                ))}
              </g>
            ))}
          </svg>
          <div className="boot-trail">
            {[0, 1, 2, 3, 4].map(i => <span key={i} style={{ animationDelay: `${i * 120}ms` }} />)}
          </div>
        </div>
      </body>
    </html>
  );
}

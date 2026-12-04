import { ScrollViewStyleReset } from 'expo-router/html';
import { type PropsWithChildren } from 'react';
import { APP_THEME } from '../utils/theme';

// ─────────────────────────────────────────────────────────
// Корневой HTML веб-версии «Лабиринтов» (исполняется только в Node.js
// на этапе сборки: здесь нельзя DOM, хуки и глобальный CSS).
//
// Отличия от корневой азбуки: игра живёт в подпапке /laberint домена
// game.bukwosha.ru (baseUrl), закрыта паролем до релиза - third-party
// SDK (Яндекс/РСЯ/Метрика) НЕ подключаются. Сплэш - CSS-only без картинок
// (котёнок-эмодзи + название), чтобы не зависеть от путей ассетов
// относительно baseUrl.
// ─────────────────────────────────────────────────────────

/**
 * Статичный веб-лоадер (сплэш). Пока грузится бандл, ребёнок видит фон
 * приложения и котёнка на белой карточке - вместо белого экрана.
 * Разметка CSS-only: она есть в HTML до бандла, `_layout` добавляет
 * класс .hide, когда первый экран готов. Цвета - только из APP_THEME.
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
    width: clamp(150px, 22vh, 220px);
    height: clamp(150px, 22vh, 220px);
    border-radius: clamp(28px, 5vh, 44px);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
    background: ${APP_THEME.surface};
    box-shadow: 0 10px 24px rgba(0, 0, 0, .18);
  }
  #boot-splash .boot-splash__cat {
    font-size: clamp(64px, 12vh, 96px);
    line-height: 1;
  }
  #boot-splash .boot-splash__name {
    font-size: clamp(20px, 3.4vh, 30px);
    font-weight: 800;
    color: ${APP_THEME.sloganWarm};
  }
  #boot-splash .boot-splash__dots {
    display: flex;
    gap: 10px;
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
  }
`;

export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="ru">
      <head>
        <meta charSet="utf-8" />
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

        {/* Игра до релиза закрыта паролем - из поиска её не должно быть видно */}
        <meta name="robots" content="noindex, follow" />

        <meta property="og:title" content="Лабиринты — Буквоша" />
        <meta
          property="og:description"
          content="Проведи котёнка через лабиринт, собери буквы слова и дойди до звезды. Для детей 2–7 лет."
        />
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
          <div className="boot-splash__badge">
            <div className="boot-splash__cat">🐱</div>
            <div className="boot-splash__name">Лабиринты</div>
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

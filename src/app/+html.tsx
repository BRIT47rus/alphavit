import { ScrollViewStyleReset } from 'expo-router/html';
import { type PropsWithChildren } from 'react';

// ─────────────────────────────────────────────────────────
// Корневой HTML для веб-версии (генерируется при expo export --platform web).
//
// Файл исполняется только в Node.js на этапе сборки: здесь НЕЛЬЗЯ
// использовать DOM, хуки и импортировать глобальный CSS.
// Всё, что нужно в браузере, подключается тегами ниже.
//
// Зачем он нужен:
// • Yandex Games SDK — без него window.YaGames отсутствует и реклама/
//   лидерборды уходят в fallback-заглушки (см. src/utils/yandex.ts).
// • Мета-теги для мобильного веба и фиксированная раскладка под iframe
//   Яндекс Игр (body overflow: hidden делает ScrollViewStyleReset).
// ─────────────────────────────────────────────────────────

/**
 * Относительный путь — рекомендуемый способ для игр, загруженных на серверы
 * Яндекса (п. 1.19.1: «используется актуальный лоадер»). Абсолютный
 * `https://yandex.ru/games/sdk/v2` остаётся запасным вариантом для своего
 * домена — его подключает `ensureSdkScript()` в utils/yandex.ts.
 */
const YANDEX_SDK_URL = '/sdk.js';

export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="ru">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        {/*
          Игра — фиксированный landscape-экран, поэтому зум запрещён:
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
          content="Детская игра-азбука: буквы, слова, стихи и мини-игры. Учимся читать играя."
        />

        {/* Мобильный веб: полноэкранный режим без адресной строки */}
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />

        {/*
          Мобильный веб, продолжение (проверять пальцем на телефоне):
          • touch-action: manipulation — двойной тап не зумит (iOS/Android);
          • overscroll-behavior — свайп вниз у кромки не вызывает
            pull-to-refresh Chrome (это перезагрузка посреди раунда);
          • user-select / touch-callout — долгий тап не открывает системное
            меню выделения текста поверх игры;
          • tap-highlight — без серой вспышки на каждом нажатии (Android).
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
              }
              input, textarea {
                -webkit-user-select: text;
                user-select: text;
              }
            `,
          }}
        />

        {/* Отключает прокрутку body — ScrollView ведёт себя как на native */}
        <ScrollViewStyleReset />

        {/*
          Yandex Games SDK. Подключается синхронно (до бандла приложения,
          который идёт в конце body), поэтому window.YaGames уже существует
          к моменту initYandexSDK() — без гонки и повторных попыток.

          Только внутри iframe Яндекса / на домене Яндекса: вне платформы
          SDK не находит parent-окно и сыпет ошибками в консоль при каждом
          локальном запуске. document.write здесь — единственный способ
          подгрузить внешний скрипт синхронно по условию.
        */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function () {
                var onYandex = /(^|\\.)yandex\\.(ru|net|com)$/i.test(location.hostname);
                if (window.parent === window && !onYandex) return;
                document.write('<script src="${YANDEX_SDK_URL}"><\\/script>');
              })();
            `,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}

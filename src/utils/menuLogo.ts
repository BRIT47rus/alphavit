/**
 * Логотип «Буквоша» для шапки меню.
 *
 * Платформенное разделение (Metro подменяет этот файл на `menuLogo.web.ts`
 * на вебе; прецедент - components/skia/SkiaGate.web.tsx):
 * - native: require-модуль PNG (934 КБ) - в нативный бандл входит;
 * - web: публичный URL `/main-logo.png` - файл в dist ОДИН (public/), и к
 *   рендеру меню он уже в HTTP-кэше: сплэш из +html.tsx показывает его
 *   (<img>) и предзагружает через <link rel=preload>. До 2026-12-04 логотип
 *   лежал в веб-dist ДВАЖДЫ (public/ + assets-копия в бандле) и качался
 *   дважды на старте.
 */
export const MENU_LOGO: number = require('../../assets/images/logos/main-logo.png');

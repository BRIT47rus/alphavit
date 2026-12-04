/**
 * Веб-версия `menuLogo.ts`: публичная копия `/main-logo.png`.
 *
 * Одна копия в dist, одна загрузка на старте (сплэш + preload уже скачали
 * файл) - assets-дубль 934 КБ из веб-бандла исключён: в этом файле нет
 * ни одного require(), Metro его не тянет.
 */
export const MENU_LOGO: { uri: string } = { uri: '/main-logo.png' };

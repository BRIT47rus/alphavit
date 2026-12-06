import { Linking, Platform } from 'react-native';

// ─────────────────────────────────────────────────────────
// Внешние ссылки: печатные листы той же буквы на сайте Буквоша.
// Логика лабиринта в игре и на листе совпадает 1:1, поэтому ссылка
// «напечатай этот лабиринт» - честный мост «экран → бумага».
// ─────────────────────────────────────────────────────────

const SITE = 'https://bukwosha.ru';

/** Адрес печатного листа «Лабиринты» для уровня (slug = буква уровня). */
export function printSheetUrl(slug: string): string {
  return `${SITE}/pechat/labirinty/bukva-${slug}/`;
}

/** Открыть адрес: на вебе - новая вкладка без referrer, нативно - Linking. */
export function openExternal(url: string): void {
  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();
    return;
  }
  void Linking.openURL(url).catch(() => {});
}

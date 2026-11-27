import { hasMenuGesture, hasUserGesture } from './firstGesture';
import { reportError } from './errors';

// ─────────────────────────────────────────────────────────
// Страж «фантомной» озвучки (docs/phantom-audio-verify-2026-11-19.md).
//
// Голос (буква, слово, фраза, слог, предложение, TTS) не должен стартовать без
// жеста на текущем маршруте (utils/firstGesture.ts). Гейт уже стоит в
// playVoiceSequence и в экранах. Страж ловит прямые вызовы, которые его
// обошли, - и только наблюдает: звук НЕ блокирует, чтобы не сломать легитимный
// сценарий (например, тап, после которого сменился маршрут).
//
// Легитимно без жеста (НЕ проверяется этим стражем, потому что сюда не
// попадают): фоновая музыка и погодные лупы (playLoop), прелоад/прогрев
// (warm*, декодирование без старта), Speech.stop().
//
// DEV: console.error со стеком. Прод: reportError не чаще раза в минуту
// (чтобы не спамить).
// ─────────────────────────────────────────────────────────

export type PhantomKind =
  | 'letter'
  | 'word'
  | 'action'
  | 'rhyme'
  | 'syllable'
  | 'verse'
  | 'sentence'
  | 'tts';

/** Минимальный промежуток между отчётами в проде (мс). */
export const PHANTOM_REPORT_GAP_MS = 60_000;

let lastReportAt = 0;

function currentRoute(): string {
  if (typeof window === 'undefined' || !window.location) return '';
  return window.location.pathname;
}

/**
 * Вернуть true, если звук легитимен (жест есть). Иначе - сообщить и вернуть false.
 * Звук вызывающий всё равно играет: страж не блокирует (см. шапку файла).
 */
export function checkVoiceGesture(kind: PhantomKind, key: string): boolean {
  if (hasUserGesture()) return true;
  // Тап по кнопке меню (звук категории/игры) - легитимен после первого жеста
  // в приложении. До жеста меню греет игровые экраны (prefetch) - там страж молчит
  // только если жеста не было вовсе.
  if (currentRoute() === '/' && hasMenuGesture()) return true;

  if (__DEV__) {
    console.error('[PHANTOM_AUDIO]', kind, key, new Error().stack);
    return false;
  }

  const now = Date.now();
  if (now - lastReportAt >= PHANTOM_REPORT_GAP_MS) {
    lastReportAt = now;
    reportError({
      message: 'phantom-audio',
      severity: 'warning',
      code: 'phantom-audio',
      context: { kind, key: key.slice(0, 60), route: currentRoute() },
    });
  }
  return false;
}

/** Только для тестов: сбросить ограничение частоты. */
export function resetPhantomReportGap(): void {
  lastReportAt = 0;
}

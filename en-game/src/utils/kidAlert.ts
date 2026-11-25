/**
 * Детский диалог вместо системного `Alert.alert`.
 *
 * `Alert` показывает текст, который ребёнок 2–7 лет не прочитает, и кнопки
 * системного вида. Здесь - крупный экран с озвучкой и большими кнопками.
 * API намеренно повторяет `Alert.alert(title, message, buttons)`, чтобы замены
 * в экранах были один-к-одному.
 */

export type KidAlertAction = {
  text: string;
  onPress?: () => void;
  /** «Отмена»/второстепенное действие - рисуется спокойной кнопкой */
  cancel?: boolean;
};

export type KidAlertRequest = {
  id: number;
  title: string;
  message?: string;
  actions: KidAlertAction[];
  /**
   * Ключи фраз-действий (assets/audio/actions/, ACTION_AUDIO): диалог
   * озвучивается записями вместо TTS - по одному шагу на ключ
   * (склейка playVoiceSequence). Поля нет - TTS, как раньше.
   * Нет записи у ключа - тишина + DEV-варн (политика snake/memory),
   * робот-подмены не возвращаем.
   */
  voiceKeys?: string[];
};

let current: KidAlertRequest | null = null;
let sequence = 0;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

/** Показать диалог. Без кнопок появляется одна - «Хорошо». */
export function showKidAlert(
  title: string,
  message?: string,
  actions?: KidAlertAction[],
  voiceKeys?: string[],
) {
  sequence += 1;
  current = {
    id: sequence,
    title,
    message,
    actions: actions && actions.length > 0 ? actions : [{ text: 'Хорошо' }],
    voiceKeys,
  };
  emit();
}

/** Закрыть диалог (кнопка, «назад» на Android, размонтирование хоста). */
export function dismissKidAlert() {
  if (!current) return;
  current = null;
  emit();
}

export function subscribeKidAlert(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Снимок для `useSyncExternalStore`: ссылка меняется только при показе/закрытии. */
export function getKidAlertSnapshot(): KidAlertRequest | null {
  return current;
}

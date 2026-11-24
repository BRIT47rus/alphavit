/// <reference types="jest" />
import {
  dismissKidAlert,
  getKidAlertSnapshot,
  showKidAlert,
  subscribeKidAlert,
  type KidAlertRequest,
} from './kidAlert';

describe('детский диалог', () => {
  afterEach(() => {
    dismissKidAlert();
  });

  it('показывает диалог с кнопкой «Хорошо» по умолчанию', () => {
    showKidAlert('Готово', 'Ты собрал слово');
    const snapshot = getKidAlertSnapshot();

    expect(snapshot?.title).toBe('Готово');
    expect(snapshot?.message).toBe('Ты собрал слово');
    expect(snapshot?.actions).toEqual([{ text: 'Хорошо' }]);
  });

  it('сохраняет переданные кнопки и их обработчики', () => {
    const onPress = jest.fn();
    showKidAlert('Ещё раз?', undefined, [
      { text: 'Да', onPress },
      { text: 'Нет', cancel: true },
    ]);

    const snapshot = getKidAlertSnapshot();
    expect(snapshot?.actions).toHaveLength(2);
    expect(snapshot?.actions[0].onPress).toBe(onPress);
    expect(snapshot?.actions[1].cancel).toBe(true);
  });

  it('сообщает подписчикам о показе и закрытии', () => {
    const listener = jest.fn();
    const unsubscribe = subscribeKidAlert(listener);

    showKidAlert('Привет');
    expect(listener).toHaveBeenCalledTimes(1);

    dismissKidAlert();
    expect(listener).toHaveBeenCalledTimes(2);
    expect(getKidAlertSnapshot()).toBeNull();

    // Повторное закрытие уже закрытого диалога ничего не эмитит
    dismissKidAlert();
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
  });

  it('даёт стабильный снимок между показами', () => {
    showKidAlert('Один');
    const first: KidAlertRequest | null = getKidAlertSnapshot();
    expect(getKidAlertSnapshot()).toBe(first);
  });
});

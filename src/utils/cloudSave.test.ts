/// <reference types="jest" />
import AsyncStorage from '@react-native-async-storage/async-storage';
import { __cloudTesting, markResetAt } from './cloudSave';

// Облако не ходит в сеть: игрок недоступен, тестируем только локальную часть.
jest.mock('./yandex', () => ({
  getYandexPlayer: jest.fn(async () => null),
}));

// vkStorage (транспорт VK) тянет `vk.ts` → audioEngine (нативный модуль).
jest.mock('./vk', () => ({
  initVkBridge: jest.fn(async () => true),
}));

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- jest.mock-фабрика не может использовать import
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('applySnapshot', () => {
  it('применяет ключи облака и не трогает то, чего в нём нет (нет признака сброса)', async () => {
    await AsyncStorage.setItem('@alphabet_stars', '1');
    await AsyncStorage.setItem('@alphabet_hints_shown', '{"а":1}');

    const applied = await __cloudTesting.applySnapshot({
      v: 1,
      savedAt: 2000,
      data: { '@alphabet_stars': '5' },
    });

    expect(applied).toBe(true);
    expect(await AsyncStorage.getItem('@alphabet_stars')).toBe('5');
    // Снимок без resetAt может быть обрезанным - удалять нельзя.
    expect(await AsyncStorage.getItem('@alphabet_hints_shown')).toBe('{"а":1}');
    expect(await AsyncStorage.getItem('@alphabet_cloud_synced_at')).toBe('2000');
  });

  it('удаляет лишние ключи, если в облаке был сброс после нашей синхронизации', async () => {
    await AsyncStorage.setItem('@alphabet_cloud_synced_at', '1000');
    await AsyncStorage.setItem('@alphabet_stars', '7');
    await AsyncStorage.setItem('@alphabet_hints_shown', 'x');

    const applied = await __cloudTesting.applySnapshot({
      v: 1,
      savedAt: 3000,
      resetAt: 2500,
      data: { '@alphabet_stars': '5' },
    });

    expect(applied).toBe(true);
    expect(await AsyncStorage.getItem('@alphabet_stars')).toBe('5');
    expect(await AsyncStorage.getItem('@alphabet_hints_shown')).toBeNull();
  });

  it('пустой data с resetAt очищает все игровые ключи', async () => {
    await AsyncStorage.setItem('@alphabet_cloud_synced_at', '1000');
    await AsyncStorage.setItem('@alphabet_stars', '7');
    await AsyncStorage.setItem('@alphabet_snake_album', '["кот"]');

    await __cloudTesting.applySnapshot({
      v: 1,
      savedAt: 3000,
      resetAt: 2500,
      data: {},
    });

    expect(await AsyncStorage.getItem('@alphabet_stars')).toBeNull();
    expect(await AsyncStorage.getItem('@alphabet_snake_album')).toBeNull();
    expect(await AsyncStorage.getItem('@alphabet_cloud_synced_at')).toBe('3000');
  });

  it('не применяет облако, если локальный сброс новее снимка', async () => {
    await AsyncStorage.setItem('@alphabet_stars', '9');
    await markResetAt();

    const applied = await __cloudTesting.applySnapshot({
      v: 1,
      savedAt: 1000,
      data: { '@alphabet_stars': '1' },
    });

    expect(applied).toBe(false);
    expect(await AsyncStorage.getItem('@alphabet_stars')).toBe('9');
  });
});

describe('applyWebsiteSnapshot', () => {
  it('replaces game progress but keeps subscription credentials and custom words local', async () => {
    await AsyncStorage.setItem('@alphabet_stars', '9');
    await AsyncStorage.setItem('@alphabet_best', '{"wins":3}');
    await AsyncStorage.setItem('@alphabet_subscription_code', 'LOCAL-CODE');
    await AsyncStorage.setItem('@alphabet_vocab_custom', '["АНЯ"]');
    await AsyncStorage.setItem('@alphabet_reset_at', '1000');

    const applied = await __cloudTesting.applyWebsiteSnapshot({
      v: 1,
      savedAt: 2000,
      data: { '@alphabet_stars': '3' },
    });

    expect(applied).toBe(true);
    expect(await AsyncStorage.getItem('@alphabet_stars')).toBe('3');
    expect(await AsyncStorage.getItem('@alphabet_best')).toBeNull();
    expect(await AsyncStorage.getItem('@alphabet_subscription_code')).toBe('LOCAL-CODE');
    expect(await AsyncStorage.getItem('@alphabet_vocab_custom')).toBe('["АНЯ"]');
    expect(await AsyncStorage.getItem('@alphabet_reset_at')).toBeNull();
    expect(await AsyncStorage.getItem('bukwosha_website_cloud_synced_at')).toBe('2000');
  });
});

describe('readLocal', () => {
  it('при ошибке хранилища возвращает null, а не пустой объект', async () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const getAllKeys = jest
      .spyOn(AsyncStorage, 'getAllKeys')
      .mockRejectedValueOnce(new Error('storage broken'));

    await expect(__cloudTesting.readLocal()).resolves.toBeNull();

    getAllKeys.mockRestore();
    errorSpy.mockRestore();
    warnSpy.mockRestore();
  });
});

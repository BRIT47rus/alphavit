/// <reference types="jest" />

/**
 * VK Storage (п. 2.3.8): прогресс с vk.ru должен доезжать до Android-клиента
 * ВК, даже если стартовое чтение VK Storage не успело/упало: облако не
 * затирается локальной копией, чтение повторяется в фоне.
 */

const mockRemote = new Map<string, string>();
let mockFailReads = 0;
let mockReadCalls = 0;

jest.mock('../config/platform', () => ({
  IS_VK_BUILD: true,
  IS_RUSTORE_BUILD: false,
  VK_BANNER_RESERVE_PX: 60,
}));

jest.mock('./vk', () => ({
  initVkBridge: jest.fn(async () => true),
}));

jest.mock('./yandex', () => ({
  getYandexPlayer: jest.fn(async () => null),
}));

jest.mock('./vkStorage', () => ({
  VK_PART_SAFE_BYTES: 2000,
  isVkLaunch: () => true,
  splitByUtf8Bytes: (value: string) => (value ? [value] : []),
  vkStorageGet: async (keys: string[]) => {
    mockReadCalls += 1;
    if (mockFailReads > 0) {
      mockFailReads -= 1;
      throw new Error('vk-storage-timeout');
    }
    const result: Record<string, string> = {};
    for (const key of keys) {
      if (mockRemote.has(key)) result[key] = mockRemote.get(key) as string;
    }
    return result;
  },
  vkStorageSet: async (key: string, value: string) => {
    if (value === '') mockRemote.delete(key);
    else mockRemote.set(key, value);
  },
}));

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- jest.mock-фабрика не может использовать import
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

type AsyncStorageModule = typeof import('@react-native-async-storage/async-storage');
type CloudSaveModule = typeof import('./cloudSave');

let AsyncStorage: AsyncStorageModule['default'];
let cloudSave: CloudSaveModule;

function putRemoteSnapshot(stars: string, savedAt: number): void {
  const json = JSON.stringify({
    v: 1,
    savedAt,
    data: { '@alphabet_stars': stars },
  });
  mockRemote.set('alphabet_part_0', json);
  mockRemote.set('alphabet_meta', JSON.stringify({ n: 1 }));
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.resetModules();
  jest.clearAllMocks();
  mockRemote.clear();
  mockFailReads = 0;
  mockReadCalls = 0;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const storageModule = require('@react-native-async-storage/async-storage');
  AsyncStorage = storageModule.default ?? storageModule;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  cloudSave = require('./cloudSave');
});

afterEach(() => {
  jest.clearAllTimers();
  jest.useRealTimers();
});

describe('VK Storage: bootstrap и повторное чтение', () => {
  it('новое устройство (пустая локальная память) забирает прогресс из облака', async () => {
    putRemoteSnapshot('5', 5000);

    await expect(cloudSave.bootstrapCloudProgress()).resolves.toBe(true);

    expect(await AsyncStorage.getItem('@alphabet_stars')).toBe('5');
    expect(await AsyncStorage.getItem('@alphabet_cloud_synced_at')).toBe('5000');
  });

  it('ошибка стартового чтения не затирает облако и перечитывается в фоне', async () => {
    putRemoteSnapshot('5', 5000);
    // На устройстве старый локальный прогресс; первое чтение VK Storage падает
    await AsyncStorage.setItem('@alphabet_stars', '9');
    await AsyncStorage.setItem('@alphabet_cloud_synced_at', '1000');
    mockFailReads = 1;

    await expect(cloudSave.bootstrapCloudProgress()).resolves.toBe(true);

    // Локальная копия ещё не применена, облако не перезаписано
    expect(await AsyncStorage.getItem('@alphabet_stars')).toBe('9');
    expect(mockRemote.get('alphabet_part_0')).toContain('"@alphabet_stars":"5"');

    // Ретрай в фоне (bootstrap ставит 1500 мс) - забираем более свежее облако
    await jest.advanceTimersByTimeAsync(1600);

    expect(await AsyncStorage.getItem('@alphabet_stars')).toBe('5');
    expect(await AsyncStorage.getItem('@alphabet_cloud_synced_at')).toBe('5000');
    expect(mockReadCalls).toBeGreaterThanOrEqual(2);
  });
});

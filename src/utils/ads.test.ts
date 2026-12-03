/**
 * Фикс бага «награда без рекламы» (2026-11-18): на native showRewardedAd раньше
 * возвращал success:true без показа. Теперь - success:false + reportError, и
 * все вызывающие места не выдают награду при success:false.
 *
 * Паттерн чтения исходников - voiceKeysCoverage.test.ts (jest.requireActual('fs')).
 */
import { Platform } from 'react-native';
import { showRewardedAd, showInterstitialAd, isRewardedAdAvailable } from './ads';
import { reportError } from './errors';
import { isYandexPlatform, showRewardedVideo, showInterstitialVideo as yandexInterstitial } from './yandex';

jest.mock('./errors', () => ({ reportError: jest.fn() }));
jest.mock('./subscription', () => ({ isSubscriptionActive: jest.fn(() => false) }));
jest.mock('./vk', () => ({
  isVkRewardedAdAvailable: jest.fn(async () => false),
  showVkRewardedAd: jest.fn(async () => 'unavailable'),
  showVkInterstitialAd: jest.fn(async () => false),
}));
jest.mock('./yandex', () => ({
  isYandexPlatform: jest.fn(() => false),
  showRewardedVideo: jest.fn(async () => 'rewarded'),
  showInterstitialVideo: jest.fn(async () => true),
}));

const fs = jest.requireActual<{ readFileSync: (p: string, enc: string) => string }>('fs');
const path = jest.requireActual<{ join: (...parts: string[]) => string }>('path');
declare const __dirname: string;

const setOS = (os: string) => {
  Object.defineProperty(Platform, 'OS', { configurable: true, get: () => os });
};

const originalOS = Platform.OS;

beforeEach(() => {
  jest.clearAllMocks();
  (isYandexPlatform as jest.Mock).mockReturnValue(false);
});

afterAll(() => {
  setOS(originalOS);
});

describe('showRewardedAd - native не выдаёт награду без рекламы', () => {
  it.each(['android', 'ios'])('%s: success:false, reportError вызван', async (os) => {
    setOS(os);
    const result = await showRewardedAd();
    expect(result.success).toBe(false);
    expect(reportError).toHaveBeenCalledTimes(1);
    expect(reportError).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'rewarded-not-implemented-on-native', severity: 'warning' }),
    );
  });

  it('native не вызывает Yandex SDK и не падает даже при isYandexPlatform=true', async () => {
    setOS('android');
    (isYandexPlatform as jest.Mock).mockReturnValue(true);
    const result = await showRewardedAd();
    expect(result.success).toBe(false);
    expect(showRewardedVideo).not.toHaveBeenCalled();
  });

  it('isRewardedAdAvailable на native - false (SDK не подключён)', async () => {
    setOS('ios');
    expect(await isRewardedAdAvailable()).toBe(false);
  });
});

describe('showRewardedAd - веб без изменений (Yandex Games SDK)', () => {
  it('награда засчитана при outcome=rewarded', async () => {
    setOS('web');
    (isYandexPlatform as jest.Mock).mockReturnValue(true);
    (showRewardedVideo as jest.Mock).mockResolvedValueOnce('rewarded');
    expect(await showRewardedAd()).toEqual({ success: true });
    expect(reportError).not.toHaveBeenCalled();
  });

  it('closed → success:false, error=closed', async () => {
    setOS('web');
    (isYandexPlatform as jest.Mock).mockReturnValue(true);
    (showRewardedVideo as jest.Mock).mockResolvedValueOnce('closed');
    expect(await showRewardedAd()).toEqual({ success: false, error: 'closed' });
  });

  it('unavailable → success:false, error=unavailable', async () => {
    setOS('web');
    (isYandexPlatform as jest.Mock).mockReturnValue(true);
    (showRewardedVideo as jest.Mock).mockResolvedValueOnce('unavailable');
    expect(await showRewardedAd()).toEqual({ success: false, error: 'unavailable' });
  });
});

describe('showInterstitialAd - native не возвращает успех без показа', () => {
  it.each(['android', 'ios'])('%s: success:false, reportError вызван (dev-заглушка не срабатывает)', async (os) => {
    setOS(os);
    const result = await showInterstitialAd();
    expect(result.success).toBe(false);
    // Если бы вернулась dev-заглушка, success был бы true - проверка ловит класс бага rewarded.
    expect(result).toEqual({ success: false });
    expect(reportError).toHaveBeenCalledTimes(1);
    expect(reportError).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'interstitial-not-implemented-on-native', severity: 'warning' }),
    );
  });

  it('native не вызывает Yandex SDK и не падает даже при isYandexPlatform=true', async () => {
    setOS('android');
    (isYandexPlatform as jest.Mock).mockReturnValue(true);
    const result = await showInterstitialAd();
    expect(result.success).toBe(false);
    expect(yandexInterstitial).not.toHaveBeenCalled();
  });
});

describe('showInterstitialAd - веб без изменений', () => {
  it('Yandex показ состоялся → success:true, reportError не вызван', async () => {
    setOS('web');
    (isYandexPlatform as jest.Mock).mockReturnValue(true);
    (yandexInterstitial as jest.Mock).mockResolvedValueOnce(true);
    expect(await showInterstitialAd()).toEqual({ success: true });
    expect(reportError).not.toHaveBeenCalled();
  });

  it('Yandex показ не состоялся → success:false, error=closed', async () => {
    setOS('web');
    (isYandexPlatform as jest.Mock).mockReturnValue(true);
    (yandexInterstitial as jest.Mock).mockResolvedValueOnce(false);
    expect(await showInterstitialAd()).toEqual({ success: false, error: 'closed' });
  });
});

/**
 * Страж: каждое место, где показывается rewarded, должно проверить success и
 * выйти ДО начисления/разблокировки. Иначе при сбое рекламы награда снова уйдёт.
 */
describe('страж: вызывающие места не награждают при success:false', () => {
  const sites: { file: string; reward: RegExp }[] = [
    { file: 'src/app/index.tsx', reward: /addStars\(STAR_REWARD_VALUE\)/ },
    { file: 'src/app/index.tsx', reward: /addStars\(streakModal\.reward\)/ },
    { file: 'src/app/trophies.tsx', reward: /addStars\(DAILY_GIFT_VALUE\)/ },
    { file: 'src/components/PremiumLockModal.tsx', reward: /unlockGameWithAd\(gameId\)/ },
  ];

  it.each(sites)('$file: ближайшая проверка adResult.success выходит раньше $reward', ({ file, reward }) => {
    const src = fs.readFileSync(path.join(__dirname, '..', '..', file), 'utf8');
    const rewardAt = src.search(reward);
    expect(rewardAt).toBeGreaterThan(-1);
    const before = src.slice(0, rewardAt);
    const guardAt = before.lastIndexOf('if (!adResult.success)');
    expect(guardAt).toBeGreaterThan(-1);
    expect(before.slice(guardAt)).toMatch(/return;/);
  });
});

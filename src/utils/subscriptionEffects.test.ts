/**
 * Эффекты подписки «Буквоша+»: при активной подписке реклама не показывается,
 * premium-игры открыты (PremiumLockModal не вызывается), 🎬 и двойной бонус
 * скрыты, баннер не резервирует место. Поведение без подписки не меняется.
 *
 * Часть проверок - стражи по исходникам (jest.requireActual('fs')), как в
 * voiceKeysCoverage.test.ts: рендера экранов в jest нет.
 */
import { isRewardedAdAvailable, showInterstitialAd, showRewardedAd } from './ads';
import { isSubscriptionActive } from './subscription';
import { showInterstitialVideo, showRewardedVideo, isYandexPlatform } from './yandex';
import { Platform } from 'react-native';

jest.mock('./errors', () => ({ reportError: jest.fn() }));
jest.mock('./subscription', () => ({ isSubscriptionActive: jest.fn(() => false) }));
jest.mock('./vk', () => ({
  isVkRewardedAdAvailable: jest.fn(async () => false),
  showVkRewardedAd: jest.fn(async () => 'unavailable'),
  showVkInterstitialAd: jest.fn(async () => false),
}));
jest.mock('./yandex', () => ({
  isYandexPlatform: jest.fn(() => true),
  showRewardedVideo: jest.fn(async () => 'rewarded'),
  showInterstitialVideo: jest.fn(async () => true),
}));

const fs = jest.requireActual<{ readFileSync: (p: string, enc: string) => string }>('fs');
const path = jest.requireActual<{ join: (...parts: string[]) => string }>('path');
declare const __dirname: string;
const read = (rel: string) => fs.readFileSync(path.join(__dirname, rel), 'utf8');

const setOS = (os: string) => {
  Object.defineProperty(Platform, 'OS', { configurable: true, get: () => os });
};
const originalOS = Platform.OS;

beforeEach(() => {
  jest.clearAllMocks();
  setOS('web');
  (isYandexPlatform as jest.Mock).mockReturnValue(true);
});

afterAll(() => {
  setOS(originalOS);
});

describe('ads при подписке - реклама не показывается', () => {
  beforeEach(() => {
    (isSubscriptionActive as jest.Mock).mockReturnValue(true);
  });

  it('showRewardedAd: без вызова SDK, success:false с кодом subscription', async () => {
    expect(await showRewardedAd()).toEqual({ success: false, error: 'subscription' });
    expect(showRewardedVideo).not.toHaveBeenCalled();
  });

  it('showInterstitialAd: без вызова SDK', async () => {
    expect(await showInterstitialAd()).toEqual({ success: false, error: 'subscription' });
    expect(showInterstitialVideo).not.toHaveBeenCalled();
  });

  it('isRewardedAdAvailable: false даже на Яндекс Играх', async () => {
    expect(await isRewardedAdAvailable()).toBe(false);
  });
});

describe('ads без подписки - поведение прежнее', () => {
  beforeEach(() => {
    (isSubscriptionActive as jest.Mock).mockReturnValue(false);
  });

  it('showRewardedAd зовёт SDK и выдаёт награду', async () => {
    expect(await showRewardedAd()).toEqual({ success: true });
    expect(showRewardedVideo).toHaveBeenCalledTimes(1);
  });
});

describe('страж: премиум-гейт меню учитывает подписку', () => {
  const index = read('../app/index.tsx');

  it('handleGamePress не открывает PremiumLockModal при подписке', () => {
    expect(index).toMatch(/if \(!subscriptionActive && unlocked\[game\.id\] === false\)/);
  });

  it('locked-визуал карточки снимается при подписке', () => {
    expect(index).toMatch(/const isLocked = !subscriptionActive && unlocked\[gameId\] === false;/);
  });

  it('🎬 +5 ⭐ в шапке скрыта при подписке', () => {
    expect(index).toMatch(/\{!subscriptionActive && !headerCompact && \(\s*\n\s*<Animated\.View/);
  });

  it('двойной бонус streak-модалки скрыт при подписке', () => {
    expect(index).toMatch(/\{!streakModal\.doubled && !subscriptionActive && \(/);
  });

  it('баннер меню не резервирует место при подписке', () => {
    expect(index).toMatch(/const bannerHeight = (desktopRsy|r\.isWeb && !r\.isMobilePhone && !subscriptionActive)/);
  });
});

describe('страж: восстановление по коду в родительской зоне', () => {
  const parents = read('../app/parents.tsx');

  it('ввод кода и статус подписки подключены', () => {
    expect(parents).toMatch(/restoreSubscriptionByCode\(subCode\)/);
    expect(parents).toMatch(/useSubscriptionActive\(\)/);
  });

  it('в игре нет ссылки на оплату (вариант A: steering запрещён в детских играх)', () => {
    expect(parents).not.toMatch(/Linking\.openURL|https?:\/\/[^'"`\s]*pay/i);
  });
});

describe('страж: баннер и холодный старт', () => {
  const adBanner = read('../components/AdBanner.tsx');
  const layout = read('../app/_layout.tsx');

  it('AdBanner не рендерится и не включает стики при подписке', () => {
    expect(adBanner).toMatch(/const show = Platform\.OS === 'web' && !subscriptionActive && !IS_VK_BUILD;/);
    expect(adBanner).toMatch(/if \(!show\) return null;/);
    expect(adBanner).toMatch(/if \(!show\) return;\s*\n\s*void setBannerVisible\(true\);/);
  });

  it('кэш подписки грузится до первого экрана, сеть - после booted', () => {
    expect(layout).toMatch(/loadSubscriptionCache\(\),/);
    expect(layout).toMatch(/markGameReady\(\);\s*\n\s*\/\/[^\n]*\n[^\n]*\n\s*(?:if \(!IS_VK_BUILD\) )?void checkSubscription\(\);/);
  });
});

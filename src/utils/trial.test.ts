import { isTrialOfferVisible, isValidEmail, isYandexBrowserUA } from './trial';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => undefined),
}));

jest.mock('../config', () => ({
  TRIAL_REQUEST_URL: 'https://bukwosha.ru/payment/trial.php',
  RATING_URL: 'https://example.test/rate',
}));

const YA_UA =
  'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) YaBrowser/25.2.0 Mobile Safari/537.36';
const CHROME_UA =
  'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.0.0 Mobile Safari/537.36';

const base = { isWeb: true, userAgent: YA_UA, subscriptionActive: false, state: null } as const;

describe('isYandexBrowserUA', () => {
  it('узнаёт Яндекс Браузер и не путает с Chrome', () => {
    expect(isYandexBrowserUA(YA_UA)).toBe(true);
    expect(isYandexBrowserUA(CHROME_UA)).toBe(false);
  });
});

describe('isValidEmail', () => {
  it('принимает обычный адрес и отсекает явный мусор', () => {
    expect(isValidEmail('parent@example.ru')).toBe(true);
    expect(isValidEmail('  parent@example.ru  ')).toBe(true);
    expect(isValidEmail('parent@example')).toBe(false);
    expect(isValidEmail('parent example.ru')).toBe(false);
    expect(isValidEmail('')).toBe(false);
  });
});

describe('isTrialOfferVisible', () => {
  it('показывает в Яндекс Браузере на вебе без подписки и без решения', () => {
    expect(isTrialOfferVisible(base)).toBe(true);
  });

  it('не показывает вне веба, в другом браузере, у подписанных и после решения', () => {
    expect(isTrialOfferVisible({ ...base, isWeb: false })).toBe(false);
    expect(isTrialOfferVisible({ ...base, userAgent: CHROME_UA })).toBe(false);
    expect(isTrialOfferVisible({ ...base, subscriptionActive: true })).toBe(false);
    expect(isTrialOfferVisible({ ...base, state: 'dismissed' })).toBe(false);
    expect(isTrialOfferVisible({ ...base, state: 'claimed' })).toBe(false);
  });
});

describe('isTrialOfferVisible без адресов бэкенда', () => {
  beforeEach(() => jest.resetModules());

  it('выключена, пока TRIAL_REQUEST_URL или RATING_URL пусты', () => {
    jest.doMock('../config', () => ({ TRIAL_REQUEST_URL: '', RATING_URL: 'https://example.test/rate' }));
    const { isTrialOfferVisible: visible } = require('./trial') as typeof import('./trial');
    expect(visible(base)).toBe(false);
  });
});

/// <reference types="jest" />
import { __resetVkLaunchForTests, hasVkLaunchParams, isVkLaunchSession, rememberVkLaunch } from './vkLaunch';

describe('vkLaunch: launch-параметры не теряются после SPA-перехода', () => {
  beforeEach(() => {
    __resetVkLaunchForTests();
  });

  it('распознаёт vk_app_id в query и hash', () => {
    expect(hasVkLaunchParams('?vk_app_id=123&vk_user_id=1', '')).toBe(true);
    expect(hasVkLaunchParams('', '#vk_app_id=123')).toBe(true);
    expect(hasVkLaunchParams('/study', '')).toBe(false);
  });

  it('флаг залипает: после перехода без query/hash запуск всё ещё VK', () => {
    rememberVkLaunch('?vk_app_id=123', '');
    expect(isVkLaunchSession()).toBe(true);
    // expo-router сменил адрес на /study - параметров больше нет
    rememberVkLaunch('', '');
    expect(isVkLaunchSession()).toBe(true);
  });

  it('без launch-параметров - false', () => {
    rememberVkLaunch('', '');
    expect(isVkLaunchSession()).toBe(false);
  });
});

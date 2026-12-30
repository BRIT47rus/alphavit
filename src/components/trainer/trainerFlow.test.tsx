import React, { act } from 'react';
import { create, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import TrainerScreen from '../../app/trainer';
import { getTrainerSession, loadTrainerProgress, trainerFinishStep, trainerReportError } from '../../utils/trainer';
import { playVoiceSequence } from '../../utils/voiceSequence';

const mockRouter = { push: jest.fn() };
let mockFocused = true;
let mockSize = { width:320, height:568 };
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useFocusEffect: (fn: React.EffectCallback) => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { useEffect } = require('react');
    const focused = mockFocused;
    useEffect(() => focused ? fn() : undefined, [fn, focused]);
  },
}));
jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('../../utils/responsive', () => ({
  useResponsive: () => ({ ...mockSize, s:(x: number) => x, padding:10, isWeb:true, isMobilePhone:true }),
}));
jest.mock('../../utils/voiceSequence', () => ({
  playVoiceSequence:jest.fn(() => ({ cancel:jest.fn(), totalMs:1200 })), cancelVoiceSequence:jest.fn(),
}));
jest.mock('../../utils/sounds', () => ({ stopActionSound:jest.fn(), stopLetterSound:jest.fn(), playSfx:jest.fn() }));
jest.mock('../../utils/subscription', () => ({ useSubscriptionActive:() => false }));
jest.mock('../../utils/petRewards', () => ({ petWin:jest.fn() }));
jest.mock('../../utils/ads', () => ({ showRewardedAd:jest.fn() }));
jest.mock('../../utils/motion', () => ({ useReduceMotion:() => true }));
jest.mock('../vocab/skiaLoad', () => ({ useSkiaLoaded:() => false }));
jest.mock('../ScreenBackground', () => ({ children }: React.PropsWithChildren) => children);
jest.mock('../BackButton', () => () => null);
jest.mock('../MusicButton', () => () => null);
jest.mock('../ads/SideAdBanners', () => () => null);
jest.mock('../ads/RsyPlaceholder', () => () => null);
jest.mock('expo-image', () => ({ Image:() => null }));

it('выбор Ё, повтор озвучки, пауза, пять заданий и зачёт после поворота экрана', async () => {
  jest.useFakeTimers();
  let view!: ReactTestRenderer;
  const by = (name: string) => view.root.findByProps({ 'aria-label':name });
  const click = async (node: ReactTestInstance) => {
    await act(async () => { node.props.onClick(); });
  };
  const focus = async (next: boolean) => {
    mockFocused = next;
    await act(async () => { view.update(<TrainerScreen/>); });
  };
  try {
    await AsyncStorage.clear();
    await act(async () => { view = create(<TrainerScreen/>); });
    await click(view.root.findByProps({ className:'td-button td-choose' }));
    expect(playVoiceSequence).toHaveBeenLastCalledWith([{ kind:'action', key:'logopediya-bukvy-choose-letter' }]);
    await click(by('Буква Ё'));
    await click(view.root.findByProps({ className:'td-letter' }));
    expect(playVoiceSequence).toHaveBeenLastCalledWith([
      { kind:'letter', letter:'Ё' }, { kind:'word', word:'Ёжик' },
    ]);
    await click(by('Буква потерялась'));
    expect(mockRouter.push).toHaveBeenLastCalledWith({ pathname:'/missing-letter', params:{ trainer:'1', letter:'Ё' } });
    await focus(false);
    mockSize = { width:568, height:320 };
    await focus(true);
    expect(getTrainerSession()?.index).toBe(0);
    expect(getTrainerSession()?.running).toBe(false);
    await click(view.root.findByProps({ className:'td-button td-play' }));
    const routes = ['/missing-letter','/wake-letter','/game','/spot-it','/coloring-canvas'];
    for (const [i, route] of routes.entries()) {
      expect(mockRouter.push).toHaveBeenLastCalledWith({
        pathname:route, params:expect.objectContaining({ trainer:'1',letter:'Ё' }),
      });
      await focus(false);
      if (i === 0) trainerReportError();
      trainerFinishStep();
      await focus(true);
      await act(async () => { jest.advanceTimersByTime(700); });
    }
    expect(mockRouter.push).toHaveBeenCalledTimes(6);
    expect((await loadTrainerProgress()).mastered).toEqual(['Ё']);
    expect(playVoiceSequence).toHaveBeenLastCalledWith([
      { kind:'action', key:'bukva' }, { kind:'letter', letter:'Ё' }, { kind:'action', key:'logopediya-bukvy-proydena' },
    ]);
    expect(by('Открыть раунд за видео')).toBeTruthy();
  } finally {
    if (view) act(() => view.unmount());
    jest.useRealTimers();
  }
}, 60000);

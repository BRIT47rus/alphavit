import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { getAudioContext } from '../audioEngine';
import { MUSIC_VOLUME, playChase, playRoundMusic, setMusicEnabled, stopMusic } from '../musicPlayer';

jest.mock('@react-native-async-storage/async-storage', () => ({ setItem: async () => {} }));
jest.mock('../audioEngine', () => ({
  getAudioContext: jest.fn(), resolveAssetSource: (n: number) => n,
  musicOutput: jest.fn(), initAudio: async () => {},
}));

const nodes: { stop: ReturnType<typeof jest.fn> }[] = [];
const volume = jest.fn();
function newSource() {
  const node = { start: jest.fn(), stop: jest.fn(), connect: jest.fn(), disconnect: jest.fn() };
  nodes.push(node);
  return node;
}
const context = {
  currentTime: 3,
  createBufferSource: newSource,
  decodeAudioData: async () => ({ duration: 90 }),
  createGain: () => ({
    connect: jest.fn(), disconnect: jest.fn(),
    gain: { cancelScheduledValues: jest.fn(), setTargetAtTime: volume, setValueAtTime: jest.fn(), linearRampToValueAtTime: jest.fn() },
  }),
};
beforeEach(() => {
  jest.useFakeTimers();
  nodes.length = 0;
  volume.mockClear();
  jest.mocked(getAudioContext).mockReturnValue(context as unknown as ReturnType<typeof getAudioContext>);
});
afterEach(() => { stopMusic(); jest.useRealTimers(); });

describe('Музыка погони', () => {
  it('оставляет основную тему на месте и плавно возвращает её без второго старта', async () => {
    await playRoundMusic('night', 1);
    await playChase(true);
    await playChase(true);
    expect(nodes).toHaveLength(2);
    expect(volume).toHaveBeenCalledWith(0, context.currentTime, .1);
    await playChase(false);
    expect(nodes[0]!.stop).not.toHaveBeenCalled();
    expect(nodes[1]!.stop).toHaveBeenCalledTimes(1);
    expect(volume).toHaveBeenCalledWith(MUSIC_VOLUME, context.currentTime, .2);
  });
  it('запоздавшая загрузка не включает погоню после ухода в коробку', async () => {
    await playRoundMusic('forest', 1);
    const pending = playChase(true);
    await playChase(false);
    await pending;
    expect(nodes).toHaveLength(1);
    expect(volume).not.toHaveBeenCalled();
  });
  it('выключение музыки глушит обе темы, новая погоня не обходит настройку', async () => {
    await playRoundMusic('meadow', 1);
    await playChase(true);
    setMusicEnabled(false);
    await playChase(true);
    expect(nodes).toHaveLength(2);
    for (const n of nodes) expect(n.stop).toHaveBeenCalledTimes(1);
    setMusicEnabled(true);
  });
});

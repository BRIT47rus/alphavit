/* eslint-disable @typescript-eslint/no-require-imports -- require нужен после jest.resetModules/doMock */
/**
 * Страж «фантомной» озвучки (docs/phantom-audio-verify-2026-11-19.md, С.4).
 * Проверяет: DEV-сигнал и прод-отчёт стража, частоту отчётов и то, что
 * прямые voice-функции (sounds.ts) и TTS (speech.ts) вызывают проверку.
 */
import { hasUserGesture } from './firstGesture';
import { reportError } from './errors';
import { checkVoiceGesture, resetPhantomReportGap, PHANTOM_REPORT_GAP_MS } from './phantomAudioGuard';

declare const __dirname: string;

jest.mock('./firstGesture', () => ({ hasUserGesture: jest.fn(() => false) }));
jest.mock('./errors', () => ({ reportError: jest.fn() }));
jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- jest.mock-фабрика не может использовать import
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
// Аудиодвижок: любое имя - jest.fn, возвращающий true (звук «сыграл»).
jest.mock('./audioEngine', () =>
  new Proxy(
    {},
    {
      get: (_t, prop) => (prop === '__esModule' ? true : jest.fn(async () => true)),
    },
  ),
);

const mockedGesture = hasUserGesture as jest.Mock;
const mockedReport = reportError as jest.Mock;

const g = globalThis as unknown as { __DEV__?: boolean };

describe('phantomAudioGuard: checkVoiceGesture', () => {
  let errSpy: jest.SpyInstance;
  let nowSpy: jest.SpyInstance<number, []>;
  let now = 1_000_000;

  beforeEach(() => {
    jest.clearAllMocks();
    resetPhantomReportGap();
    errSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    now = 1_000_000;
    nowSpy = jest.spyOn(Date, 'now').mockImplementation(() => now);
    g.__DEV__ = true;
  });

  afterEach(() => {
    errSpy.mockRestore();
    nowSpy.mockRestore();
  });

  it('с жестом - тихо: ни console.error, ни reportError', () => {
    mockedGesture.mockReturnValue(true);
    expect(checkVoiceGesture('letter', 'А')).toBe(true);
    expect(errSpy).not.toHaveBeenCalled();
    expect(mockedReport).not.toHaveBeenCalled();
  });

  it('без жеста в DEV - console.error [PHANTOM_AUDIO] со стеком', () => {
    mockedGesture.mockReturnValue(false);
    expect(checkVoiceGesture('word', 'слон')).toBe(false);
    expect(errSpy).toHaveBeenCalledWith('[PHANTOM_AUDIO]', 'word', 'слон', expect.any(String));
    expect(mockedReport).not.toHaveBeenCalled();
  });

  it('без жеста в проде - reportError, без console.error', () => {
    mockedGesture.mockReturnValue(false);
    g.__DEV__ = false;
    checkVoiceGesture('action', 'molodec');
    expect(errSpy).not.toHaveBeenCalled();
    expect(mockedReport).toHaveBeenCalledTimes(1);
    expect(mockedReport.mock.calls[0][0]).toMatchObject({
      message: 'phantom-audio',
      severity: 'warning',
      code: 'phantom-audio',
      context: { kind: 'action', key: 'molodec' },
    });
  });

  it('в проде отчёты не чаще раза в минуту', () => {
    mockedGesture.mockReturnValue(false);
    g.__DEV__ = false;
    checkVoiceGesture('letter', 'А');
    now += 1000;
    checkVoiceGesture('letter', 'Б');
    expect(mockedReport).toHaveBeenCalledTimes(1);
    now += PHANTOM_REPORT_GAP_MS;
    checkVoiceGesture('letter', 'В');
    expect(mockedReport).toHaveBeenCalledTimes(2);
  });
});

describe('phantomAudioGuard: сигналы из прямых voice-функций', () => {
  let errSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    resetPhantomReportGap();
    errSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    g.__DEV__ = true;
  });

  afterEach(() => {
    errSpy.mockRestore();
  });

  it('playLetterSound без жеста - страж срабатывает, звук всё равно вызывается', async () => {
    mockedGesture.mockReturnValue(false);
    const { playLetterSound } = require('./sounds');
    const played = await playLetterSound('А');
    expect(played).toBe(true);
    expect(errSpy).toHaveBeenCalledWith('[PHANTOM_AUDIO]', 'letter', 'А', expect.any(String));
  });

  it('playLetterSound с жестом - страж молчит', async () => {
    mockedGesture.mockReturnValue(true);
    const { playLetterSound } = require('./sounds');
    await playLetterSound('Б');
    expect(errSpy).not.toHaveBeenCalled();
  });

  it('playWordSound / playActionSound / playSentenceSound без жеста - страж срабатывает', async () => {
    mockedGesture.mockReturnValue(false);
    const sounds = require('./sounds');
    await sounds.playWordSound('кот');
    await sounds.playActionSound('molodec');
    await sounds.playSentenceSound('kot-spit');
    const kinds = errSpy.mock.calls.map((c) => c[1]);
    expect(kinds).toEqual(expect.arrayContaining(['word', 'action', 'sentence']));
  });

  it('Speech.speak без жеста - страж срабатывает (TTS)', () => {
    mockedGesture.mockReturnValue(false);
    jest.resetModules();
    jest.doMock('expo-speech', () => ({ speak: jest.fn(), stop: jest.fn() }));
    const { Speech } = require('./speech');
    Speech.speak('Привет');
    expect(errSpy).toHaveBeenCalledWith('[PHANTOM_AUDIO]', 'tts', 'Привет', expect.any(String));
  });
});

describe('phantomAudio: легитимные пути без проверки', () => {
  it('музыка и лупы (playLoop) и прогрев (warm*) не импортируют страж - их нельзя «заглушить» ложным срабатыванием', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- чтение исходника для структурной проверки
    const fs = require('fs') as { readFileSync(p: string, enc: 'utf8'): string };
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const path = require('path') as { join(...parts: string[]): string };
    const root = path.join(__dirname);
    for (const file of ['musicPlayer.ts', 'audioEngine.ts', 'mediaPreloader.ts']) {
      const src = fs.readFileSync(path.join(root, file), 'utf8');
      expect(src).not.toMatch(/phantomAudioGuard/);
    }
  });
});

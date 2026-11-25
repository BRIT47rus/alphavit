/**
 * Страж волны voice-keys Q1+Q2 (2026-11-17, по аудиту
 * docs/voice-audit-modals-video-2026-11-17.md, §4.1): каждый из 6 новых
 * ключей должен (a) быть в ACTION_AUDIO вместе с длительностью, (b) реально
 * использоваться в voiceKeys хотя бы одного showKidAlert в src/ - иначе это
 * новая сирота («записано, но не подключено»).
 *
 * Паттерн чтения исходников - wordCardMedal.test.ts (jest.requireActual('fs') +
 * declare __dirname: в Jest файлы читаются с диска,expo-env не поднимается).
 */
import { ACTION_AUDIO, ACTION_DURATIONS_MS } from '../../utils/actionAudio';

const fs = jest.requireActual<{ readFileSync: (p: string, enc: string) => string }>('fs');
const path = jest.requireActual<{ join: (...parts: string[]) => string }>('path');

declare const __dirname: string;

/** Ключи волны Q1+Q2 → файлы, где ожидается voiceKeys. */
const WAVE_KEYS: { key: string; files: string[] }[] = [
  { key: 'otdat30zvezd', files: ['src/components/PremiumLockModal.tsx'] },
  { key: 'podarokpoluchen', files: ['src/app/trophies.tsx'] },
  { key: 'podarokuzePoluchenovozvrashchaisya', files: ['src/app/trophies.tsx'] },
  { key: 'vidioneudosmotrenopoluchitnagradu', files: ['src/app/index.tsx'] },
  { key: 'vidioneudosmotrenopoluchitpodarok', files: ['src/app/trophies.tsx'] },
  { key: 'vidioneudosmotrenoudvoitnagradu', files: ['src/app/index.tsx'] },
];

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- jest.mock-фабрика не может использовать import
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('../../utils/yandex', () => ({
  getYandexPlayer: jest.fn(async () => null),
}));

describe('voice-keys Q1+Q2 - ключи в картах и в voiceKeys экранов', () => {
  it('все 6 ключей есть в ACTION_AUDIO и ACTION_DURATIONS_MS', () => {
    for (const { key } of WAVE_KEYS) {
      expect(ACTION_AUDIO).toHaveProperty(key);
      expect(ACTION_DURATIONS_MS[key]).toBeGreaterThan(0);
    }
  });

  it('ключи в ACTION_AUDIO не задвоены (reklamanedostupnapoprobuypozzhe - один)', () => {
    const keys = Object.keys(ACTION_AUDIO);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys.filter((k) => k === 'reklamanedostupnapoprobuypozzhe')).toHaveLength(1);
  });

  it('каждый ключ реально передан в voiceKeys showKidAlert (не сирота)', () => {
    const root = path.join(__dirname, '..', '..', '..');
    for (const { key, files } of WAVE_KEYS) {
      const used = files.some((rel) => {
        const source = fs.readFileSync(path.join(root, rel), 'utf8');
        return source.includes(`'${key}'`);
      });
      expect({ key, used }).toEqual({ key, used: true });
    }
  });

  it('reklamanedostupnapoprobuypozzhe подключён в index и trophies (3 вызова Q1)', () => {
    for (const rel of ['src/app/index.tsx', 'src/app/trophies.tsx']) {
      const source = fs.readFileSync(path.join(__dirname, '..', '..', '..', rel), 'utf8');
      expect(source.includes("undefined, ['reklamanedostupnapoprobuypozzhe']")).toBe(true);
    }
  });
});

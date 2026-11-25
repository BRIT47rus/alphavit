/**
 * Страж «запуск молча» на монтировании экранов (docs/phantom-audio-verify-2026-11-19.md, С.5).
 *
 * Экран монтируется и без входа (router.prefetch на web). Прямой голосовой вызов
 * внутри `useEffect` (а не в `useFocusEffect` и не в обработчике тапа) сыграет
 * на таком монтировании, если в теле эффекта нет гейта `hasUserGesture()`.
 *
 * Сканируем src/app/*.tsx: в каждом `useEffect(...)` ищем прямые voice-вызовы.
 * Если гейта нет - тест падает, пока не добавлен гейт или явная запись в ALLOW.
 * Файл лежит в src/utils: внутри src/app каждый файл стал бы маршрутом.
 */
// Node-модули без @types/node в проекте: типы задаём явно.
// eslint-disable-next-line @typescript-eslint/no-require-imports -- тест читает исходники экранов
const fs = require('fs') as {
  readdirSync(p: string): string[];
  readFileSync(p: string, enc: 'utf8'): string;
};
// eslint-disable-next-line @typescript-eslint/no-require-imports
const path = require('path') as { join(...parts: string[]): string };
declare const __dirname: string;

const APP_DIR = path.join(__dirname, '..', 'app');

const VOICE_CALL =
  /\b(playLetterSound|playWordSound|playActionSound|playSyllableSound|playSentenceSound|playRhymeSound|playVerseSound|Speech\.speak|showKidAlert)\s*\(/g;

/**
 * Гейт тела эффекта: либо жест (hasUserGesture), либо ранний выход без фокуса
 * экрана (`focused` ставится только в useFocusEffect - то есть при реальном входе).
 */
const GATE = /hasUserGesture\(|if \(!focused\b/;

/**
 * Исключения: сколько прямых голосовых вызовов в ЭФФЕКТАХ файла без гейта
 * допустимо, с причиной. Точный счётчик - новый вызов без гейта ломает тест
 * и требует ревью (а не молчаливо проходит).
 */
const ALLOW: Record<string, { count: number; reason: string }> = {
  'snake.tsx::playActionSound': {
    count: 1,
    reason:
      'эффект chaseTick (~2508) только записывает ref-callback; вызывается из setInterval (~2501), который гейтится focused. Остальные эффекты с playActionSound (~2348, ~2381) имеют if (!focused) return.',
  },
  '_layout.tsx::showKidAlert': {
    count: 1,
    reason:
      'Вызов в ветке эффекта boot только после возврата с оплаты (?ref=…) - это реальный переход пользователя, а не prefetch-монтирование. Алерт без голосовых записей.',
  },
};

/** Тело вызова useEffect(...) - от открывающей скобки до парной закрывающей. */
function extractCallBody(src: string, openIdx: number): string {
  let depth = 0;
  let inStr: string | null = null;
  for (let i = openIdx; i < src.length; i++) {
    const c = src[i];
    if (inStr) {
      if (c === '\\') i++;
      else if (c === inStr) inStr = null;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') {
      inStr = c;
      continue;
    }
    if (c === '/' && src[i + 1] === '/') {
      i = src.indexOf('\n', i);
      if (i < 0) break;
      continue;
    }
    if (c === '(') depth++;
    if (c === ')') {
      depth--;
      if (depth === 0) return src.slice(openIdx, i + 1);
    }
  }
  return src.slice(openIdx);
}

/** Возвращает `файл::вызов` → число незагейченных вызовов, сверх допустимого ALLOW. */
function findViolations(file: string, src: string): string[] {
  const counts = new Map<string, number>();
  const re = /\buseEffect\s*\(/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src)) !== null) {
    const openIdx = src.indexOf('(', m.index);
    const body = extractCallBody(src, openIdx);
    if (GATE.test(body)) continue;
    let c: RegExpExecArray | null;
    VOICE_CALL.lastIndex = 0;
    while ((c = VOICE_CALL.exec(body)) !== null) {
      const key = `${file}::${c[1]}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  const out: string[] = [];
  for (const [key, count] of counts) {
    const allowed = ALLOW[key]?.count ?? 0;
    if (count > allowed) out.push(key);
  }
  return out;
}

describe('экраны: запуск молча на монтировании (useEffect без жеста)', () => {
  const files = fs
    .readdirSync(APP_DIR)
    .filter((f) => f.endsWith('.tsx'))
    .sort();

  it('в src/app есть экраны для проверки', () => {
    expect(files.length).toBeGreaterThan(10);
  });

  it.each(files)('%s: прямой голос в useEffect имеет гейт hasUserGesture()', (file) => {
    const src = fs.readFileSync(path.join(APP_DIR, file), 'utf8');
    expect(findViolations(file, src)).toEqual([]);
  });

  it('missing-letter: фраза первого входа требует открытого экрана (фантомный голос после prefetch)', () => {
    const src = fs.readFileSync(path.join(APP_DIR, 'missing-letter.tsx'), 'utf8');
    expect(src).toMatch(/const isFirstEntry = !firstEntryDoneRef\.current && screenFocusedRef\.current;/);
    expect(src).toMatch(/useFocusEffect\(\s*useCallback\(\(\) => \{\s*screenFocusedRef\.current = true;/);
  });

  it('сам сканер находит голос в эффекте без гейта (проверка проверки)', () => {
    const src = `
      useEffect(() => {
        void playWordSound('кот');
      }, []);`;
    expect(findViolations('fake.tsx', src)).toEqual(['fake.tsx::playWordSound']);
  });

  it('сканер пропускает эффект с гейтом и useFocusEffect', () => {
    const gated = `
      useEffect(() => {
        if (!hasUserGesture()) return;
        void playWordSound('кот');
      }, []);`;
    const focus = `
      useFocusEffect(useCallback(() => { void playWordSound('кот'); }, []));`;
    const focusGate = `
      useEffect(() => {
        if (!focused || gameState !== 'playing') return;
        void playWordSound('кот');
      }, [focused]);`;
    expect(findViolations('gated.tsx', gated)).toEqual([]);
    expect(findViolations('focusGate.tsx', focusGate)).toEqual([]);
    expect(findViolations('focus.tsx', focus)).toEqual([]);
  });
});

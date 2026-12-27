/// <reference types="jest" />
const fs = jest.requireActual<{ readFileSync: (p: string, enc: string) => string }>('fs');
const path = jest.requireActual<{ join: (...parts: string[]) => string }>('path');
declare const __dirname: string;

/**
 * Волна trophies (ревью 2026-11-17) - страж шапки и контента:
 *
 * 1. Шапка - общий паттерн (BackButton + MusicButton, контейнерный прижим
 *    padTop 6/10 + padBottom 6 снаружи, БЕЗ paddingVertical в вызовах общих
 *    кнопок - 4+ прецедента: game v2, memory, missing-letter, bubbles…).
 * 2. trophies - экран статистики: счётчики ⭐/🔥/🎖️, достижения и рекорды -
 *    ОСНОВНОЙ КОНТЕНТ, волну «шапка без счётчиков» сюда применять нельзя.
 *    Страж фиксирует их наличие.
 *
 * Файл - ВНЕ src/app/ (expo-router собирает test-файлы как веб-чанки -
 * грабли, на которые наступали 6+ раз).
 */
describe('trophies: шапка на общих компонентах + счётчики на месте (страж)', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', '..', 'app', 'trophies.tsx'), 'utf8');

  it('шапка собирается из общих BackButton и MusicButton', () => {
    expect(src).toMatch(/import BackButton from '\.\.\/components\/BackButton'/);
    expect(src).toMatch(/import MusicButton from '\.\.\/components\/MusicButton'/);
    expect(src).toMatch(/<BackButton noBack=\{embedded\} onPress=\{embedded \? onClose : undefined\} \/>/);
    expect(src).toMatch(/<MusicButton hideOnPhone \/>/);
  });

  it('в вызовах общих кнопок нет paddingVertical (прижим шапки - снаружи)', () => {
    // Блок шапки: BackButton/MusicButton вызываются без обёрток с паддингами
    expect(src).not.toMatch(/<BackButton[^>]*paddingVertical/s);
    expect(src).not.toMatch(/<MusicButton[^>]*paddingVertical/s);
  });

  it('шапка имеет контейнерный прижим: padTop + кнопка + padBottom 6', () => {
    expect(src).toMatch(/topBarPadTop = r\.s\(isPhone \? 6 : 10\)/);
    expect(src).toMatch(/const topBarH = topBarPadTop \+ topBarBtnH \+ r\.s\(6\)/);
    expect(src).toMatch(/paddingTop: topBarPadTop/);
    expect(src).toMatch(/paddingBottom: r\.s\(6\)/);
  });

  it('счётчики статистики ⭐/🔥/🎖️ на месте (это основной контент, не удалять)', () => {
    expect(src).toMatch(/fontSize: statEmojiSize \}\}>⭐/);
    expect(src).toMatch(/fontSize: statEmojiSize \}\}>🔥/);
    expect(src).toMatch(/fontSize: statEmojiSize \}\}>🎖️/);
    expect(src).toMatch(/\{stars\}/);
    expect(src).toMatch(/\{streak\}/);
    expect(src).toMatch(/\{unlockedCount\}\/\{totalAchievements\}/);
  });

  it('достижения и личные рекорды на месте', () => {
    expect(src).toMatch(/🎖️ Достижения/);
    expect(src).toMatch(/🥇 Личные рекорды/);
    expect(src).toMatch(/RECORD_CARDS\.map/);
    expect(src).toMatch(/ACHIEVEMENTS\.map/);
    const fields = Array.from(src.matchAll(/field: '([^']+)'/g), match => match[1]);
    expect(fields.sort()).toEqual([
      'memoryMoves', 'gameStreak', 'match3Score', 'bubblesScore', 'snakeWords',
      'mosaicWords', 'buildWords', 'buildSentences', 'zaitsevWords', 'missingLetters',
      'missingStreak', 'traceLetters', 'spotItRounds', 'drawLetters', 'rebusWords',
      'dorozhkaSyllables', 'parovozikWords',
    ].sort());
  });

  it('кнопка «Получить» - роль/лейбл/state (ревью 2026-11-17 P2-4)', () => {
    expect(src).toMatch(/accessibilityRole="button"\s*\n\s*accessibilityLabel=\{\s*giftBusy\s*\? 'Получаю подарок'\s*: subscriptionActive\s*\? 'Получить подарок'\s*: 'Получить подарок, посмотри видео'\s*\}/);
    expect(src).toMatch(/accessibilityState=\{\{ disabled: giftBusy \}\}/);
    expect(src).toMatch(/aria-disabled=\{giftBusy/);
  });

  it('кнопка «Сбросить звёзды» - роль/лейбл + hitSlop тап-зоны (P2-5/P2-6)', () => {
    expect(src).toMatch(/accessibilityRole="button"\s*\n\s*accessibilityLabel="Сбросить звёзды"/);
    expect(src).toMatch(/hitSlop=\{\{ top: 8, bottom: 8 \}\}/);
  });

  it('mp3 достижений играет через playActionSound, TTS на экране нет', () => {
    expect(src).toMatch(/playActionSound\(isUnlocked \? 'dostizhenieotkryto' : 'dostizheniezakryto'\)/);
    expect(src).toMatch(/stopActionSound\(\)/);
    expect(src).toMatch(/Speech\.stop\(\)/);
    // TTS-озвучки на экране нет - Speech только останавливается
    expect(src).not.toMatch(/Speech\.speak\(/);
  });
});

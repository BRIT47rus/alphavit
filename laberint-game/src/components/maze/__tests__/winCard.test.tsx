// Карточка победы: слово, слоги, рейтинг, критерии и кнопки.
// react-test-renderer - без устройства.
import React from 'react';
import { Animated } from 'react-native';
import renderer, { act, type ReactTestRenderer } from 'react-test-renderer';
import { describe, expect, jest, test } from '@jest/globals';
import { BadgeLabel } from '../../BadgeIcon';
import WinCard from '../WinCard';
import type { LevelInfo, StageInfo } from '../../../data/levels';

// Карточке не требуется нативное хранилище настроек эффектов.
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => undefined),
}));

// Праздничные слои - сплошные Animated-циклы; в тесте они не нужны и
// уронили бы окружение после размонтирования.
jest.mock('../Confetti', () => () => null);
jest.mock('../WinBurst', () => () => null);

const level: LevelInfo = { letter: 'А', slug: 'a', word: 'Арбуз', hasDog: false, dogStepMs: 0, number: 1, timeLimitSec: 90, stage: 0 };
const next: LevelInfo = { ...level, letter: 'Б', slug: 'b', word: 'Бабочка', number: 2 };
const stage: StageInfo = { index: 0, name: 'Первые шаги', icon: '🐾', sticker: '🐾' };
const anims = [new Animated.Value(1), new Animated.Value(1), new Animated.Value(1), new Animated.Value(1)];

function render(overrides: Partial<React.ComponentProps<typeof WinCard>> = {}): ReactTestRenderer {
  let tree!: ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <WinCard
        visible
        level={level}
        art={{ emoji: '🍉' }}
        stage={stage}
        next={next}
        syllablesLabel="АР-БУЗ"
        summary={{ stars: 3, starAnims: anims, seconds: 75, parSeconds: 90, catches: 1, hintUsed: false }}
        progress={{ bonusesFound: 1, bonusesTotal: 2, secretsFound: 1, secretsTotal: 1, lampsFound: 0, lampsTotal: 0 }}
        stageJustCompleted={null}
        stickerScale={new Animated.Value(1)}
        wordScale={new Animated.Value(1)}
        onHearWord={() => {}}
        onRhyme={() => {}}
        onNext={() => {}}
        onPrint={() => {}}
        onAgain={() => {}}
        onAllLetters={() => {}}
        {...overrides}
      />,
    );
  });
  return tree;
}

/** Все текстовые строки отрисованного дерева (по JSON-представлению). */
function textsOf(tree: ReactTestRenderer): string[] {
  const out: string[] = [];
  const walk = (node: unknown): void => {
    if (node === null || node === undefined) return;
    if (typeof node === 'string') {
      out.push(node);
      return;
    }
    if (Array.isArray(node)) {
      node.forEach(walk);
      return;
    }
    if (typeof node === 'object' && 'children' in node) walk((node as { children?: unknown }).children);
  };
  walk(tree.toJSON());
  return out;
}

describe('WinCard', () => {
  test('детский этаж: слово, слоги и большая кнопка; статистика - в «Подробностях»', () => {
    const tree = render();
    const texts = textsOf(tree);
    expect(texts).toContain('АРБУЗ');
    expect(texts).toContain('АР-БУЗ');
    // Статистика для родителя спрятана за тумблером - ребёнок видит праздник.
    expect(texts.join(' ')).not.toContain('1:15');
    expect(texts.join(' ')).not.toContain('Секретики');
    const details = tree.root.findAll(
      (n) => (n.props as { accessibilityLabel?: string }).accessibilityLabel === 'Подробности прохождения',
    )[0]!;
    act(() => details.props.onPress());
    const flat = textsOf(tree).join(' ').replace(/\s+/g, ' ');
    expect(flat).toContain('1:15');
    expect(flat).toContain('1:30');
    // 3★: подсказка о золотой звезде и причина «пойман».
    expect(flat).toContain('Пойман: 1');
    expect(flat).toContain('Секретики: 1 из 1');
    act(() => tree.unmount());
  });

  test('рекорд: новый празднуется, старый просто виден (в подробностях)', () => {
    const best = render({
      summary: { stars: 3, starAnims: anims, seconds: 95, parSeconds: 90, catches: 0, hintUsed: false, bestSeconds: 80 },
    });
    const bestDetails = best.root.findAll(
      (n) => (n.props as { accessibilityLabel?: string }).accessibilityLabel === 'Подробности прохождения',
    )[0]!;
    act(() => bestDetails.props.onPress());
    expect(textsOf(best).join(' ').replace(/\s+/g, ' ')).toContain('Твой рекорд: 1:20');
    act(() => best.unmount());

    const record = render({
      summary: { stars: 4, starAnims: anims, seconds: 60, parSeconds: 90, catches: 0, hintUsed: false, bestSeconds: 60, newRecord: true },
    });
    const recordDetails = record.root.findAll(
      (n) => (n.props as { accessibilityLabel?: string }).accessibilityLabel === 'Подробности прохождения',
    )[0]!;
    act(() => recordDetails.props.onPress());
    expect(textsOf(record)).toContain('Новый рекорд скорости!');
    expect(record.root.findAllByType(BadgeLabel).some(n => n.props.symbol === '🎉')).toBe(true);
    act(() => record.unmount());
  });

  test('кнопка «Дальше» и «Ещё раз» зовут обработчики', () => {
    const onNext = jest.fn();
    const onAgain = jest.fn();
    const tree = render({ onNext, onAgain });
    const press = (label: string) => {
      const node = tree.root.findAll((n) => (n.props as { accessibilityLabel?: string }).accessibilityLabel === label)[0]!;
      act(() => node.props.onPress());
    };
    press('Следующий уровень Б, слово Бабочка');
    expect(onNext).toHaveBeenCalledTimes(1);
    press('Пройти уровень ещё раз');
    expect(onAgain).toHaveBeenCalledTimes(1);
    act(() => tree.unmount());
  });

  test('пикник можно прервать, пройти с подсказкой и вернуться к той же победе', () => {
    const onNext = jest.fn();
    const tree = render({ onNext });
    const press = (label: string) => {
      const node = tree.root.findAll(n => n.props.accessibilityLabel === label && !!n.props.onPress)[0]!;
      act(() => node.props.onPress());
    };
    press('Поиграть со щенками');
    press('К победе');
    press('Поиграть со щенками');
    press('Щенок Снежок, рыбка');
    expect(textsOf(tree)).toContain('Вот такая игрушка!');
    press('Щенок Пончик, косточка');
    press('Щенок Снежок, рыбка');
    press('Щенок Барон, подарок');
    expect(textsOf(tree)).toContain('Все щенки рады!');
    press('Снова поиграть со щенками');
    expect(textsOf(tree)).toContain('Кому игрушку?');
    press('К победе');
    expect(onNext).not.toHaveBeenCalled();
    press('Следующий уровень Б, слово Бабочка');
    expect(onNext).toHaveBeenCalledTimes(1);
    act(() => tree.unmount());
  });

  test('4★ показывает золотую звезду, а наклейка стадии открывает домик', () => {
    const onHouse = jest.fn();
    const tree = render({
      summary: { stars: 4, starAnims: anims, seconds: 60, parSeconds: 90, catches: 0, hintUsed: false },
      stageJustCompleted: stage, onHouse,
    });
    const texts = textsOf(tree);
    expect(texts).not.toContain('Золотая звезда - быстро и без поимок!');
    expect(tree.root.findAll(n => n.props.accessibilityLabel === 'Рейтинг уровня: 4 из 4').length).toBeGreaterThan(0);
    const flat = texts.join(' ').replace(/\s+/g, ' ');
    expect(flat).toContain('Стадия « Первые шаги » пройдена!');
    const chest = tree.root.findAll(n => n.props.accessibilityLabel?.startsWith('Открыть сундук в домике'))[0]!;
    act(() => chest.props.onPress());
    expect(onHouse).toHaveBeenCalledTimes(1);
    const details = tree.root.findAll(n => n.props.accessibilityLabel === 'Подробности прохождения')[0]!;
    act(() => details.props.onPress());
    expect(textsOf(tree)).toContain('Золотая звезда - быстро и без поимок!');
    expect(tree.root.findAllByType(BadgeLabel).some(n => n.props.symbol === '🌟')).toBe(true);
    act(() => tree.unmount());
  });
});

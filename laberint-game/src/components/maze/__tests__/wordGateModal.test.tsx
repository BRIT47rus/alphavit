// «Ворота-картинка»: слово собрано - выбираем картинку к нему.
// react-test-renderer, без устройства: проверяем разметку и обработчики.
import React from 'react';
import renderer, { act, type ReactTestRenderer } from 'react-test-renderer';
import { describe, expect, jest, test } from '@jest/globals';
import WordGateModal from '../WordGateModal';
import type { LevelInfo } from '../../../data/levels';

const level: LevelInfo = { letter: 'А', slug: 'a', word: 'Арбуз', hasDog: false, dogStepMs: 0, number: 1, timeLimitSec: 0, stage: 0 };
const other: LevelInfo = { letter: 'Б', slug: 'b', word: 'Бабочка', hasDog: false, dogStepMs: 0, number: 2, timeLimitSec: 0, stage: 0 };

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
    if (typeof node === 'object' && 'children' in node) {
      walk((node as { children?: unknown }).children);
    }
  };
  walk(tree.toJSON());
  return out;
}

describe('WordGateModal', () => {
  test('показывает слово и все варианты картинок', () => {
    let tree!: ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <WordGateModal
          visible
          level={level}
          options={[level, other]}
          wrong={[]}
          voiceEnabled
          onHear={() => {}}
          onChoose={() => {}}
        />,
      );
    });
    const texts = textsOf(tree);
    expect(texts).toContain('АРБУЗ');
    expect(texts).toContain('Арбуз');
    expect(texts).toContain('Бабочка');
    act(() => tree.unmount());
  });

  test('верный вариант передаётся в onChoose, неверный гаснет и не нажимается', () => {
    const onChoose = jest.fn();
    const onHear = jest.fn();
    let tree!: ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <WordGateModal
          visible
          level={level}
          options={[level, other]}
          wrong={['b']}
          voiceEnabled
          onHear={onHear}
          onChoose={onChoose}
        />,
      );
    });
    const byLabel = (label: string) =>
      tree.root.findAll((n) => (n.props as { accessibilityLabel?: string }).accessibilityLabel === label)[0]!;

    act(() => byLabel('Услышать слово Арбуз').props.onPress());
    expect(onHear).toHaveBeenCalledTimes(1);

    const correct = byLabel('Картинка: Арбуз');
    act(() => correct.props.onPress());
    expect(onChoose).toHaveBeenCalledWith(level);

    const wrong = byLabel('Картинка: Бабочка, неверно');
    expect((wrong.props as { accessibilityState?: { disabled?: boolean } }).accessibilityState?.disabled).toBe(true);

    act(() => tree.unmount());
  });
});

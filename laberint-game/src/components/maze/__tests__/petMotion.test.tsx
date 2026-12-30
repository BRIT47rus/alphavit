import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import React from 'react';
import renderer, { act, type ReactTestRenderer } from 'react-test-renderer';
import { POSE_MS, useKittenMoment } from '../petMotion';

describe('Паузы котёнка на игровом поле', () => {
  type Mode = Parameters<typeof useKittenMoment>[0];
  let tree: ReactTestRenderer;
  let cue: ReturnType<typeof useKittenMoment>;

  function Sample({ mode }: { mode: Mode }) {
    cue = useKittenMoment(mode);
    return null;
  }

  function change(mode: Mode) {
    act(() => { tree.update(<Sample mode={mode} />); });
  }

  function wait(ms: number) {
    act(() => { jest.advanceTimersByTime(ms); });
  }

  beforeEach(() => {
    jest.useFakeTimers();
    act(() => { tree = renderer.create(<Sample mode="quiet" />); });
  });

  afterEach(() => {
    act(() => tree.unmount());
    jest.useRealTimers();
  });

  test('сначала умывается, затем потягивается и зевает', () => {
    expect(cue).toBeUndefined();
    wait(2300);
    expect(cue).toBe('wash');
    wait(POSE_MS.wash);
    expect(cue).toBeUndefined();
    wait(2700);
    expect(cue).toBe('yawn');
    wait(POSE_MS.yawn);
    expect(cue).toBeUndefined();
    wait(1300);
    expect(cue).toBe('stretch');
    change('busy');
    expect(cue).toBeUndefined();
  });

  test('при появлении щенка сразу прекращает умываться и реагирует один раз', () => {
    wait(2600);
    expect(cue).toBe('wash');
    change('watch');
    expect(cue).toBe('notice');
    wait(POSE_MS.notice);
    expect(cue).toBeUndefined();
    change('watch');
    wait(2300);
    expect(cue).toBeUndefined();
    expect(jest.getTimerCount()).toBe(0);
  });

  test('пауза и движение останавливают жест и отменяют следующие', () => {
    wait(7500);
    expect(cue).toBe('yawn');
    change('busy');
    expect(cue).toBeUndefined();
    expect(jest.getTimerCount()).toBe(0);
    wait(30000);
    change('quiet');
    wait(2300);
    expect(cue).toBe('wash');
    change('busy');
    expect(cue).toBeUndefined();
    expect(jest.getTimerCount()).toBe(0);
  });
});

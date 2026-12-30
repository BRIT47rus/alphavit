import React from 'react';
import { Image } from 'react-native';
import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import renderer, { act, type ReactTestRenderer } from 'react-test-renderer';
import AdventureSprite from '../AdventureSprite';
import CastFrames from '../CastFrames';

jest.mock('@react-native-async-storage/async-storage', () => ({}));

describe('Фигурки из мультфильма', () => {
  let tree: ReactTestRenderer;
  const frame = () => tree.root.findByType(Image).props;
  const base = { size: 40, actor: 'Bukwosha' as const, onError: jest.fn(), still: false };
  beforeEach(() => { jest.useFakeTimers(); });
  afterEach(() => {
    act(() => tree.unmount());
    jest.useRealTimers();
  });

  test('костюм, редкий окрас и патрульный сохраняют свою отрисовку, у друга отдельный атлас', () => {
    act(() => {
      tree = renderer.create(<>
        <AdventureSprite size={40} kind="cat" coat="ginger" reduceMotion />
        <AdventureSprite size={40} kind="cat" coat="ginger" skin="pilot" reduceMotion />
        <AdventureSprite size={40} kind="cat" coat="mint" reduceMotion />
        <AdventureSprite size={40} kind="dog" world="meadow" reduceMotion />
        <AdventureSprite size={40} kind="dog" companion reduceMotion />
      </>);
    });
    const actors = () => tree.root.findAll(node => !!node.props?.actor).map(node => node.props.actor);
    expect(actors()).toEqual(['Bukwosha', 'Bublik']);
    act(() => tree.root.findAllByType(Image)[0]!.props.onError());
    expect(actors()).toEqual(['Bublik']);
  });

  test('полный шаг, бег при погоне, статичный кадр на паузе, приземление и радость', () => {
    act(() => { tree = renderer.create(<CastFrames {...base} state="walk" />); });
    expect(frame().style).toMatchObject({ width: 320, height: 400, top: -40 });
    act(() => { jest.advanceTimersByTime(120); });
    expect(frame().style.left).toBe(-40);
    act(() => { jest.advanceTimersByTime(730); });
    expect(Math.abs(frame().style.left)).toBe(0);
    act(() => { tree.update(<CastFrames {...base} state="walk" scared />); });
    expect(frame().style.top).toBe(-80);
    act(() => { tree.update(<CastFrames {...base} state="jump" landing />); });
    expect(frame().style).toMatchObject({ top: -320, left: -200 });
    act(() => { tree.update(<CastFrames {...base} state="happy" still />); });
    expect(frame().style.top).toBe(-120);
    expect(jest.getTimerCount()).toBe(0);
  });

  test('дополнительный лист открывается только при жесте, до загрузки кот остаётся в кадре', () => {
    act(() => { tree = renderer.create(<CastFrames {...base} state="idle" />); });
    const pictures = () => tree.root.findAllByType(Image).map(node => node.props);
    expect(pictures()).toHaveLength(1);
    act(() => { tree.update(<CastFrames {...base} state="idle" cue="wash" />); });
    expect(pictures().map(image => image.style.opacity)).toEqual([1, 0]);
    act(() => { pictures()[1].onLoad(); });
    expect(pictures().map(image => image.style.opacity)).toEqual([0, 1]);
    act(() => { tree.update(<CastFrames {...base} state="idle" cue="stretch" />); });
    expect(pictures()[1].style.top).toBe(-40);
    act(() => { tree.update(<CastFrames {...base} state="rest" still />); });
    expect(pictures()[1].style.top).toBe(-80);
    expect(jest.getTimerCount()).toBe(0);
    act(() => { tree.update(<CastFrames {...base} state="walk" />); });
    expect(pictures().map(image => image.style.opacity)).toEqual([1, 0]);
  });
});

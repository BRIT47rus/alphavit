import { describe, expect, jest, test } from '@jest/globals';
import React from 'react';
import { Animated } from 'react-native';
import renderer, { act, type ReactTestRenderer } from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { buildLevel, gridWidth } from '../../../utils/mazeEngine';
import CoatChooser from '../CoatChooser';
import MazeCat from '../MazeCat';
import DogBeam from '../DogBeam';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => 'fold'),
  setItem: jest.fn(async () => undefined),
  removeItem: jest.fn(async () => undefined),
}));
jest.mock('../../../utils/sounds', () => ({ playSfx: jest.fn() }));

describe('Персонажи на поле', () => {
  test('порода сохраняется независимо от наряда, котик смотрит вниз при посадке', async () => {
    const lift = new Animated.Value(0);
    const dog = new Animated.ValueXY();
    let tree!: ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<>
        <CoatChooser />
        <MazeCat anim={new Animated.ValueXY()} dog={dog} chasing={false}
          lift={lift} facing={new Animated.Value(1)} target={{ x: 3, y: 1 }} size={52}
          skin="pilot" state="walk" reduceMotion night />
      </>);
    });
    const breed = (name: string) => tree.root.findAllByProps({ accessibilityLabel: 'Порода котёнка: ' + name })[0]!;
    expect(breed('Вислоухий').props.accessibilityState.selected).toBe(true);
    act(() => { breed('Мейн-кун').props.onPress(); });
    expect(AsyncStorage.setItem).toHaveBeenCalledWith('@laberint_coat', 'lynx');
    expect(breed('Мейн-кун').props.accessibilityState.selected).toBe(true);
    const cat = () => tree.root.findByProps({ kind: 'cat', size: 52 }).props;
    act(() => { dog.setValue({ x: 52, y: 0 }); });
    expect(cat()).toMatchObject({ alert: true, sneaking: true, skin: 'pilot', night: true });
    act(() => { lift.setValue(-16); });
    expect(cat()).toMatchObject({ state: 'jump', lookY: -1, landing: false });
    act(() => { lift.setValue(-6); });
    expect(cat()).toMatchObject({ state: 'jump', lookY: 1, landing: true });
    act(() => { lift.setValue(0); });
    expect(cat()).toMatchObject({ state: 'walk', landing: false });
    act(() => tree.unmount());
  }, 60000);

  test('первый кадр луча начинается у пса и занимает ширину прямоугольного поля', () => {
    const grid = buildLevel('Е', 'Енот', { portrait: true, difficulty: 'easy' });
    const columns = gridWidth(grid);
    expect(columns).toBeLessThan(grid.size);
    let tree!: ReactTestRenderer;
    act(() => {
      tree = renderer.create(<DogBeam anim={new Animated.ValueXY()} rotate={new Animated.Value(90)}
        opacity={new Animated.Value(1)} cell={48} grid={grid} boardSide={48 * grid.size} night
        direction={Math.PI / 2} origin={{ x: 1.5, y: 2.5 }} />);
    });
    const svg = tree.root.findAllByProps({ viewBox: '0 0 ' + columns + ' ' + grid.size })[0]!;
    expect(svg.props.width).toBe(48 * columns);
    const cone = tree.root.findAllByProps({ fill: 'url(#mazeDogBeam)' })[0]!;
    expect(cone.props.d).toMatch(/^M 1\.5 2\.5 L/);
    act(() => tree.unmount());
  }, 60000);
});

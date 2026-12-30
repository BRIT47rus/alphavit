import { describe, expect, jest, test } from '@jest/globals';
import React from 'react';
import { Animated } from 'react-native';
import renderer, { act, type ReactTestRenderer } from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CAT_COATS, CAT_SKINS, nextLockedSkin } from '../../../data/catSkins';
import { resetCatCoat, useCatCoat } from '../../../utils/catCoat';
import MazeCat, { gaze } from '../MazeCat';
import DogView from '../DogView';
import AdventureSprite from '../AdventureSprite';
import CoatChooser from '../CoatChooser';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => 'smoke'),
  setItem: jest.fn(async () => undefined),
  removeItem: jest.fn(async () => undefined),
}));
jest.mock('../../../utils/sounds', () => ({ playSfx: jest.fn() }));

describe('Шёрстка и костюмы', () => {
  test('читаем один раз, смена окраса из примерочной видна и игровому коту, сброс возвращает рыжего', async () => {
    let active = '';
    function Sample() {
      active = useCatCoat();
      return null;
    }
    let tree!: ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<><Sample /><CoatChooser /></>);
    });
    expect(active).toBe('smoke');
    expect(AsyncStorage.getItem).toHaveBeenCalledTimes(1);
    const swatch = tree.root.findAllByProps({ accessibilityLabel: 'Окрас котёнка: Трёхцветный' })[0]!;
    act(() => swatch.props.onPress());
    expect(active).toBe('calico');
    expect(AsyncStorage.setItem).toHaveBeenCalledWith('@laberint_coat', 'calico');
    await act(async () => { await resetCatCoat(); });
    expect(active).toBe('ginger');
    expect(AsyncStorage.removeItem).toHaveBeenCalledWith('@laberint_coat');
    act(() => tree.unmount());
  }, 60_000); // Первый рендер лениво загружает Animated и SVG в окружение Jest.

  test('новые костюмы сочетаются с разными окрасами, моряк открыт сразу', () => {
    expect(CAT_SKINS.find(s => s.id === 'sailor')?.needStars).toBe(0);
    expect(nextLockedSkin(25)?.id).toBe('pilot');
    expect(nextLockedSkin(45)?.id).toBe('gardener');
    const skins = ['sailor', 'pilot', 'gardener'] as const;
    let tree!: ReactTestRenderer;
    act(() => {
      tree = renderer.create(<>{CAT_COATS.map(({ id }, i) => (
        <AdventureSprite key={id} coat={id} skin={skins[i % skins.length]} kind="cat" size={44} reduceMotion />
      ))}</>);
    });
    expect(tree.root.findAllByProps({ kind: 'cat', size: 44 }).map(node => node.props.coat))
      .toEqual(CAT_COATS.map(coat => coat.id));
    act(() => tree.unmount());
  });
});

describe('Взгляд и позы', () => {
  test('на месте и при отражении фигурки', () => {
    expect(gaze(0, 0)).toEqual({ x: 0, y: 0 });
    expect(gaze(3, -3, -1)).toEqual({ x: -1, y: -1 });
    expect(gaze(-0.2, 4)).toEqual({ x: 0, y: 1 });
  });

  test('цель сменяется пёсиком в погоне, в воздухе и при посадке меняются позы', () => {
    const anim = new Animated.ValueXY();
    const dog = new Animated.ValueXY();
    const lift = new Animated.Value(0);
    const facing = new Animated.Value(1);
    const props = { anim, lift, facing, target: { x: 3, y: 1 }, size: 44, reduceMotion: true,
      skin: 'pilot' as const, state: 'walk' as const };
    let tree!: ReactTestRenderer;
    act(() => { tree = renderer.create(<MazeCat {...props} />); });
    const cat = () => tree.root.findByProps({ kind: 'cat', size: 44 }).props;
    act(() => { anim.setValue({ x: 44, y: 44 }); });
    expect(cat()).toMatchObject({ lookX: 1, lookY: 0, state: 'walk', scared: false });
    act(() => { facing.setValue(-1); });
    expect(cat().lookX).toBe(-1);
    const heading = { current: { x: 0, y: -1 } };
    act(() => { tree.update(<MazeCat {...props} heading={heading} delighted />); });
    expect(cat()).toMatchObject({ lookX: 0, lookY: -1, delighted: true, state: 'walk' });
    act(() => { tree.update(<MazeCat {...props} heading={heading} state="idle" />); });
    expect(cat()).toMatchObject({ lookX: -1, lookY: 0 });
    act(() => { tree.update(<MazeCat {...props} dog={dog} />); });
    act(() => { dog.setValue({ x: 0, y: 44 }); });
    expect(cat()).toMatchObject({ lookX: 1, lookY: 0, scared: true });
    act(() => { lift.setValue(-9); });
    expect(cat().state).toBe('jump');
    act(() => { lift.setValue(0); });
    expect(cat().state).toBe('walk');
    act(() => tree.unmount());
  });

  test('кот крадётся рядом с патрулём и не меняет позу на каждом шаге у границы', () => {
    const anim = new Animated.ValueXY();
    const dog = new Animated.ValueXY();
    const props = { anim, dog, lift: new Animated.Value(0), facing: new Animated.Value(1),
      target: { x: 0, y: 3 }, size: 50, skin: 'none' as const, state: 'walk' as const, reduceMotion: true };
    let tree!: ReactTestRenderer;
    act(() => { tree = renderer.create(<MazeCat {...props} chasing={false} />); });
    const cat = () => tree.root.findByProps({ kind: 'cat', size: 50 }).props;
    act(() => { dog.setValue({ x: 150, y: 0 }); });
    expect(cat()).toMatchObject({ lookX: 0, lookY: 1, sneaking: false, scared: false });
    act(() => { dog.setValue({ x: 92, y: 0 }); });
    expect(cat()).toMatchObject({ lookX: 1, lookY: 0, sneaking: true, scared: false, alert: true });
    expect(cat().cue).toBeUndefined(); // Уменьшение движения сохраняет позу без вздрагивания.
    act(() => { dog.setValue({ x: 109, y: 0 }); });
    expect(cat().sneaking).toBe(true);
    act(() => { tree.update(<MazeCat {...props} chasing />); });
    expect(cat()).toMatchObject({ sneaking: false, scared: true });
    act(() => { dog.setValue({ x: 126, y: 0 }); });
    act(() => { tree.update(<MazeCat {...props} chasing={false} />); });
    expect(cat()).toMatchObject({ lookX: 0, lookY: 1, sneaking: false, scared: false });
    act(() => tree.unmount());
  });

  test('редкие окрасы видны и в костюмах, миры имеют разных щенков', () => {
    const rare = ['mint', 'lilac', 'sunset'] as const;
    const worlds = ['meadow', 'forest', 'candy', 'space', 'castle', 'winter'] as const;
    let tree!: ReactTestRenderer;
    act(() => {
      tree = renderer.create(<>
        {rare.map(coat => <AdventureSprite key={coat} kind="cat" size={44} coat={coat} skin="scarf" reduceMotion />)}
        {worlds.map(world => <AdventureSprite key={world} kind="dog" size={44} world={world} state="rest" reduceMotion />)}
      </>);
    });
    expect(tree.root.findAllByProps({ kind: 'cat', size: 44 }).map(n => n.props.coat)).toEqual(rare);
    expect(tree.root.findAllByProps({ kind: 'dog', size: 44 }).map(n => n.props.world)).toEqual(worlds);
    act(() => tree.unmount());
  });

  test('пёс нюхает след, поворачивается вслед за лучом, засыпает и отвлекается на кость', () => {
    const anim = new Animated.ValueXY();
    const hintOpacity = new Animated.Value(0);
    const angle = new Animated.Value(0);
    const props = { anim, cell: 44, reduceMotion: true, chase: true, hintOpacity, angle };
    let tree!: ReactTestRenderer;
    act(() => { tree = renderer.create(<DogView {...props} />); });
    const dog = () => tree.root.findByProps({ kind: 'dog', size: 44 }).props;
    expect(dog().state).toBe('chase');
    act(() => { tree.update(<DogView {...props} chase={false} scenting />); });
    expect(dog().state).toBe('sniff');
    act(() => { tree.update(<DogView {...props} chase={false} investigating world="forest" />); });
    expect(dog()).toMatchObject({ state: 'sniff', world: 'forest' });
    act(() => { tree.update(<DogView {...props} />); });
    act(() => { hintOpacity.setValue(1); angle.setValue(180); });
    expect(dog()).toMatchObject({ lookX: -1, lookY: 0, state: 'sniff' });
    act(() => { tree.update(<DogView {...props} resting />); });
    expect(dog().state).toBe('rest');
    act(() => { tree.update(<DogView {...props} resting waking />); });
    expect(dog().cue).toBe('scratch');
    expect(tree.root.findAll(node => node.props.progress && node.props.fur && node.props.size === 44)).toHaveLength(0);
    act(() => { tree.update(<DogView {...props} bone />); });
    expect(dog()).toMatchObject({ state: 'run', cue: 'fetch' });
    act(() => { tree.update(<DogView {...props} resting bone />); });
    expect(dog()).toMatchObject({ state: 'happy', cue: 'treat' });
    expect(tree.root.findByProps({ still: true, size: 44 }).props.progress).toBeDefined();
    act(() => { tree.update(<DogView {...props} frozen resting bone />); });
    expect(dog().state).toBe('frozen');
    expect(tree.root.findAllByProps({ still: true, size: 44 })).toHaveLength(0);
    act(() => tree.unmount());
  });
});

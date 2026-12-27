import { act } from 'react';
import { create, type ReactTestRenderer } from 'react-test-renderer';
import { View } from 'react-native';
import { findMatches, getDragOffset, getDropTarget, swapCells } from '../../utils/match3Grid';
import { useCellInput } from './useCellInput';

describe('3 в ряд — выбор соседней клетки', () => {
  test.each([
    [36, 3, 1, 2], [-36, 0, 1, 0], [0, 36, 2, 1], [2, -36, 0, 1],
    [170, 160, 1, 2], [-92, 105, 2, 1],
  ])('смещение (%i, %i)', (dx, dy, r, c) => {
    expect(getDropTarget(1, 1, dx, dy, 100)).toEqual({ r, c });
  });

  it('удерживает фишку в сетке и отличает дрожание от хода', () => {
    expect(getDropTarget(3, 0, -100, 10, 66)).toBeNull();
    expect(getDropTarget(3, 0, 8, 55, 66)).toBeNull();
    expect(getDropTarget(0, 3, 144, 0, 92)).toBeNull();
    expect(getDropTarget(0, 0, 0, -100, 52)).toBeNull();
    expect(getDropTarget(1, 1, 8, -5, 44)).toBeNull();
    expect(getDragOffset(1, 1, 170, -53, 76)).toEqual({ x: 76, y: 0 });
    expect(getDragOffset(1, 1, 43, -61, 76)).toEqual({ x: 0, y: -61 });
  });

  it('короткий жест вниз собирает три солнца в правой колонке', () => {
    const grid = [[0, 1, 2, 3], [2, 0, 1, 2], [3, 1, 1, 3], [4, 3, 0, 3]];
    const target = getDropTarget(0, 3, 4, 40, 150);
    expect(findMatches(swapCells(grid, { r: 0, c: 3 }, target!))).toEqual(new Set(['1-3','2-3','3-3']));
    expect(findMatches(grid).size).toBe(0);
  });
});

describe('3 в ряд — сенсорное управление', () => {
  const actions = {
    canStart: () => true, tap: jest.fn(), lift: jest.fn(),
    move: jest.fn(), drop: jest.fn(), cancel: jest.fn(),
  };
  let renderer: ReactTestRenderer;
  function Field() {
    const bind = useCellInput(80, actions);
    return <View {...bind(2, 1)} />;
  }
  const touch = (pageX: number, pageY: number) => ({
    nativeEvent: { identifier: '7', pageX, pageY, touches: [{}] },
  });
  beforeEach(() => {
    jest.clearAllMocks();
    act(() => { renderer = create(<Field />); });
  });
  afterEach(() => { act(() => renderer.unmount()); });

  it('считает ход от нажатия даже без промежуточного события движения', () => {
    const props = renderer.root.findByType(View).props;
    props.onResponderGrant(touch(300, 125));
    props.onResponderRelease(touch(227, 129));
    expect(actions.lift).toHaveBeenCalledWith(2, 1);
    expect(actions.drop).toHaveBeenCalledWith(2, 1, -73, 4);
    expect(actions.tap).not.toHaveBeenCalled();
  });

  it('различает перетаскивание, прерванный жест и одиночное нажатие на бомбу', () => {
    const props = renderer.root.findByType(View).props;
    props.onResponderGrant(touch(40, 80));
    props.onResponderMove(touch(38, 110));
    expect(actions.move).toHaveBeenCalledWith(2, 1, -2, 30);
    props.onResponderTerminate();
    expect(actions.cancel).toHaveBeenCalledWith(2, 1);
    props.onResponderRelease(touch(40, 150));
    expect(actions.drop).not.toHaveBeenCalled();
    props.onResponderGrant(touch(40, 80));
    props.onResponderRelease(touch(43, 78));
    expect(actions.tap).toHaveBeenCalledTimes(1);
  });
});


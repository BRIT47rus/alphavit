import { afterEach, expect, test } from '@jest/globals';
import React from 'react';
import { Platform } from 'react-native';
import renderer, { act, type ReactTestRenderer } from 'react-test-renderer';
import { useReduceMotion } from '../motion';

const savedPlatform = Object.getOwnPropertyDescriptor(Platform, 'OS')!;
const savedQuery = Object.getOwnPropertyDescriptor(window, 'matchMedia');
afterEach(() => {
  Object.defineProperty(Platform, 'OS', savedPlatform);
  if (savedQuery) Object.defineProperty(window, 'matchMedia', savedQuery);
  else Reflect.deleteProperty(window, 'matchMedia');
});

test.each(['modern', 'legacy'])('Подписки на движение снимаются отдельно при выходе из раунда (%s)', api => {
  const listeners = new Set<() => void>();
  const add = (fn: () => void) => { listeners.add(fn); };
  const remove = (fn: () => void) => { listeners.delete(fn); };
  const media = {
    matches: true,
    ...(api === 'modern' ? {
      addEventListener: (_type: string, fn: () => void) => add(fn),
      removeEventListener: (_type: string, fn: () => void) => remove(fn),
    } : { addListener: add, removeListener: remove }),
  };
  Object.defineProperty(Platform, 'OS', { configurable: true, value: 'web' });
  Object.defineProperty(window, 'matchMedia', { configurable: true, value: () => media });
  let latest = false;
  function Sample() {
    latest = useReduceMotion();
    return null;
  }
  let tree: ReactTestRenderer;
  act(() => { tree = renderer.create(<><Sample /><Sample /></>); });
  expect(latest).toBe(true);
  expect(listeners.size).toBe(2);
  act(() => tree.update(<><Sample />{null}</>));
  expect(listeners.size).toBe(1);
  act(() => {
    media.matches = false;
    listeners.forEach(fn => fn());
  });
  expect(latest).toBe(false);
  act(() => tree.unmount());
  expect(listeners.size).toBe(0);
});

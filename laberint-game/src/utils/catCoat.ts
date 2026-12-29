import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CAT_COATS, type CatCoatId } from '../data/catSkins';
import { KITTENS } from '../data/kittenCollection';

// Форма ушей, хвоста и щёчек входит в шёрстку. Наряд хранится отдельно.
export const BREED_COATS = [
  { id: 'fold', label: 'Вислоухий' },
  { id: 'lynx', label: 'Мейн-кун' },
] as const;
export type KittenCoatId = CatCoatId | typeof KITTENS[number]['id'] | typeof BREED_COATS[number]['id'];
export const ALL_COATS = [...CAT_COATS, ...KITTENS, ...BREED_COATS];

// Один выбор для гардероба, домика, уровней и забегов. Параметры старых
// ссылок остаются прежними. Все примерочные котята разделяют одно чтение.
const KEY = '@laberint_coat';
const DEFAULT = CAT_COATS[0].id;
let current: KittenCoatId = DEFAULT;
let initialized = false;
let reading = false;
const listeners = new Set<() => void>();

function publish(coat: KittenCoatId) {
  initialized = true;
  if (current === coat) return;
  current = coat;
  listeners.forEach(listener => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!initialized && !reading) {
    reading = true;
    void AsyncStorage.getItem(KEY).then(id => {
      // Пока шло чтение, игрок мог уже сменить окрас или сбросить прогресс.
      if (!initialized) publish(ALL_COATS.find(item => item.id === id)?.id ?? DEFAULT);
    }).catch(() => {}).finally(() => { reading = false; });
  }
  return () => { listeners.delete(listener); };
}

const getCoat = () => current;
const getDefault = () => DEFAULT;
const noopSubscribe = () => () => {};

export function useCatCoat(enabled = true): KittenCoatId {
  return useSyncExternalStore(enabled ? subscribe : noopSubscribe, enabled ? getCoat : getDefault, getDefault);
}

export async function saveCatCoat(coat: KittenCoatId) {
  publish(coat);
  try { await AsyncStorage.setItem(KEY, coat); } catch {}
}

export async function resetCatCoat() {
  publish(DEFAULT);
  try { await AsyncStorage.removeItem(KEY); } catch {}
}

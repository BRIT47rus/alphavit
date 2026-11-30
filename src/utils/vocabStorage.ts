/**
 * Хранение «Словарных слов»: прогресс, пользовательские слова и «Моя подборка».
 *
 * Все ключи с префиксом `@alphabet_` - значит, попадают в облачный снимок
 * (`cloudSave.ts`) и стираются общим сбросом прогресса (`resetAllProgress`).
 * После каждой записи зовём `scheduleCloudSync()`, иначе облако на другом
 * устройстве вернёт старую версию.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { VocabWord } from '../data/vocabWords';
import { scheduleCloudSync } from './cloudSave';
import type { VocabMode, VocabProgress } from './vocabGame';
import type { VocabSrsState } from './vocabSrs';

export const VOCAB_PROGRESS_KEY = '@alphabet_vocab_progress';
export const VOCAB_CUSTOM_KEY = '@alphabet_vocab_custom';
export const VOCAB_SELECTION_KEY = '@alphabet_vocab_selection';
export const VOCAB_SRS_KEY = '@alphabet_vocab_srs';

function isMode(value: unknown): value is VocabMode {
  return (
    value === 'insert' ||
    value === 'corrector' ||
    value === 'assemble' ||
    value === 'dictation'
  );
}

function sanitizeProgress(raw: unknown): VocabProgress {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: VocabProgress = {};
  for (const [id, modes] of Object.entries(raw as Record<string, unknown>)) {
    if (!Array.isArray(modes)) continue;
    const clean = modes.filter(isMode);
    if (clean.length > 0) result[id] = [...new Set(clean)];
  }
  return result;
}

function sanitizeCustom(raw: unknown): VocabWord[] {
  if (!Array.isArray(raw)) return [];
  const result: VocabWord[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const candidate = item as Partial<VocabWord>;
    if (typeof candidate.id !== 'string' || typeof candidate.word !== 'string') continue;
    if (!Array.isArray(candidate.tricky)) continue;
    const word = candidate.word.toLowerCase();
    const tricky = candidate.tricky.filter(
      (i): i is number => typeof i === 'number' && i >= 0 && i < word.length,
    );
    if (tricky.length === 0) continue;
    result.push({
      id: candidate.id,
      word,
      grade: 0,
      tricky: [...new Set(tricky)],
      custom: true,
    });
  }
  return result;
}

function sanitizeSelection(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.filter((id): id is string => typeof id === 'string'))];
}

function sanitizeSrs(raw: unknown): VocabSrsState {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: VocabSrsState = {};
  for (const [id, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) continue;
    const candidate = value as { box?: unknown; due?: unknown };
    if (typeof candidate.box !== 'number' || typeof candidate.due !== 'number') continue;
    if (!Number.isFinite(candidate.box) || !Number.isFinite(candidate.due)) continue;
    result[id] = {
      box: Math.max(0, Math.floor(candidate.box)),
      due: Math.floor(candidate.due),
    };
  }
  return result;
}

export async function loadVocabProgress(): Promise<VocabProgress> {
  try {
    const raw = await AsyncStorage.getItem(VOCAB_PROGRESS_KEY);
    return raw ? sanitizeProgress(JSON.parse(raw)) : {};
  } catch {
    return {};
  }
}

export async function saveVocabProgress(progress: VocabProgress): Promise<void> {
  await AsyncStorage.setItem(VOCAB_PROGRESS_KEY, JSON.stringify(progress));
  scheduleCloudSync();
}

export async function loadCustomVocabWords(): Promise<VocabWord[]> {
  try {
    const raw = await AsyncStorage.getItem(VOCAB_CUSTOM_KEY);
    return raw ? sanitizeCustom(JSON.parse(raw)) : [];
  } catch {
    return [];
  }
}

export async function saveCustomVocabWords(words: VocabWord[]): Promise<void> {
  await AsyncStorage.setItem(VOCAB_CUSTOM_KEY, JSON.stringify(words));
  scheduleCloudSync();
}

export async function loadVocabSelection(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(VOCAB_SELECTION_KEY);
    return raw ? sanitizeSelection(JSON.parse(raw)) : [];
  } catch {
    return [];
  }
}

export async function saveVocabSelection(ids: string[]): Promise<void> {
  await AsyncStorage.setItem(VOCAB_SELECTION_KEY, JSON.stringify([...new Set(ids)]));
  scheduleCloudSync();
}

export async function loadVocabSrs(): Promise<VocabSrsState> {
  try {
    const raw = await AsyncStorage.getItem(VOCAB_SRS_KEY);
    return raw ? sanitizeSrs(JSON.parse(raw)) : {};
  } catch {
    return {};
  }
}

export async function saveVocabSrs(state: VocabSrsState): Promise<void> {
  await AsyncStorage.setItem(VOCAB_SRS_KEY, JSON.stringify(state));
  scheduleCloudSync();
}

export async function resetVocabProgress(): Promise<void> {
  await AsyncStorage.multiRemove([
    VOCAB_PROGRESS_KEY,
    VOCAB_CUSTOM_KEY,
    VOCAB_SELECTION_KEY,
    VOCAB_SRS_KEY,
  ]);
  scheduleCloudSync();
}

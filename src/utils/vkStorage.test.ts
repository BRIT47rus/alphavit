/// <reference types="jest" />
import { splitByUtf8Bytes, VK_PART_SAFE_BYTES } from './vkStorage';

// vkStorage ждёт VKWebAppInit из `vk.ts` → audioEngine (нативный модуль).
jest.mock('./vk', () => ({
  initVkBridge: jest.fn(async () => true),
}));

/** Размер строки в UTF-8 байтах - как его считает VK (лимит значения). */
function utf8Bytes(value: string): number {
  let size = 0;
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      size += 4;
      i += 1; // низкая половина пары не считается отдельно
    } else {
      size += code < 0x80 ? 1 : code < 0x800 ? 2 : 3;
    }
  }
  return size;
}

/**
 * Регресс 2026-12-05 (отказ модерации ВК, п. 2.3.8 - синхронизация прогресса):
 * VKWebAppStorageSet молча обрезает значение на 4096 БАЙТ - а снимок резался
 * на части по 4000 СИМВОЛОВ. Кириллица = 2 байта на символ, части по 4000
 * русских символов (8000 байт) теряли бы половину, и снимок не собирался.
 */
describe('splitByUtf8Bytes - части снимка по байтам VK Storage', () => {
  it('безопасный размер части - 2000 байт (запас под 4096 и баг 2236)', () => {
    expect(VK_PART_SAFE_BYTES).toBe(2000);
  });

  it('ASCII: 5000 символов = 3 части, каждая в лимите, склейка без потерь', () => {
    const value = 'x'.repeat(5000);
    const parts = splitByUtf8Bytes(value, VK_PART_SAFE_BYTES);
    expect(parts.map((p) => p.length)).toEqual([2000, 2000, 1000]);
    for (const part of parts) expect(utf8Bytes(part)).toBeLessThanOrEqual(VK_PART_SAFE_BYTES);
    expect(parts.join('')).toBe(value);
  });

  it('кириллица: 3000 букв (6000 байт) = 3 части по 1000 букв', () => {
    const value = 'АБВ'.repeat(1000);
    const parts = splitByUtf8Bytes(value, VK_PART_SAFE_BYTES);
    expect(parts).toHaveLength(3);
    for (const part of parts) {
      expect(part).toHaveLength(1000);
      expect(utf8Bytes(part)).toBe(2000);
    }
    expect(parts.join('')).toBe(value);
  });

  it('эмодзи: суррогатные пары не рвутся посередине', () => {
    const value = '🎉🎁'.repeat(750); // 1500 эмодзи = 6000 байт
    const parts = splitByUtf8Bytes(value, VK_PART_SAFE_BYTES);
    expect(parts).toHaveLength(3);
    for (const part of parts) {
      // пара целая: чётная длина и не начинается с низкой половины (осиротевшей)
      expect(part.length % 2).toBe(0);
      expect(part.charCodeAt(0)).toBeLessThan(0xdc00);
      expect(utf8Bytes(part)).toBeLessThanOrEqual(VK_PART_SAFE_BYTES);
    }
    expect(parts.join('')).toBe(value);
  });

  it('реалистичный снимок с кириллицей: каждая часть в байтовом лимите', () => {
    const snapshot = JSON.stringify({
      v: 1,
      savedAt: 1767300000000,
      data: {
        '@alphabet_stars': '42',
        '@alphabet_best_scores': '{"А":120,"Б":95,"Ё":77,"A":60}',
        '@alphabet_trainer': '{"ru":{"mastered":["А","Б","В"],"currentLetter":"Г"}}',
        '@alphabet_snake_album': '["кот","дом","ёж","мама"]',
      },
    });
    const parts = splitByUtf8Bytes(snapshot, VK_PART_SAFE_BYTES);
    expect(parts.length).toBeGreaterThan(0);
    for (const part of parts) expect(utf8Bytes(part)).toBeLessThanOrEqual(VK_PART_SAFE_BYTES);
    expect(parts.join('')).toBe(snapshot);
    // запас под исторический лимит 2236 байта (vk-bridge#226)
    for (const part of parts) expect(utf8Bytes(part)).toBeLessThanOrEqual(2236);
  });

  it('короткая строка - одна часть; пустая - ноль записей', () => {
    expect(splitByUtf8Bytes('{"n":1}', VK_PART_SAFE_BYTES)).toEqual(['{"n":1}']);
    expect(splitByUtf8Bytes('', VK_PART_SAFE_BYTES)).toEqual([]);
  });

  it('maxBytes < 4 не режет (некуда - эмодзи 4 байта)', () => {
    expect(splitByUtf8Bytes('abc🎉', 2)).toEqual(['abc🎉']);
  });
});

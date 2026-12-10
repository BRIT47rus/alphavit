/**
 * Skia на NATIVE — загрузка НЕ нужна: нативный модуль в сборке.
 *
 * Файл-близнец: `skiaLoad.web.ts` (CanvasKit WASM для web). Metro на
 * android/ios берёт ЭТОТ файл, на web — `skiaLoad.web.ts`.
 *
 * ВАЖНО: web-морду пакета (`@shopify/react-native-skia/lib/module/web`,
 * canvaskit-wasm с `require("fs")`) сюда НЕ импортировать — безусловный
 * импорт тянул её в android-бандл и ронял фазу Bundle JavaScript (EAS
 * build e895ab94, 2026-12-10). Публичный API тот же, что у web-файла.
 *
 * Нативный модуль Skia есть в сборке? Старая установленная сборка (до
 * добавления Skia) без него: импорт или обращение к Skia падают - поэтому
 * проверяем, а не считаем натив готовым по умолчанию. Ошибки не роняют
 * игру: при false вызывающий компонент показывает fallback без Skia.
 */
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

function hasNativeSkia(): boolean {
  try {
    const mod = require('@shopify/react-native-skia') as { Skia?: { Path?: unknown } };
    return typeof mod.Skia?.Path === 'function';
  } catch {
    return false;
  }
}

/**
 * Skia на NATIVE — ВЫКЛЮЧЕНА до отдельной native-QA волны.
 *
 * Все сцены (SkiaConfetti/StarBurst/MagicTrail/AnimatedLetter/
 * CharacterEffects...) писались и проверялись ТОЛЬКО под web-CanvasKit.
 * В нативных сборках (EAS, 2026-12-10) нативный модуль Skia впервые
 * оказался в сборке (зависимость в package.json → автолинкинг) —
 * hasNativeSkia() стал возвращать true, гейты SkiaGate открылись, и
 * web-сцены начали падать на UI-ране: [Worklets] Tried to synchronously
 * call a Remote Function (детерминированный краш /skia-demo; в играх -
 * конфетти/салют на победе). NATIVE_SKIA_ENABLED=false держит ВСЕ гейты
 * закрытыми: SkiaConfettiOnDemand уходит в RN-салют, StarBurst/MagicTrail
 * и прямые SkiaGate - в fallback/null. Включать только после native-QA
 * каждой сцены (dev-сборка + Metro).
 */
const NATIVE_SKIA_ENABLED = false;

const nativeSkiaReady: boolean = NATIVE_SKIA_ENABLED && hasNativeSkia();

/** Идемпотентная «загрузка»: на native Skia уже в сборке, грузить нечего. */
export function loadSkiaWebSafe(): Promise<boolean> {
  return Promise.resolve(nativeSkiaReady);
}

/**
 * Готовность Skia: native-модуль есть/нет — узнаём сразу, без ожидания.
 * false → вызывающий компонент показывает fallback без Skia.
 */
export function useSkiaLoaded(): boolean | null {
  const [state, setState] = useState<boolean | null>(nativeSkiaReady);
  useEffect(() => {
    let active = true;
    void loadSkiaWebSafe().then((ok) => {
      if (active) setState(ok);
    });
    return () => {
      active = false;
    };
  }, []);
  return state;
}

/** Прогрев (при старте приложения, _layout): на native — мгновенный no-op. */
export function preloadSkia(): void {
  void loadSkiaWebSafe();
}

/**
 * Ожидание Skia на старте (экран загрузки): на native resolves мгновенно
 * (модуль уже в сборке), лимит не нужен, сигнатура — как у web-файла.
 */
export function waitSkiaBoot(limitMs: number): Promise<boolean> {
  return Promise.race([
    loadSkiaWebSafe(),
    new Promise<boolean>((resolve) => setTimeout(() => resolve(false), limitMs)),
  ]);
}

// Меняем разрешение только у 3D-буфера. Кнопки, размер сцены в CSS
// и координаты касаний остаются прежними.
export function createRenderDensity() {
  let cap = 1.5;
  let elapsed = 0, frames = 0, slow = 0, fast = 0, stable = 0;

  function reset() {
    elapsed = frames = slow = fast = stable = 0;
  }

  function sample(ms) {
    // Одиночная долгая пауза (например, смена вкладки) не показатель.
    if (ms <= 0 || ms > 1000) {
      reset();
      return cap;
    }
    if (ms > 250) return cap;
    elapsed += ms;
    frames++;
    if (ms > 38) slow++;
    if (ms < 23) fast++;
    if (elapsed < 2200) return cap;

    // Снижаем по одной ступени при устойчивых просадках ниже 30 кадров/с.
    // Возвращаем детализацию только после четырёх стабильных отрезков.
    stable = fast >= frames * 0.9 ? stable + 1 : 0;
    if (slow >= frames / 3) cap = Math.max(1, cap - 0.25);
    if (stable >= 4) {
      cap = Math.min(1.5, cap + 0.25);
      stable = 0;
    }
    elapsed = frames = slow = fast = 0;
    return cap;
  }

  return { sample, reset, get cap() { return cap; } };
}

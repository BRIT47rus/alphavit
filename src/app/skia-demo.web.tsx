import SkiaGate from '../components/skia/SkiaGate';

/**
 * ВРЕМЕННЫЙ демо-маршрут для сквозной проверки волн Skia (не в меню,
 * не коммитится, удаляется в конце волны 6). Сам маршрут НЕ импортирует Skia
 * статически — сцена живёт в components/skia/demo/SkiaDemoStage и требуется
 * через гейт только после загрузки canvaskit.wasm.
 */
export default function SkiaDemoScreen() {
  return (
    <SkiaGate
      active
      load={() => require('../components/skia/demo/SkiaDemoStage')}
      // Дефолтный fallback = SkiaLoader (карточка с буквой и точками) -
      // видно и загрузку, и стиль будущего лоадера игр.
    />
  );
}

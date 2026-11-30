import React from 'react';
import { StyleSheet } from 'react-native';
import { BlurMask, Canvas, Group, Path } from '@shopify/react-native-skia';
import { APP_THEME } from '../../utils/theme';

export type ColoringStrokeNode = {
  key: string;
  d: string;
  color: string;
  width: number;
};

/**
 * Skia-слой штрихов «Раскраски» (волна 4). Монтируется только когда
 * CanvasKit готов (useSkiaLoaded в coloring-canvas) - модуль со статическим
 * импортом Skia вычисляется в момент require(), поэтому require()-ится по
 * готовности (паттерн vocab). Геометрия d - те же пути, что рисует
 * SVG-фолбэк и пишет сохранение PNG (сохранение не тронуто).
 *
 * Отличия от SVG: штрихи рисует Skia (меньше DOM-работы на каждое движение
 * пальца) с мягким свечением под основной линией.
 */
export default function ColoringStrokesSkia({ nodes }: { nodes: ColoringStrokeNode[] }) {
  return (
    <Canvas style={StyleSheet.absoluteFill}>
      {nodes.map((node) => (
        <Group key={node.key}>
          {/* Свечение под штрихом */}
          <Path
            path={node.d}
            style="stroke"
            strokeWidth={node.width}
            strokeCap="round"
            strokeJoin="round"
            color={node.color}
            opacity={0.55}
          >
            <BlurMask blur={node.width * 0.35} style="normal" />
          </Path>
          {/* Основная линия */}
          <Path
            path={node.d}
            style="stroke"
            strokeWidth={node.width}
            strokeCap="round"
            strokeJoin="round"
            color={node.color}
          />
        </Group>
      ))}
    </Canvas>
  );
}

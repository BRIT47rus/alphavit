/**
 * Вертикальные баннеры РСЯ по бокам экрана (слева и справа от контента) -
 * порт `ads/SideAdBanners.tsx` корневой Буквоши (упрощённый: без подписки
 * и VK/Яндекс-сборок).
 *
 * Правила размещения:
 *  - баннеры НЕ накладываются на контент: экран передаёт фактическую
 *    ширину контента (contentWidth), баннеры показываются только если от
 *    края окна до контента остаётся ширина баннера + зазор;
 *  - контент экрана НЕ сдвигается (баннеры absolute поверх пустых полей);
 *  - не залезают на шапку: показываются только если окно выше баннера +
 *    2 × отступ от краёв; по умолчанию центрируются по высоте.
 *
 * Среда: только web - на localhost серая заглушка (RsyPlaceholder), на
 * game.bukwosha.ru - живой блок РСЯ.
 */
import React from 'react';
import { Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import RsyPlaceholder from './RsyPlaceholder';
import { sideBannersFit } from '../../utils/rsyLayout';

type Props = {
  side: 'left' | 'right';
  /** Фактическая ширина центрального контента экрана, px. */
  contentWidth: number;
  /** Id блока РСЯ. */
  blockId: string;
  width?: number;
  height?: number;
  minGap?: number;
  place?: 'center' | 'bottom';
  minEdge?: number;
};

export default function SideAdBanners({
  side,
  contentWidth,
  blockId,
  width = 240,
  height = 600,
  minGap = 40,
  place = 'center',
  minEdge = 80,
}: Props) {
  const { width: winW, height: winH } = useWindowDimensions();

  if (Platform.OS !== 'web') return null;
  if (!sideBannersFit(winW, winH, contentWidth, width, height, minGap, minEdge)) return null;

  const slot = <RsyPlaceholder width={width} height={height} blockId={blockId} />;

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.column,
        place === 'bottom' && styles.columnBottom,
        {
          width,
          [side]: 0,
        },
      ]}
    >
      {slot}
    </View>
  );
}

const styles = StyleSheet.create({
  column: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    pointerEvents: 'box-none',
  },
  columnBottom: {
    justifyContent: 'flex-end',
    paddingBottom: 16,
  },
});

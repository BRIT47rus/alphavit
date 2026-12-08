/**
 * Вертикальные баннеры РСЯ по бокам экрана (слева и справа от контента) -
 * волна «Раскраски» (решение владельца 2026-11-27, блок R-A-20511707-4).
 *
 * Правила размещения (просьба владельца):
 *  - баннеры НЕ накладываются на контент: экран передаёт свою фактическую
 *    ширину контента (contentWidth), компонент показывает их только если от
 *    края окна до контента остаётся ширина баннера + зазор MIN_GAP_PX;
 *  - контент экрана при этом НЕ сдвигается (баннеры absolute поверх пустых
 *    полей окна) - раскладка всех разрешений не меняется;
 *  - не залезают на шапку: вертикальный блок показывается только если окно
 *    выше блока + 2×MIN_EDGE_PX; по умолчанию центрируется по высоте,
 *    place="bottom" прижимает его к нижнему краю (тренажёр, 2026-12-02).
 *
 * Среда: только web на собственном домене (isRsyEnabled) - на localhost
 * серая заглушка (RsyPlaceholder) на том же месте, в Яндекс Играх, native и
 * VK-сборке баннеров нет вовсе. При подписке «Буквоша+» - скрыты (как AdBanner).
 */
import React from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import RsyPlaceholder from './RsyPlaceholder';
import { useSubscriptionActive } from '../../utils/subscription';
import { isRsySurfaceEnabled, sideBannersFit } from '../../utils/rsyLayout';

type Props = {
  /** Какой край окна занимает баннер. */
  side: 'left' | 'right';
  /** Фактическая ширина центрального контента экрана, px (баннер - в поле окна). */
  contentWidth: number;
  /** Id блока РСЯ. */
  blockId: string;
  /** Ширина баннера, px (РСЯ-стандарт вертикального блока). */
  width?: number;
  /** Высота баннера, px. */
  height?: number;
  /** Минимальный зазор между контентом и баннером, px. */
  minGap?: number;
  /** Вертикальная посадка: 'center' - по центру высоты (раскраски), 'bottom' - у нижнего края (тренажёр). */
  place?: 'center' | 'bottom';
  /** Минимальный отступ баннера от верхнего и нижнего края окна, px (горизонтальный телефон - меньше). */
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
  const subscriptionActive = useSubscriptionActive();
  const { width: winW, height: winH } = useWindowDimensions();

  // С подпиской / вне веба / в Яндекс Играх / в VK-сборке (реклама - VK Ads) - никогда.
  if (subscriptionActive || !isRsySurfaceEnabled()) return null;

  // Место по ширине и высоте (тот же расчёт, что у экранов через sideBannersFit).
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
  // Колонна на всю высоту окна: баннер вертикально центрирован - не касается
  // шапки сверху и палитры/нижнего ряда снизу (fitsHeight страхует размер).
  column: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    // Баннер кликабелен, колонна за его пределами - прозрачна для касаний
    pointerEvents: 'box-none',
  },
  columnBottom: {
    justifyContent: 'flex-end',
    paddingBottom: 16,
  },
});

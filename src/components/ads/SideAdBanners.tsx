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
 * Среда: только web на собственном домене (isRsyEnabled) - в Яндекс Играх,
 * на localhost и native вместо блока серая заглушка (RsyPlaceholder) на том
 * же месте. При подписке «Буквоша+» - скрыты (как AdBanner).
 */
import React from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import RsyPlaceholder from './RsyPlaceholder';
import { useSubscriptionActive } from '../../utils/subscription';
import { IS_VK_BUILD } from '../../config/platform';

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
};

/** Отступ баннера от шапки сверху и от нижнего края (не прижиматься к краям). */
const MIN_EDGE_PX = 80;

export default function SideAdBanners({
  side,
  contentWidth,
  blockId,
  width = 240,
  height = 600,
  minGap = 40,
  place = 'center',
}: Props) {
  const subscriptionActive = useSubscriptionActive();
  const { width: winW, height: winH } = useWindowDimensions();

  // Вне веба / с подпиской / в VK-сборке (реклама - VK Ads) - никогда.
  if (subscriptionActive || IS_VK_BUILD) return null;

  // Место по ширине: (окно - контент) / 2 >= ширина баннера + зазор.
  const sideGap = (winW - contentWidth) / 2 - width;
  const fits = sideGap >= minGap;
  // Место по высоте: блок центрирован и не заходит в шапку/нижний ряд.
  const fitsHeight = winH >= height + MIN_EDGE_PX * 2;
  if (!fits || !fitsHeight) return null;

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

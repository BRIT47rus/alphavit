/**
 * Заглушка под РСЯ-баннер (волна missing-letter-rsy, 2026-11-17).
 *
 * Реальный SDK рекламы не подключён - волна только резервирует место и
 * показывает серый прямоугольник с подписью «РСЯ W×H». Когда придёт задача
 * на подключение РСЯ, этот компонент меняется на <AdBanner /> или на вызов
 * платформы одной строкой, а контент не сдвинется: полоса уже занимает
 * своё место в раскладке (sibling снизу, не overlay).
 *
 * Размеры (по вьюпорту, решает экран):
 * - 320×50 - портрет телефона (стандартный мобильный РСЯ);
 * - 728×90 - планшет шириной ≥ 728;
 * - 468×60 - планшет уже 728.
 *
 * Заглушка декоративна: не интерактивна (pointerEvents="none") и скрыта от
 * скринридеров (accessible={false}). Цвета - только токены APP_THEME,
 * радиус - SIZES (hex в экранах/компонентах запрещён).
 */
import { useEffect, useId } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { isRsyEnabled, renderRsyBlock } from '../../utils/rsyBanner';
import { isRsySurfaceEnabled } from '../../utils/rsyLayout';

type Props = {
  /** Ширина блока РСЯ, px (по умолчанию 320 - мобильный стандарт). */
  width?: number;
  /** Высота блока РСЯ, px (по умолчанию 50 - мобильный стандарт). */
  height?: number;
  /** Id блока РСЯ (по умолчанию RSY_BLOCK_ID - горизонтальный стики). */
  blockId?: string;
};

/**
 * На game.bukwosha.ru (веб) вместо заглушки - живой блок РСЯ в том же месте и
 * с тем же резервом высоты. На localhost web остаётся серая заглушка для
 * проверки раскладки. На native, в Яндекс Играх и в VK-сборке рекламы нет -
 * компонент возвращает null (пустую полосу экраны не резервируют).
 */
export default function RsyPlaceholder({ width = 320, height = 50, blockId }: Props) {
  const live = isRsyEnabled();
  const slotId = `rsy${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  useEffect(() => {
    if (live) renderRsyBlock(slotId, blockId);
  }, [live, slotId, blockId]);

  // native / Яндекс Игры / VK-сборка: рекламного места нет вовсе - серую
  // заглушку не показываем (на localhost web она остаётся для проверки вёрстки).
  if (!isRsySurfaceEnabled()) return null;

  if (live) {
    return <View nativeID={slotId} style={[styles.slot, { width, height }]} />;
  }

  return (
    <View pointerEvents="none" accessible={false} style={[styles.box, { width, height }]}>
      <Text style={styles.label} numberOfLines={1}>
        РСЯ {width}×{height}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  slot: {
    alignSelf: 'center',
    overflow: 'hidden',
  },
  box: {
    backgroundColor: APP_THEME.surfaceMuted,
    borderWidth: 1,
    borderColor: APP_THEME.borderWarm,
    borderRadius: SIZES.radiusSm,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    overflow: 'hidden',
  },
  label: {
    color: APP_THEME.textMuted,
    fontSize: 12,
    paddingHorizontal: 6,
  },
});

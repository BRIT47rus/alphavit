import { useEffect, useId } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { isRsyEnabled, renderRsyBlock } from '../../utils/rsyBanner';

type Props = {
  /** Ширина блока РСЯ, px (по умолчанию 320 - мобильный стандарт). */
  width?: number;
  /** Высота блока РСЯ, px (по умолчанию 50 - мобильный стандарт). */
  height?: number;
  /** Id блока РСЯ (по умолчанию RSY_BLOCK_ID - горизонтальный баннер). */
  blockId?: string;
};

export default function RsyPlaceholder({ width = 320, height = 50, blockId }: Props) {
  const live = isRsyEnabled();
  const slotId = `rsy${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  useEffect(() => {
    if (live) return renderRsyBlock(slotId, blockId);
  }, [live, slotId, blockId]);

  if (live) {
    return <View nativeID={slotId} style={[styles.slot, { width, height }]} />;
  }

  return (
    <View pointerEvents="none" accessible={false} style={[styles.box, { width, height }]}>
      <Text style={styles.label} numberOfLines={1}>
        Реклама · РСЯ {width}×{height}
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

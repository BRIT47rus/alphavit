import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { useResponsive } from '../../utils/responsive';
import { isRsyEnabled, previewBanners } from '../../utils/rsyBanner';
import { RSY_PHONE_ID, RSY_SIDE_ID } from '../../utils/rsyConfig';
import { BANNER_SAFE_GAP, bannerPosition } from '../../utils/rsyLayout';
import RsyPlaceholder from './RsyPlaceholder';
import SideAdBanners from './SideAdBanners';

export function menuBannerHeight(r: ReturnType<typeof useResponsive>, width: number) {
  if (!(isRsyEnabled() || previewBanners)) return 0;
  const place = bannerPosition(r, width);
  if (!place || place === 'right') return 0;
  return (place === 'phone' ? 50 : 90) + BANNER_SAFE_GAP;
}

export default function MenuBanner({ contentWidth }: { contentWidth: number }) {
  const r = useResponsive();
  const [active, setActive] = useState(false);
  useFocusEffect(useCallback(() => {
    setActive(true);
    return () => setActive(false);
  }, []));
  if (!active || !(isRsyEnabled() || previewBanners)) return null;
  const place = bannerPosition(r, contentWidth);
  if (!place) return null;
  if (place === 'right') {
    return <SideAdBanners side="right" contentWidth={contentWidth} blockId={RSY_SIDE_ID} />;
  }
  const phone = place === 'phone';
  return (
    <View style={{ paddingTop: BANNER_SAFE_GAP, flexShrink: 0 }}>
      <RsyPlaceholder key={place} width={phone ? 320 : Math.min(970, Math.floor(r.width))}
        height={phone ? 50 : 90} blockId={phone ? RSY_PHONE_ID : undefined} />
    </View>
  );
}

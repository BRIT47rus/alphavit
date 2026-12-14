/**
 * Горизонтальный баннер РСЯ 728×90 для меню.
 * В комнате друзей то же самое стоит снизу (см. RoomPage).
 */

import AdSlot from './AdSlot';
import { RTB_BLOCK_BOTTOM } from '../../utils/ads';

export default function AdBanner() {
  return <AdSlot blockId={RTB_BLOCK_BOTTOM} variant="horizontal" className="mx-auto mt-6 max-w-[760px] px-4" />;
}

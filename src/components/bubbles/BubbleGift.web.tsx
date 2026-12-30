import React from 'react';
import { Image } from 'expo-image';
import type { WordEntry } from '../../data/bubbles';
import { getBuildWordImage } from '../../data/buildWordImages';
import { SIZES } from '../../utils/sharedStyles';
import { APP_THEME as T } from '../../utils/theme';
import { useThemeMode } from '../../utils/themeMode';
import { Spark } from '../missingLetter/StarArt.web';

const c = T.lostStar;

type Props = { entry: WordEntry; letter: string; width: number; height: number; still: boolean };

export default function BubbleGift({ entry, letter, width, height, still }: Props) {
  const night = useThemeMode() === 'night';
  const picture = getBuildWordImage(entry.word);
  const size = Math.floor(Math.min(224, height * .51, width * .48));
  const font = Math.floor(Math.min(52, height * .16, (width - 74) / Math.max(entry.word.length, 5)));
  return <div role="status" aria-label={entry.word} style={{ position: 'absolute', inset: 0, zIndex: 4,
    display: 'grid', placeItems: 'center', pointerEvents: 'none' }}>
    <div style={{ display: 'grid', justifyItems: 'center', position: 'relative',
      animation: still ? undefined : 'bk-orb-gift .42s ease-out both' }}>
      <div style={{ width: size, height: size, display: 'grid', placeItems: 'center', borderRadius: SIZES.radiusRound,
        background: 'radial-gradient(' + T.white + ' 43%,' + c.starSlot + ')', boxShadow: SIZES.shadowSoap(c.honey, night) }}>
        {picture != null ? <Image source={picture} contentFit="contain" transition={0}
          style={{ width: size * .82, height: size * .82 }}/> : <span style={{ fontSize: size * .61 }}>{entry.emoji}</span>}
      </div>
      {[[-.68,.43], [.62,.15], [.73,.59], [-.52,.08]].map(([x, y], i) =>
        <span key={i} style={{ position: 'absolute', left: 'calc(50% + ' + (size * (x - .09)) + 'px)', top: size * y,
          animation: still ? undefined : 'bk-orb-spark .61s ' + (.12 * i) + 's ease-in-out alternate infinite' }}>
          <Spark size={size * (i % 2 ? .17 : .23)} color={i % 2 ? T.white : c.honey}/>
        </span>)}
      <div aria-hidden="true" style={{ display: 'flex', padding: '6px 16px', marginTop: -size * .045,
        background: T.surface, borderRadius: SIZES.radiusXl, boxShadow: SIZES.shadowSoapControl,
        color: night ? T.nightText : T.sky.ink, font: '900 ' + font + 'px/1.18 Nunito, sans-serif' }}>
        {[...entry.word.toUpperCase()].map((ch, i) => ch === letter
          ? <span key={i} style={{ background: c.honey, color: c.goldInk, paddingInline: 4, borderRadius: SIZES.radiusSm }}>{ch}</span>
          : ch)}
      </div>
    </div>
  </div>;
}

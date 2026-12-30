import React from 'react';
import { View } from 'react-native';
import { TARGET_HITS_PER_LETTER } from '../../data/bubbles';
import { SCREEN_STYLES, SIZES } from '../../utils/sharedStyles';
import { APP_THEME as T } from '../../utils/theme';
import { useThemeMode } from '../../utils/themeMode';
import BackButton from '../BackButton';
import MusicButton from '../MusicButton';
import { controlStyle, Speaker, Star } from '../missingLetter/StarArt.web';

type Props = {
  target: string;
  hits: number;
  toddler: boolean;
  still: boolean;
  hint: boolean;
  width: number;
  barHeight: number;
  twoRows: boolean;
  phone: boolean;
  onRepeat: () => void;
  onToddler: () => void;
  onPause: () => void;
};

const c = T.lostStar;
const motion = `
@keyframes bk-orb-blink {0%,91%,97%,100% {transform:scaleY(1)} 94% {transform:scaleY(.09)}}
@keyframes bk-orb-gift {0% {transform:scale(.68) rotate(-5deg);opacity:0} 58% {transform:scale(1.06) rotate(2deg)} 100% {transform:none;opacity:1}}
@keyframes bk-orb-star {0% {transform:scale(.36) rotate(-28deg)} 56% {transform:scale(1.26) rotate(9deg)} 100% {transform:none}}
@keyframes bk-orb-spark {from {transform:scale(.6) rotate(-10deg)} to {transform:scale(1.15) rotate(12deg)}}
.bk-orb-control:enabled:active {transform:translateY(2px)}
.bk-orb-control:focus-visible {outline:3px solid ${c.honey};outline-offset:3px}
`;

export default function BubbleHud({ target, hits, toddler, hint, width, barHeight, twoRows, phone,
  still, onRepeat, onToddler, onPause }: Props) {
  const night = useThemeMode() === 'night';
  const winning = hits === TARGET_HITS_PER_LETTER;
  const big = width >= 850 && !phone;
  const size = Math.max(44, Math.min(62, barHeight - 14));
  const starSize = big ? 39 : twoRows || width > 640 ? 31 : 26;
  const ink = night ? T.nightText : T.sky.ink;
  const mode = <button className="bk-orb-control" type="button" disabled={winning}
    aria-label="Режим малышей" aria-pressed={toddler} onClick={onToddler}
    style={{ ...controlStyle, height: size, paddingInline: big ? 14 : 9, gap: 5, color: toddler ? c.face : ink,
      background: toddler ? c.starSlot : T.surface, fontSize: big ? 18 : 14 }}>
    <span aria-hidden="true" style={{ fontSize: big ? 25 : 20 }}>👶</span>
    {(width > 590 || twoRows) && 'Малыши'}
    <span aria-hidden="true" style={{ display: 'flex', justifyContent: toddler ? 'flex-end' : 'flex-start',
      padding: 3, background: toddler ? c.toasted : c.skyEdge, borderRadius: SIZES.radiusRound, width: 29 }}>
      <span style={{ width: 14, height: 14, borderRadius: SIZES.radiusRound, background: T.white }}/>
    </span>
  </button>;
  const task = <div style={{ display: 'flex', gap: big ? 14 : 7, justifyContent: 'center', alignItems: 'center' }}>
    <button className="bk-orb-control" type="button" disabled={winning} onClick={onRepeat}
      aria-label={'Найди букву ' + target + '. Повторить и подсветить шарики'}
      style={{ ...controlStyle, height: twoRows ? 46 : size, gap: big ? 10 : 6, fontSize: big ? 23 : 17,
        background: hint ? c.starSlot : T.surface, color: hint ? c.face : ink, padding: big ? '4px 7px 4px 19px' : '3px 5px 3px 11px' }}>
      <Speaker size={big ? 26 : 20}/>{big ? 'Найди букву' : 'Найди'}
      <span style={{ display: 'grid', placeItems: 'center', width: big ? 54 : 39, height: big ? 48 : 36,
        borderRadius: SIZES.radiusMd, background: 'linear-gradient(' + c.sun + ',' + c.honey + ')',
        color: c.goldInk, lineHeight: 1, fontSize: big ? 37 : 28 }}>{target}</span>
    </button>
    <div role="status" aria-label={'Поймано ' + hits + ' из ' + TARGET_HITS_PER_LETTER}
      style={{ display: 'flex', gap: big ? 4 : 1, alignItems: 'center', justifyContent: 'center',
        height: twoRows ? 46 : size, paddingInline: big ? 14 : 8, borderRadius: SIZES.radiusRound,
        background: T.surface, boxShadow: SIZES.shadowSoapControl }}>
      {Array.from({ length: TARGET_HITS_PER_LETTER }, (_, i) => (
        <span key={i + '-' + (i < hits)} aria-hidden="true" style={{ display: 'grid', opacity: i < hits ? 1 : .58,
          animation: !still && i < hits ? 'bk-orb-star .46s ease-out both' : undefined }}>
          <Star size={starSize} asleep={i >= hits} still={still}/>
        </span>
      ))}
    </div>
  </div>;
  return <>
    <style>{motion}</style>
    <View style={[SCREEN_STYLES.topBar, { height: barHeight, justifyContent: 'space-between', paddingHorizontal: big ? 22 : 10 }]}>
      <div style={{ display: 'flex', alignItems: 'center', gap: big ? 16 : 8 }}>
        <BackButton size={size}/>
        {!twoRows && mode}
      </div>
      {twoRows ? mode : task}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6,
        minWidth: big ? size + 173 : undefined, justifyContent: 'end' }}>
        {!phone && width >= 730 && <MusicButton size={size}/>}
        <button type="button" className="bk-orb-control" aria-label="Пауза" disabled={winning} onClick={onPause}
          style={{ ...controlStyle, width: size, height: size, color: ink }}>
          <svg width={size * .52} height={size * .52} viewBox="0 0 28 28" fill="currentColor" aria-hidden="true">
            <rect x="5" y="3" width="7" height="22" rx="3.5"/><rect x="16" y="3" width="7" height="22" rx="3.5"/>
          </svg>
        </button>
      </div>
    </View>
    {twoRows && <div style={{ height: 48, display: 'grid', placeItems: 'center' }}>{task}</div>}
  </>;
}

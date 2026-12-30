import React from 'react';
import type { Bubble } from '../../utils/bubblePhysics';
import { readableTextOn } from '../../utils/contrast';
import { SIZES } from '../../utils/sharedStyles';
import { APP_THEME as T } from '../../utils/theme';
import { Spark, Star } from '../missingLetter/StarArt.web';

const c = T.lostStar;
const skins = [...c.keys, { top: c.sun, base: c.honey, ink: c.goldInk, edge: c.toasted }];
const special = { magic: 1, bonus: 4, lightning: 4, magnet: 3, enemy: 3 };

type Props = {
  bubble: Bubble;
  label: string;
  emoji: string | null;
  hint: boolean;
  sleepy: boolean;
  still: boolean;
  onActivate: (bubble: Bubble) => void;
};

export default function SoapOrb({ bubble, label, emoji, hint, sleepy, still, onActivate }: Props) {
  const { type, size, letter, index = 0, isInflating, isPopping } = bubble;
  const normal = type === 'normal';
  const skin = skins[normal ? index % skins.length : special[type]];
  const ink = readableTextOn(skin.top, T.white, skin.ink);
  const light = hint && !isInflating && !isPopping;
  const wide = 'ШЩЖЮЫМ'.includes(letter);
  // Указатель обрабатывает общий PanResponder. Нулевой detail приходит от клавиатуры и экранного диктора.
  return <button type="button" aria-label={label} disabled={isInflating || isPopping}
    onClick={event => { if (event.detail === 0) onActivate(bubble); }}
    style={{
      width: size, height: size, position: 'relative', display: 'grid', placeItems: 'center',
      border: 0, padding: 0, borderRadius: normal || type === 'bonus' ? SIZES.radiusRound : SIZES.radiusXl,
      cursor: 'pointer', color: ink, touchAction: 'none', userSelect: 'none',
      background: [
        'radial-gradient(circle at 46% 39%, ' + T.white + ' 0%, ' + skin.top + ' 48%, transparent 72%)',
        'conic-gradient(from 200deg,' + skin.base + ',' + T.soap.lilac + ',' + skin.base + ',' +
          T.soap.skySheen + ',' + skin.edge + ',' + T.soap.peach + ',' + skin.base + ')',
      ].join(','),
      boxShadow: SIZES.shadowSoap(skin.base, sleepy) + (light ? ',' + SIZES.shadowHint : ''),
    }}>
    <svg aria-hidden="true" viewBox="0 0 100 100" width="100%" height="100%" fill="none"
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      <g stroke={T.white} strokeLinecap="round">
        <path d={normal ? 'M12 40 Q17 20 35 14' : 'M10 30 Q10 10 31 10'} strokeWidth="6"/>
        <ellipse cx="45" cy="11" rx="3" ry="2" fill={T.white}/>
        <path d="M91 49 Q92 66 79 77" strokeWidth="3.5" opacity=".85"/>
        {normal && <path d="M21 78 Q46 100 73 83" strokeWidth="2.7" opacity=".7"/>}
      </g>
      {normal && <g fill={skin.ink}>
        <g style={{ transformOrigin: '50px 75px', animation: still || sleepy ? undefined :
          'bk-orb-blink ' + (4 + index % 5 * .55) + 's ' + (index * .38) + 's infinite' }}>
          {[37,63].map(x => sleepy ? <path key={x} d={'M' + (x-4) + ' 74q4 6 8 0'} stroke={skin.ink}
            strokeWidth="2.6" strokeLinecap="round" fill="none"/> : <g key={x}>
            <ellipse cx={x} cy="75" rx="3.6" ry="4.7"/><circle fill={T.white} cx={x-1} cy="73.5" r="1.4"/>
          </g>)}
        </g>
        <path d="M46 78 Q50 83 54 78" fill="none" stroke={skin.ink} strokeWidth="2.5" strokeLinecap="round"/>
        <g fill={T.soap.nose} opacity=".74">
          <ellipse cx="29" cy="80" rx="5" ry="2.5"/><ellipse cx="71" cy="80" rx="5" ry="2.5"/>
        </g>
      </g>}
    </svg>
    <span aria-hidden="true" style={{ position: 'relative', display: 'flex',
      transform: normal ? 'translateY(-10%)' : undefined, font: '900 ' + size * (normal && !wide ? .55 : .49) + 'px/1 Nunito, sans-serif' }}>
      {type === 'bonus' ? <Star size={size * .67} still={still}/> : emoji ?? letter}
    </span>
    <span aria-hidden="true" style={{ position: 'absolute', top: light ? '-10%' : '10%', right: '6%',
      display: 'flex', transform: light ? 'rotate(14deg)' : undefined }}>
      {light ? <Star size={size * .38} still={still}/> : <Spark size={size * .21} color={T.white}/>}
    </span>
  </button>;
}

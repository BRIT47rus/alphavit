import React from 'react';
import { APP_THEME as T } from '../../utils/theme';
import { SIZES as S } from '../../utils/sharedStyles';
import { starPath, Spark } from '../missingLetter/StarArt.web';

const c = T.lostStar;
export const pencils = [
  { label: 'Радужный', ink: c.keys[3].edge, light: c.keys[3].top },
  { label: 'Розовый', ink: c.keys[1].edge, light: c.keys[1].top },
  { label: 'Оранжевый', ink: c.toasted, light: c.sun },
  { label: 'Зелёный', ink: c.keys[2].edge, light: c.keys[2].top },
  { label: 'Голубой', ink: c.keys[0].edge, light: c.keys[0].top },
  { label: 'Фиолетовый', ink: c.keys[3].edge, light: c.keys[3].top },
];

export const rainbow = [c.keys[1].edge, c.blush, c.honey, c.keys[2].edge, c.keys[0].edge, c.keys[3].edge];

export function Pencil({ index, size, selected }: { index: number; size: number; selected?: boolean }) {
  const { ink, light } = pencils[index];
  return (
    <svg aria-hidden="true" width={size * .58} height={size} viewBox="0 0 42 78" overflow="visible">
      <path d="M3 32L18 3Q21 -2 24 3L39 32V70Q39 76 33 76H9Q3 76 3 70Z"
        fill={T.soap.muzzle} stroke={ink} strokeWidth="2.8" />
      <path d="M13 13L18 3Q21 -2 24 3L29 13Q21 17 13 13" fill={ink}/>
      <path d="M3 32Q8 24 13 32Q21 23 29 32Q34 24 39 32V70Q39 76 33 76H9Q3 76 3 70Z" fill={ink}/>
      {index === 0 ? rainbow.map((color, i) => <rect key={i} x={3 + i * 6} y="32" width="6.1" height="37" fill={color}/>) :
        <path d="M13 32Q21 23 29 32V71H13Z" fill={light} opacity=".53"/>}
      <path d="M9 34V66" stroke={T.white} strokeWidth="4" opacity=".58" strokeLinecap="round"/>
      <path d="M34 33V70H8" stroke={T.sky.keyShade} strokeWidth="5" fill="none" strokeLinecap="round"/>
      <path d="M4 67H38" stroke={T.white} strokeWidth="3" opacity=".8"/>
      {selected && <g className="dl-check">
        <circle cx="21" cy="49" r="13" fill={T.white} stroke={c.keys[0].ink} strokeWidth="1.7"/>
        <path d="M14 49L19 54L28 44" fill="none" stroke={c.keys[0].ink} strokeWidth="4.3" strokeLinecap="round" strokeLinejoin="round"/>
      </g>}
    </svg>
  );
}

export function Binding({ size }: { size: number }) {
  const ring = Math.round(size * .058);
  return (
    <div aria-hidden="true" className="dl-rings">
      {rainbow.map((color, i) => (
        <svg key={i} width={ring} height={ring * 1.6} viewBox="0 0 36 58">
          <ellipse cx="18" cy="45" rx="16" ry="11" fill={T.sky.tileShadow} />
          <ellipse cx="18" cy="44" rx="13" ry="8" fill={c.keys[0].ink}/>
          <rect x="7" y="1" width="22" height="46" rx="11" fill={color} stroke={T.white} strokeWidth="2.5"/>
          <path d="M13 34V13Q13 7 19 7" stroke={T.white} strokeWidth="4" strokeLinecap="round" opacity=".7" fill="none"/>
        </svg>
      ))}
    </div>
  );
}

export function UndoIcon() {
  return <svg width="29" height="29" viewBox="0 0 32 32" fill="none" aria-hidden="true"
    stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="4">
    <path d="M12 5 4 13l8 8M6 13h12q10 0 10 8 0 7-10 7"/>
  </svg>;
}

export function Meter({ percent, width, height }: { percent: number; width: number; height: number }) {
  return (
    <div className="dl-meter" role="progressbar" aria-label="Обведено" aria-valuenow={percent}
      aria-valuemin={0} aria-valuemax={100} style={{ width, height, fontSize: height * .48 }}>
      <div style={{ flex:1, position:'relative', height:height * .38, borderRadius:S.radiusRound,
        background:c.sky, boxShadow:S.shadowStarSlot }}>
        <div style={{ position:'absolute', inset:0, borderRadius:S.radiusRound,
          background:'linear-gradient(90deg,' + rainbow.join(',') + ')', clipPath:'inset(0 ' + (100 - percent) + '% 0 0)' }}/>
        <svg width={height * .78} height={height * .78} viewBox="-4 -4 108 108"
          style={{ position:'absolute', top:'50%', left:percent + '%', transform:'translate(-50%, -50%)' }}>
          <path d={starPath} fill={c.honey} stroke={c.toasted} strokeWidth="6"/>
          <path d="M36 35L47 18" stroke={T.white} strokeWidth="7" strokeLinecap="round"/>
        </svg>
      </div>
      <span>{percent}%</span>
    </div>
  );
}

export function StarSpray({ size, win = false }: { size: number; win?: boolean }) {
  const count = win ? 24 : 6;
  return <span aria-hidden="true" className="dl-spray">
    {Array.from({ length:count }, (_, i) => {
      const a = i * Math.PI * 2 / count;
      const d = size * (win ? .48 : .12) * (.8 + i % 4 * .12);
      const delta = { '--dx':Math.cos(a) * d + 'px', '--dy':Math.sin(a) * d + 'px' };
      return <span key={i} style={{ ...delta, animationDelay:(i % 5) * 28 + 'ms' }}>
        <Spark size={Math.min(39, Math.max(13, size * (win ? .083 : .048)))} color={rainbow[i % rainbow.length]}/>
      </span>;
    })}
  </span>;
}

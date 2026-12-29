import React from 'react';
import { APP_THEME as T } from '../../utils/theme';

const { fur, stripe, muzzle, nose, stripes } = T.soap;

/** Ноги двигаются попарно в противофазе. Траектория проходит по внешней дуге. */
export default function RainbowRun({ height, reduceMotion }: { height: number; reduceMotion: boolean }) {
  const arch = 'M15 106 Q150 -4 285 106';
  return (
    <svg aria-hidden="true" width={height * 2.5} height={height} viewBox="0 0 300 120" style={{ overflow: 'visible' }}>
      {stripes.map((color, i) => <path key={color} d={arch} transform={'translate(0 ' + i * 5 + ')'}
        fill="none" stroke={color} strokeWidth="6" strokeLinecap="round"/>)}
      {[20, 280].map(x => (
        <g key={x} fill={T.white} transform={'translate(' + x + ' 108)'}>
          <ellipse rx="25" ry="10"/><circle cy="-7" r="13"/>
        </g>
      ))}
      <g transform={reduceMotion ? 'translate(150 53)' : undefined}>
        {!reduceMotion && <animateMotion path="M20 97 Q150 -2 280 97" dur="1.85s" rotate="auto"
          fill="freeze" keyPoints="0;0.5;1" keyTimes="0;0.5;1" calcMode="linear"/>}
        <g stroke={stripe} strokeWidth="1.4" strokeLinejoin="round" fill={fur}>
          <path d="M-12 -14Q-31 -8 -29 -25" fill="none" stroke={fur} strokeWidth="7" strokeLinecap="round">
            {!reduceMotion && <animateTransform attributeName="transform" type="rotate" values="-15 -12 -14;17 -12 -14;-15 -12 -14" dur=".35s" repeatCount="5"/>}
          </path>
          {[-10, 8, -8, 10].map((x, i) => (
            <g key={x} transform={'translate(' + x + ' -10)'}>
              <path d="M-3 -2 L-3 7 Q-3 11 4 9 Q7 7 3 5 L3 -2" fill={i < 2 ? stripe : fur}>
                {!reduceMotion && <animateTransform attributeName="transform" type="rotate"
                  values={i === 0 || i === 3 ? '-42;42;-42' : '42;-42;42'} dur=".29s" repeatCount="6"/>}
              </path>
            </g>
          ))}
          <ellipse cx="-2" cy="-14" rx="16" ry="9"/>
          <path d="M-9 -21l1 5m5-6 1 4" strokeWidth="3" strokeLinecap="round"/>
          <g transform="translate(11 -25)">
            <path d="M-14 -1L-14 -16 -5 -11Q0 -13 5 -11L14 -16 14 -1C18 17 -18 17 -14 -1Z"/>
            <path d="M-5 -11l2 4M0 -12v5M5 -11 4 -8" strokeWidth="2"/>
            <ellipse cy="5" rx="9" ry="6" fill={muzzle} stroke="none"/>
            {[-6, 6].map(x => <g key={x} stroke="none">
              <ellipse cx={x} cy="-1" rx="2.8" ry="3.5" fill={T.textOnAccent}/>
              <circle cx={x - 1} cy="-2" r="1.2" fill={T.white}/>
            </g>)}
            <path d="M-3 4Q-2 7 0 4Q2 7 3 4" fill="none"/>
            <path d="M-2 2H2L0 4Z" fill={nose} stroke={nose}/>
          </g>
        </g>
      </g>
    </svg>
  );
}

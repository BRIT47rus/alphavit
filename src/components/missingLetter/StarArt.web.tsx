import React, { useId, useLayoutEffect, useRef } from 'react';
import { APP_THEME as T } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';

const c = T.lostStar;
export const controlStyle = {
  display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 6,
  border: 0, borderRadius: SIZES.radiusRound, minWidth: 44, minHeight: 44,
  background: T.surface, boxShadow: SIZES.shadowSoapControl, padding: 0,
  color: T.accentBlueDark, fontFamily: 'Nunito, sans-serif', fontWeight: 900,
  fontSize: 16, touchAction: 'manipulation', cursor: 'pointer',
} as const;

export const starPath = 'M43 10Q50 -2 57 10L68 30L90 34Q103 36 94 46L78 62L81 85Q82 98 70 92L50 82L30 92Q18 98 19 85L22 62L6 46Q-3 36 10 34L32 30Z';

export function Star({ size, asleep = false, still = false }: { size: number; asleep?: boolean; still?: boolean }) {
  const id = 'star' + useId().replace(/:/g, '');
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 100 104" style={{ overflow: 'visible', flexShrink: 0 }}>
      <defs>
        <linearGradient id={id} x2="0" y2="100%">
          <stop offset="0" stopColor={asleep ? c.sky : c.sun} />
          <stop offset="1" stopColor={asleep ? c.skyEdge : c.honey} />
        </linearGradient>
      </defs>
      <path d={starPath} transform="translate(0 5)" fill={asleep ? c.deepEdge : c.toasted} />
      <path d={starPath} fill={'url(#' + id + ')'} stroke={asleep ? c.skyEdge : c.toasted} strokeWidth="2.7"/>
      <path d="M13 41L32 37Q37 36 40 31L48 15" stroke={T.white} opacity=".82" strokeWidth="5" strokeLinecap="round" fill="none"/>
      <g fill={c.blush}><ellipse cx="28" cy="61" rx="6" ry="3.5"/><ellipse cx="72" cy="61" rx="6" ry="3.5"/></g>
      <g stroke={c.face} fill="none" strokeLinecap="round" strokeWidth="4">
        {asleep ? <path d="M29 52q5 7 11 0m20 0q5 7 11 0"/> : <>
          {[35,65].map(x => <g key={x} stroke="none" style={{ transformOrigin: '50% 50%' }}>
            <ellipse cx={x} cy="50" rx="5.1" ry="7" fill={c.face} />
            <circle cx={x - 1.4} cy="47" r="1.8" fill={T.white} />
            {!still && <animateTransform attributeName="transform" type="scale" values="1 1;1 1;1 .1;1 1;1 1"
              keyTimes="0;.72;.74;.76;1" dur="4.3s" repeatCount="indefinite"/>}
          </g>)}
        </>}
        <path d="M44 60q6 8 12 0"/>
      </g>
    </svg>
  );
}

export function Speaker({ size = 23 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true" fill="none">
      <path fill="currentColor" d="M2 10h5l6-5q2-1 2 1v16q0 2-2 1l-6-5H2Z"/>
      <path d="M18 10q4 4 0 8m4-12q8 8 0 16" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"/>
    </svg>
  );
}

export function Spark({ size, color }: { size: number; color: string }) {
  return <svg width={size} height={size} viewBox="0 0 32 32" fill={color} aria-hidden="true">
    <path d="M16 0 Q18 14 32 16 Q18 18 16 32 Q14 18 0 16 Q14 14 16 0"/>
  </svg>;
}

export type Point = { x: number; y: number; size: number };
export function centerOf(el: HTMLElement): Point {
  const b = el.getBoundingClientRect();
  return { x: b.left + b.width / 2, y: b.top + b.height / 2, size: b.width };
}

// У буквы и её хвоста одна траектория в координатах реальных кнопок.
export function Arrival({ origin, letter, size, font, still }: {
  origin: Point | null; letter: string; size: number; font: number; still: boolean;
}) {
  const face = useRef<HTMLSpanElement>(null);
  const trail = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const node = face.current;
    if (!node?.animate || !origin || still) return;
    const dest = centerOf(node);
    const x = origin.x - dest.x;
    const y = origin.y - dest.y;
    const scale = origin.size / dest.size;
    const arc = Math.min(42, Math.hypot(x, y) * .23);
    const path = (t: number) => 'translate(' + (1 - t) * x + 'px,' + ((1 - t) * y - 4 * arc * t * (1 - t)) + 'px)';
    const motion = node.animate([
      { transform: path(0) + ' scale(' + scale + ')' },
      { transform: path(.46) + ' scale(1.3) rotate(-8deg)', offset: .41 },
      { transform: 'scale(1.13) rotate(4deg)', offset: .76 },
      { transform: 'scale(.94)', offset: .89 }, { transform: 'none' },
    ], { duration: 540, easing: 'cubic-bezier(.39,.03,.24,1)' });
    const stars = Array.from(trail.current?.children ?? []).map((spark, i) => {
      const t = i / 9;
      const burst = i >= 9;
      const start = burst ? 'translate(0,0)' : path(t);
      const dx = burst ? Math.cos(i * Math.PI / 4) * dest.size * .85 : (i % 2 ? 18 : -18);
      const dy = burst ? Math.sin(i * Math.PI / 4) * dest.size * .85 : 12;
      return spark.animate([
        { transform: start + ' scale(.25)', opacity: 0 },
        { opacity: 1, offset: .25 },
        { transform: start + ' translate(' + dx + 'px,' + dy + 'px) rotate(80deg)', opacity: 0 },
      ], { duration: burst ? 530 : 370, delay: burst ? 320 : i * 36 });
    });
    return () => { motion.cancel(); stars.forEach(a => a.cancel()); };
  }, [origin, still]);
  return <>
    <span ref={face} style={{ display: 'grid', placeItems: 'center', width: size, height: size, fontSize: font, lineHeight: 1,
      borderRadius: SIZES.radiusMd, color: c.goldInk, background: 'linear-gradient(' + c.sun + ',' + c.honey + ')',
      boxShadow: SIZES.shadowPuzzleKey(c.toasted), position: 'relative', zIndex: 2 }}>{letter}</span>
    {origin && !still && <span ref={trail} aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 3 }}>
      {Array.from({ length: 17 }, (_, i) =>
        <span key={i} style={{ position: 'absolute', top: 'calc(50% - 9px)', left: 'calc(50% - 9px)', opacity: 0 }}>
          <Spark color={i % 3 === 0 ? T.white : i % 3 === 1 ? c.honey : T.soap.colors[1].hue} size={16 + i % 5 * 2}/>
        </span>)}
    </span>}
  </>;
}

import type { GameModeId } from '../../types';
import { THEME as t } from '../../utils/theme';
import happy from '../../art/happy.webp';

const illustrations = {
  crocodile: <>
    <path d="M12 37C1 14 21 9 28 17c7-13 22-4 19 10l21 3q11 1 7 15c-3 15-35 22-52 15Q6 54 12 37Z" fill={t.green}/>
    <path d="M21 45q13 13 52 0-5 15-36 17-11-1-16-17Z" fill={t.surfaceLight}/>
    <path d="m31 50 5 7 4-6m10 0 5 6 3-8" fill={t.surface} strokeWidth="2"/>
    <ellipse cx="22" cy="27" rx="8" ry="10" fill={t.surface}/>
    <ellipse cx="37" cy="23" rx="7" ry="9" fill={t.surface}/>
    <path d="M24 28v2m15-7v2m23 12 1-1m6 1 1-1" strokeWidth="4.5"/>
    <path d="m15 40 4-1" stroke={t.pink} strokeWidth="5"/>
  </>,
  'one-line': <>
    <path d="M7 68C66 79 23 25 12 51 3 72 52 63 48 52" stroke={t.blue} strokeWidth="5"/>
    <g transform="rotate(37 48 35)">
      <path d="M39 12h19v42l-10 15-9-15Z" fill={t.surfaceLight}/>
      <path d="M39 17h19v37l-6-4-4 4-4-4-5 4Z" fill={t.yellow}/>
      <path d="M39 17V9q0-5 5-5h9q5 0 5 5v8Z" fill={t.pink}/>
      <path d="M39 16h19v7H39Z" fill={t.backgroundTop}/>
      <path d="M46 29v15" stroke={t.surface}/>
      <path d="m45 64 6-1-3 5Z" fill={t.textPrimary}/>
    </g>
    <path d="M15 13v13m-7-7h14m38 37v11m-5-6h10" stroke={t.orange} />
  </>,
  invisible: <>
    <path d="M15 22h50l-5 11q12 4 12 28c0 12-64 12-64 0q1-24 12-28Z" fill={t.purple}/>
    <rect x="14" y="18" width="52" height="11" rx="5" fill={t.backgroundTop}/>
    <path d="M24 18 21 7q19-4 38 0l-3 11Z" fill={t.orange}/>
    <g fill={t.surface} stroke="none" transform="rotate(-12 40 50)">
      <ellipse cx="28" cy="47" rx="3" ry="4"/><ellipse cx="36" cy="40" rx="3" ry="5"/>
      <ellipse cx="45" cy="40" rx="3" ry="5"/><ellipse cx="53" cy="47" rx="3" ry="4"/>
      <path d="M29 56q11-20 23 0 1 7-6 5-6-2-10 0-7 2-7-5"/>
    </g>
    <path d="M10 6v11m-5-6h10m54 16v9m-4-5h8" stroke={t.gold}/>
  </>,
  complete: <>
    <path d="M7 11 67 5l6 61-59 8Z" fill={t.surface} stroke={t.textSecondary}/>
    <g transform="rotate(-8 40 40)">
      <path d="M40 23a17 17 0 0 0 0 34" fill={t.yellow} stroke={t.orange}/>
      <path d="M40 23a17 17 0 0 1 0 34M40 13v5m0 44v5M57 23l4-4m-4 38 4 4m2-21h5" stroke={t.pencil} strokeDasharray="4 5"/>
      <path d="M19 19l5 5m-6 16h-6m7 21 5-5" stroke={t.orange} strokeWidth="5"/>
      <path d="M33 35v2m14-2v2m-13 7q6 7 12 0"/>
    </g>
    <path d="m56 60 15-20 6 5-16 20-9 3Z" fill={t.pink} />
  </>,
  cards: <>
    <rect x="7" y="7" width="28" height="28" rx="6" fill={t.pink}/>
    <rect x="41" y="7" width="28" height="28" rx="6" fill={t.yellow}/>
    <rect x="7" y="41" width="28" height="28" rx="6" fill={t.green}/>
    <path d="M16 17q5-8 10-1 2 4-5 7m0 5v.1" stroke={t.surface} strokeWidth="4"/>
    <path d="m56 55 17 17" strokeWidth="11"/>
    <path d="m56 55 17 17" stroke={t.orange} strokeWidth="5"/>
    <circle cx="45" cy="44" r="20" fill={t.blue}/>
    <circle cx="45" cy="44" r="14" fill={t.backgroundMid} strokeWidth="2"/>
    <path d="M37 43q2-6 8-7" stroke={t.surface} strokeWidth="4"/>
  </>,
};

export default function GameArt({ mode }: { mode: GameModeId }) {
  return (
    <div className="game-art" aria-hidden="true">
      {mode === 'kitten' ? <img src={happy} alt="" draggable="false" /> :
        <svg viewBox="0 0 80 80" fill="none" stroke={t.textPrimary}
          strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">{illustrations[mode]}</svg>}
    </div>
  );
}

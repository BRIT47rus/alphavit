import { THEME as t } from '../../utils/theme';

const art = {
  brush: <>
    <path d="M17 25C24 14 35 3 39 5c5 3-8 19-16 25Z" fill={t.orange} />
    <path d="m18 22 7 6-5 5-7-6Z" fill={t.backgroundTop} />
    <path d="M20 31C20 39 10 42 4 38c6-2 2-9 10-12Z" fill={t.blue} />
    <path d="m26 17 7-7M12 34l2-3" stroke={t.surface} />
  </>,
  fill: <>
    <path d="m5 24 17-17 16 16-18 17a3 3 0 0 1-4 0L5 29q-2-2 0-5Z" fill={t.backgroundTop}/>
    <path d="M5 25q9-4 16 0t15 0L20 40q-2 2-4 0L5 29q-2-2 0-4Z" fill={t.cyan}/>
    <path d="m19 19-8-8q-5-7 1-8 4 0 9 5" fill="none"/>
    <path d="M37 29q-9 12 0 12t0-12Z" fill={t.cyan}/>
  </>,
  eraser: <>
    <path d="M6 24 23 6q3-3 6 0l11 11q3 3 0 6L23 40H15l-9-9q-3-3 0-7Z" fill={t.pink}/>
    <path d="M6 24 14 16l16 17-7 7h-8l-9-9q-3-3 0-7Z" fill={t.backgroundMid}/>
    <path d="m22 14 4-4M22 40h16" stroke={t.surface}/>
    <path d="M21 40h16"/>
  </>,
  stamp: <>
    <path d="M18 23c0-6-5-6-5-12a9 9 0 0 1 18 0c0 6-5 6-5 12" fill={t.pink}/>
    <rect x="5" y="23" width="34" height="11" rx="4" fill={t.orange}/>
    <path d="M8 34h28v5H8Z" fill={t.purple}/>
    <path d="M18 10q0-3 4-4" stroke={t.surface}/>
  </>,
  book: <>
    <rect x="7" y="4" width="32" height="36" rx="5" fill={t.purple}/>
    <path d="M37 33H12c-6 0-6 7 0 7h25Z" fill={t.surface}/>
    <path d="m24 9 3 6 6 1-4.5 4.5 1 6-5.5-3-5.5 3 1-6L15 16l6-1Z" fill={t.surfaceLight} strokeWidth="1.8"/>
    <path d="M4 12h6m-6 8h6m-6 8h6"/>
  </>,
  new: <>
    <path d="M9 4h18l10 10v26H9Z" fill={t.surface}/>
    <path d="M27 4v10h10" fill={t.backgroundTop}/>
    <path d="M16 26h14m-7-7v14" stroke={t.grass} strokeWidth="4"/>
  </>,
  save: <path d="M22 5v23m-9-9 9 9 9-9M6 28v6q0 4 4 4h24q4 0 4-4v-6" fill="none" strokeWidth="4"/>,
  undo: <path d="M16 8 5 19l11 11M6 19h19q14 0 14 16" strokeWidth="4.5" fill="none"/>,
  redo: <path d="m28 8 11 11-11 11m10-11H19Q5 19 5 35" strokeWidth="4.5" fill="none"/>,
  back: <path d="M38 22H6L20 8M6 22l14 14" strokeWidth="4.5" fill="none"/>,
  close: <path d="m10 10 24 24m0-24L10 34" strokeWidth="4.5"/>,
  trash: <>
    <path d="M10 12h24l-2 28H12Z" fill={t.surface}/>
    <path d="M6 12h32M16 12V6h12v6M18 20v12m8-12v12" fill="none" />
  </>,
  palette: <>
    <path d="M4 23C4 11 12 4 23 4c18 0 23 21 12 22-8 0-9 2-7 8 2 9-24 8-24-11Z" fill={t.surfaceLight}/>
    {[t.blue,t.pink,t.orange,t.green].map((c,i) =>
      <circle key={c} cx={[12,16,26,34][i]} cy={[24,14,12,18][i]} r="4" fill={c} stroke="none" />
    )}
    <circle cx="19" cy="31" r="3" fill={t.surface} strokeWidth="1.8"/>
  </>,
};

export default function ArtIcon({ name, size = 30 }: { name: keyof typeof art; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 44 44" fill="none"
      stroke={t.textPrimary} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
      {art[name]}
    </svg>
  );
}

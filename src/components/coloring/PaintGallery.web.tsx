import React, { useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';
import { COLORING_PAGES, type ColoringPage } from '../../data/coloringData';
import { coloringPreview } from '../../utils/coloringDrafts.web';
import { useReduceMotion } from '../../utils/motion';
import { RSY_SIDE_ID } from '../../utils/rsyConfig';
import { SCREEN_STYLES, SIZES as S } from '../../utils/sharedStyles';
import { playSfx } from '../../utils/sounds';
import { APP_THEME as T } from '../../utils/theme';
import SideAdBanners from '../ads/SideAdBanners';
import BackButton from '../BackButton';
import ColoredWord from '../ColoredWord';
import MusicButton from '../MusicButton';
import { Spark } from '../missingLetter/StarArt.web';
import { galleryStyles } from './galleryStyles.web';

type Props = {
  width: number;
  height: number;
  focused: boolean;
  onSelect: (page: ColoringPage) => void;
};

const c = T.lostStar;
const paints = [
  c.keys[0], c.keys[1], c.keys[2], c.keys[3],
  { top:c.sun, base:c.honey, edge:c.toasted, ink:c.goldInk },
  { top:T.vocab.grades[3].sky, ...T.vocab.grades[3] },
];
const pages = COLORING_PAGES.filter(page => page.isAvailable && page.image != null && page.title);

function Brush({ size }: { size: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 48 48" strokeLinejoin="round" strokeLinecap="round">
      <path d="M5 38q6 5 17 2t19-1" fill="none" stroke={c.keys[0].base} strokeWidth="6"/>
      <path d="M5 37c7-3 2-14 14-14l7 7C24 39 15 43 5 37Z" fill={c.keys[0].edge} stroke={c.keys[0].ink} strokeWidth="1.8"/>
      <path d="M11 37q4-1 5-6" fill="none" stroke={c.keys[0].top} strokeWidth="3"/>
      <path d="M20 21 37 4c6-5 12 1 7 7L27 28Z" fill={c.honey} stroke={c.goldInk} strokeWidth="2"/>
      <path d="M31 15l9-9" stroke={T.white} strokeWidth="3"/>
      <path d="M17 24l7-7 7 7-7 7Z" fill={c.keys[1].base} stroke={c.keys[1].ink} strokeWidth="2"/>
    </svg>
  );
}

function Dice() {
  return (
    <svg aria-hidden="true" width="32" height="32" viewBox="0 0 44 44">
      <g transform="rotate(13 22 22)">
        <rect x="5" y="6" width="34" height="34" rx="9" fill={c.keys[3].ink}/>
        <rect x="5" y="3" width="34" height="33" rx="9" fill={c.keys[3].edge}/>
        <path d="M9 14q0-7 8-7h14" fill="none" stroke={c.keys[3].top} strokeWidth="3" strokeLinecap="round"/>
        {[[14,12],[30,12],[22,20],[14,28],[30,28]].map(([x,y]) =>
          <circle key={x + '-' + y} cx={x} cy={y} r="3.3" fill={T.white}/>)}
      </g>
    </svg>
  );
}

function AlbumIcon({ size }: { size: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 44 44" strokeWidth="2.2" strokeLinejoin="round">
      <path d="M3 32V10q0-5 5-5h10l5 6h13q5 0 5 5v16q0 6-5 6H8q-5 0-5-6Z"
        fill={c.keys[0].base} stroke={c.keys[0].ink}/>
      <rect x="3" y="15" width="38" height="23" rx="5" fill={c.sky} stroke={c.keys[0].ink}/>
      <path d="M22 33c-19-11-3-17 0-11 3-6 19 0 0 11Z" fill={c.keys[1].edge} stroke={c.keys[1].ink}/>
    </svg>
  );
}

function Sheet({ page, width, preview, index, select }: {
  page: ColoringPage; width: number; preview?: string; index: number; select: (page: ColoringPage) => void;
}) {
  const paint = paints[index % paints.length];
  const small = width < 163;
  const rim = Math.round(width * .038);
  const image = width - 2 * rim;
  const caption = Math.round(image * .26);
  const tile = caption * .86;
  const font = Math.min(25, width * .122, (image - tile - 14) / (.74 * page.title.length));
  const tint = {
    '--pg-ink': paint.ink, '--pg-paint': paint.top, '--pg-rim': paint.base,
    '--pg-delay': Math.min(index, 9) * 28 + 'ms',
  };
  return (
    <button className="pg-sheet" aria-label={'Раскраска: буква ' + page.letter + ', ' + page.title +
      (preview ? '. Продолжить рисунок' : '')} onClick={() => select(page)}
      style={{ ...tint, padding:rim, borderRadius:small ? S.radiusLg : S.radiusXl,
        boxShadow:S.shadowPuzzleKey(paint.edge) }}>
      <span className="pg-paper" style={{ borderRadius:small ? S.radiusMd : S.radiusLg }}>
        <span className="pg-picture" style={{ height:image }}>
          {preview ? (
            <Image source={{ uri:preview }} contentFit="contain" loading="lazy" transition={0}
              draggable={false} style={{ width:image, height:image }}/>
          ) : (
            <span className="pg-ink">
              <Image source={page.image} contentFit="contain" loading="lazy" transition={0}
                draggable={false} style={{ width:image, height:image }}/>
            </span>
          )}
        </span>
        <span className="pg-caption" style={{ height:caption, fontSize:font }}>
          <span className="pg-letter" style={{ width:tile, height:tile, fontSize:tile * .79 }}>{page.letter}</span>
          {page.title}
        </span>
        {!preview && <span className="pg-gleam"><Spark size={tile * .53} color={paint.base}/></span>}
      </span>
      {preview && <span className="pg-stamp"><AlbumIcon size={tile * .83}/></span>}
    </button>
  );
}

export function PaintGallery({ width, height, focused, onSelect }: Props) {
  const reduce = useReduceMotion();
  const [mine, setMine] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const lastPick = useRef({ id:'', at:0 });
  const previews = useMemo(() => {
    const saved = new Map<string, string>();
    if (focused) for (const page of pages) {
      const uri = coloringPreview(page.id);
      if (uri) saved.set(page.id, uri);
    }
    return saved;
  }, [focused]);
  const filtered = mine && previews.size > 0;
  const items = filtered ? pages.filter(page => previews.has(page.id)) : pages;
  const compact = width < 740 || height < 520;
  const button = compact ? 44 : 52;
  const gap = compact ? 11 : 18;
  const columns = width < 460 ? 2 : width < 550 ? 3 : width < 890 ? 4 : width < 1150 ? 5 : 6;
  const card = Math.floor((Math.min(width - (compact ? 24 : 52), 1320) - gap * (columns - 1)) / columns);
  const row = card * columns + gap * (columns - 1);
  const titleSize = width < 350 && previews.size ? 16 : width < 390 ? 18 : compact ? 21 : 29;
  const albumLabel = width >= 420;

  function select(page: ColoringPage) {
    const at = Date.now();
    if (!focused || at - lastPick.current.at < 420) return;
    lastPick.current = { id:page.id, at };
    onSelect(page);
  }
  function random() {
    const pool = items.length > 1 ? items.filter(p => p.id !== lastPick.current.id) : items;
    if (pool.length) select(pool[Math.floor(Math.random() * pool.length)]);
  }
  function showMine() {
    playSfx('click');
    if (scroller.current) scroller.current.scrollTop = 0;
    setMine(!filtered);
  }

  return (
    <div className={'pg-gallery' + (!reduce && focused ? ' pg-motion' : '')}>
      <style>{galleryStyles}</style>
      <View style={[SCREEN_STYLES.topBar, { height:compact ? 64 : 84, width:row,
        alignSelf:'center', justifyContent:'space-between', gap:6 }]}>
        <BackButton size={button}/>
        <div className="pg-title" style={{ height:button }}>
          <Brush size={titleSize * 1.36}/>
          <ColoredWord text="Раскраски" accessibilityRole="header" style={{ fontSize:titleSize }}/>
        </div>
        <div className="pg-tools">
          {previews.size > 0 && (
            <button onClick={showMine} aria-pressed={filtered} aria-label={filtered ? 'Все раскраски' : 'Мои раскраски'}
              style={{ minWidth:button, height:button, padding:albumLabel ? '0 10px' : 0 }}>
              <AlbumIcon size={30}/>{albumLabel && (filtered ? 'Все' : 'Мои')}
            </button>
          )}
          <button className="pg-dice" aria-label="Открыть случайную раскраску" onClick={random}
            style={{ width:button, height:button }}><Dice/></button>
          {!compact && <MusicButton size={button} hideOnPhone/>}
        </div>
      </View>
      <div className="pg-scroll" ref={scroller}>
        <div className="pg-grid" style={{ width:row, gridTemplateColumns:'repeat(' + columns + ', 1fr)',
          rowGap:gap + 5, columnGap:gap }}>
          {items.map((page, index) => <Sheet key={page.id} page={page} width={card}
            index={index} preview={previews.get(page.id)} select={select}/>)}
        </div>
      </div>
      <SideAdBanners side="left" contentWidth={row} blockId={RSY_SIDE_ID}/>
      <SideAdBanners side="right" contentWidth={row} blockId={RSY_SIDE_ID}/>
    </div>
  );
}

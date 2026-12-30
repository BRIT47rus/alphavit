import { Image } from 'expo-image';
import React from 'react';
import { View } from 'react-native';
import { getBuildWordImage } from '../../data/buildWordImages';
import { SCREEN_STYLES, SIZES } from '../../utils/sharedStyles';
import { APP_THEME as T } from '../../utils/theme';
import { useThemeMode } from '../../utils/themeMode';
import BackButton from '../BackButton';
import MusicButton from '../MusicButton';
import { controlStyle, Speaker, Star } from '../missingLetter/StarArt.web';
import { type MatchPiece, PieceArt, tileCss, tileSkin } from './MatchTiles.web';
import MatchVictory from './MatchVictory.web';
import type { MatchLayout } from './matchLayout';

type Props = React.PropsWithChildren<{
  layout: MatchLayout;
  width: number;
  height: number;
  tiles: MatchPiece[];
  collected: ReadonlySet<number>;
  letters: boolean;
  still: boolean;
  won: boolean;
  bomb: boolean;
  popup: { word: string; letter: string } | null;
  chain: number;
  stars: number;
  progress: number;
  goal: number;
  starRef: React.RefObject<View | null>;
  onHint: () => void;
  onMode: (mode: 'emoji' | 'letter') => void;
  onListen: (i: number) => void;
  onShuffle: () => void;
  onNext: () => void;
  onExit: () => void;
}>;

const c = T.lostStar;
function ToolIcon({ kind }: { kind: 'shuffle' | 'hint' | 'pictures' }) {
  return <svg height="27" width="27" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="3"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {kind === 'shuffle' ? <path d="M3 8h3c9 0 9 16 18 16h5m-5-5 5 5-5 5M3 24h3q4 0 7-5m5-6q3-5 6-5h5m-5-5 5 5-5 5"/>
      : kind === 'hint' ? <>
        <path d="M12 22c0-4-5-5-5-11a9 9 0 1 1 18 0c0 6-5 7-5 11Z" fill={c.sun} stroke={c.toasted}/>
        <path d="M13 26h6m-4 4h2M16 21v-6m-3-3 3 3 3-3" stroke={c.goldInk} strokeWidth="2.5"/>
      </> : <>
        <rect x="2.5" y="4" width="27" height="24" rx="5" fill={c.sky} strokeWidth="2.5"/>
        <circle cx="11" cy="12" r="3.6" fill={c.honey} stroke="none"/>
        <path d="M4 23l7-5 4 3 7-9 6 9v3q0 3-4 3H8q-4 0-4-4" fill={c.keys[2].base} strokeWidth="1.6"/>
      </>}
  </svg>;
}

export default function MatchStage({ layout, width, height, tiles, letters, collected, still, won, bomb, popup,
  stars, progress, goal, starRef, chain, onHint, onShuffle, onMode, onListen, onNext, onExit, children }: Props) {
  const night = useThemeMode() === 'night';
  const { small, stacked, trayWidth, trayCell, gap, bar, status } = layout;
  const ink = night ? T.nightText : T.sky.ink;
  const btn = small ? 44 : 54;
  const long = width >= 760;
  const control = { ...controlStyle, height: btn, minWidth: btn, color: ink };
  const sideArt = !stacked && height > 525 && trayWidth >= 215;
  const tile = !bomb && popup ? tiles.find(t => t.word === popup.word && t.letter === popup.letter) : undefined;
  const caption = bomb ? 'Нажми на бомбу' : tile ? tile.word.toUpperCase() : 'Собери 3 в ряд';
  const messageWidth = trayWidth - (tile ? 83 : 48);
  const textSize = Math.min(small ? 18 : 24, Math.floor(messageWidth / (caption.length * .66)));
  return <div className="bk-match" style={{ height, position: 'relative', display: 'flex', flexDirection: 'column',
    color: ink, fontFamily: 'Nunito, sans-serif', fontWeight: 900 }}>
    <style>{tileCss}</style>
    <div inert={won} style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <View style={[SCREEN_STYLES.topBar, { height: bar, paddingHorizontal: small ? 7 : 22, justifyContent: 'space-between' }]}>
        <BackButton size={btn}/>
        <div style={{ display: 'flex', alignItems: 'center', gap: width < 360 ? 4 : small ? 8 : 14 }}>
          <button type="button" aria-label="Перемешать поле" onClick={onShuffle} style={control}><ToolIcon kind="shuffle"/></button>
          <div role="group" aria-label="Вид плиток" style={{ display: 'flex', padding: 3, gap: 2,
            borderRadius: SIZES.radiusRound, background: T.surface, boxShadow: SIZES.shadowSoapControl }}>
            {(['emoji', 'letter'] as const).map(m => {
              const active = letters === (m === 'letter');
              const skin = m === 'letter' ? c.keys[3] : c.keys[0];
              return <button key={m} type="button" aria-pressed={active}
                aria-label={m === 'letter' ? 'Показывать буквы' : 'Показывать картинки'}
                onClick={() => onMode(m)} style={{ ...control, height: btn - 4,
                  paddingInline: long ? 14 : 0, fontSize: long ? 18 : 16, boxShadow: 'none',
                  background: active ? 'linear-gradient(' + skin.top + ',' + skin.base + ')' : 'transparent',
                  color: active ? skin.ink : ink }}>
                {m === 'emoji' ? <ToolIcon kind="pictures"/> : 'АБВ'}
                {long && (m === 'letter' ? 'Буквы' : 'Картинки')}
              </button>;
            })}
          </div>
          <button type="button" aria-label="Показать ход" style={{ ...control, background: c.starSlot }} onClick={onHint}>
            <ToolIcon kind="hint"/>
          </button>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <View ref={starRef} accessible accessibilityRole="text"
            accessibilityLabel={'Звёзды ' + stars + '. До следующей звезды ' + (goal - progress)}>
            <div style={{ display: 'grid', placeItems: 'center', padding: '0 7px', minWidth: small ? 45 : 78, height: btn,
              borderRadius: SIZES.radiusLg, background: T.surface, boxShadow: SIZES.shadowSoapControl }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 3,
                fontSize: small ? (stars > 999 ? 12 : 15) : 21 }}><Star size={small ? 21 : 31} still/>{stars}</span>
              <div style={{ width: '94%', marginBottom: 4, height: 6, background: night ? c.deepSlot : c.sky,
                borderRadius: SIZES.radiusRound, boxShadow: SIZES.shadowStarSlot }}>
                <div style={{ height: '100%', width: 100 * progress / goal + '%', borderRadius: SIZES.radiusRound,
                  background: c.honey, transition: still ? undefined : 'width .32s' }}/>
              </div>
            </div>
          </View>
          {long && !small && <MusicButton size={btn} hideOnPhone/>}
        </div>
      </View>
      <div style={{ flex: 1, display: 'flex', flexDirection: stacked ? 'column' : 'row', gap, alignItems: 'center',
        justifyContent: 'center', overflow: 'hidden' }}>
        <div style={{ width: trayWidth, display: 'grid', justifyItems: 'center', gap }}>
          {sideArt && <Image source={require('../../../assets/images/mascot-game/cat-peek-top-face-1.webp')}
            transition={0} contentFit="contain" style={{ width: 112, height: 90, marginBottom: -gap - 9 }}/> }
          <button type="button" style={{ ...control, width: trayWidth, height: status, position: 'relative',
            gap: 6, borderRadius: SIZES.radiusLg, fontSize: textSize, whiteSpace: 'nowrap' }}
            onClick={onHint} aria-label="Повторить задание и показать ход">
            <Speaker size={small ? 19 : 24}/>
            {tile && <PieceArt tile={{ ...tile, image: tile.image ?? getBuildWordImage(tile.word) }}
              size={status - 12} ink={ink} letters={false}/>}
            <span aria-live="polite" key={caption} style={{ animation: still ? undefined : 'm3-pop .39s ease-out' }}>
              {tile ? [...caption].map((ch, i) => ch === tile.letter
                ? <span key={i} style={{ color: c.goldInk, background: c.starSlot, paddingInline: 2, borderRadius: SIZES.radiusSm }}>{ch}</span>
                : ch) : caption}
            </span>
            {stacked && <span style={{ color: c.keys[0].ink, padding: '4px 8px', background: c.sky,
              borderRadius: SIZES.radiusRound, fontSize: 16 }}>{collected.size}/{tiles.length}</span>}
          </button>
          <section aria-label={'Собрано ' + collected.size + ' из ' + tiles.length} style={{
            width: '100%', boxSizing: 'border-box', padding: stacked ? '7px 0 11px' : '9px 0 14px',
            borderRadius: SIZES.radiusLg, background: T.surface, boxShadow: SIZES.shadowSticker }}>
            {!stacked && <div style={{ textAlign: 'center', fontSize: small ? 16 : 21, lineHeight: 1.15, marginBottom: 9 }}>
              Собрано {collected.size}/{tiles.length}
            </div>}
            <div style={{ display: 'grid', justifyContent: 'center', gap: stacked ? 4 : 6,
              gridTemplateColumns: 'repeat(' + (stacked ? 6 : 3) + ',' + trayCell + 'px)' }}>
              {tiles.map((piece, i) => {
                const done = collected.has(i);
                const skin = tileSkin(i);
                return <button key={i} type="button" onClick={() => onListen(i)}
                  aria-label={(done ? 'Собрано. ' : 'Найди. ') + piece.word + ', буква ' + piece.letter}
                  style={{ ...controlStyle, width: trayCell, height: trayCell, position: 'relative',
                    borderRadius: SIZES.radiusSm, background: done ? skin.top : night ? c.deepSlot : T.cloudCard.mist,
                    boxShadow: done ? SIZES.shadowSoapControl : SIZES.shadowStarSlot }}>
                  <span key={String(done)} style={{ display: 'grid', placeItems: 'center',
                    opacity: done ? 1 : .68, animation: done && !still ? 'm3-pop .43s ease-out' : undefined }}>
                    <PieceArt tile={piece} size={Math.floor(trayCell * .8)} letters={letters} ink={done ? skin.ink : ink}/>
                  </span>
                  {done && <svg aria-hidden="true" viewBox="0 0 22 22" width={Math.max(17, trayCell * .35)}
                    style={{ position: 'absolute', right: -2, bottom: -2 }}>
                    <circle cx="11" cy="11" r="10" stroke={T.white} strokeWidth="2" fill={c.keys[2].ink}/>
                    <path d="M6 11l3.5 3.5L16 8" stroke={T.white} strokeWidth="3" strokeLinecap="round" fill="none"/>
                  </svg>}
                </button>;
              })}
            </div>
          </section>
        </div>
        <div style={{ position: 'relative', width: layout.board, height: layout.board, flexShrink: 0, isolation: 'isolate' }}>
          {children}
          {chain > 1 && <div key={chain} aria-live="polite" style={{ position: 'absolute', top: '30%', left: 0, right: 0,
            display: 'flex', justifyContent: 'center', pointerEvents: 'none', zIndex: 75 }}>
            <span style={{ ...controlStyle, background: c.starSlot, color: c.goldInk, paddingInline: 14,
              fontSize: small ? 19 : 25, animation: still ? undefined : 'm3-zoom .85s ease-out both' }}>
              <Star size={30} still/>Каскад ×{chain}
            </span>
          </div>}
        </div>
      </div>
    </div>
    {won && <MatchVictory tiles={tiles} letters={letters} still={still} onListen={onListen} onNext={onNext} onExit={onExit}/>}
  </div>;
}

import React from 'react';
import { Image } from 'expo-image';
import { Engine, Wagon, CargoPicture } from '../SoundTrain';
import { Spark, Speaker } from '../missingLetter/StarArt.web';
import { APP_THEME as T } from '../../utils/theme';
import { SIZES as S } from '../../utils/sharedStyles';
import { PAROVOZIK_ROUNDS, type ParovozikPos } from '../../data/parovozik';

export const stops: ParovozikPos[] = [1, 2, 3];
export const ink = { 1: T.cloudCard.consonants[0], 2: T.cloudCard.consonants[6], 3: T.soap.colors[2].letter };
export const row = { display: 'flex', alignItems: 'center', justifyContent: 'center' } as const;
const example = PAROVOZIK_ROUNDS.find(item => item.word === 'РАКЕТА')!;

export function Tracks({ width, children }: { width: number; children: React.ReactNode }) {
  return (
    <div style={{ ...row, alignItems: 'flex-end', position: 'relative', width: width * 4.2,
      paddingBottom: width * 0.093, pointerEvents: 'none' }}>
      <Image source={require('../../../assets/images/playsets/track.webp')} draggable={false}
        style={{ position: 'absolute', width: width * 4.2, height: width * 0.21, bottom: 0 }} contentFit="fill" />
      {children}
    </div>
  );
}

export function Hand({ size }: { size: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 56 60" fill="none">
      <circle cx="21" cy="12" r="10" stroke={T.lostStar.honey} strokeWidth="4"/>
      <path d="M17 33V13a4.5 4.5 0 0 1 9 0v12c0-6 9-6 9 0v2c1-5 8-4 8 1v2c3-4 8-1 8 3v6c0 6-3 10-6 13H23C17 47 10 39 6 33c-3-5 2-9 6-5Z"
        fill={T.white} stroke={T.sky.caption} strokeWidth="3" strokeLinejoin="round"/>
      <rect x="21" y="49" width="26" height="8" rx="4" fill={T.sky.spark} stroke={T.sky.caption} strokeWidth="2.5"/>
    </svg>
  );
}

export function Arrow({ size = 25 }: { size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeLinecap="round" strokeLinejoin="round" strokeWidth="3.5"><path d="M4 12h16M13 5l7 7-7 7"/></svg>;
}

export function TicketButton({ title, onPress, label, small = false }: {
  title: string; onPress: () => void; label: string; small?: boolean;
}) {
  const grade = T.lostStar;
  return (
    <button className="pt-btn" aria-label={label} onClick={onPress}
      style={{ ...row, gap: 9, background: `linear-gradient(${grade.sun},${grade.honey})`,
        color: grade.keys[0].ink, boxShadow: S.shadowPuzzleKey(grade.toasted),
        fontSize: small ? 18 : 22, height: small ? 44 : 52, padding: '0 24px' }}>
      {title}<Arrow size={small ? 21 : 25}/>
    </button>
  );
}

function Example({ unit, still }: { unit: number; still: boolean }) {
  const size = unit * 0.6;
  return (
    <div aria-hidden="true" style={{ width: unit * 4.2, position: 'relative', margin: '0 auto', height: unit * 1.68,
      flexShrink: 0, pointerEvents: 'none' }}>
      <Tracks width={unit}>
        <Engine width={unit * 1.12} steam={!still}/>
        {stops.map(pos => <Wagon key={pos} pos={pos} width={unit} accent={ink[pos]} reduceMotion hint={false}/>)}
      </Tracks>
      <svg width={unit * 1.5} height={unit * 0.67} viewBox="0 0 150 67" fill="none" aria-hidden="true"
        style={{ position: 'absolute', top: unit * 0.88, left: unit * 1.54 }}>
        <path d="M131 48Q40 73 13 10" stroke={T.sky.caption} strokeWidth="5" strokeDasharray="2 11" strokeLinecap="round"/>
        <path d="M6 22L10 6L26 12" stroke={T.sky.caption} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
      <div style={{ ...row, position: 'absolute', top: unit * 1.01, left: unit * 2.64, width: size, height: size,
        borderRadius: S.radiusMd, background: T.white, boxShadow: S.shadowSoapControl,
        animation: still ? undefined : 'pt-example 4.6s ease-in-out infinite' }}>
        <CargoPicture round={example} size={size * 0.87}/>
        <div style={{ position: 'absolute', left: '59%', top: '39%', transform: 'rotate(-18deg)' }}>
          <Hand size={size * 0.79}/>
        </div>
      </div>
      {[0, 1].map(i => <div key={i} style={{ position: 'absolute', bottom: i ? '20%' : '12%', left: i ? '19%' : '25%' }}>
        <Spark size={unit * (i ? 0.24 : 0.15)} color={T.cloudCard.gold}/>
      </div>)}
    </div>
  );
}

export function TrainIntro({ width, height, still, onStart, onListen }: {
  width: number; height: number; still: boolean; onStart: () => void; onListen: () => void;
}) {
  const side = height < 360 && width >= 480;
  const small = height < 455 || width < 410;
  const cardWidth = Math.min(width - 20, side ? 780 : 530);
  const unit = Math.floor(Math.min(side ? (cardWidth * 0.43 - 12) / 4.2 : (cardWidth - 36) / 4.2,
    side ? 85 : Math.max(54, (height - (small ? 254 : 279)) / 1.68), 105));
  return (
    <div className="pt-screen" style={{ ...row, overflowY: 'auto', justifyContent: 'flex-start', flexDirection: 'column', padding: '6px 0 12px' }}>
      <div style={{ ...row, width: cardWidth, flexDirection: side ? 'row' : 'column', margin: 'auto', flexShrink: 0,
        boxSizing: 'border-box', borderRadius: small ? S.radiusXl : S.radiusPicture, gap: small ? 7 : 12,
        padding: small ? 10 : 18, background: T.surface, boxShadow: S.shadowSticker, border: '3px solid ' + T.soap.frost }}>
        {side && <Example unit={unit} still={still}/>}
        <div style={{ ...row, flexDirection: 'column', gap: small ? 6 : 10, textAlign: 'center', color: T.accentBlueDark,
          fontSize: side ? 15 : small ? 16 : 19, lineHeight: 1.25, minWidth: 0 }}>
          <div style={{ fontSize: side ? 20 : small ? 22 : 30, lineHeight: 1.12, fontWeight: 900 }}>Паровоз привёз грузы!</div>
          <div style={{ color: 'var(--pt-ink)', fontWeight: 800 }}>Послушай звук и слово.<br/>Где спрятался звук?</div>
          <div style={{ fontSize: side ? 14 : small ? 15 : 18, fontWeight: 900 }}>
            <span style={{color:'var(--pt-start)'}}>В начале</span>, <span style={{color:'var(--pt-mid)'}}>в середине</span> или <span style={{color:'var(--pt-end)'}}>в конце</span> слова?
          </div>
          {!side && <Example unit={unit} still={still}/>}
          <div style={{ fontWeight: 900, fontSize: small ? 16 : 20 }}>Перетащи картинку в нужный вагон.</div>
          <div style={{ ...row, gap: 14, margin: '4px 0 5px' }}>
            <button type="button" className="pt-btn" aria-label="Послушать правила" onClick={onListen}
              style={{ ...row, color: T.sky.caption, background: T.sky.empty, width: small ? 44 : 52, height: small ? 44 : 52,
                boxShadow: S.shadowSoapControl }}><Speaker size={26}/></button>
            <TicketButton title="Поехали!" label="Начать игру" onPress={onStart} small={small}/>
          </div>
        </div>
      </div>
    </div>
  );
}

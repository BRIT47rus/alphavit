import { Image } from 'expo-image';
import React from 'react';
import { SIZES } from '../../utils/sharedStyles';
import { APP_THEME as T } from '../../utils/theme';
import type { CellPos } from '../../utils/match3Grid';
import { Spark } from '../missingLetter/StarArt.web';

const c = T.lostStar;
export type MatchPiece = { letter: string; word: string; emoji: string; image: number | string | null };
const gold = { top: c.sun, base: c.honey, ink: c.goldInk, edge: c.toasted };
const coral = { top: T.vocab.grades[3].sky, base: T.vocab.grades[3].base, ink: T.vocab.grades[3].ink, edge: T.vocab.grades[3].edge };
const colors = [c.keys[0], gold, c.keys[1], c.keys[2], c.keys[3], coral];
export const tileSkin = (index: number) => colors[index % colors.length];

export const tileCss = `
@keyframes m3-pick { 0%,100% {transform:translateY(0)} 50% {transform:translateY(-3px)} }
@keyframes m3-point { 0%,32% {transform:translate(0,0);opacity:1} 76% {transform:translate(var(--m3-x),var(--m3-y));opacity:1}
  84%,100% {transform:translate(var(--m3-x),var(--m3-y));opacity:0} }
@keyframes m3-pop { 0% {transform:scale(.45) rotate(-9deg);opacity:.3} 55% {transform:scale(1.08) rotate(3deg)} 100% {transform:none;opacity:1} }
@keyframes m3-glow { 0%,100% {opacity:.7} 50% {opacity:1} }
@keyframes m3-zoom { 0% {transform:scale(.54);opacity:.3} 26% {transform:scale(1.08);opacity:1}
  68% {transform:translateY(-5px);opacity:1} 100% {transform:translateY(-21px);opacity:0} }
.bk-match button:focus-visible,.bk-match [role="button"]:focus-visible {outline:3px solid ${c.toasted};outline-offset:2px}
.bk-match button:enabled:active {transform:translateY(2px)}
`;

export function PieceArt({ tile, size, letters, ink }: { tile: MatchPiece; size: number; letters: boolean; ink: string }) {
  if (letters) return <span aria-hidden="true" style={{ color: ink, font: '900 ' +
    Math.floor(size * ('ЩШЖЮЫ'.includes(tile.letter) ? .78 : .9)) + 'px/1 Nunito, sans-serif' }}>{tile.letter}</span>;
  return tile.image != null ?
    <Image source={tile.image} transition={0} contentFit="contain" style={{ width: size, height: size }}/> :
    <span style={{ lineHeight: 1, fontSize: size * .76 }}>{tile.emoji}</span>;
}

export function MatchTile({ tile, index, size, letters, selected, guided, target, still }: {
  tile: MatchPiece; index: number; size: number; letters: boolean; selected: boolean; guided: boolean; target: boolean; still: boolean;
}) {
  const skin = tileSkin(index);
  const radius = size >= 104 ? SIZES.radiusXl : size >= 64 ? SIZES.radiusLg : SIZES.radiusSm;
  const active = selected || guided || target;
  const fill = letters ? skin.top : T.white;
  return <div aria-hidden="true" style={{
    position: 'relative', boxSizing: 'border-box', display: 'grid', placeItems: 'center',
    width: size, height: size - 3, marginTop: -3, borderRadius: radius, pointerEvents: 'none',
    background: 'linear-gradient(155deg,' + skin.top + ' 9%,' + skin.base + ' 78%)',
    boxShadow: SIZES.shadowPuzzleKey(skin.edge),
    outline: active ? '3px solid ' + (selected ? T.sky.caption : target ? c.keys[2].ink : c.toasted) : undefined,
    animation: selected && !still ? 'm3-pick 1.05s ease-in-out infinite' : undefined,
  }}>
    <div style={{ position: 'absolute', inset: Math.max(3, size * .059), borderRadius: radius,
      background: letters ? 'radial-gradient(circle at 50% 33%,' + T.soap.frost + ',transparent 69%)' : fill,
      display: 'grid', placeItems: 'center', overflow: 'hidden' }}>
      <PieceArt tile={tile} size={Math.floor(size * .79)} letters={letters} ink={skin.ink}/>
    </div>
    <svg viewBox="0 0 40 20" aria-hidden="true" width="37%" style={{ position: 'absolute', top: '2%', left: '3%' }}>
      <path d="M4 16Q5 4 16 4H26M33 4h1" stroke={T.white} strokeWidth="4" strokeLinecap="round" fill="none" opacity=".9"/>
    </svg>
    {active && <div style={{ position: 'absolute', inset: 0, borderRadius: radius, border: '3px solid ' +
      (selected ? T.white : c.sun), animation: !still && guided ? 'm3-glow 1.2s ease-in-out infinite' : undefined }}/>}
    {selected && <div style={{ position: 'absolute', top: -4, right: -4, borderRadius: SIZES.radiusRound,
      background: T.sky.caption, padding: 3, display: 'flex' }}><Spark size={size * .21} color={T.white}/></div>}
  </div>;
}

/** Рука идёт от центра первой плитки ко второй. При отключённых эффектах остаётся стрелка. */
export function MoveGuide({ move: [a, b], cell, rim, still }: {
  move: [CellPos, CellPos]; cell: number; rim: number; still: boolean;
}) {
  const x = (a.c + .5) * cell + rim;
  const y = (a.r + .5) * cell + rim;
  const dx = (b.c - a.c) * cell;
  const dy = (b.r - a.r) * cell;
  const d = Math.min(44, Math.max(26, cell * .44));
  return <div aria-hidden="true" style={{ position: 'absolute', inset: 0, zIndex: 16, pointerEvents: 'none' }}>
    <svg width={d} height={d} style={{ position: 'absolute', left: x + dx / 2 - d / 2, top: y + dy / 2 - d / 2 }}
      viewBox="0 0 44 44">
      <circle cx="22" cy="22" r="20" fill={c.honey} stroke={T.white} strokeWidth="3"/>
      <path d="M11 22H32M24 14L32 22L24 30" fill="none" stroke={c.face} strokeWidth="5" strokeLinecap="round"
        strokeLinejoin="round" transform={'rotate(' + (Math.atan2(dy, dx) * 180 / Math.PI) + ' 22 22)'}/>
    </svg>
    {!still && <svg width={d * 1.12} height={d * 1.12} viewBox="0 0 48 48"
      style={{ position: 'absolute', top: y + 2, left: x - d * .32,
        ...{ '--m3-x': dx + 'px', '--m3-y': dy + 'px' }, animation: 'm3-point 1.8s ease-in-out infinite' }}>
      <path d="M12 27V8a4.5 4.5 0 0 1 9 0V18a4 4 0 0 1 8-1 4 4 0 0 1 8 2 4 4 0 0 1 8 1v10q-1 14-14 15h-7q-8 0-14-8L3 27q-1-8 6-4Z"
        fill={T.white} stroke={T.sky.ink} strokeWidth="2.6" strokeLinejoin="round"/>
      <path d="M21 18v4m8-5v5m8-3v4" stroke={T.sky.ink} strokeWidth="2.6" strokeLinecap="round"/>
    </svg>}
  </div>;
}

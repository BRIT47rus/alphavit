import React from 'react';
import { APP_THEME as T, COLORING_PALETTE } from '../../utils/theme';
import { SIZES as S } from '../../utils/sharedStyles';
import type { PaintTool } from '../../utils/coloringDrafts.web';

const c = T.lostStar;
const blue = c.keys[0];
export const toolNames = { bucket:'Заливка', brush:'Кисть', rainbow:'Радужная кисть', eraser:'Ластик' };
export const brushSizes = [
  { label:'Тонкая кисть', width:21 },
  { label:'Средняя кисть', width:52 },
  { label:'Толстая кисть', width:98 },
];

type IconName = PaintTool | 'clear' | 'undo' | 'redo' | 'save' | 'gallery' | 'done' | 'tap';

export function ToolIcon({ name, color = blue.base, size = 32 }: { name: IconName; color?: string; size?: number }) {
  const shape = () => {
    switch (name) {
      case 'bucket': return <>
        <path d="M5 24 24 5l20 20-18 17q-3 3-6 0L5 29q-2-2 0-5Z" fill={c.sky}/>
        <path d="M5 25q9-8 17-3t19 2L25 40q-3 3-5 0Z" fill={color} stroke="none"/>
        <path d="m22 18-3-7Q13-2 11 8q-2 9 10 13"/>
        <path d="M41 28q-12 15-1 16 11 0 1-16" stroke={blue.ink} fill={color} strokeWidth="2"/>
        <path d="m12 27 9 9" stroke={T.soap.glint}/>
      </>;
      case 'brush': return <>
        <path d="M19 23 37 4c5-5 11 1 6 6L25 30" fill={c.honey} stroke={c.goldInk}/>
        <path d="M14 24 22 17l9 9-7 8Z" fill={blue.top}/>
        <path d="M16 23q-6 2-7 9-1 6-7 8 19 8 24-7Z" fill={color}/>
        <path d="M12 37q4-1 5-6" stroke={T.white}/>
        <path d="m29 16 9-9" stroke={T.soap.glint} strokeWidth="2"/>
      </>;
      case 'rainbow': return <>
        {T.soap.stripes.slice(0, 5).map((tone,i) =>
          <path key={i} d={'M' + (4 + 4*i) + ' 34a' + (20-4*i) + ' ' + (20-4*i) + ' 0 0 1 ' + (40-8*i) + ' 0'}
            stroke={tone} strokeWidth="5.6"/>)}
        <path d="M5 39q-8-6 0-10 5-10 11 1 10 3 2 9ZM31 39q-7-5 0-9 6-10 11 0 9 4 1 9Z" fill={T.white} stroke={blue.edge} strokeWidth="2"/>
        <path d="m35 1 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" fill={c.honey} stroke="none"/>
      </>;
      case 'eraser': return <>
        <path d="M4 28 26 6q3-3 6 0l11 11q3 3 0 6L24 42H14L4 32q-2-2 0-4Z" fill={c.keys[1].base}/>
        <path d="M16 16 33 33l-9 9H14L4 32q-2-2 0-4Z" fill={blue.top}/>
        <path d="M23 17l6-6" stroke={T.white}/><path d="M21 42h24"/>
      </>;
      case 'clear': return <>
        <path d="m9 14 3 26q0 4 5 4h14q5 0 5-4l3-26Z" fill={c.keys[1].top} stroke={c.keys[1].ink}/>
        <path d="M5 12h38M17 11V8q0-4 4-4h6q4 0 4 4v3M19 21l1 14m9-14-1 14" stroke={c.keys[1].ink} strokeWidth="4"/>
      </>;
      case 'undo': case 'redo': return <path d="M17 8 5 20l12 12M6 20h22q14 0 14 11 0 10-13 10"
        strokeWidth="5.5" transform={name === 'redo' ? 'translate(48) scale(-1 1)' : undefined}/>;
      case 'save': return <path d="M24 4v26m-11-9 11 11 11-11M6 32v10h36V32" strokeWidth="5"/>;
      case 'gallery': return <>
        <rect x="4" y="6" width="40" height="36" rx="6" fill={blue.top}/>
        <circle cx="32" cy="17" r="5" stroke="none" fill={c.honey}/>
        <path d="M6 35 18 21l9 10 6-5 9 10" fill={c.keys[2].base}/>
      </>;
      case 'done': return <path d="m6 24 12 12L42 11" strokeWidth="7"/>;
      case 'tap': return <>
        <circle cx="21" cy="13" r="11" fill={color} stroke="none"/>
        <path d="M17 40 6 29q-3-6 3-6l8 5V13a4 4 0 0 1 8 0v9q4-5 8 0 4-2 7 3v9l-5 10H20Z" fill={T.soap.muzzle}/>
      </>;
    }
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 48 48" fill="none"
    stroke={blue.ink} strokeLinecap="round" strokeLinejoin="round" strokeWidth="3.1">{shape()}</svg>;
}

export function Pots({ button, wide, colorIndex, tool, pick, eraser, clear, empty }: {
  button: number; wide: boolean; colorIndex: number; tool: PaintTool;
  pick: (index:number) => void; eraser: () => void; clear: () => void; empty: boolean;
}) {
  return (
    <div role="group" aria-label="Краски и ластик" className="cp-pots"
      style={{ gridTemplateColumns:'repeat(' + (wide ? 2 : 6) + ',' + button + 'px)', gridAutoRows:button }}>
      {COLORING_PALETTE.map(({ color, label }, i) => {
        const chosen = i === colorIndex && tool !== 'rainbow' && tool !== 'eraser';
        return (
          <button key={i} aria-pressed={chosen} aria-label={'Цвет ' + label} className="cp-pot" onClick={() => pick(i)}>
            <span style={{ width:'80%', height:'80%', boxShadow:chosen ? S.shadowHint : S.shadowPuzzleKey(T.sky.keyShade),
              background:'radial-gradient(ellipse at 30% 23%,' + T.soap.glint + ' 0% 6%,transparent 12%),' +
                'linear-gradient(145deg,' + T.soap.film + ',transparent 43%),' + color }}>
              {chosen && <span className="cp-tick"><ToolIcon name="done" size={button * .38}/></span>}
            </span>
          </button>
        );
      })}
      <button aria-pressed={tool === 'eraser'} aria-label="Ластик" className="cp-small" onClick={eraser}>
        <ToolIcon name="eraser" size={button * .72}/>
      </button>
      <button aria-label="Стереть всё" disabled={empty} onClick={clear}><ToolIcon name="clear" size={button * .63}/></button>
    </div>
  );
}

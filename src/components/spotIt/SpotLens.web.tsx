import React, { useEffect, useRef } from 'react';
import type { SpotObject } from '../../data/spotItData';
import { APP_THEME as T } from '../../utils/theme';
import { SIZES as S } from '../../utils/sharedStyles';
import { Speaker } from '../missingLetter/StarArt.web';
import { Picture, Word, row } from './AlbumArt.web';

type Props = {
  width: number;
  height: number;
  item: SpotObject;
  items: SpotObject[];
  onClose: () => void;
  onRead: (item: SpotObject) => void;
  onBrowse: (item: SpotObject) => void;
};

/** Лупа открывается поверх поля. Диалог оставляет фокус внутри и поддерживает Escape. */
export function SpotLens({ width, height, item, items, onClose, onRead, onBrowse }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const index = items.indexOf(item);
  const side = height < 400 && width > height;
  const size = Math.floor(Math.min(side ? width * .36 : width - 94, height - (side ? 76 : 198), 318));
  const cardWidth = Math.min(width - 28, side ? 630 : size + 96);
  const textWidth = cardWidth - (side ? size + 56 : 42);
  const browse = (by: number) => onBrowse(items[(index + by + items.length) % items.length]);

  useEffect(() => {
    const node = ref.current;
    node?.showModal();
    return () => node?.close();
  }, []);

  return (
    <dialog ref={ref} className="sp-detail" aria-label="Рассмотри картинку"
      onCancel={e => { e.preventDefault(); onClose(); }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      onKeyDown={e => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          browse(e.key === 'ArrowRight' ? 1 : -1);
        }
      }}>
      <div style={{ ...row, position:'relative', flexDirection: side ? 'row' : 'column', boxSizing:'border-box',
        background:T.surface, width:cardWidth, padding:16, gap:16, borderRadius:S.radiusPicture, boxShadow:S.shadowSticker }}>
        <button aria-label={'Послушать слово ' + item.word} onClick={() => onRead(item)}
          style={{ width:size, height:size, background:T.white, border:'7px solid ' + T.lostStar.honey,
            boxShadow:S.shadowPuzzleKey(T.lostStar.toasted) }}>
          <span key={item.id} className="sp-label" style={{ ...row, overflow:'hidden', borderRadius:S.radiusRound }}>
            <Picture item={item} size={size * .87} />
          </span>
          <span style={{ ...row, position:'absolute', right:'2%', bottom:'2%', color:T.sky.caption,
            width:46, height:46, background:T.sky.empty, borderRadius:S.radiusRound, boxShadow:S.shadowSoapControl }}>
            <Speaker size={28} />
          </span>
        </button>
        <div style={{ ...row, width:textWidth, flexDirection:'column', gap:14 }}>
          <div style={{ ...row, background:T.white, borderRadius:S.radiusMd, padding:'4px 7px' }}>
            <Word word={item.word} size={Math.min(34, (textWidth - 14) / (.91 * item.word.length + .55))}/>
          </div>
          <div style={{ ...row, gap:16 }}>
            {[-1, 1].map(by => (
              <React.Fragment key={by}>
                {by === 1 && <span>{index + 1} / {items.length}</span>}
                <button aria-label={by === 1 ? 'Следующая картинка' : 'Предыдущая картинка'} onClick={() => browse(by)}
                  style={{ background:T.sky.empty, color:T.sky.caption, height:46, width:46 }}>
                  <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none"
                    stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d={by === 1 ? 'M9 5l7 7-7 7' : 'M15 5l-7 7 7 7'}/>
                  </svg>
                </button>
              </React.Fragment>
            ))}
          </div>
          <button onClick={onClose} aria-label="Вернуться к поиску"
            style={{ background:'linear-gradient(' + T.lostStar.sun + ',' + T.lostStar.honey + ')',
              color:T.lostStar.keys[0].ink, boxShadow:S.shadowPuzzleKey(T.lostStar.toasted),
              fontSize:17, minHeight:46, padding:'0 23px' }}>К поиску</button>
        </div>
        <button onClick={onClose} aria-label="Закрыть лупу" style={{ position:'absolute', right:5, top:5 }}>
          <svg width="23" height="23" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" strokeLinecap="round" strokeWidth="4">
            <path d="M5 5l14 14M19 5 5 19"/>
          </svg>
        </button>
      </div>
    </dialog>
  );
}

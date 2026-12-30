import React, { useEffect, useRef, useState } from 'react';
import { Asset } from 'expo-asset';
import { useFocusEffect } from 'expo-router';
import type { ColoringPage } from '../../data/coloringData';
import type { PaintTool } from '../../utils/coloringDrafts.web';
import { playSfx } from '../../utils/sounds';
import { APP_THEME as T } from '../../utils/theme';
import { SIZES as S } from '../../utils/sharedStyles';
import { StarSpray } from '../drawLetter/SketchArt.web';
import { PaintLayer, pixel } from './PaintLayer.web';

type Props = {
  page: ColoringPage;
  size: number;
  tool: PaintTool;
  color: number;
  thickness: number;
  still: boolean;
  finished: boolean;
  layer: React.MutableRefObject<PaintLayer | null>;
  onChange: () => void;
};

export function PaintBoard({ page, size, tool, color, thickness, still, finished, layer, onChange }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const pointer = useRef<{ id: number; box: DOMRect } | null>(null);
  const [loading, setLoading] = useState<'pending' | 'error' | 'ready'>('pending');
  const [attempt, setAttempt] = useState(0);
  const [burst, setBurst] = useState<{ x: number; y: number; n: number } | null>(null);
  const uri = Asset.fromModule(page.image).uri;
  const changed = useRef(onChange);
  changed.current = onChange;

  const start = (image: HTMLImageElement) => {
    if (!ref.current || layer.current) return;
    try {
      layer.current = new PaintLayer(page.id, ref.current, image);
      setLoading('ready');
      onChange();
    } catch {
      setLoading('error');
    }
  };

  const end = React.useCallback(() => {
    if (!pointer.current) return;
    pointer.current = null;
    layer.current?.end();
    changed.current();
  }, [layer]);
  useEffect(() => {
    // Завершаем жест со старыми координатами, если экран повернули прямо под пальцем.
    const resize = () => end();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, [end]);

  useFocusEffect(React.useCallback(() => {
    const store = () => {
      pointer.current = null;
      layer.current?.end();
      layer.current?.save();
    };
    window.addEventListener('pagehide', store);
    return () => {
      window.removeEventListener('pagehide', store);
      store();
    };
  }, [layer]));

  function down(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!e.isPrimary || e.button !== 0 || !layer.current || pointer.current || finished) return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width, y = (e.clientY - box.top) / box.height;
    if (!layer.current.begin(tool, color, thickness, pixel(x, y))) return;
    if (!still && tool !== 'eraser') setBurst(prev => ({ x, y, n:(prev?.n ?? 0) + 1 }));
    if (tool === 'bucket') {
      playSfx('pop');
      layer.current.end();
      onChange();
      return;
    }
    pointer.current = { id:e.pointerId, box };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: React.PointerEvent<HTMLCanvasElement>) {
    if (pointer.current?.id !== e.pointerId) return;
    const { box } = pointer.current;
    const points = e.nativeEvent.getCoalescedEvents?.();
    for (const p of points?.length ? points : [e.nativeEvent]) {
      const x = (p.clientX - box.left) / box.width, y = (p.clientY - box.top) / box.height;
      if (x < -.03 || y < -.03 || x > 1.03 || y > 1.03) {
        end();
        break;
      }
      layer.current?.move(pixel(x, y));
    }
  }

  return (
    <div className={'cp-board' + (finished ? ' cp-framed' : '')} style={{ width:size, height:size,
      borderRadius:size > 425 ? S.radiusPicture : S.radiusLg,
      boxShadow:S.shadowPuzzleKey(finished ? T.lostStar.toasted : T.lostStar.keys[0].edge) }}>
      <div className="cp-sheet">
        <canvas aria-label={'Раскрась картинку. ' + page.letter + ' — ' + page.title} role="img"
          ref={ref} style={{ cursor:tool === 'bucket' ? 'pointer' : 'crosshair', pointerEvents:finished ? 'none' : 'auto' }}
          onPointerDown={down} onPointerMove={move}
          onPointerUp={e => { if (pointer.current?.id === e.pointerId) { move(e); end(); } }}
          onLostPointerCapture={e => { if (pointer.current?.id === e.pointerId) end(); }}
          onPointerCancel={e => { if (pointer.current?.id === e.pointerId) end(); }}/>
        <img key={attempt} alt="" draggable={false} src={uri} onError={() => setLoading('error')}
          onLoad={e => start(e.currentTarget)} />
        {loading === 'pending' && <span className="cp-loading">· · ·</span>}
        {loading === 'error' && <button className="cp-key cp-retry" onClick={() => {
          setLoading('pending');
          setAttempt(n => n + 1);
        }}>Загрузить ещё раз</button>}
        {burst && !finished && !still && <span key={burst.n} style={{ position:'absolute', pointerEvents:'none',
          left:burst.x * 100 + '%', top:burst.y * 100 + '%' }}>
          <StarSpray size={size}/>
        </span>}
      </div>
      {finished && !still && <StarSpray size={size} win/>}
    </div>
  );
}

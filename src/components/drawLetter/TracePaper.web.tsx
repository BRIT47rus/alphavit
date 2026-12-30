import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { APP_THEME as T } from '../../utils/theme';
import type { DrawLetter } from '../../data/drawLetterData';
import { type Segment, TRACK_WIDTH } from '../../utils/drawLetterGeometry';
import { type createSketch, xy } from '../../utils/drawSketch';
import { Star } from '../missingLetter/StarArt.web';
import { Pencil, pencils, rainbow, StarSpray } from './SketchArt.web';

type Sketch = ReturnType<typeof createSketch>;
type Props = {
  letter: DrawLetter;
  sketch: Sketch;
  size: number;
  color: number;
  hint: number;
  still: boolean;
  night: boolean;
  finished: boolean;
  onProgress: (progress: number) => void;
  onEnd: () => void;
};

const c = T.lostStar;
const track = TRACK_WIDTH * 1000;

function Guide({ run, still, demo, color }: {
  run: Segment[]; still: boolean; demo: boolean; color: number;
}) {
  const pointer = useRef<SVGGElement>(null);
  const start = run[0];
  const x = start.ax * 1000, y = start.ay * 1000;
  const path = 'M' + xy(start.ax, start.ay) + run.map(s => 'L' + xy(s.bx, s.by)).join('');
  const length = run.reduce((sum, s) => sum + s.len, 0);
  const duration = Math.min(3500, Math.max(850, length * 1850));
  const penAngle = (x > 765 ? 1 : -1) * (y < 265 ? 105 : 135);
  // Пример рисуется отдельным слоем и никогда не меняет счёт и историю.
  useEffect(() => {
    const node = pointer.current;
    if (still || !demo || !node?.animate) return;
    const steps = run.map(s => ({
      transform:'translate(' + (s.bx * 1000 - x) + 'px,' + (s.by * 1000 - y) + 'px)',
    }));
    const motion = node.animate([{ transform:'translate(0px,0px)' }, ...steps],
      { duration, delay:480, easing:'ease-in-out' });
    return () => motion.cancel();
  }, [demo, duration, run, still, x, y]);
  const angle = Math.atan2(start.by - start.ay, start.bx - start.ax) * 180 / Math.PI;
  return (
    <g>
      {demo && <path d={path} stroke={c.toasted} strokeWidth="16" strokeDasharray="21 32"/>}
      <g transform={'translate(' + x + ' ' + y + ')'}>
        <circle r="65" fill={T.soap.frost} stroke={c.honey} strokeWidth="6"/>
        <svg x="-55" y="-55" width="110" height="110" viewBox="0 0 110 110" stroke="none">
          <Star size={110} still={still}/>
        </svg>
        {length > .17 && <path d="M92 -20L113 0L92 20" fill="none" stroke={c.keys[0].ink}
          strokeWidth="14" transform={'rotate(' + angle + ')'} />}
        <g ref={pointer}>
          <g transform={'rotate(' + penAngle + ')'} stroke="none">
            <svg x="-44" y="48" width="88" height="152" viewBox="0 0 88 152" overflow="visible">
              <Pencil index={color} size={152}/>
            </svg>
          </g>
        </g>
      </g>
    </g>
  );
}

export function TracePaper({ letter, sketch, size, color, still, night, hint, finished, onProgress, onEnd }: Props) {
  const id = 'ink' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const ink = (index: number) => index ? pencils[index].ink : 'url(#' + id + ')';
  const active = useRef<{ id: number; bounds: DOMRect } | null>(null);
  const tip = useRef<SVGCircleElement>(null);
  const trail = useRef<SVGPathElement>(null);
  const frame = useRef<number | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [spray, setSpray] = useState<{ x: number; y: number; step: number } | null>(null);
  const template = useMemo(() => letter.strokes.map(stroke => 'M' +
    stroke.map(([x, y]) => xy(x, y)).join('L')).join(''), [letter]);
  const lines = sketch.lines;
  const run = drawing ? [] : sketch.guide();
  const guide = !drawing && !finished && run.length > 0;
  const paint = () => {
    frame.current = null;
    trail.current?.setAttribute('d', sketch.live?.d ?? '');
    const p = sketch.point;
    if (p && tip.current) {
      tip.current.setAttribute('cx', String(p.x * 1000));
      tip.current.setAttribute('cy', String(p.y * 1000));
      const step = Math.floor(sketch.progress * 8);
      if (step && !still) setSpray(prev => prev?.step === step ? prev : { ...p, step });
    }
    tip.current?.setAttribute('opacity', p ? '1' : '0');
    onProgress(sketch.progress);
  };

  function finish() {
    if (!active.current) return;
    active.current = null;
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    sketch.end();
    paint();
    setDrawing(false);
    onEnd();
  }
  const finishRef = useRef(finish);
  finishRef.current = finish;
  useEffect(() => {
    // При смене ориентации завершаем только активный жест со старыми координатами.
    const resize = () => finishRef.current();
    window.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('resize', resize);
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    };
  }, []);

  function move(e: React.PointerEvent<SVGSVGElement>) {
    if (active.current?.id !== e.pointerId) return;
    const box = active.current.bounds;
    const events = e.nativeEvent.getCoalescedEvents?.();
    for (const point of events?.length ? events : [e.nativeEvent]) {
      sketch.move({ x:(point.clientX - box.left) / box.width, y:(point.clientY - box.top) / box.height });
    }
    if (sketch.done) finish();
    else if (frame.current === null) frame.current = requestAnimationFrame(paint);
  }
  function begin(e: React.PointerEvent<SVGSVGElement>) {
    if (finished || active.current || !e.isPrimary || e.button !== 0 || sketch.done) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    active.current = { id:e.pointerId, bounds:e.currentTarget.getBoundingClientRect() };
    sketch.begin(color);
    setDrawing(true);
    move(e);
  }

  return (
    <div className="dl-paper" aria-hidden={finished} style={{ pointerEvents:finished ? 'none' : 'auto' }}>
      <svg viewBox="0 0 1000 1000" width="100%" height="100%" aria-label={'Обведи букву ' + letter.letter}
        role="img" style={{ touchAction:'none', cursor:'crosshair', overflow:'visible' }}
        onPointerDown={begin} onPointerMove={move}
        onPointerUp={e => { if (active.current?.id === e.pointerId) { move(e); finish(); } }}
        onLostPointerCapture={e => { if (active.current?.id === e.pointerId) finish(); }}
        onPointerCancel={e => { if (active.current?.id === e.pointerId) finish(); }}>
        <defs>
          <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="305" x2="565" y1="160" y2="865">
            {rainbow.map((color, i) => <stop key={i} offset={i / (rainbow.length - 1)} stopColor={color}/>)}
          </linearGradient>
        </defs>
        <g fill="none" pointerEvents="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={template} stroke={night ? c.deepEdge : c.skyEdge} strokeWidth={track + 12}/>
          <path d={template} stroke={night ? c.deepSlot : c.sky} strokeWidth={track}/>
          <path d={template} stroke={night ? T.sky.starlight : T.sky.caption} opacity=".68"
            strokeWidth="11" strokeDasharray="21 32"/>
          {lines.map((line, i) => <path key={i} d={line.d} stroke={ink(line.color)} strokeWidth={track * .83}/>)}
          <path ref={trail} stroke={ink(sketch.live?.color ?? color)} strokeWidth={track * .83}/>
          <circle ref={tip} opacity="0" r="23" stroke={T.white} strokeWidth="7" fill={c.honey}/>
          {guide && <Guide key={hint} run={run} still={still} demo={hint > 0 || !lines.length} color={color}/>}
        </g>
      </svg>
      {spray && !still && !finished &&
        <span key={spray.step} style={{ position:'absolute', left:spray.x * 100 + '%', top:spray.y * 100 + '%', pointerEvents:'none' }}>
          <StarSpray size={size}/>
        </span>}
    </div>
  );
}

import {
  addStrokePoint, buildSegments, COMPLETE_AT, coveredFraction, insideDrawZone,
  makeCoverState, type CoverState, type Segment, type StrokePoint,
} from './drawLetterGeometry';

/** Размер чистого поля уже за вычетом нижнего баннера с защитным отступом. */
export function sketchLayout(width: number, height: number) {
  const horizontal = width >= 480 && width >= height;
  const compact = width < 720 || height < 530;
  const rail = compact ? 106 : 158;
  const gap = compact ? 10 : 20;
  const tools = compact ? 62 : 82;
  const header = compact ? 52 : 70;
  const margin = compact ? 10 : 18;
  const meter = compact ? 29 : 38;
  const size = Math.floor(Math.min(950, horizontal
    ? Math.min(width - 2 * (margin + rail + gap), height - 2 * margin - 10)
    : Math.min(width - 2 * margin, height - 2 * margin - tools - header - meter - gap * 3 - 10)));
  const contentWidth = horizontal ? size + 2 * (gap + rail) : size;
  return { horizontal, compact, rail, gap, tools, header, meter, size, contentWidth };
}

export const xy = (x: number, y: number) => Math.round(x * 1000) + ' ' + Math.round(y * 1000);

/** Непрерывный пропущенный участок. Не перепрыгиваем через пробелы между штрихами. */
export function nextGuide(segments: Segment[], covered: Uint8Array) {
  let best: Segment[] = [];
  let run: Segment[] = [];
  let length = 0, longest = 0;
  segments.forEach((s, i) => {
    const prev = run[run.length - 1];
    if (covered[i] || (prev && Math.hypot(s.ax - prev.bx, s.ay - prev.by) > .0001)) {
      run = [];
      length = 0;
    }
    if (covered[i]) return;
    run.push(s);
    length += s.len;
    if (length > longest) {
      best = run;
      longest = length;
    }
  });
  return best;
}

function copyCoverage(state: CoverState): CoverState {
  return {
    covered: state.covered.slice(), minT: state.minT.slice(), maxT: state.maxT.slice(),
    reachA: state.reachA.slice(), reachB: state.reachB.slice(),
  };
}

export type InkLine = { d: string; color: number };

/** Координаты храним в долях листа. Поворот экрана не перезапускает рисунок. */
export function createSketch(strokes: number[][][]) {
  const { segments, total } = buildSegments(strokes);
  let cover = makeCoverState(segments.length);
  const history: { line: InkLine; before: CoverState }[] = [];
  let previous: StrokePoint | null = null;
  let lastPointer: StrokePoint | null = null;
  let newPath = false;
  let live: InkLine | null = null;
  let before: CoverState;
  let progress = 0;

  function begin(color: number) {
    lastPointer = null;
    previous = null;
    before = copyCoverage(cover);
    live = { d: '', color };
  }

  function drawPoint(point: StrokePoint) {
    if (!live || progress >= COMPLETE_AT) return;
    if (!insideDrawZone(point, segments)) {
      previous = null;
      return;
    }
    if (previous) {
      if (Math.hypot(point.x - previous.x, point.y - previous.y) < .003) return;
      const start = newPath && addStrokePoint(previous, null, segments, cover).length;
      newPath = false;
      if (addStrokePoint(point, previous, segments, cover).length || start) {
        progress = coveredFraction(segments, total, cover.covered);
      }
      live.d += 'L' + xy(point.x, point.y);
    } else {
      newPath = true;
      live.d += 'M' + xy(point.x, point.y);
    }
    previous = point;
  }

  // На быстрых движениях браузер может пропустить и выход с дорожки, и возврат.
  // Разбиваем длинный шаг до проверки зоны, чтобы не соединить края буквы хордой.
  function move(point: StrokePoint) {
    const from = lastPointer;
    lastPointer = point;
    if (from) {
      const dx = point.x - from.x, dy = point.y - from.y;
      const steps = Math.min(96, Math.ceil(Math.hypot(dx, dy) / .025));
      for (let i = 1; i < steps; i++) {
        drawPoint({ x:from.x + dx * i / steps, y:from.y + dy * i / steps });
      }
    }
    drawPoint(point);
  }

  function end() {
    if (live?.d.includes('L')) history.push({ line: live, before });
    live = null;
    previous = null;
  }

  function undo() {
    if (live) return;
    const last = history.pop();
    if (!last) return;
    cover = last.before;
    progress = coveredFraction(segments, total, cover.covered);
  }

  return {
    begin, move, end, undo,
    get drawing() { return !!live; },
    get progress() { return progress; },
    get done() { return progress + 1e-9 >= COMPLETE_AT; },
    get point() { return previous; },
    get live() { return live; },
    get lines() { return history.map(entry => entry.line); },
    guide: () => nextGuide(segments, cover.covered),
  };
}

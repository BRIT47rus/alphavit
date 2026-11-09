/**
 * SVG-пути формочек штампов рисовалки trace-letter (чистая геометрия).
 * Вынесено из src/app/trace-letter.tsx
 * (2026-11-09, разнос файла без изменения поведения).
 */

// 5-конечная звезда, вписанная в size×size
export function starPath(size: number): string {
  const cx = size / 2;
  const cy = size * 0.53;
  const R = size * 0.48;
  const r = R * 0.45;
  let d = '';
  for (let i = 0; i < 10; i++) {
    const ang = (Math.PI / 5) * i - Math.PI / 2;
    const rad = i % 2 === 0 ? R : r;
    const x = cx + rad * Math.cos(ang);
    const y = cy + rad * Math.sin(ang);
    d += `${i === 0 ? 'M' : ' L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return `${d} Z`;
}

// Сердечко из кубических кривых
export function heartPath(size: number): string {
  const s = size;
  return (
    `M ${s * 0.5} ${s * 0.86}` +
    ` C ${s * 0.08} ${s * 0.56}, ${s * 0.1} ${s * 0.14}, ${s * 0.32} ${s * 0.14}` +
    ` C ${s * 0.43} ${s * 0.14}, ${s * 0.5} ${s * 0.25}, ${s * 0.5} ${s * 0.31}` +
    ` C ${s * 0.5} ${s * 0.25}, ${s * 0.57} ${s * 0.14}, ${s * 0.68} ${s * 0.14}` +
    ` C ${s * 0.9} ${s * 0.14}, ${s * 0.92} ${s * 0.56}, ${s * 0.5} ${s * 0.86} Z`
  );
}

// Крестик («плюс»)
export function crossPath(size: number): string {
  const s = size;
  return (
    `M ${s * 0.37} ${s * 0.06} H ${s * 0.63} V ${s * 0.37} H ${s * 0.94} V ${s * 0.63}` +
    ` H ${s * 0.63} V ${s * 0.94} H ${s * 0.37} V ${s * 0.63} H ${s * 0.06} V ${s * 0.37} H ${s * 0.37} Z`
  );
}

// Трапеция
export function trapezoidPath(size: number): string {
  const s = size;
  return `M ${s * 0.24} ${s * 0.2} H ${s * 0.76} L ${s * 0.94} ${s * 0.8} H ${s * 0.06} Z`;
}

// Полукруг («купол»)
export function semicirclePath(size: number): string {
  const r = size * 0.44;
  const cx = size * 0.5;
  const cy = size * 0.66;
  return `M ${(cx - r).toFixed(1)} ${cy.toFixed(1)} A ${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${(cx + r).toFixed(1)} ${cy.toFixed(1)} Z`;
}

// Тонкая обводка формочки — не зависит от толщины кисти, растёт с размером фигуры
export function shapeStrokeWidth(size: number): number {
  return Math.max(2, Math.min(8, Math.round(size * 0.035)));
}

// Правильный n-угольник (треугольник/ромб/шестиугольник), вписан в size×size
export function regularPolygonPath(size: number, n: number): string {
  const cx = size / 2;
  const cy = size / 2;
  const R = size * 0.46;
  let d = '';
  for (let i = 0; i < n; i++) {
    const ang = -Math.PI / 2 + (2 * Math.PI * i) / n;
    const x = cx + R * Math.cos(ang);
    const y = cy + R * Math.sin(ang);
    d += `${i === 0 ? 'M' : ' L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return `${d} Z`;
}

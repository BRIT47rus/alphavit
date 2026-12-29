/** Все размеры в логических пикселях. Координаты физики остаются в клетках. */
export function mazeLayout(size: number, width: number, height: number, mobile: boolean, overview: boolean, columns = size) {
  const fullCell = Math.min(700 / size, width / columns, height / size);
  const canZoom = mobile && fullCell < 44;
  const zoom = canZoom && !overview;
  // Если узкое поле видно целиком по горизонтали, удерживаем его по центру.
  const cell = zoom ? Math.min(52, Math.max(44, Math.floor(Math.min(width / Math.min(columns, 6), height / 5.5)))) : fullCell;
  const side = size * cell;
  const boardWidth = columns * cell;
  return { canZoom, zoom, side, boardWidth, cell, width: Math.min(boardWidth, width), height: Math.min(side, height) };
}

/** Смещаем центр вперёд максимум на 0,48 клетки, без рывка на поворотах.
 * Скачки между порталами не задают направление камеры. */
export function cameraLead(offset: number, step: number, dtMs: number) {
  const speed = dtMs > 0 && Math.abs(step) < 1 ? step * 1000 / dtMs : 0;
  const desired = Math.max(-0.48, Math.min(0.48, speed * 0.095));
  // При смене направления быстрее возвращаем кота в центр. На остановке
  // сохраняем позицию камеры на время короткой паузы между касаниями.
  const tau = desired * offset < 0 ? 56 : speed ? 108 : 235;
  const next = offset + (desired - offset) * (1 - Math.exp(-dtMs / tau));
  return Math.abs(next) < 0.002 ? 0 : next;
}

/** Диапазон движения для левого верхнего угла фишки кота. За краем
 * камеры есть запас хода, по краям мира фон за доской не показываем. */
export function cameraRange(side: number, cell: number, visible: number) {
  if (side <= visible) return null;
  const margin = (visible - cell) / 2;
  return {
    inputRange: [margin, side - visible + margin],
    outputRange: [0, visible - side],
    extrapolate: 'clamp' as const,
  };
}

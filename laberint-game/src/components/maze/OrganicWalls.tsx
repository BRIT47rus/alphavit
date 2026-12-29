import React from 'react';
import { Circle, Ellipse, G, Path } from 'react-native-svg';
import { APP_THEME } from '../../utils/theme';
import type { Season } from '../../utils/season';
import { wallSegments, type MazeGrid } from '../../utils/mazeEngine';

/**
 * Живые «веточки и кусты» вдоль стен лабиринта: неровные кустистые
 * выступы по краям стен + тонкие веточки с листиками (осенью — цветными,
 * весной — с цветочками, зимой — со снежными комочками). Детерминировано
 * от сетки лабиринта, поэтому рисунок не меняется между рендерами.
 */
export default function OrganicWalls({
  maze,
  wallStops,
  season,
}: {
  maze: MazeGrid;
  wallStops: readonly string[];
  season: Season;
}) {
  const size = maze.size;
  const segs = wallSegments(maze);

  // Детерминированный сид из размера и рисунка стен.
  let seed = size * 7919 + 13;
  for (let y = 0; y < maze.vw.length; y++) {
    for (let x = 0; x < (maze.vw[y]?.length ?? 0); x++) {
      if (maze.vw[y]![x]) seed = (Math.imul(seed, 31) + y * 17 + x * 5 + 1) >>> 0;
    }
  }
  for (let y = 0; y < maze.hw.length; y++) {
    for (let x = 0; x < (maze.hw[y]?.length ?? 0); x++) {
      if (maze.hw[y]![x]) seed = (Math.imul(seed, 37) + y * 23 + x * 7 + 3) >>> 0;
    }
  }
  const rnd = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const dark = wallStops[wallStops.length - 1] ?? APP_THEME.textMuted;
  const leafColors =
    season === 'autumn'
      ? [APP_THEME.accentOrange, APP_THEME.accentGold, APP_THEME.accentRed, APP_THEME.accentTangerine]
      : season === 'spring'
        ? [APP_THEME.accentGreen, APP_THEME.accentEmerald, APP_THEME.accentPink]
        : [APP_THEME.accentGreen, APP_THEME.accentEmerald, APP_THEME.accentSeaGreen];
  const winter = season === 'winter';

  const bumps: React.ReactNode[] = [];
  const twigs: React.ReactNode[] = [];
  const leaves: React.ReactNode[] = [];
  let key = 0;

  segs.forEach((seg) => {
    const vertical = seg.x1 === seg.x2;
    const length = Math.abs(vertical ? seg.y2 - seg.y1 : seg.x2 - seg.x1);
    if (length <= 0) return;
    const dirX = vertical ? 0 : Math.sign(seg.x2 - seg.x1);
    const dirY = vertical ? Math.sign(seg.y2 - seg.y1) : 0;
    const isOuter =
      (vertical && (seg.x1 === 0 || seg.x1 === size)) ||
      (!vertical && (seg.y1 === 0 || seg.y1 === size));
    let sides: number[];
    if (vertical) {
      if (seg.x1 === 0) sides = [1];
      else if (seg.x1 === size) sides = [-1];
      else sides = [-1, 1];
    } else if (seg.y1 === 0) sides = [1];
    else if (seg.y1 === size) sides = [-1];
    else sides = [-1, 1];

    const stepSize = isOuter ? 0.62 : 0.36;
    const steps = Math.max(1, Math.round(length / stepSize));
    for (let i = 0; i < steps; i++) {
      const t = ((i + 0.25 + rnd() * 0.5) / steps) * length;
      const bx = seg.x1 + dirX * t;
      const by = seg.y1 + dirY * t;
      const side = sides[Math.floor(rnd() * sides.length)] ?? 1;
      const nx = vertical ? side : 0;
      const ny = vertical ? 0 : side;

      // Неровный кустистый выступ на кромке стены.
      if (rnd() < 0.85) {
        const r = 0.04 + rnd() * 0.038;
        const off = 0.015 + rnd() * 0.025;
        const along = (rnd() - 0.5) * 0.14;
        const cx = bx + nx * off + dirX * along;
        const cy = by + ny * off + dirY * along;
        bumps.push(
          <Ellipse
            key={`b${key++}`}
            cx={cx}
            cy={cy}
            rx={vertical ? r : r * 1.25}
            ry={vertical ? r * 1.25 : r}
            fill="url(#mazeWalls)"
          />,
        );
      }

      // Веточка с листиком / снежным комочком на конце.
      if (rnd() < 0.68) {
        const tOff = (rnd() - 0.5) * 0.2;
        const len = 0.085 + rnd() * 0.075;
        const curve = (rnd() - 0.5) * 0.08;
        const bx0 = bx + nx * 0.025 + dirX * tOff;
        const by0 = by + ny * 0.025 + dirY * tOff;
        const cpx = bx + nx * (0.025 + len * 0.5) + dirX * (tOff + curve);
        const cpy = by + ny * (0.025 + len * 0.5) + dirY * (tOff + curve);
        const endX = bx + nx * (0.025 + len) + dirX * tOff;
        const endY = by + ny * (0.025 + len) + dirY * tOff;
        twigs.push(
          <Path
            key={`t${key++}`}
            d={`M ${bx0} ${by0} Q ${cpx} ${cpy} ${endX} ${endY}`}
            stroke={dark}
            strokeWidth={0.022}
            strokeLinecap="round"
            fill="none"
            opacity={0.6}
          />,
        );

        if (winter) {
          const pt = rnd();
          if (pt < 0.55) {
            // Снежный комочек на веточке.
            leaves.push(
              <Circle
                key={`l${key++}`}
                cx={endX}
                cy={endY}
                r={0.032 + rnd() * 0.02}
                fill={APP_THEME.surface}
                opacity={0.92}
              />,
            );
          } else {
            // Крошечная снежинка-звёздочка.
            leaves.push(
              <Circle
                key={`l${key++}`}
                cx={endX}
                cy={endY}
                r={0.018 + rnd() * 0.01}
                fill={APP_THEME.accentCyan}
                opacity={0.8}
              />,
            );
          }
        } else {
          const color = leafColors[Math.floor(rnd() * leafColors.length)] ?? APP_THEME.accentGreen;
          const angle = (Math.atan2(endY - cpy, endX - cpx) * 180) / Math.PI;
          const lr = 0.045 + rnd() * 0.022;
          leaves.push(
            <Ellipse
              key={`l${key++}`}
              cx={endX}
              cy={endY}
              rx={lr}
              ry={lr * 0.48}
              fill={color}
              opacity={0.9}
              transform={`rotate(${angle} ${endX} ${endY})`}
            />,
          );
          if (season === 'spring' && rnd() < 0.35) {
            leaves.push(
              <Circle
                key={`f${key++}`}
                cx={endX}
                cy={endY}
                r={0.022}
                fill={APP_THEME.accentYellow}
                opacity={0.95}
              />,
            );
          }
          // Иногда вторая маленькая веточка-листочек рядом.
          if (rnd() < 0.35) {
            const lx = endX - nx * 0.045 + dirX * 0.035;
            const ly = endY - ny * 0.045 + dirY * 0.035;
            leaves.push(
              <Ellipse
                key={`l${key++}`}
                cx={lx}
                cy={ly}
                rx={lr * 0.72}
                ry={lr * 0.34}
                fill={leafColors[Math.floor(rnd() * leafColors.length)] ?? color}
                opacity={0.85}
                transform={`rotate(${angle + 32} ${lx} ${ly})`}
              />,
            );
          }
        }
      }
    }
  });

  return (
    <G>
      {bumps}
      {twigs}
      {leaves}
    </G>
  );
}

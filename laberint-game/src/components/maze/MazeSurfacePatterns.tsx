import React from 'react';
import { Circle, Ellipse, G, Image as SvgImage, Path, Pattern } from 'react-native-svg';
import { APP_THEME } from '../../utils/theme';
import { SURFACE_TEXTURES } from '../../data/surfaceTextures';
import type { Season } from '../../utils/season';

/**
 * Сезонные SVG-паттерны поля и стен + растровые текстуры (WebP из
 * assets/images/textures) поверх них.
 *
 * Всё в координатах клеток лабиринта (viewBox 0..maze.size): паттерн сам
 * масштабируется вместе с доской и не требует перерисовки по кадрам
 * (живёт внутри React.memo MazeBoardArt).
 *
 *  - `mazeFieldTiles`  - векторная черепица на поле (база/фолбэк);
 *  - `mazeFieldRaster` - растровая сезонная черепица (главный слой);
 *  - `mazeFieldSeason` - векторный сезонный слой: снег / трава+цветы / листья;
 *  - `mazeWallRaster`  - растровые сезонные наложения на стены: варианты
 *    с цифрами чередуются и нахлёстываются (bush 1-2, leaves 1-3, snow 1-3);
 *  - `mazeWallSeason`  - векторный сезонный слой поверх градиента стен:
 *    снежные шапки / кусты-листья / листья.
 *
 * Цвета векторных слоёв - только из общей палитры APP_THEME.
 */

type WallLayoutItem = { x: number; y: number };
const WALL_LAYOUTS: Record<'bush' | 'leaves' | 'snow', readonly WallLayoutItem[]> = {
  bush: [
    { x: 0, y: 0 },
    { x: 0.35, y: 0.3 },
  ],
  leaves: [
    { x: 0, y: 0 },
    { x: 0.4, y: 0.25 },
    { x: 0.15, y: 0.55 },
  ],
  snow: [
    { x: 0, y: 0 },
    { x: 0.4, y: 0.3 },
    { x: 0.2, y: 0.6 },
  ],
};

/** Повторяющиеся с переносом через край паттерна картинки-варианты. */
function renderWrappedWallImages(
  variants: readonly number[],
  layout: readonly WallLayoutItem[],
  tile: number,
  imageSize: number,
  keyPrefix: string,
): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  layout.forEach((pos, idx) => {
    const href = variants[idx % variants.length];
    if (href == null) return;
    for (const dx of [-tile, 0, tile]) {
      for (const dy of [-tile, 0, tile]) {
        const x = pos.x + dx;
        const y = pos.y + dy;
        if (x + imageSize <= 0 || x >= tile || y + imageSize <= 0 || y >= tile) continue;
        nodes.push(
          <SvgImage
            key={`${keyPrefix}-${idx}-${dx}-${dy}`}
            href={href}
            x={x}
            y={y}
            width={imageSize}
            height={imageSize}
            preserveAspectRatio="none"
          />,
        );
      }
    }
  });
  return nodes;
}

export default function MazeSurfacePatterns({
  season,
  mazeSize,
}: {
  season: Season;
  /** Размер лабиринта в клетках (для масштаба растровой черепицы). */
  mazeSize: number;
}) {
  const winter = season === 'winter';
  const autumn = season === 'autumn';
  const spring = season === 'spring';

  /** Поле: текстура повторяется 2×2 на любой доске (масштаб от клеток). */
  const fieldTile = Math.max(3, mazeSize / 2);
  /** Стены: квадратный тайл ~1.2 клетки, картинки вариантов чуть меньше. */
  const wallTile = 1.2;
  const wallImage = 1.05;

  const fieldTexture =
    season === 'winter'
      ? SURFACE_TEXTURES.field.winter
      : season === 'spring'
        ? SURFACE_TEXTURES.field.spring
        : season === 'summer'
          ? SURFACE_TEXTURES.field.summer
          : SURFACE_TEXTURES.field.autumn;
  const wallKind: 'bush' | 'leaves' | 'snow' = winter ? 'snow' : autumn ? 'leaves' : 'bush';
  const wallVariants = SURFACE_TEXTURES.wall[wallKind];

  const tileFill = winter ? APP_THEME.iceBlue : APP_THEME.surfaceLight;
  const tileStroke = winter ? APP_THEME.accentBlue : APP_THEME.borderWarm;

  /** Черепица: кирпичная кладка со скруглённым низом, 2 ряда на паттерн. */
  const tile = (x: number, y: number, key: string) => (
    <Path
      key={key}
      d={`M ${x + 0.04} ${y + 0.04} H ${x + 0.96} V ${y + 0.36} Q ${x + 0.5} ${y + 0.62} ${x + 0.04} ${y + 0.36} Z`}
      fill={tileFill}
      stroke={tileStroke}
      strokeWidth={0.022}
      strokeOpacity={0.4}
    />
  );

  /** Пучок травы из трёх травинок. */
  const grassTuft = (x: number, y: number, color: string, key: string) => (
    <Path
      key={key}
      d={`M ${x} ${y} L ${x} ${y - 0.14} M ${x} ${y} L ${x - 0.08} ${y - 0.1} M ${x} ${y} L ${x + 0.08} ${y - 0.1}`}
      stroke={color}
      strokeWidth={0.035}
      strokeLinecap="round"
      fill="none"
      opacity={0.7}
    />
  );

  /** Листик-ромбик (осенний/кустовой). */
  const leaf = (x: number, y: number, rot: number, color: string, key: string) => (
    <G key={key} transform={`translate(${x} ${y}) rotate(${rot})`}>
      <Path d="M 0 -0.11 Q 0.1 -0.02 0 0.11 Q -0.1 -0.02 0 -0.11 Z" fill={color} opacity={0.78} />
    </G>
  );

  /** Цветочек: лепестки-круг + серединка. */
  const flower = (x: number, y: number, key: string) => (
    <G key={key} transform={`translate(${x} ${y})`}>
      <Circle cx={0} cy={0} r={0.075} fill={APP_THEME.accentPink} opacity={0.75} />
      <Circle cx={0} cy={0} r={0.032} fill={APP_THEME.accentGold} />
    </G>
  );

  return (
    <>
      {/* Растровая черепица поля (сезонная WebP-текстура, повтор 2×2) */}
      <Pattern id="mazeFieldRaster" patternUnits="userSpaceOnUse" width={fieldTile} height={fieldTile}>
        <SvgImage
          href={fieldTexture}
          x={0}
          y={0}
          width={fieldTile}
          height={fieldTile}
          preserveAspectRatio="none"
        />
      </Pattern>

      {/* Растровые сезонные наложения на стены: все варианты с цифрами
          чередуются и нахлёстываются с переносом через край паттерна */}
      <Pattern id="mazeWallRaster" patternUnits="userSpaceOnUse" width={wallTile} height={wallTile}>
        {renderWrappedWallImages(
          wallVariants,
          WALL_LAYOUTS[wallKind],
          wallTile,
          wallImage,
          `wall-${wallKind}`,
        )}
      </Pattern>

      {/* Черепица поля: 2×1.2 клетки, второй ряд смещён на полплитки */}
      <Pattern id="mazeFieldTiles" patternUnits="userSpaceOnUse" width={2} height={1.2}>
        {tile(0, 0, 't0')}
        {tile(1, 0, 't1')}
        {tile(-0.5, 0.6, 't2')}
        {tile(0.5, 0.6, 't3')}
        {tile(1.5, 0.6, 't4')}
      </Pattern>

      {/* Сезонный слой поверхности поля */}
      <Pattern id="mazeFieldSeason" patternUnits="userSpaceOnUse" width={2} height={2}>
        {winter && (
          <G>
            {/* Подтаявшие/лежащие на черепице снежные шапки и снежинки */}
            <Ellipse cx={0.55} cy={0.4} rx={0.36} ry={0.14} fill={APP_THEME.surface} opacity={0.92} />
            <Ellipse cx={1.55} cy={1.2} rx={0.3} ry={0.12} fill={APP_THEME.surface} opacity={0.9} />
            <Ellipse cx={0.35} cy={1.62} rx={0.24} ry={0.09} fill={APP_THEME.surface} opacity={0.85} />
            <Circle cx={1.52} cy={0.42} r={0.05} fill={APP_THEME.surface} opacity={0.95} />
            <Circle cx={0.32} cy={1.05} r={0.04} fill={APP_THEME.surface} opacity={0.9} />
            <Circle cx={1.75} cy={1.62} r={0.035} fill={APP_THEME.surface} opacity={0.85} />
            <Circle cx={0.28} cy={1.18} r={0.025} fill={APP_THEME.accentCyan} opacity={0.6} />
            <Circle cx={1.32} cy={0.98} r={0.022} fill={APP_THEME.accentCyan} opacity={0.5} />
          </G>
        )}
        {autumn && (
          <G>
            {leaf(0.4, 0.45, -25, APP_THEME.accentOrange, 'fl1')}
            {leaf(1.35, 0.35, 35, APP_THEME.accentGold, 'fl2')}
            {leaf(1.7, 1.15, -40, APP_THEME.accentRed, 'fl3')}
            {leaf(0.72, 1.5, 20, APP_THEME.accentTangerine, 'fl4')}
            {leaf(0.22, 1.78, 55, APP_THEME.accentGold, 'fl5')}
            {leaf(1.18, 1.78, -15, APP_THEME.accentOrange, 'fl6')}
          </G>
        )}
        {!winter && !autumn && (
          <G>
            {/* Весной - трава с цветами, летом - густая травка */}
            {grassTuft(0.35, 0.55, APP_THEME.accentGreen, 'g1')}
            {grassTuft(1.45, 0.42, APP_THEME.accentSeaGreen, 'g2')}
            {grassTuft(1.75, 1.35, APP_THEME.accentEmerald, 'g3')}
            {grassTuft(0.62, 1.55, APP_THEME.accentGreen, 'g4')}
            {spring && flower(0.55, 1.15, 'sp1')}
            {spring && flower(1.28, 1.72, 'sp2')}
            {!spring && grassTuft(0.25, 1.78, APP_THEME.accentSeaGreen, 'g5')}
            {!spring && (
              <Circle cx={1.22} cy={0.98} r={0.04} fill={APP_THEME.accentYellow} opacity={0.65} />
            )}
          </G>
        )}
      </Pattern>

      {/* Сезонный слой стен: паттерн повторяется вдоль штриха стены */}
      <Pattern id="mazeWallSeason" patternUnits="userSpaceOnUse" width={0.7} height={0.7}>
        {winter && (
          <G>
            {/* Снежные шапки и снежинки на изгороди */}
            <Ellipse cx={0.18} cy={0.18} rx={0.15} ry={0.085} fill={APP_THEME.surface} opacity={0.96} transform="rotate(-20 0.18 0.18)" />
            <Ellipse cx={0.5} cy={0.48} rx={0.14} ry={0.08} fill={APP_THEME.surface} opacity={0.94} transform="rotate(25 0.5 0.48)" />
            <Circle cx={0.2} cy={0.58} r={0.075} fill={APP_THEME.surface} opacity={0.92} />
            <Ellipse cx={0.58} cy={0.16} rx={0.1} ry={0.055} fill={APP_THEME.surface} opacity={0.9} transform="rotate(-10 0.58 0.16)" />
            <Circle cx={0.6} cy={0.64} r={0.05} fill={APP_THEME.snowflake} opacity={0.9} />
            <Circle cx={0.4} cy={0.32} r={0.028} fill={APP_THEME.accentCyan} opacity={0.65} />
          </G>
        )}
        {autumn && (
          <G>
            {leaf(0.2, 0.2, -30, APP_THEME.accentOrange, 'wl1')}
            {leaf(0.5, 0.46, 25, APP_THEME.accentGold, 'wl2')}
            {leaf(0.2, 0.58, 50, APP_THEME.accentRed, 'wl3')}
            {leaf(0.6, 0.2, -15, APP_THEME.accentTangerine, 'wl4')}
            {leaf(0.6, 0.62, 15, APP_THEME.accentGold, 'wl5')}
            <Circle cx={0.42} cy={0.68} r={0.045} fill={APP_THEME.accentSeaGreen} opacity={0.75} />
            <Circle cx={0.36} cy={0.14} r={0.035} fill={APP_THEME.accentGreen} opacity={0.7} />
          </G>
        )}
        {!winter && !autumn && (
          <G>
            {/* Куст: листья-кластеры; весной добавляются цветочки */}
            <Ellipse cx={0.18} cy={0.2} rx={0.15} ry={0.075} fill={APP_THEME.accentGreen} transform="rotate(-25 0.18 0.2)" />
            <Ellipse cx={0.5} cy={0.46} rx={0.14} ry={0.07} fill={APP_THEME.accentEmerald} transform="rotate(25 0.5 0.46)" />
            <Ellipse cx={0.2} cy={0.58} rx={0.13} ry={0.065} fill={APP_THEME.accentSeaGreen} transform="rotate(-10 0.2 0.58)" />
            <Ellipse cx={0.58} cy={0.18} rx={0.11} ry={0.055} fill={APP_THEME.accentGreen} opacity={0.9} transform="rotate(10 0.58 0.18)" />
            <Circle cx={0.58} cy={0.64} r={0.055} fill={APP_THEME.accentEmerald} opacity={0.85} />
            <Circle cx={0.36} cy={0.34} r={0.04} fill={APP_THEME.accentYellow} opacity={0.5} />
            {spring && (
              <>
                <Circle cx={0.44} cy={0.14} r={0.055} fill={APP_THEME.accentPink} opacity={0.9} />
                <Circle cx={0.44} cy={0.14} r={0.024} fill={APP_THEME.accentGold} />
                <Circle cx={0.64} cy={0.55} r={0.045} fill={APP_THEME.accentPink} opacity={0.85} />
                <Circle cx={0.64} cy={0.55} r={0.02} fill={APP_THEME.accentGold} />
              </>
            )}
          </G>
        )}
      </Pattern>
    </>
  );
}

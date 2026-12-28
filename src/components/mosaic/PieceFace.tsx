import { useMemo } from 'react';
import Svg, { ClipPath, Defs, Image as SvgImage, Path } from 'react-native-svg';
import { generatePiecePath, tabDepthFor } from '../../utils/mosaicPath';
import { APP_THEME } from '../../utils/theme';

/** Обрезок картинки: Image размером n×size, сдвинутый на (-col·size, -row·size) */
function PieceFace({
  source,
  n,
  row,
  col,
  size,
  uid,
  hint = false,
  selected = false,
  outline = false,
}: {
  source: number;
  n: number;
  row: number;
  col: number;
  /** Сторона тела кусочка (без выступов) */
  size: number;
  /** Уникальный префикс id для clipPath (cell-3, tray-3, fly-…) */
  uid: string;
  /** Подсказка 💡 - золотой контур */
  hint?: boolean;
  selected?: boolean;
  /** Тонкий контур (лоток и летящий кусочек - чтобы форма читалась на фоне) */
  outline?: boolean;
}) {
  // Пазловая форма: тело size×size, выступы выходят за него на tab с каждой стороны
  const tab = tabDepthFor(size);
  const box = size + tab * 2;
  const path = useMemo(() => generatePiecePath(row, col, n, size), [row, col, n, size]);
  const clipId = `mosaic-clip-${uid}`;
  return (
    <Svg width={box} height={box} viewBox={`0 0 ${box} ${box}`}>
      <Defs>
        <ClipPath id={clipId}>
          <Path d={path} transform={`translate(${tab}, ${tab})`} />
        </ClipPath>
      </Defs>
      {/* Картинка в координатах всего пазла: под выступом лежат пиксели соседней
          ячейки, поэтому при сборке швы не видны */}
      <SvgImage
        href={source}
        x={tab - col * size}
        y={tab - row * size}
        width={size * n}
        height={size * n}
        preserveAspectRatio="none"
        clipPath={`url(#${clipId})`}
      />
      {(hint || outline) && (
        <Path
          d={path}
          transform={`translate(${tab}, ${tab})`}
          fill="none"
          stroke={hint ? APP_THEME.accentGold : selected ? APP_THEME.accentBlueDark : APP_THEME.mosaicCellBorder}
          strokeWidth={selected ? Math.min(5, tab) : hint ? 3 : 2}
          strokeLinejoin="round"
        />
      )}
    </Svg>
  );
}

export default PieceFace;

import React from 'react';
import { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { APP_THEME as t, FIGURE_COLORS as c, ROOM as p } from '../../utils/theme';

/** Ниша под лампой и её уменьшенная копия на кнопке. Область 120 × 100. */
export default function Furniture({ id }: { id: number }) {
  const edge = [p.timber, c.blue, c.cocoa[2], c.plum][id] ?? p.timber;
  const bright = [p.shine, c.ghost[1], c.cat[0], c.ghost[1]][id] ?? p.shine;
  const wood = [p.board, c.cold[2], c.cat[2], c.grape][id] ?? p.board;
  return (
    <G>
      <Rect x={7} y={9} width={106} height={86} rx={8} fill={[p.plank, c.cold[1], c.rose, c.ghost[2]][id]} stroke={edge} strokeWidth={3} />
      {id === 0 && <>
        <Rect x={15} y={20} width={90} height={65} rx={6} fill={edge} />
        {[c.iris, c.gold[1], c.rose, c.grape, c.cold[1]].map((fill, i) => (
          <G key={fill} transform={`translate(${19 + 14 * i} ${27 + (i % 3) * 7}) rotate(${i === 4 ? -14 : 0})`}>
            <Rect width={13} height={57 - (i % 3) * 7} rx={3} fill={fill} />
            <Path d="M2 9 H11 M2 15 H11" stroke={t.parchment} strokeWidth={3} />
          </G>
        ))}
      </>}
      {id === 1 && <>
        <Path d="M9 29Q34 38 60 29T111 29V87Q111 93 105 93H15Q9 93 9 87Z" fill={t.accentCyan} />
        <Path d="M14 25V67M20 22V42" stroke={t.surface} strokeWidth={4} strokeLinecap="round" opacity={0.75} />
        <Path d="M10 80Q28 68 45 83Q78 69 110 81V87Q110 93 104 93H16Q10 93 10 87Z" fill={c.gold[0]} />
        <Path d="M30 81Q20 78 19 63Q28 64 30 81Q29 68 39 61Q41 75 30 81Z" fill={c.teal} />
        <Path d="M84 55C72 30 53 31 43 47L29 37V68L44 59C56 76 72 73 84 55Z" fill={c.cat[1]} stroke={c.cocoa[2]} strokeWidth={3} strokeLinejoin="round" />
        <Path d="M53 39Q47 52 54 65M64 39Q57 54 65 68" fill="none" stroke={t.parchment} strokeWidth={5} />
        <Circle cx={72} cy={50} r={4} fill={c.ink} />
        <Circle cx={90} cy={43} r={4} fill="none" stroke={t.surface} strokeWidth={3} />
        <Circle cx={96} cy={27} r={6} fill="none" stroke={t.surface} strokeWidth={3} />
      </>}
      {id === 2 && <>
        <Path d="M9 34H110M9 56H110M9 77H110M32 13V34M87 13V34M17 34V56M102 34V56M20 77V95M101 77V95" fill="none" stroke={p.shine} strokeWidth={3.5} />
        <Path d="M24 89V60C24 10 96 10 96 60V89Z" fill={edge} stroke={p.shine} strokeWidth={5} />
        <Path d="M41 83Q33 74 40 55L47 63Q60 52 55 38Q75 45 73 65L81 59Q88 73 79 83Z" fill={c.gold[2]} />
        <Path d="M48 82Q44 72 61 60L64 72L72 68Q78 78 69 82Z" fill={t.brightGold} />
        <Path d="M41 83H79" stroke={c.ear[1]} strokeWidth={7} strokeLinecap="round" />
      </>}
      {id === 3 && <>
        <Rect x={17} y={23} width={86} height={26} rx={8} fill={c.plum} />
        <Path d="M24 37H96" stroke={t.parchment} strokeWidth={3} />
        <Path d="M40 28V44" stroke={t.honey} strokeWidth={6} />
        <Ellipse cx={41} cy={71} rx={21} ry={17} fill={c.plum} />
        <Path d="M26 65H56M23 71H59M26 77H56" stroke={c.ghost[1]} strokeWidth={3} strokeLinecap="round" />
        {[75, 96].map(x => <Circle key={x} cx={x} cy={71} r={10} stroke={edge} strokeWidth={3} fill={t.honey} />)}
      </>}
      <Rect x={2} y={2} width={116} height={13} rx={6} fill={wood} stroke={edge} strokeWidth={3} />
      <Path d="M9 6 H107" stroke={bright} strokeWidth={4} strokeLinecap="round" />
    </G>
  );
}

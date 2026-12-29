import React, { memo } from 'react';
import { Image, StyleSheet, Text, View, type TextProps } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { APP_THEME as t } from '../utils/theme';
import { WORD_ART } from '../data/wordImages';
import { AtlasIcon } from './map/IslandArt';
import RoomIcon from './house/RoomIcon';
import ToyIcon, { type ToyKind } from './maze/ToyIcon';
import PlayIcon, { type PlayGlyph } from './maze/PlayIcon';
import EffectIcon, { effectIconKindForEmoji } from './maze/EffectIcon';
import { FinaleIcon } from './maze/FinaleArt';

// Символы из данных уровней, подсказок и наград служат ключами, а не шрифтом.
// Для игровых предметов используем те же рисунки, что на поле.
const toys: Partial<Record<string, ToyKind>> = {
  '🐟': 'fish', '🫧': 'shield', '❄️': 'freeze', '⏳': 'slow', '🦴': 'bone',
  '🐾': 'jump', '🐽': 'sniff', '💡': 'guide', '🏮': 'lamp', '🎁': 'gift',
  '📖': 'album', '🏃': 'run',
};
const glyphs: Partial<Record<string, PlayGlyph>> = {
  '🔊': 'sound', '🤍': 'empty', '❤️': 'heart', '💖': 'heart', '⭐': 'star', '★': 'star',
  '✕': 'close', '⏸': 'pause', '▶': 'play', '✅': 'check', '🏡': 'home', '🏠': 'home',
  '✨': 'spark', '🧲': 'magnet', '🔤': 'book', '🔡': 'book', '🎵': 'listen',
};
const pictures: Partial<Record<string, string>> = {
  '🐶': 'shch', '🐕': 'shch', '🐦': 'v', '🐭': 'm', '🍄': 'g', '🦋': 'b', '🐞': 'zh',
  '☁': 'o', '🍉': 'a', '🍎': 'ya', '☁️': 'o', '🏁': 'f', '🚩': 'f', '🎉': 'sh',
};

/** Последняя звезда отличается лучиками. Неполученные остаются силуэтами. */
export function PrizeStar({ earned, special, size }: { earned: boolean; special: boolean; size: number }) {
  const shape = 'M24 3 Q26 3 31 15 L43 17 Q47 18 43 22 L35 30 L37 42 Q37 46 33 44 L24 39 L14 44 Q10 46 11 41 L13 30 L4 21 Q1 18 6 17 L17 15 Q22 3 24 3Z';
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Path d={shape} fill={earned ? t.toffee : t.borderWarm} />
      {earned && <>
        <Path d={shape} transform="translate(0 -2)" fill={special ? t.starGold : t.honey} />
        <Path d="M5 19 L19 16 L24 3 L29 16 L43 19 L24 24Z" fill={t.brightGold} />
        <Path d="M12 19 L20 18 L23 11" stroke={t.surface} strokeWidth={3} strokeLinecap="round" fill="none" />
      </>}
      {special && <Path d="M8 3 L12 10 M40 3 L36 10 M2 33 L6 30 M46 33 L42 30" stroke={earned ? t.accentGold : t.borderWarm} strokeWidth={3} strokeLinecap="round" />}
    </Svg>
  );
}

function accessory(symbol: string) {
  switch (symbol) {
    case '💧': return <Path d="M20 3C14 14 6 20 7 26Q8 37 20 37T33 26C35 19 24 11 20 3Z" fill={t.accentCyan}/>;
    case '💨': return <Path d="M4 13H24Q30 11 25 6M2 20H33Q39 18 35 13M7 27H23Q28 29 24 34" fill="none" strokeWidth="4" />;
    case '🪟': return <>
      <Rect x="4" y="4" width="32" height="32" rx="3" fill={t.shell}/>
      <Path d="M20 5V35M5 20H35" strokeWidth="4"/>
    </>;
    case '🥛': return <>
      <Path d="M7 4H33L29 37H11Z" fill={t.shell}/>
      <Path d="M10 15H30L27 34H13Z" stroke="none" fill={t.surface}/>
      <Path d="M10 15H30" stroke={t.accentBlue}/>
    </>;
    case '🍞': return <>
      <Path d="M7 19Q-2 14 7 8Q20 0 33 8Q42 14 33 19V35H7Z" stroke={t.cocoa} fill={t.biscuit}/>
      <Path d="M12 17Q7 13 14 11Q28 7 29 17V30H12Z" stroke="none" fill={t.parchment}/>
    </>;
    case '🧣': return <>
      <Path d="M7 17L11 37 19 35 15 13M22 18L25 36 33 34 29 14" fill={t.accentRose}/>
      <Rect x="3" y="5" width="34" height="15" rx="7" fill={t.accentRed}/>
      <Path d="M11 8V17M19 8V17M27 8V17" stroke={t.surface} strokeWidth="3"/>
    </>;
    case '🪑': return <>
      <Path d="M6 4H31V12H6ZM6 20H34V26H6Z" fill={t.biscuit}/>
      <Path d="M8 13V20M29 13V20M9 27V36M31 27V36" strokeWidth="4"/>
    </>;
    case '🍲': return <>
      <Path d="M3 16H37Q36 35 20 35Q4 35 3 16Z" fill={t.accentOrange}/>
      <Path d="M12 11Q8 6 13 3M22 11Q18 6 23 3M32 11Q28 6 33 3" fill="none" strokeWidth="3"/>
    </>;
    case '🧀': return <>
      <Path d="M3 20L27 5 37 16V33H3ZM3 20L37 16" fill={t.honey}/>
      <Circle cx="13" cy="27" r="3" stroke="none" fill={t.toffee}/>
      <Circle cx="27" cy="23" r="4" stroke="none" fill={t.toffee}/>
    </>;
    case '🧃': return <>
      <Path d="M7 11H30L35 17V37H7Z" fill={t.brightGold}/>
      <Path d="M26 37V17L30 11M7 17H26M16 20L19 5 28 3" fill="none"/>
      <Circle cx="16" cy="27" r="6" fill={t.accentOrange} stroke={t.toffee}/>
    </>;
    case '🌺': return <>
      <Path d="M20 20V37Q30 36 33 28Q24 27 20 34Z" fill={t.accentGreen}/>
      <Path d="M20 6C27 -2 41 13 32 19Q28 29 20 25Q10 30 7 19C0 8 13 0 20 6Z" fill={t.accentRed}/>
      <Circle cx="20" cy="16" r="5" fill={t.honey}/>
    </>;
    case '🧅': return <>
      <Path d="M21 13L16 3M21 13L26 4" stroke={t.grass} strokeWidth="4"/>
      <Path d="M20 9C24 16 36 16 36 25Q35 37 20 37T4 25C4 16 16 16 20 9Z" fill={t.biscuit} stroke={t.cocoa}/>
      <Path d="M16 18Q9 23 14 31" fill="none" stroke={t.parchment} strokeWidth="3"/>
    </>;
    case '🦀': return <>
      <Path d="M8 24L3 15M32 24L37 15M11 28L4 33M30 28L37 33M14 30L12 36M26 30L28 36" strokeWidth="3"/>
      <Path d="M7 22Q20 9 33 22Q33 32 20 32T7 22ZM11 9L5 12 4 5Q-2 17 7 17Q12 17 11 9ZM29 9L35 12 36 5Q42 17 33 17Q28 17 29 9Z" fill={t.accentRed}/>
      <Circle cx="16" cy="16" r="3" fill={t.surface}/><Circle cx="24" cy="16" r="3" fill={t.surface}/>
    </>;
    case '🍯': return <>
      <Path d="M10 10Q-3 19 9 36H31Q43 19 30 10Z" fill={t.accentOrange} stroke={t.cocoa}/>
      <Path d="M8 5H32V14H25V21Q22 26 19 21V14H8Z" fill={t.honey} stroke={t.cocoa}/>
      <Path d="M9 22V27" stroke={t.parchment} strokeWidth="4"/>
    </>;
    case '⚙️': return <>
      <Path fill={t.accentCyan} d="M15 3H25L26 9 31 11 36 10 39 19 34 22 33 26 35 31 28 37 23 33H17L12 37 5 31 7 26 6 22 1 19 4 10 9 11 14 9Z" />
      <Circle cx="20" cy="20" r="7" fill={t.parchment} />
    </>;
    case '🏆': return <>
      <Path d="M13 18Q3 18 3 8H37Q37 18 27 18M20 24V33" fill="none" stroke={t.toffee} strokeWidth="4" />
      <Path d="M9 4H31Q31 25 20 25T9 4ZM10 37L14 32H26L30 37Z" fill={t.honey} stroke={t.cocoa} />
      <Path d="M14 9Q14 15 16 16" stroke={t.parchment} strokeWidth="3" />
    </>;
    case '📊': return <>
      <Rect x="3" y="21" width="9" height="15" rx="3" fill={t.accentBlue}/>
      <Rect x="15" y="5" width="10" height="31" rx="3" fill={t.honey}/>
      <Rect x="28" y="13" width="9" height="23" rx="3" fill={t.accentGreen}/>
    </>;
    case '🔇': return <>
      <Path d="M4 14H11L21 5V35L11 26H4Z" fill={t.surfaceMuted}/>
      <Path d="M27 15L37 25M27 25L37 15" stroke={t.danger} strokeWidth="4"/>
    </>;
    case '📴':
    case '📳': return <>
      <Rect x="10" y="3" width="20" height="34" rx="5" fill={t.shell}/>
      <Path d="M18 31H22M5 13Q1 20 5 27M35 13Q39 20 35 27" fill="none" strokeWidth="3"/>
      {symbol === '📴' && <Path d="M5 35L35 5" stroke={t.danger} strokeWidth="4"/>}
    </>;
    case '🔀': return <Path d="M4 9H9C19 9 19 31 27 31H36L30 25M36 31L30 37M4 31H9C19 31 19 9 27 9H36L30 3M36 9L30 15" fill="none" strokeWidth="4"/>;
    case '⏱': return <>
      <Path d="M16 3H24M20 3V7M30 11L33 8" strokeWidth="4"/>
      <Circle cx="20" cy="22" r="15" fill={t.brightGold}/>
      <Path d="M20 12V22L27 25" strokeWidth="3.5" fill="none"/>
    </>;
    case '🖨️': return <>
      <Rect x="9" y="3" width="22" height="16" fill={t.surface}/>
      <Rect x="2" y="13" width="36" height="17" rx="5" fill={t.accentCyan}/>
      <Rect x="9" y="23" width="22" height="14" fill={t.surface}/>
      <Path d="M14 28H26M14 32H21M9 18H10"/>
    </>;
    case '🗑️': return <>
      <Path d="M7 10H33L30 36H10Z" fill={t.accentRed}/>
      <Path d="M5 9H35M15 5H25M16 16V29M24 16V29" strokeWidth="3"/>
    </>;
    case '⚠️': return <>
      <Path d="M18 5Q20 1 22 5L38 32Q39 36 35 36H5Q1 36 2 32Z" fill={t.honey}/>
      <Path d="M20 14V23M20 29V30" strokeWidth="4"/>
    </>;
    case '🔑':
    case '🗝️': return <>
      <Path d="M20 14L34 28V36H27V31H22V26L15 19" fill={t.honey} stroke={t.toffee}/>
      <Circle cx="13" cy="13" r="10" fill={t.honey} stroke={t.toffee}/>
      <Circle cx="11" cy="11" r="3" fill={t.parchment} stroke={t.toffee}/>
    </>;
    case '📦': return <>
      <Path d="M4 12L19 5 36 12V30L20 37 4 30Z" fill={t.biscuit} stroke={t.cocoa}/>
      <Path d="M4 12L20 19 36 12M20 19V37M13 8L28 16V23" fill="none" stroke={t.cocoa}/>
    </>;
    case '💭': return <>
      <Path d="M36 15Q36 28 19 28L9 35 11 26C-3 21 1 4 19 4Q36 4 36 15Z" fill={t.surface}/>
      <Path d="M16 13C16 6 27 9 22 14L19 17M19 22V22.3" fill="none" strokeWidth="3"/>
    </>;
    case '👆':
    case '👉': return <G rotation={symbol === '👉' ? 90 : 0} origin="20, 20">
      <Path d="M16 36L5 23Q3 17 9 19L13 22V6Q16 0 19 6V16Q24 12 27 17Q35 16 34 24L31 36Z" fill={t.brightGold} stroke={t.cocoa}/>
    </G>;
    case '🎯': return <>
      <Circle cx="20" cy="21" r="16" fill={t.accentRed}/>
      <Circle cx="20" cy="21" r="10" fill={t.parchment} stroke="none"/>
      <Circle cx="20" cy="21" r="5" fill={t.accentRed} stroke="none"/>
      <Path d="M20 21L36 5M30 5H36V11" fill="none" strokeWidth="3"/>
    </>;
    case '🚀': return <G rotation="34" origin="20, 20">
      <Path d="M13 17L6 28 15 26 20 38 25 26 34 28 27 17Z" fill={t.accentRed}/>
      <Path d="M13 25Q9 11 20 2Q31 11 27 25Z" fill={t.parchment}/>
      <Circle cx="20" cy="15" r="4" fill={t.accentCyan}/>
    </G>;
    case '🌌':
    case '🪐': return <>
      <Circle cx="20" cy="20" r="13" fill={t.accentPurple}/>
      <Path d="M8 21Q-9 37 21 25Q48 12 31 12" fill="none" stroke={t.toffee} strokeWidth="4"/>
      <Path d="M14 15L18 12" stroke={t.surface} strokeWidth="3"/>
    </>;
    case '🏰': return <>
      <Path d="M5 36V14H14V9H26V14H35V36Z" fill={t.parchment}/>
      <Path d="M2 16L9 5 15 16ZM11 10L20 1 29 10ZM25 16L31 5 38 16Z" fill={t.accentRose}/>
      <Path d="M16 36V28Q20 22 24 28V36" fill={t.accentCyan}/>
    </>;
    case '🍬': return <>
      <Path d="M15 20L3 10V30ZM25 20L37 10V30Z" fill={t.accentRose}/>
      <Circle cx="20" cy="20" r="11" fill={t.accentRed}/>
      <Path d="M14 13Q16 22 23 28M20 11L26 23" stroke={t.parchment} fill="none" strokeWidth="3"/>
    </>;
    case '🍭': return <>
      <Path d="M16 22L8 37" strokeWidth="4"/>
      <Circle cx="23" cy="15" r="13" fill={t.accentRose}/>
      <Path d="M22 16Q30 15 25 11C18 6 11 19 21 22Q29 25 33 15" stroke={t.surface} fill="none" strokeWidth="3"/>
    </>;
    case '👑': return <Path d="M7 33L3 9 13 17 20 4 27 17 37 9 33 33ZM7 27H33" fill={t.honey} stroke={t.cocoa}/>;
    case '🙋':
    case '👩':
    case '👨':
    case '👵':
    case '👦':
    case '👧':
    case '🧒': return <>
      <Circle cx="20" cy="12" r="9" fill={t.brightGold}/>
      <Path d="M4 36Q5 23 20 23Q35 23 36 36Z" fill={symbol === '👧' || symbol === '👩' ? t.accentRose : t.accentCyan}/>
      <Path d="M17 11V12M23 11V12" strokeWidth="3"/>
    </>;
    case '🌧':
    case '🌧️': return <>
      <Path d="M10 24C1 24 0 11 10 11C15 0 28 3 29 11Q43 17 32 24Z" fill={t.shell}/>
      <Path d="M11 30L8 35M21 30L18 35M31 30L28 35" stroke={t.accentBlue} strokeWidth="4"/>
    </>;
  }
}

export const BadgeIcon = memo(function BadgeIcon({ symbol, size = 20 }: { symbol: string; size?: number }) {
  const toy = toys[symbol];
  if (toy) return <ToyIcon kind={toy} size={size}/>;
  const glyph = glyphs[symbol];
  if (glyph) return <PlayIcon kind={glyph} size={size}/>;
  if (symbol === '🌟') return <PrizeStar earned special size={size} />;
  const effect = effectIconKindForEmoji(symbol);
  if (effect) return <EffectIcon kind={effect} size={size} medal={symbol === '🥉' ? 'bronze' : symbol === '🥈' ? 'silver' : 'gold'} />;
  const slug = pictures[symbol];
  const image = slug && WORD_ART[slug]?.image;
  if (image) return <Image source={image} style={{ width: size, height: size }} resizeMode="contain" />;
  switch (symbol) {
    case '😴': return <RoomIcon kind="sleep" size={size}/>;
    case '🍽': return <RoomIcon kind="feed" size={size}/>;
    case '🧸': return <RoomIcon kind="play" size={size}/>;
    case '💬': return <PlayIcon kind="sound" size={size}/>;
    case '🐱': return <RoomIcon kind="cat" size={size}/>;
    case '☀': case '☀️': return <RoomIcon kind="wake" size={size}/>;
    case '🌙': case '🌗': case '💤': return <RoomIcon kind="sleep" size={size}/>;
    case '🎨': return <RoomIcon kind="room" size={size}/>;
    case '🔒': return <RoomIcon kind="lock" size={size}/>;
    case '🌿': return <FinaleIcon kind="leaf" size={size}/>;
    case '🌀': return <RoomIcon kind="play" toy={2} size={size}/>;
    case '🚪': return <PlayIcon kind="home" size={size}/>;
    case '🗺️': return <AtlasIcon size={size}/>;
  }
  const shape = accessory(symbol);
  return shape ? <Svg width={size} height={size} viewBox="0 0 40 40"><G stroke={t.lagoonEdge} strokeWidth="2.3" strokeLinejoin="round" strokeLinecap="round">{shape}</G></Svg>
    : <PlayIcon kind="spark" size={size}/>;
});

/** В забеге маленькая картинка справа отличает «Кот спит» от «Кот пьёт молоко». */
export function PhraseIcon({ symbols }: { symbols: string }) {
  const signs = Array.from(symbols).filter(symbol => symbol !== '\uFE0F');
  return <View style={s.phrase}>
    <BadgeIcon symbol={signs[0] ?? '📖'} size={27} />
    {signs.length > 1 && <View style={s.action}>
      <BadgeIcon symbol={signs[signs.length - 1]!} size={20} />
    </View>}
  </View>;
}

export function BadgeLabel({ symbol, size, style, children, ...rest }: TextProps & { symbol?: string; size?: number }) {
  if (!symbol) return <Text style={style} {...rest}>{children}</Text>;
  return <View style={s.row}>
    <BadgeIcon symbol={symbol} size={size} />
    <Text style={[s.text, style]} {...rest}>{children}</Text>
  </View>;
}

// Несколько игровых подсказок хранят значок первым словом в строке.
export function TipLabel({ children, ...rest }: TextProps & { children: string }) {
  const end = children.indexOf(' ');
  const token = children.slice(0, end);
  const icon = end > 0 && (toys[token] || glyphs[token] || ['🌿', '📦', '🔥', '🍭', '🍄', '🌀', '🚪'].includes(token));
  return <BadgeLabel {...rest} symbol={icon ? token : undefined} size={17}>{icon ? children.slice(end + 1) : children}</BadgeLabel>;
}

export function StarMeter({ value, total = value, size = 15, label }: { value: number; total?: number; size?: number; label?: string }) {
  return <View style={s.stars} accessibilityRole="text" accessibilityLabel={label ?? `Звёзды: ${value} из ${total}`}>
    {Array.from({ length: total }, (_, i) =>
      <PrizeStar key={i} earned={i < value} special={total === 4 && i === 3} size={size} />)}
  </View>;
}

const s = StyleSheet.create({
  phrase: { width: 43, height: 34 },
  action: { position: 'absolute', right: 0, bottom: 0 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flexShrink: 1, gap: 4, maxWidth: '100%' },
  text: { flexShrink: 1 },
  stars: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
});

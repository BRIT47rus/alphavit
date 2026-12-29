import React from 'react';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import { APP_THEME } from '../../utils/theme';

/**
 * Векторные иконки эффектов/наград/бонусов вместо системных эмодзи.
 * Общая палитра APP_THEME, единый стиль на всех экранах лабиринта.
 */
export type EffectIconKind =
  | 'fish'
  | 'bubble'
  | 'freeze'
  | 'slow'
  | 'heart'
  | 'wrong'
  | 'star'
  | 'gem'
  | 'wand'
  | 'parrot'
  | 'coin'
  | 'sparkle'
  | 'medal'
  | 'fire'
  | 'secret';

/** Эмодзи из старых тостов/наград → векторный вид иконки. */
export function effectIconKindForEmoji(emoji: string): EffectIconKind | null {
  switch (emoji) {
    case '🐟':
      return 'fish';
    case '🫧':
      return 'bubble';
    case '❄️':
      return 'freeze';
    case '⏳':
      return 'slow';
    case '❤️':
    case '💖':
      return 'heart';
    case '🙈':
      return 'wrong';
    case '🌟':
    case '⭐':
      return 'star';
    case '💎':
      return 'gem';
    case '🪄':
      return 'wand';
    case '🦜':
      return 'parrot';
    case '🪙':
      return 'coin';
    case '🥉':
    case '🥈':
    case '🥇':
      return 'medal';
    case '🔥':
      return 'fire';
    case '🤫':
      return 'secret';
    case '✨':
      return 'sparkle';
    default:
      return null;
  }
}

export default function EffectIcon({ kind, size, medal = 'gold' }: {
  kind: EffectIconKind; size: number; medal?: 'gold' | 'silver' | 'bronze';
}) {
  const s = size;
  return (
    <Svg width={s} height={s} viewBox="0 0 48 48">
      {kind === 'fish' && (
        <>
          <Path
            d="M 9 24 C 14 14 24 11 33 16 C 37 18 40 21 42 24 C 40 27 37 30 33 32 C 24 37 14 34 9 24 Z"
            fill={APP_THEME.accentBlue}
            stroke={APP_THEME.accentBlueDark}
            strokeWidth={2}
            strokeLinejoin="round"
          />
          <Path d="M 9 24 L 2.5 16.5 L 5.5 24 L 2.5 31.5 Z" fill={APP_THEME.accentBlueDark} />
          <Path
            d="M 22 14.5 Q 27 19 23 24"
            stroke={APP_THEME.accentPeriwinkle}
            strokeWidth={2}
            fill="none"
            strokeLinecap="round"
            opacity={0.8}
          />
          <Circle cx={33.5} cy={21} r={2.5} fill={APP_THEME.surface} />
          <Circle cx={34.3} cy={20.6} r={1.15} fill={APP_THEME.textOnColor} />
          <Circle cx={17} cy={21} r={1.2} fill={APP_THEME.surface} opacity={0.8} />
        </>
      )}

      {kind === 'bubble' && (
        <>
          <Circle
            cx={21}
            cy={27}
            r={14}
            fill={APP_THEME.accentCyan}
            opacity={0.22}
            stroke={APP_THEME.accentCyan}
            strokeWidth={2.5}
          />
          <Path
            d="M 12.5 22.5 Q 14.5 15 21.5 13.5"
            stroke={APP_THEME.surface}
            strokeWidth={3}
            strokeLinecap="round"
            fill="none"
            opacity={0.9}
          />
          <Circle
            cx={38}
            cy={12}
            r={4.5}
            fill={APP_THEME.accentCyan}
            opacity={0.35}
            stroke={APP_THEME.accentCyan}
            strokeWidth={1.5}
          />
          <Circle cx={39} cy={36} r={2.8} fill={APP_THEME.accentCyan} opacity={0.45} />
        </>
      )}

      {kind === 'freeze' && (
        <>
          <G stroke={APP_THEME.accentCyan} strokeWidth={3} strokeLinecap="round" fill="none">
            <Path d="M 24 5 V 43 M 9.5 14.5 L 38.5 33.5 M 38.5 14.5 L 9.5 33.5" />
            <Path d="M 24 5 L 20 9 M 24 5 L 28 9 M 24 43 L 20 39 M 24 43 L 28 39" strokeWidth={2} />
          </G>
          <Circle cx={24} cy={24} r={3.4} fill={APP_THEME.surface} stroke={APP_THEME.accentBlue} strokeWidth={2} />
        </>
      )}

      {kind === 'slow' && (
        <>
          <Path d="M 13 6.5 H 35 M 13 41.5 H 35" stroke={APP_THEME.accentDeepOrange} strokeWidth={3.5} strokeLinecap="round" />
          <Path
            d="M 15 8 C 15 18 22 20 24 24 C 22 28 15 30 15 40 H 33 C 33 30 26 28 24 24 C 26 20 33 18 33 8 Z"
            fill={APP_THEME.surfaceLight}
            stroke={APP_THEME.accentOrange}
            strokeWidth={2}
            strokeLinejoin="round"
          />
          <Path d="M 18.5 11.5 Q 24 15.5 29.5 11.5 Q 26 19 24 22.5 Q 22 19 18.5 11.5 Z" fill={APP_THEME.accentGold} />
          <Path d="M 17.5 37.5 Q 24 32 30.5 37.5 Z" fill={APP_THEME.accentGold} />
        </>
      )}

      {kind === 'heart' && (
        <>
          <Path
            d="M 24 42 C 18.5 36.5 5.5 28.5 5.5 17.5 C 5.5 10.8 10.8 6.5 16.5 6.5 C 20.3 6.5 23 8.6 24 11.6 C 25 8.6 27.7 6.5 31.5 6.5 C 37.2 6.5 42.5 10.8 42.5 17.5 C 42.5 28.5 29.5 36.5 24 42 Z"
            fill={APP_THEME.accentRed}
            stroke={APP_THEME.danger}
            strokeWidth={1.8}
            strokeLinejoin="round"
          />
          <Ellipse cx={15.5} cy={16} rx={4.2} ry={2.7} fill={APP_THEME.surface} opacity={0.45} transform="rotate(-30 15.5 16)" />
        </>
      )}

      {kind === 'wrong' && (
        <>
          <Circle cx={24} cy={24} r={19} fill={APP_THEME.accentRed} stroke={APP_THEME.danger} strokeWidth={2} />
          <Path d="M 16 16 L 32 32 M 32 16 L 16 32" stroke={APP_THEME.surface} strokeWidth={4} strokeLinecap="round" />
        </>
      )}

      {(kind === 'star' || kind === 'sparkle' || kind === 'secret') && (
        <>
          <Path
            d="M 24 4 L 29 19 L 44 24 L 29 29 L 24 44 L 19 29 L 4 24 L 19 19 Z"
            fill={kind === 'secret' ? APP_THEME.accentViolet : APP_THEME.accentGold}
            stroke={kind === 'secret' ? APP_THEME.accentIndigo : APP_THEME.goldTextDark}
            strokeWidth={1.6}
            strokeLinejoin="round"
          />
          <Path
            d="M 24 11 L 27 21 L 37 24 L 27 27 L 24 37 L 21 27 L 11 24 L 21 21 Z"
            fill={APP_THEME.accentYellow}
            opacity={0.85}
          />
          {kind === 'sparkle' && (
            <>
              <Circle cx={39} cy={9} r={2} fill={APP_THEME.accentYellow} />
              <Circle cx={8} cy={37} r={1.6} fill={APP_THEME.accentCyan} />
            </>
          )}
        </>
      )}

      {kind === 'gem' && (
        <>
          <Path
            d="M 14 10 H 34 L 42 21 L 24 42 L 6 21 Z"
            fill={APP_THEME.accentCyan}
            stroke={APP_THEME.accentBlueDark}
            strokeWidth={2}
            strokeLinejoin="round"
          />
          <Path
            d="M 14 10 L 19 21 L 24 42 M 34 10 L 29 21 L 24 42 M 6 21 H 42 M 19 21 H 29"
            stroke={APP_THEME.surface}
            strokeWidth={1.4}
            opacity={0.55}
            fill="none"
          />
        </>
      )}

      {kind === 'wand' && (
        <>
          <Path d="M 10 38 L 31 17" stroke={APP_THEME.goldTextDark} strokeWidth={4.6} strokeLinecap="round" />
          <Path d="M 10 38 L 31 17" stroke={APP_THEME.accentGold} strokeWidth={2.5} strokeLinecap="round" />
          <Path
            d="M 36 5 L 38.5 11.5 L 45 14 L 38.5 16.5 L 36 23 L 33.5 16.5 L 27 14 L 33.5 11.5 Z"
            fill={APP_THEME.accentYellow}
            stroke={APP_THEME.accentGold}
            strokeWidth={1.2}
            strokeLinejoin="round"
          />
          <Circle cx={12} cy={17} r={1.6} fill={APP_THEME.accentYellow} />
          <Circle cx={38} cy={35} r={1.3} fill={APP_THEME.accentYellow} />
        </>
      )}

      {kind === 'parrot' && (
        <>
          <Path
            d="M 14 39 Q 7 32 10 24 Q 12 18 19 15.5 Q 14 13.5 12.5 10 Q 19 8.5 24 12.5 Q 30 10.5 34.5 15.5 Q 39.5 22 36.5 31 Q 33.5 38 26.5 39 Q 21 40 15.5 38 Z"
            fill={APP_THEME.accentGreen}
            stroke={APP_THEME.accentSeaGreen}
            strokeWidth={2}
            strokeLinejoin="round"
          />
          <Path d="M 34 19 Q 42 20 40.5 26 Q 36.5 25.5 33 23.5 Z" fill={APP_THEME.accentOrange} stroke={APP_THEME.accentDeepOrange} strokeWidth={1.2} />
          <Circle cx={29} cy={18} r={2.5} fill={APP_THEME.surface} />
          <Circle cx={29.6} cy={18} r={1.2} fill={APP_THEME.textOnColor} />
          <Path d="M 19 27 Q 26 24 31 29 Q 26 34 20 32 Z" fill={APP_THEME.accentEmerald} opacity={0.9} />
          <Path
            d="M 15 38 Q 10 43 6 40 M 17 40 Q 13 45 9 44"
            stroke={APP_THEME.accentRed}
            strokeWidth={2.6}
            strokeLinecap="round"
            fill="none"
          />
        </>
      )}

      {kind === 'coin' && (
        <>
          <Circle cx={24} cy={24} r={18} fill={APP_THEME.accentGold} stroke={APP_THEME.goldTextDark} strokeWidth={2.5} />
          <Circle cx={24} cy={24} r={13} fill="none" stroke={APP_THEME.accentYellow} strokeWidth={1.6} opacity={0.85} />
          <Path
            d="M 24 12 L 28 20 L 37 21.2 L 30 27.2 L 32 36 L 24 31.5 L 16 36 L 18 27.2 L 11 21.2 L 20 20 Z"
            fill={APP_THEME.accentYellow}
            stroke={APP_THEME.goldTextDark}
            strokeWidth={1.1}
            strokeLinejoin="round"
          />
        </>
      )}

      {kind === 'medal' && (
        <>
          <Path d="M 14 4 L 21 19 L 27 19 L 34 4" stroke={APP_THEME.accentBlue} strokeWidth={5.5} fill="none" strokeLinejoin="round" />
          <Path d="M 34 4 L 27 19 L 21 19 L 14 4" stroke={APP_THEME.accentRed} strokeWidth={3} fill="none" strokeLinejoin="round" />
          <Circle cx={24} cy={30} r={12.5}
            fill={medal === 'silver' ? APP_THEME.shell : medal === 'bronze' ? APP_THEME.toffee : APP_THEME.accentGold}
            stroke={medal === 'silver' ? APP_THEME.lagoon : APP_THEME.goldTextDark} strokeWidth={2} />
          <Circle cx={24} cy={30} r={7.5}
            fill={medal === 'silver' ? APP_THEME.surface : medal === 'bronze' ? APP_THEME.biscuit : APP_THEME.accentYellow}
            opacity={0.75} />
        </>
      )}

      {kind === 'fire' && (
        <>
          <Path
            d="M 25 4 Q 33 14 31 21 Q 36 19 37 15 Q 43 24 39 34 Q 35 43 24 43 Q 13 43 9.5 34 Q 7 27 12 19 Q 13 26 17 28 Q 14 16 25 4 Z"
            fill={APP_THEME.accentOrange}
            stroke={APP_THEME.accentDeepOrange}
            strokeWidth={1.8}
            strokeLinejoin="round"
          />
          <Path
            d="M 24 21 Q 31 29 28 36 Q 26 41 24 41 Q 21 41 19 36 Q 17 30 24 21 Z"
            fill={APP_THEME.accentGold}
          />
        </>
      )}
    </Svg>
  );
}

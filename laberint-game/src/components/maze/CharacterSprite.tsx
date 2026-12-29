import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { APP_THEME } from '../../utils/theme';
import type { CatSkinId } from '../../data/catSkins';

/**
 * Векторные анимированные персонажи лабиринта (кот, пёс, призрак).
 * Нарисованы через react-native-svg, анимация - кодом через Animated
 * (без спрайт-листов и растровых ассетов). Позицию/разворот задаёт
 * родитель (catAnim/dogAnim), компонент отвечает только за состояние:
 *
 *   idle / walk / run / happy / sad / frozen / rest / chase / float / fade
 *
 * «Уменьшить движение» оставляет статичную позу. Цвета - только APP_THEME.
 */
export type CharacterKind = 'cat' | 'dog' | 'ghost';
export type CharacterState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'happy'
  | 'sad'
  | 'frozen'
  | 'rest'
  | 'chase'
  | 'float'
  | 'fade';

type Props = {
  kind: CharacterKind;
  state?: CharacterState;
  /** Размер фишки (клетка поля), px. */
  size: number;
  reduceMotion?: boolean;
  /** Дополнительный разворот по горизонтали (-1 / 1). */
  facing?: number;
  /** Костюм кота из гардероба (для kind="cat"). */
  skin?: CatSkinId;
};

type Motion = {
  /** Половина цикла (мс); 0 - без движения. */
  half: number;
  /** Амплитуда покачивания вверх, px. */
  bob: number;
  /** Амплитуда шага лап, px. */
  leg: number;
  /** Амплитуда виляния хвоста, градусы. */
  tail: number;
  /** Базовый наклон корпуса, градусы. */
  tiltBase: number;
  /** Покачивание наклона, градусы. */
  tiltAmp: number;
  /** Покачивание головы, градусы. */
  headSway: number;
  /** Прозрачность для призрака (от / до). */
  opacity?: [number, number];
  /** Моргание глаз (только спокойные состояния). */
  blink: boolean;
};

function motionFor(kind: CharacterKind, state: CharacterState, size: number): Motion {
  const base: Motion = {
    half: 1300,
    bob: size * 0.035,
    leg: 0,
    tail: 11,
    tiltBase: 0,
    tiltAmp: 1.5,
    headSway: 1.5,
    blink: true,
  };

  if (kind === 'ghost') {
    if (state === 'chase') {
      return {
        ...base,
        half: 330,
        bob: size * 0.055,
        tail: 0,
        tiltBase: 5,
        tiltAmp: 4,
        headSway: 0,
        opacity: [0.86, 1],
        blink: false,
      };
    }
    if (state === 'fade') {
      return {
        ...base,
        half: 1200,
        bob: size * 0.02,
        tail: 0,
        tiltBase: 0,
        tiltAmp: 1,
        headSway: 0,
        opacity: [0.28, 0.52],
        blink: false,
      };
    }
    return {
      ...base,
      half: 950,
      bob: size * 0.06,
      tail: 0,
      tiltBase: -2,
      tiltAmp: 3,
      headSway: 0,
      opacity: [0.72, 0.95],
      blink: false,
    };
  }

  switch (state) {
    case 'walk':
      return {
        ...base,
        half: 280,
        bob: size * 0.055,
        leg: size * 0.085,
        tail: 14,
        tiltAmp: 2.5,
        headSway: 2,
      };
    case 'run':
    case 'chase':
      return {
        ...base,
        half: 170,
        bob: size * 0.085,
        leg: size * 0.13,
        tail: 20,
        tiltBase: kind === 'dog' ? 5 : 4,
        tiltAmp: 4,
        headSway: 3,
        blink: false,
      };
    case 'happy':
      return {
        ...base,
        half: 260,
        bob: size * 0.16,
        leg: size * 0.05,
        tail: 26,
        tiltAmp: 7,
        headSway: 5,
        blink: false,
      };
    case 'sad':
      return {
        ...base,
        half: 950,
        bob: size * 0.02,
        tail: 4,
        tiltAmp: 1.2,
        headSway: 1,
        blink: false,
      };
    case 'rest':
      return {
        ...base,
        half: 1500,
        bob: size * 0.035,
        tail: 3,
        tiltAmp: 0.6,
        headSway: 0.5,
        blink: false,
      };
    case 'frozen':
      return {
        ...base,
        half: 0,
        bob: 0,
        tail: 0,
        tiltAmp: 0,
        headSway: 0,
        blink: false,
      };
    default:
      return base;
  }
}

/* ─── КОТ ─────────────────────────────────────────────── */

function CatTail() {
  const puffs: { cx: number; cy: number; r: number; tip?: boolean }[] = [
    { cx: 66, cy: 79, r: 4.8 },
    { cx: 72.5, cy: 79.2, r: 5.2 },
    { cx: 78.5, cy: 76.5, r: 5.0 },
    { cx: 83, cy: 71, r: 4.8 },
    { cx: 85.3, cy: 64.2, r: 4.6 },
    { cx: 84.8, cy: 57.4, r: 4.3 },
    { cx: 82, cy: 51.2, r: 4.0 },
    { cx: 78, cy: 46.8, r: 3.9, tip: true },
    { cx: 73.5, cy: 46.2, r: 3.7, tip: true },
  ];
  return (
    <Svg width="100%" height="100%" viewBox="59 40 34 48">
      {/* Тёмный пушистый контур облачком */}
      <G fill={APP_THEME.accentDeepOrange}>
        {puffs.map((p, i) => (
          <Circle key={`to-${i}`} cx={p.cx} cy={p.cy} r={p.r + 1.2} />
        ))}
      </G>
      {/* Основной пушистый объём */}
      <Path
        d="M 61 78 C 72 81 80 75 83 63 C 84 55 81.5 49 76.5 47.5"
        fill="none"
        stroke={APP_THEME.accentOrange}
        strokeWidth={5.4}
        strokeLinecap="round"
      />
      <G>
        {puffs.map((p, i) => (
          <Circle
            key={`ti-${i}`}
            cx={p.cx}
            cy={p.cy}
            r={p.r}
            fill={p.tip ? APP_THEME.surfaceLight : APP_THEME.accentOrange}
          />
        ))}
      </G>
      {/* Полоски на хвосте */}
      <Path
        d="M 74 78.5 Q 77.5 76.5 78.5 73 M 82.8 69.5 Q 85.4 66.4 85.4 62.5 M 83 55.5 Q 84 52.8 82.3 50.2"
        fill="none"
        stroke={APP_THEME.accentDeepOrange}
        strokeWidth={2.1}
        strokeLinecap="round"
        opacity={0.9}
      />
    </Svg>
  );
}

function CatBody({ skin }: { skin: CatSkinId }) {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 100 100">
      <Ellipse
        cx={27}
        cy={83}
        rx={7}
        ry={4.5}
        fill={APP_THEME.accentOrange}
        stroke={APP_THEME.accentDeepOrange}
        strokeWidth={1.2}
      />
      <Ellipse
        cx={73}
        cy={83}
        rx={7}
        ry={4.5}
        fill={APP_THEME.accentOrange}
        stroke={APP_THEME.accentDeepOrange}
        strokeWidth={1.2}
      />
      <Ellipse
        cx={50}
        cy={65}
        rx={24}
        ry={19.5}
        fill={APP_THEME.accentOrange}
        stroke={APP_THEME.accentDeepOrange}
        strokeWidth={1.6}
      />
      {/* Пушистая грудка и животик */}
      <Path
        d="M 50 56 C 42 56 36 63 36 72 C 37 80 43 85 50 85 C 57 85 63 80 64 72 C 64 63 58 56 50 56 Z"
        fill={APP_THEME.surfaceLight}
      />
      <Path
        d="M 37 65 Q 39 68 36 71 M 63 65 Q 61 68 64 71 M 41 78 Q 44 80 42 83 M 59 78 Q 56 80 58 83"
        stroke={APP_THEME.accentOrange}
        strokeWidth={1.3}
        strokeLinecap="round"
        fill="none"
        opacity={0.7}
      />
      {/* Пушистый воротничок на грудке */}
      <Path
        d="M 35 67 Q 38.5 73 42.5 68.5 Q 45.5 77 50 70.5 Q 54.5 77 57.5 68.5 Q 61.5 73 65 67 Z"
        fill={APP_THEME.surfaceLight}
        stroke={APP_THEME.accentDeepOrange}
        strokeWidth={1.1}
        strokeLinejoin="round"
      />
      {/* Полоски на боках */}
      <Path
        d="M 28 60 L 35 62.5 M 26 65 L 34 67.5 M 72 60 L 65 62.5 M 74 65 L 66 67.5"
        stroke={APP_THEME.accentDeepOrange}
        strokeWidth={2.4}
        strokeLinecap="round"
        fill="none"
        opacity={0.85}
      />
      {/* Розовый ошейник с золотым бубенчиком (его заменяют шарф и скафандр) */}
      {skin !== 'scarf' && skin !== 'astro' ? (
        <>
          <Path
            d="M 34 59.5 Q 50 68 66 59.5"
            fill="none"
            stroke={APP_THEME.accentRose}
            strokeWidth={4}
            strokeLinecap="round"
          />
          <Circle cx={50} cy={65} r={3.1} fill={APP_THEME.accentGold} stroke={APP_THEME.goldTextDark} strokeWidth={1} />
          <Circle cx={49} cy={64} r={0.9} fill={APP_THEME.surface} opacity={0.85} />
        </>
      ) : null}
      <CatBodyAccessory skin={skin} />
    </Svg>
  );
}

/** Костюмы на теле/в лапках: палочка волшебника, скафандр, шарф, галстук-бабочка. */
function CatBodyAccessory({ skin }: { skin: CatSkinId }) {
  if (skin === 'wizard') {
    return (
      <G>
        {/* Волшебная палочка с искорками */}
        <G transform="rotate(-20 78 66)">
          <Rect x={74} y={58} width={2.8} height={22} rx={1.4} fill={APP_THEME.goldTextDark} />
          <Rect x={74} y={58} width={1.1} height={22} rx={0.55} fill={APP_THEME.accentGold} />
          <Path
            d="M 75.4 52.5 L 77.4 57.2 L 82 59.1 L 77.4 61 L 75.4 65.8 L 73.4 61 L 68.8 59.1 L 73.4 57.2 Z"
            fill={APP_THEME.accentGold}
            stroke={APP_THEME.goldTextDark}
            strokeWidth={0.8}
            strokeLinejoin="round"
          />
        </G>
        <Circle cx={86} cy={51} r={1.3} fill={APP_THEME.accentYellow} />
        <Circle cx={68} cy={50} r={1} fill={APP_THEME.accentYellow} />
        <Circle cx={79} cy={46} r={0.8} fill={APP_THEME.accentYellow} opacity={0.8} />
      </G>
    );
  }
  if (skin === 'astro') {
    return (
      <G>
        {/* Воротник скафандра и эмблема */}
        <Ellipse
          cx={50}
          cy={62}
          rx={20}
          ry={4.6}
          fill={APP_THEME.accentBlue}
          stroke={APP_THEME.accentPeriwinkle}
          strokeWidth={1.4}
        />
        <Circle cx={50} cy={72} r={5.2} fill={APP_THEME.accentCyan} stroke={APP_THEME.accentBlue} strokeWidth={1.2} />
        <Circle cx={50} cy={72} r={2.2} fill={APP_THEME.accentGold} />
        <Circle cx={60} cy={78} r={1.2} fill={APP_THEME.accentYellow} />
        <Circle cx={40} cy={78} r={1} fill={APP_THEME.accentYellow} />
        <Path
          d="M 39 79 Q 44 82 47 80 M 61 79 Q 56 82 53 80"
          stroke={APP_THEME.accentPeriwinkle}
          strokeWidth={1.4}
          strokeLinecap="round"
          fill="none"
          opacity={0.8}
        />
      </G>
    );
  }
  if (skin === 'scarf') {
    return (
      <G>
        {/* Тёплый полосатый шарф с кисточками */}
        <Path
          d="M 33 58 Q 50 67 67 58 L 66 65 Q 50 74 34 65 Z"
          fill={APP_THEME.accentRed}
          stroke={APP_THEME.goldTextDark}
          strokeWidth={1.2}
          strokeLinejoin="round"
        />
        <Path
          d="M 42 62 Q 43 65 42 68 M 50 64 Q 51 67 50 71 M 58 62 Q 59 65 58 68"
          stroke={APP_THEME.accentGold}
          strokeWidth={2}
          strokeLinecap="round"
          fill="none"
          opacity={0.75}
        />
        <Path
          d="M 60 63 Q 69 63 69 75 L 65 84 Q 60 80 59 72 Z"
          fill={APP_THEME.accentRed}
          stroke={APP_THEME.goldTextDark}
          strokeWidth={1.2}
          strokeLinejoin="round"
        />
        <Path
          d="M 62 66 Q 65 66 65 71 M 61 74 L 65 79"
          stroke={APP_THEME.accentGold}
          strokeWidth={1.8}
          strokeLinecap="round"
          fill="none"
          opacity={0.75}
        />
        <Path
          d="M 63 84 L 63 87 M 65.5 83 L 65.5 86 M 68 81 L 68 84"
          stroke={APP_THEME.accentGold}
          strokeWidth={1.2}
          strokeLinecap="round"
          fill="none"
        />
      </G>
    );
  }
  if (skin === 'tophat') {
    return (
      <G>
        {/* Галстук-бабочка джентльмена */}
        <Path d="M 50 68 L 42.5 64 L 42.5 72 Z" fill={APP_THEME.accentRed} />
        <Path d="M 50 68 L 57.5 64 L 57.5 72 Z" fill={APP_THEME.accentRed} />
        <Circle cx={50} cy={68} r={2.4} fill={APP_THEME.accentRose} stroke={APP_THEME.goldTextDark} strokeWidth={0.8} />
      </G>
    );
  }
  return null;
}

function CatLegs({ side }: { side: 'left' | 'right' }) {
  const x = side === 'left' ? 34 : 54;
  const cx = side === 'left' ? 39.5 : 60.5;
  return (
    <Svg width="100%" height="100%" viewBox="0 0 100 100">
      <Rect
        x={x}
        y={72}
        width={11}
        height={18}
        rx={5.5}
        fill={APP_THEME.accentOrange}
        stroke={APP_THEME.accentDeepOrange}
        strokeWidth={1.4}
      />
      <Ellipse
        cx={cx}
        cy={88}
        rx={6}
        ry={3.8}
        fill={APP_THEME.surfaceLight}
        stroke={APP_THEME.accentDeepOrange}
        strokeWidth={1.1}
      />
      {/* Пальчики на лапке */}
      <Path
        d={`M ${cx - 2.4} 87 L ${cx - 2.4} 89.6 M ${cx} 87.4 L ${cx} 90.2 M ${cx + 2.4} 87 L ${cx + 2.4} 89.6`}
        stroke={APP_THEME.accentDeepOrange}
        strokeWidth={0.9}
        strokeLinecap="round"
        fill="none"
        opacity={0.6}
      />
    </Svg>
  );
}

function CatEye({ cx, cy, frozen, sad }: { cx: number; cy: number; frozen: boolean; sad: boolean }) {
  return (
    <G>
      {/* Склера и тонкий контур */}
      <Ellipse
        cx={cx}
        cy={cy}
        rx={frozen ? 5.6 : 5.0}
        ry={frozen ? 5.9 : 5.4}
        fill={APP_THEME.surfaceLight}
        stroke={APP_THEME.textOnColor}
        strokeWidth={1.35}
      />
      {/* Янтарная радужка */}
      <Ellipse
        cx={cx}
        cy={cy + 0.2}
        rx={frozen ? 3.9 : 3.45}
        ry={frozen ? 4.2 : 3.85}
        fill={APP_THEME.accentGold}
      />
      {/* Узкий вертикальный зрачок (в испуге — расширен) */}
      <Ellipse
        cx={cx}
        cy={cy + 0.3}
        rx={frozen ? 2.0 : 1.2}
        ry={frozen ? 2.5 : 2.75}
        fill={APP_THEME.textOnColor}
      />
      {/* Блики */}
      <Circle cx={cx - 1.5} cy={cy - 1.6} r={1.3} fill={APP_THEME.surface} />
      <Circle cx={cx + 1.3} cy={cy + 1.45} r={0.62} fill={APP_THEME.surface} opacity={0.9} />
      {sad && (
        <Ellipse cx={cx + 0.7} cy={cy + 2.55} rx={1.35} ry={0.62} fill={APP_THEME.surface} opacity={0.8} />
      )}
    </G>
  );
}

function CatFace({ state, blinkOn, skin }: { state: CharacterState; blinkOn: boolean; skin: CatSkinId }) {
  const happy = state === 'happy';
  const sad = state === 'sad';
  const rest = state === 'rest';
  const frozen = state === 'frozen';
  const eyesClosed = rest || blinkOn;

  return (
    <>
      {/* Пушистые щёчки с прядками */}
      <Path
        d="M 27 35 C 20 35 17 37 17 39.5 C 13.5 40.5 14 43.5 18 44.5 C 13.5 46.5 15 49.5 19.5 50 C 16 52.5 18.5 55 23 54.5 C 21.5 57.5 25.5 59 29 57 Z"
        fill={APP_THEME.accentOrange}
        stroke={APP_THEME.accentDeepOrange}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      <Path
        d="M 73 35 C 80 35 83 37 83 39.5 C 86.5 40.5 86 43.5 82 44.5 C 86.5 46.5 85 49.5 80.5 50 C 84 52.5 81.5 55 77 54.5 C 78.5 57.5 74.5 59 71 57 Z"
        fill={APP_THEME.accentOrange}
        stroke={APP_THEME.accentDeepOrange}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      <Path
        d="M 21.5 41.5 Q 24.5 42.8 27 42 M 20.5 46.5 Q 24 47.8 27.5 47 M 22.5 51.5 Q 25.5 52.2 28 51.2 M 78.5 41.5 Q 75.5 42.8 73 42 M 79.5 46.5 Q 76 47.8 72.5 47 M 77.5 51.5 Q 74.5 52.2 72 51.2"
        stroke={APP_THEME.accentDeepOrange}
        strokeWidth={1.2}
        strokeLinecap="round"
        fill="none"
        opacity={0.55}
      />
      {/* Ушки с кисточками */}
      <Path
        d="M 25 31 C 21 22 21 13 23 8 C 31 10 40 15 45 21 Z"
        fill={APP_THEME.accentOrange}
        stroke={APP_THEME.accentDeepOrange}
        strokeWidth={1.7}
        strokeLinejoin="round"
      />
      <Path
        d="M 75 31 C 79 22 79 13 77 8 C 69 10 60 15 55 21 Z"
        fill={APP_THEME.accentOrange}
        stroke={APP_THEME.accentDeepOrange}
        strokeWidth={1.7}
        strokeLinejoin="round"
      />
      <Path
        d="M 27.5 27 C 25 21 25 15 26 12.5 C 31 14 37 17.5 40.5 21.5 Z"
        fill={APP_THEME.accentRose}
        opacity={0.78}
      />
      <Path
        d="M 72.5 27 C 75 21 75 15 74 12.5 C 69 14 63 17.5 59.5 21.5 Z"
        fill={APP_THEME.accentRose}
        opacity={0.78}
      />
      <Path
        d="M 25 13 L 27.5 16 M 24.5 18 L 27 20.5 M 27.5 21.5 Q 30.5 19 34 19.5 M 75 13 L 72.5 16 M 75.5 18 L 73 20.5 M 72.5 21.5 Q 69.5 19 66 19.5"
        stroke={APP_THEME.surfaceLight}
        strokeWidth={1.3}
        strokeLinecap="round"
        fill="none"
        opacity={0.8}
      />
      {/* Голова */}
      <Ellipse
        cx={50}
        cy={37.5}
        rx={29}
        ry={25}
        fill={APP_THEME.accentOrange}
        stroke={APP_THEME.accentDeepOrange}
        strokeWidth={1.7}
      />
      {/* Хохолок на макушке */}
      <Path
        d="M 43 14.5 Q 45.5 9.5 48.5 13.5 Q 50 7 52 13.5 Q 55 9.5 57 14.5 Z"
        fill={APP_THEME.accentOrange}
        stroke={APP_THEME.accentDeepOrange}
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
      {/* Мягкий блик на шерсти */}
      <Ellipse
        cx={39}
        cy={22}
        rx={8.5}
        ry={3.8}
        fill={APP_THEME.surface}
        opacity={0.16}
        transform="rotate(-24 39 22)"
      />
      {/* Полоски на лбу */}
      <Path
        d="M 50 14 L 50 21.5 M 43.5 15 L 45 22 M 56.5 15 L 55 22 M 37.5 17.5 L 40 23.5 M 62.5 17.5 L 60 23.5"
        stroke={APP_THEME.accentDeepOrange}
        strokeWidth={2.2}
        strokeLinecap="round"
        fill="none"
      />
      {/* Мордочка с пушистыми бочками */}
      <Path
        d="M 34 47 Q 31 48 34 50 Q 32 52 36 52 Z"
        fill={APP_THEME.surfaceLight}
      />
      <Path
        d="M 66 47 Q 69 48 66 50 Q 68 52 64 52 Z"
        fill={APP_THEME.surfaceLight}
      />
      <Ellipse cx={50} cy={48} rx={17} ry={11.5} fill={APP_THEME.surfaceLight} />
      {/* Щёчки-полосочки */}
      <Path
        d="M 25.5 44 L 29.5 45 M 25 48.5 L 29 49.2 M 74.5 44 L 70.5 45 M 75 48.5 L 71 49.2"
        stroke={APP_THEME.accentDeepOrange}
        strokeWidth={1.4}
        strokeLinecap="round"
        fill="none"
        opacity={0.55}
      />
      {/* Румянец */}
      <Ellipse cx={28.5} cy={46} rx={4.2} ry={2.7} fill={APP_THEME.accentPink} opacity={0.4} />
      <Ellipse cx={71.5} cy={46} rx={4.2} ry={2.7} fill={APP_THEME.accentPink} opacity={0.4} />
      {/* Усы */}
      <Path
        d="M 25 42 Q 19 41 14 39 M 24 46.5 Q 17 46.5 12 46.5 M 25 51 Q 19 52.5 15 54.5 M 75 42 Q 81 41 86 39 M 76 46.5 Q 83 46.5 88 46.5 M 75 51 Q 81 52.5 85 54.5"
        stroke={APP_THEME.textSecondary}
        strokeWidth={1.1}
        strokeLinecap="round"
        opacity={0.5}
        fill="none"
      />
      {/* Точки усов */}
      <Circle cx={41} cy={47.5} r={0.8} fill={APP_THEME.accentDeepOrange} opacity={0.45} />
      <Circle cx={43} cy={50.2} r={0.8} fill={APP_THEME.accentDeepOrange} opacity={0.45} />
      <Circle cx={59} cy={47.5} r={0.8} fill={APP_THEME.accentDeepOrange} opacity={0.45} />
      <Circle cx={57} cy={50.2} r={0.8} fill={APP_THEME.accentDeepOrange} opacity={0.45} />
      {/* Глаза по настроению */}
      {happy ? (
        <>
          <Path d="M 34 37.8 Q 39.5 31.8 45 37.8" stroke={APP_THEME.textOnColor} strokeWidth={2.5} strokeLinecap="round" fill="none" />
          <Path d="M 55 37.8 Q 60.5 31.8 66 37.8" stroke={APP_THEME.textOnColor} strokeWidth={2.5} strokeLinecap="round" fill="none" />
          <Path d="M 34 37.8 L 32.3 36 M 66 37.8 L 67.7 36" stroke={APP_THEME.textOnColor} strokeWidth={1.6} strokeLinecap="round" fill="none" />
        </>
      ) : eyesClosed ? (
        <>
          <Path d="M 34.2 37 Q 39.5 40.8 44.8 37" stroke={APP_THEME.textOnColor} strokeWidth={2.3} strokeLinecap="round" fill="none" />
          <Path d="M 55.2 37 Q 60.5 40.8 65.8 37" stroke={APP_THEME.textOnColor} strokeWidth={2.3} strokeLinecap="round" fill="none" />
        </>
      ) : (
        <>
          <CatEye cx={39.5} cy={36.5} frozen={frozen} sad={sad} />
          <CatEye cx={60.5} cy={36.5} frozen={frozen} sad={sad} />
          {sad && (
            <>
              <Path
                d="M 32.5 30.5 L 43 33.4 M 67.5 30.5 L 57 33.4"
                stroke={APP_THEME.accentDeepOrange}
                strokeWidth={2}
                strokeLinecap="round"
                fill="none"
              />
              <Path
                d="M 32 45.5 Q 30 49.5 32 51.5 Q 34 49.5 32 45.5 Z"
                fill={APP_THEME.accentCyan}
                opacity={0.8}
              />
            </>
          )}
        </>
      )}
      {/* Носик-сердечко */}
      <Path
        d="M 47.6 42.6 Q 50 41.4 52.4 42.6 Q 51.6 45.6 50 46.4 Q 48.4 45.6 47.6 42.6 Z"
        fill={APP_THEME.accentPink}
        stroke={APP_THEME.accentRose}
        strokeWidth={0.8}
      />
      <Ellipse cx={49} cy={43.3} rx={0.8} ry={0.5} fill={APP_THEME.surface} opacity={0.85} />
      {/* Ротик */}
      {happy ? (
        <>
          <Path
            d="M 42 47.5 Q 50 58 58 47.5 Q 50 50.5 42 47.5 Z"
            fill={APP_THEME.accentRose}
            stroke={APP_THEME.textOnColor}
            strokeWidth={1.2}
            strokeLinejoin="round"
          />
          <Ellipse cx={50} cy={51.6} rx={3.1} ry={2.2} fill={APP_THEME.accentPink} />
        </>
      ) : sad ? (
        <Path d="M 45 51.5 Q 50 47 55 51.5" stroke={APP_THEME.textOnColor} strokeWidth={1.6} strokeLinecap="round" fill="none" />
      ) : frozen ? (
        <Ellipse cx={50} cy={50.5} rx={2.1} ry={2.6} fill={APP_THEME.textOnColor} opacity={0.82} />
      ) : (
        <>
          <Path
            d="M 44 47.6 Q 50 54.5 56 47.6 Q 50 50 44 47.6 Z"
            fill={APP_THEME.accentRose}
            opacity={0.85}
            stroke={APP_THEME.textOnColor}
            strokeWidth={1.1}
            strokeLinejoin="round"
          />
          <Ellipse cx={50} cy={50.3} rx={2.3} ry={1.4} fill={APP_THEME.accentPink} />
          <Path d="M 50 46 L 50 47.4" stroke={APP_THEME.textOnColor} strokeWidth={1.1} strokeLinecap="round" fill="none" />
        </>
      )}
      <CatHeadAccessory skin={skin} />
    </>
  );
}

/** Костюмы на голове: короны, шляпы, шлем, бант и монокль. */
function CatHeadAccessory({ skin }: { skin: CatSkinId }) {
  if (skin === 'crown') {
    return (
      <G>
        <Path
          d="M 37 15.5 L 35.5 5 L 43 10 L 50 2 L 57 10 L 64.5 5 L 63 15.5 Z"
          fill={APP_THEME.accentGold}
          stroke={APP_THEME.goldTextDark}
          strokeWidth={1.5}
          strokeLinejoin="round"
        />
        <Path
          d="M 38 14.5 Q 50 17 62 14.5"
          fill="none"
          stroke={APP_THEME.goldTextDark}
          strokeWidth={1.1}
          opacity={0.6}
        />
        <Circle cx={35.5} cy={4.5} r={1.8} fill={APP_THEME.accentGold} stroke={APP_THEME.goldTextDark} strokeWidth={1} />
        <Circle cx={50} cy={1.8} r={2} fill={APP_THEME.accentGold} stroke={APP_THEME.goldTextDark} strokeWidth={1} />
        <Circle cx={64.5} cy={4.5} r={1.8} fill={APP_THEME.accentGold} stroke={APP_THEME.goldTextDark} strokeWidth={1} />
        <Circle cx={50} cy={11.2} r={1.9} fill={APP_THEME.accentRed} stroke={APP_THEME.goldTextDark} strokeWidth={0.7} />
        <Circle cx={43.2} cy={11.8} r={1.3} fill={APP_THEME.accentCyan} />
        <Circle cx={56.8} cy={11.8} r={1.3} fill={APP_THEME.accentCyan} />
      </G>
    );
  }
  if (skin === 'wizard') {
    return (
      <G>
        {/* Остроконечная шляпа волшебника со звёздами */}
        <Path
          d="M 50 1.5 Q 56 7 61 12 Q 66 15 68 16.5 Q 50 20.5 32 16.5 Q 36 14.5 41 11 Q 46 7 50 1.5 Z"
          fill={APP_THEME.accentPurple}
          stroke={APP_THEME.accentIndigo}
          strokeWidth={1.6}
          strokeLinejoin="round"
        />
        <Path
          d="M 33 15.2 Q 50 19 67 15.2"
          stroke={APP_THEME.accentGold}
          strokeWidth={2.2}
          fill="none"
          strokeLinecap="round"
        />
        <Path
          d="M 50 1.5 Q 55 6 59 11"
          stroke={APP_THEME.accentViolet}
          strokeWidth={1}
          fill="none"
          opacity={0.65}
        />
        <Path
          d="M 46 10 L 47 12.5 L 49.5 13.5 L 47 14.5 L 46 17 L 45 14.5 L 42.5 13.5 L 45 12.5 Z"
          fill={APP_THEME.accentYellow}
        />
        <Circle cx={54.5} cy={8.5} r={1} fill={APP_THEME.accentYellow} />
        <Circle cx={40} cy={14.5} r={0.9} fill={APP_THEME.accentYellow} />
        <Circle cx={58} cy={13.5} r={0.8} fill={APP_THEME.accentYellow} />
      </G>
    );
  }
  if (skin === 'pirate') {
    return (
      <G>
        {/* Пиратская треуголка с черепом */}
        <Path
          d="M 30 16 C 33 5 42 2 50 2 C 58 2 67 5 70 16 C 63 12.5 56 13 50 14 C 44 13 37 12.5 30 16 Z"
          fill={APP_THEME.textOnColor}
          stroke={APP_THEME.accentGold}
          strokeWidth={1.6}
          strokeLinejoin="round"
        />
        <Path
          d="M 32.5 14.8 Q 50 17.5 67.5 14.8"
          fill="none"
          stroke={APP_THEME.accentGold}
          strokeWidth={2}
          strokeLinecap="round"
        />
        <Circle cx={50} cy={8.8} r={3} fill={APP_THEME.surface} />
        <Circle cx={48.7} cy={8.8} r={0.8} fill={APP_THEME.textOnColor} />
        <Circle cx={51.3} cy={8.8} r={0.8} fill={APP_THEME.textOnColor} />
        <Path
          d="M 48.5 11.5 L 51.5 11.5 M 45 5.5 L 55 12 M 55 5.5 L 45 12"
          stroke={APP_THEME.accentGold}
          strokeWidth={1}
          strokeLinecap="round"
          fill="none"
          opacity={0.8}
        />
      </G>
    );
  }
  if (skin === 'astro') {
    return (
      <G>
        {/* Прозрачный шлем космонавта */}
        <Ellipse cx={50} cy={36} rx={38} ry={34} fill={APP_THEME.accentCyan} opacity={0.14} />
        <Ellipse cx={50} cy={36} rx={38} ry={34} fill="none" stroke={APP_THEME.accentBlue} strokeWidth={2} opacity={0.7} />
        <Path
          d="M 22 26 Q 28 10 44 6"
          fill="none"
          stroke={APP_THEME.surface}
          strokeWidth={3}
          strokeLinecap="round"
          opacity={0.55}
        />
        <Path
          d="M 26 20 Q 32 10 42 8"
          fill="none"
          stroke={APP_THEME.surface}
          strokeWidth={1.4}
          strokeLinecap="round"
          opacity={0.45}
        />
      </G>
    );
  }
  if (skin === 'tophat') {
    return (
      <G>
        <Path
          d="M 38.5 14 L 40 1.8 Q 50 0.2 60 1.8 L 61.5 14 Z"
          fill={APP_THEME.textOnColor}
          stroke={APP_THEME.textPrimary}
          strokeWidth={1.2}
        />
        <Rect x={39.3} y={9.8} width={21.4} height={3.4} fill={APP_THEME.accentRed} />
        <Ellipse
          cx={50}
          cy={14}
          rx={16.5}
          ry={3.4}
          fill={APP_THEME.textOnColor}
          stroke={APP_THEME.accentGold}
          strokeWidth={1}
        />
        {/* Монокль с цепочкой */}
        <Circle cx={60.5} cy={36.5} r={7.6} fill="none" stroke={APP_THEME.accentGold} strokeWidth={1.4} />
        <Path
          d="M 67 40 Q 70 47 65 53"
          fill="none"
          stroke={APP_THEME.accentGold}
          strokeWidth={1}
          strokeLinecap="round"
          opacity={0.8}
        />
      </G>
    );
  }
  if (skin === 'bow') {
    return (
      <G>
        {/* Большой розовый бант */}
        <Path
          d="M 49 14 Q 39 6 32 10 Q 30 16 38 18 Q 44 19 49 15 Z"
          fill={APP_THEME.accentPink}
          stroke={APP_THEME.accentRose}
          strokeWidth={1.3}
          strokeLinejoin="round"
        />
        <Path
          d="M 49 14 Q 59 6 66 10 Q 68 16 60 18 Q 54 19 49 15 Z"
          fill={APP_THEME.accentPink}
          stroke={APP_THEME.accentRose}
          strokeWidth={1.3}
          strokeLinejoin="round"
        />
        <Path
          d="M 39 11 Q 43 12 45 14 M 59 11 Q 55 12 53 14"
          stroke={APP_THEME.accentRose}
          strokeWidth={1}
          opacity={0.7}
          fill="none"
        />
        <Circle cx={49} cy={14.2} r={2.8} fill={APP_THEME.accentRose} stroke={APP_THEME.accentPink} strokeWidth={0.9} />
      </G>
    );
  }
  return null;
}

/* ─── ПЁС ─────────────────────────────────────────────── */

function DogTail() {
  return (
    <Svg width="100%" height="100%" viewBox="45 40 53 46">
      <Path
        d="M 66 70 C 82 71 92 61 89 47 C 87 41 82 40 79 43"
        fill="none"
        stroke={APP_THEME.accentOrange}
        strokeWidth={8}
        strokeLinecap="round"
      />
      <Path
        d="M 80 41 C 84 41 88 44 89 48"
        fill="none"
        stroke={APP_THEME.surfaceLight}
        strokeWidth={4.5}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function DogBody() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 100 100">
      <Ellipse cx={27} cy={82} rx={6} ry={4} fill={APP_THEME.accentOrange} />
      <Ellipse cx={65} cy={82} rx={6} ry={4} fill={APP_THEME.accentOrange} />
      <Ellipse
        cx={46}
        cy={65}
        rx={24}
        ry={18}
        fill={APP_THEME.accentOrange}
        stroke={APP_THEME.accentDeepOrange}
        strokeWidth={1.5}
      />
      <Ellipse cx={44} cy={69} rx={12} ry={12} fill={APP_THEME.surface} />
    </Svg>
  );
}

function DogLegs({ side }: { side: 'left' | 'right' }) {
  const x = side === 'left' ? 34 : 50;
  const cx = side === 'left' ? 39 : 55;
  return (
    <Svg width="100%" height="100%" viewBox="0 0 100 100">
      <Rect
        x={x}
        y={73}
        width={10}
        height={17}
        rx={5}
        fill={APP_THEME.accentOrange}
        stroke={APP_THEME.accentDeepOrange}
        strokeWidth={1.2}
      />
      <Ellipse cx={cx} cy={88.5} rx={5.4} ry={3.4} fill={APP_THEME.surfaceLight} />
    </Svg>
  );
}

function DogFace({ state, blinkOn }: { state: CharacterState; blinkOn: boolean }) {
  const rest = state === 'rest';
  const chase = state === 'chase' || state === 'run';
  const happy = state === 'happy';
  const eyesClosed = rest || blinkOn;

  return (
    <>
      {/* Висячие уши */}
      <Path
        d="M 31 22 C 22 24 19 40 25 52 C 31 50 36 44 38 37 Z"
        fill={APP_THEME.sloganWarm}
        opacity={0.95}
      />
      <Path
        d="M 65 22 C 74 24 77 40 71 52 C 65 50 60 44 58 37 Z"
        fill={APP_THEME.sloganWarm}
        opacity={0.95}
      />
      {/* Голова */}
      <Ellipse
        cx={48}
        cy={37}
        rx={21}
        ry={20}
        fill={APP_THEME.accentOrange}
        stroke={APP_THEME.accentDeepOrange}
        strokeWidth={1.5}
      />
      {/* Белая полоска и мордочка */}
      <Ellipse cx={48} cy={31} rx={7.5} ry={12} fill={APP_THEME.surface} />
      <Ellipse cx={48} cy={45} rx={12} ry={10} fill={APP_THEME.surface} />
      <Circle cx={31} cy={45} r={2.8} fill={APP_THEME.accentPink} opacity={0.3} />
      <Circle cx={65} cy={45} r={2.8} fill={APP_THEME.accentPink} opacity={0.3} />
      {/* Глаза */}
      {eyesClosed ? (
        <>
          <Path d="M 34 34 Q 39 38 44 34" stroke={APP_THEME.textOnColor} strokeWidth={2.3} strokeLinecap="round" fill="none" />
          <Path d="M 52 34 Q 57 38 62 34" stroke={APP_THEME.textOnColor} strokeWidth={2.3} strokeLinecap="round" fill="none" />
        </>
      ) : happy ? (
        <>
          <Path d="M 34 35 Q 39 29 44 35" stroke={APP_THEME.textOnColor} strokeWidth={2.5} strokeLinecap="round" fill="none" />
          <Path d="M 52 35 Q 57 29 62 35" stroke={APP_THEME.textOnColor} strokeWidth={2.5} strokeLinecap="round" fill="none" />
        </>
      ) : (
        <>
          <Circle cx={39} cy={34} r={4.6} fill={APP_THEME.textOnColor} />
          <Circle cx={57} cy={34} r={4.6} fill={APP_THEME.textOnColor} />
          <Circle cx={37.5} cy={32.5} r={1.7} fill={APP_THEME.surface} />
          <Circle cx={55.5} cy={32.5} r={1.7} fill={APP_THEME.surface} />
          {chase && (
            <Path
              d="M 33 27.5 L 43 30.5 M 63 27.5 L 53 30.5"
              stroke={APP_THEME.accentDeepOrange}
              strokeWidth={2}
              strokeLinecap="round"
              fill="none"
            />
          )}
        </>
      )}
      {/* Нос и рот */}
      <Ellipse cx={48} cy={42} rx={3.4} ry={2.6} fill={APP_THEME.textOnColor} />
      {rest ? (
        <Path d="M 48 45 Q 48 47.5 48 48" stroke={APP_THEME.textOnColor} strokeWidth={1.4} strokeLinecap="round" fill="none" />
      ) : chase || happy ? (
        <>
          <Path d="M 42 47 Q 48 56 54 47 Z" fill={APP_THEME.accentRed} opacity={0.85} />
          <Ellipse cx={48} cy={51.5} rx={2.3} ry={2.6} fill={APP_THEME.accentRose} />
        </>
      ) : (
        <Path
          d="M 48 44.5 Q 45 49 41.5 47 M 48 44.5 Q 51 49 54.5 47"
          stroke={APP_THEME.textOnColor}
          strokeWidth={1.4}
          strokeLinecap="round"
          fill="none"
        />
      )}
      {/* Ошейник с жетоном */}
      <Path
        d="M 28 53 Q 48 63 68 53"
        fill="none"
        stroke={APP_THEME.accentCyan}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <Circle cx={48} cy={59} r={3.2} fill={APP_THEME.accentGold} stroke={APP_THEME.goldTextDark} strokeWidth={1} />
    </>
  );
}

/* ─── КОСТЮМНАЯ АУРА (искры вокруг кота) ─────────────── */

type AuraMotif = 'star' | 'heart' | 'snow' | 'diamond' | 'feather';

function auraParticle(motif: AuraMotif, x: number, y: number, rot: number, scale: number, color: string, key: string) {
  let shape: React.ReactNode;
  if (motif === 'star') {
    shape = (
      <Path
        d="M 0 -4.4 Q 0 0 4.4 0 Q 0 0 0 4.4 Q 0 0 -4.4 0 Q 0 0 0 -4.4 Z"
        fill={color}
      />
    );
  } else if (motif === 'heart') {
    shape = (
      <Path
        d="M 0 3.8 C -1.7 2.3 -4.6 0.4 -4.6 -2 C -4.6 -3.8 -3.3 -4.8 -1.9 -4.8 C -0.8 -4.8 0 -4.2 0 -3.2 C 0 -4.2 0.8 -4.8 1.9 -4.8 C 3.3 -4.8 4.6 -3.8 4.6 -2 C 4.6 0.4 1.7 2.3 0 3.8 Z"
        fill={color}
      />
    );
  } else if (motif === 'snow') {
    shape = (
      <G>
        <Path
          d="M -4.2 0 H 4.2 M -2.1 -3.6 L 2.1 3.6 M -2.1 3.6 L 2.1 -3.6"
          stroke={color}
          strokeWidth={1.15}
          strokeLinecap="round"
          fill="none"
        />
        <Circle cx={0} cy={0} r={1} fill={color} />
      </G>
    );
  } else if (motif === 'diamond') {
    shape = <Path d="M 0 -4.4 L 3.2 0 L 0 4.4 L -3.2 0 Z" fill={color} />;
  } else {
    shape = <Path d="M 0 -4.6 Q 3.4 -1.2 0 4.6 Q -3.4 -1.2 0 -4.6 Z" fill={color} />;
  }
  return (
    <G key={key} transform={`translate(${x} ${y}) rotate(${rot}) scale(${scale})`}>
      {shape}
    </G>
  );
}

function CostumeAura({ skin, reduceMotion }: { skin: CatSkinId; reduceMotion: boolean }) {
  const spin = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) {
      spin.setValue(0);
      pulse.setValue(0.45);
      return;
    }
    const spinLoop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 9000,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 1200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    spinLoop.start();
    pulseLoop.start();
    return () => {
      spinLoop.stop();
      pulseLoop.stop();
    };
  }, [pulse, reduceMotion, spin]);

  if (skin === 'none') return null;

  const gold = APP_THEME.accentGold;
  const yellow = APP_THEME.accentYellow;
  const violet = APP_THEME.accentViolet;
  const cyan = APP_THEME.accentCyan;
  const pink = APP_THEME.accentPink;
  const rose = APP_THEME.accentRose;
  const red = APP_THEME.accentRed;
  const orange = APP_THEME.accentOrange;
  const white = APP_THEME.surface;

  let particles: React.ReactNode[] = [];
  if (skin === 'astro') {
    particles = [
      auraParticle('star', 12, 24, 0, 0.95, gold, 'a1'),
      auraParticle('star', 88, 22, 20, 0.75, cyan, 'a2'),
      auraParticle('star', 16, 70, -15, 0.7, yellow, 'a3'),
      auraParticle('star', 86, 74, 30, 0.9, gold, 'a4'),
      auraParticle('star', 50, 8, 0, 0.6, cyan, 'a5'),
      auraParticle('diamond', 74, 52, 0, 0.6, yellow, 'a6'),
    ];
  } else if (skin === 'wizard') {
    particles = [
      auraParticle('star', 13, 28, 0, 0.9, violet, 'w1'),
      auraParticle('star', 87, 26, 15, 0.75, gold, 'w2'),
      auraParticle('star', 18, 72, -20, 0.7, yellow, 'w3'),
      auraParticle('star', 84, 70, 25, 0.85, violet, 'w4'),
      auraParticle('diamond', 50, 7, 0, 0.55, yellow, 'w5'),
      auraParticle('star', 73, 49, 10, 0.55, cyan, 'w6'),
    ];
  } else if (skin === 'pirate') {
    particles = [
      auraParticle('feather', 12, 26, -25, 0.9, red, 'p1'),
      auraParticle('diamond', 88, 24, 0, 0.75, gold, 'p2'),
      auraParticle('feather', 17, 70, 30, 0.75, orange, 'p3'),
      auraParticle('star', 85, 71, 0, 0.8, gold, 'p4'),
      auraParticle('diamond', 50, 8, 0, 0.55, yellow, 'p5'),
    ];
  } else if (skin === 'bow') {
    particles = [
      auraParticle('heart', 13, 25, -15, 0.95, pink, 'b1'),
      auraParticle('heart', 87, 24, 15, 0.8, rose, 'b2'),
      auraParticle('heart', 18, 70, -10, 0.75, rose, 'b3'),
      auraParticle('heart', 84, 72, 10, 0.9, pink, 'b4'),
      auraParticle('star', 50, 8, 0, 0.55, yellow, 'b5'),
    ];
  } else if (skin === 'scarf') {
    particles = [
      auraParticle('snow', 12, 24, 0, 0.95, cyan, 's1'),
      auraParticle('snow', 88, 23, 20, 0.8, white, 's2'),
      auraParticle('snow', 17, 71, 35, 0.75, cyan, 's3'),
      auraParticle('snow', 85, 73, 10, 0.9, white, 's4'),
      auraParticle('snow', 50, 8, 0, 0.6, cyan, 's5'),
    ];
  } else if (skin === 'crown') {
    particles = [
      auraParticle('star', 13, 24, 0, 0.95, gold, 'c1'),
      auraParticle('star', 87, 24, 15, 0.8, yellow, 'c2'),
      auraParticle('diamond', 16, 71, 0, 0.7, gold, 'c3'),
      auraParticle('star', 85, 72, 20, 0.85, gold, 'c4'),
      auraParticle('diamond', 50, 8, 0, 0.55, yellow, 'c5'),
    ];
  } else {
    // Джентльмен - золотые искры и монетки-блики
    particles = [
      auraParticle('star', 13, 25, 0, 0.85, gold, 't1'),
      auraParticle('diamond', 88, 24, 0, 0.75, yellow, 't2'),
      auraParticle('star', 17, 71, 20, 0.75, yellow, 't3'),
      auraParticle('diamond', 85, 72, 15, 0.85, gold, 't4'),
      auraParticle('star', 50, 8, 0, 0.55, gold, 't5'),
    ];
  }

  const spinDeg = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const auraScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.93, 1.08] });
  const auraOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.42, 0.95] });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.layer,
        {
          opacity: auraOpacity,
          transform: [{ rotate: spinDeg }, { scale: auraScale }],
        },
      ]}
    >
      <Svg width="100%" height="100%" viewBox="0 0 100 100">
        {particles}
      </Svg>
    </Animated.View>
  );
}

/* ─── ПРИЗРАК ─────────────────────────────────────────── */

function GhostSvg({ state }: { state: CharacterState }) {
  const fade = state === 'fade';
  const chase = state === 'chase';
  return (
    <Svg width="100%" height="100%" viewBox="0 0 100 100">
      {/* Мягкое свечение */}
      <Circle cx={50} cy={48} r={38} fill={APP_THEME.accentCyan} opacity={0.16} />
      {/* Тельце с волнистым низом */}
      <Path
        d="M 20 54 C 20 24 80 24 80 54 L 80 76 Q 74 86 67 78 Q 60 88 53 80 Q 46 90 39 81 Q 32 89 25 79 Q 21 83 20 76 Z"
        fill={APP_THEME.surface}
        fillOpacity={0.94}
        stroke={APP_THEME.accentBlue}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      {/* Ручки-пузырьки */}
      <Circle cx={18} cy={57} r={5} fill={APP_THEME.surface} opacity={0.9} stroke={APP_THEME.accentBlue} strokeWidth={1.4} />
      <Circle cx={82} cy={57} r={5} fill={APP_THEME.surface} opacity={0.9} stroke={APP_THEME.accentBlue} strokeWidth={1.4} />
      {/* Щёчки */}
      <Circle cx={31} cy={53} r={3.2} fill={APP_THEME.accentPink} opacity={0.35} />
      <Circle cx={69} cy={53} r={3.2} fill={APP_THEME.accentPink} opacity={0.35} />
      {/* Глаза */}
      {fade ? (
        <>
          <Path d="M 34 47 Q 39.5 51 45 47" stroke={APP_THEME.textOnColor} strokeWidth={2.3} strokeLinecap="round" fill="none" />
          <Path d="M 55 47 Q 60.5 51 66 47" stroke={APP_THEME.textOnColor} strokeWidth={2.3} strokeLinecap="round" fill="none" />
        </>
      ) : (
        <>
          <Circle cx={39.5} cy={46} r={5.4} fill={APP_THEME.textOnColor} />
          <Circle cx={60.5} cy={46} r={5.4} fill={APP_THEME.textOnColor} />
          <Circle cx={37.7} cy={44} r={2} fill={APP_THEME.surface} />
          <Circle cx={58.7} cy={44} r={2} fill={APP_THEME.surface} />
          {chase && (
            <>
              <Path d="M 33 38.5 L 44 41.5 M 67 38.5 L 56 41.5" stroke={APP_THEME.accentBlue} strokeWidth={2} strokeLinecap="round" fill="none" />
              <Circle cx={39.5} cy={46} r={2.3} fill={APP_THEME.accentCyan} opacity={0.55} />
              <Circle cx={60.5} cy={46} r={2.3} fill={APP_THEME.accentCyan} opacity={0.55} />
            </>
          )}
        </>
      )}
      {/* Ротик */}
      {fade ? (
        <Path d="M 46 55 Q 50 52 54 55" stroke={APP_THEME.textOnColor} strokeWidth={1.4} strokeLinecap="round" fill="none" />
      ) : (
        <Path d="M 44 53 Q 50 59 56 53" stroke={APP_THEME.textOnColor} strokeWidth={1.6} strokeLinecap="round" fill="none" />
      )}
      {/* Маленькие искорки */}
      <Circle cx={30} cy={34} r={1.4} fill={APP_THEME.accentCyan} opacity={0.6} />
      <Circle cx={72} cy={32} r={1.1} fill={APP_THEME.accentCyan} opacity={0.5} />
    </Svg>
  );
}

/* ─── КОМПОНЕНТ ───────────────────────────────────────── */

export default function CharacterSprite({
  kind,
  state = 'idle',
  size,
  reduceMotion = false,
  facing = 1,
  skin = 'none',
}: Props) {
  const cycle = useRef(new Animated.Value(0)).current;
  const [blinkOn, setBlinkOn] = useState(false);
  const motion = motionFor(kind, state, size);

  useEffect(() => {
    cycle.stopAnimation();
    if (reduceMotion || motion.half <= 0) {
      cycle.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(cycle, {
          toValue: 1,
          duration: motion.half,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(cycle, {
          toValue: 0,
          duration: motion.half,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [cycle, kind, motion.half, reduceMotion, state]);

  useEffect(() => {
    let nextTimer: ReturnType<typeof setTimeout> | null = null;
    let closeTimer: ReturnType<typeof setTimeout> | null = null;
    let cancelled = false;
    if (reduceMotion || !motion.blink) {
      const reset = setTimeout(() => {
        if (!cancelled) setBlinkOn(false);
      }, 0);
      return () => {
        cancelled = true;
        clearTimeout(reset);
      };
    }
    const schedule = (delay: number) => {
      nextTimer = setTimeout(() => {
        if (cancelled) return;
        setBlinkOn(true);
        closeTimer = setTimeout(() => {
          if (cancelled) return;
          setBlinkOn(false);
          schedule(2400 + Math.random() * 1400);
        }, 120);
      }, delay);
    };
    schedule(2200);
    return () => {
      cancelled = true;
      if (nextTimer) clearTimeout(nextTimer);
      if (closeTimer) clearTimeout(closeTimer);
    };
  }, [motion.blink, reduceMotion]);

  const rootY = cycle.interpolate({ inputRange: [0, 1], outputRange: [0, -motion.bob] });
  const rootRotate = cycle.interpolate({
    inputRange: [0, 1],
    outputRange: [`${motion.tiltBase - motion.tiltAmp}deg`, `${motion.tiltBase + motion.tiltAmp}deg`],
  });
  const rootOpacity = motion.opacity
    ? cycle.interpolate({ inputRange: [0, 1], outputRange: motion.opacity })
    : 1;
  const legLeftY = cycle.interpolate({ inputRange: [0, 1], outputRange: [0, motion.leg] });
  const legRightY = cycle.interpolate({ inputRange: [0, 1], outputRange: [0, -motion.leg] });
  const tailRotate = cycle.interpolate({
    inputRange: [0, 1],
    outputRange: [`${-motion.tail}deg`, `${motion.tail}deg`],
  });
  const headY = cycle.interpolate({ inputRange: [0, 1], outputRange: [0, -motion.bob * 0.25] });
  const headRotate = cycle.interpolate({
    inputRange: [0, 1],
    outputRange: [`${-motion.headSway}deg`, `${motion.headSway}deg`],
  });

  if (kind === 'ghost') {
    return (
      <Animated.View
        pointerEvents="none"
        style={[
          styles.root,
          {
            width: size,
            height: size,
            opacity: rootOpacity,
            transform: [{ translateY: rootY }, { rotate: rootRotate }, { scaleX: facing }],
          },
        ]}
      >
        <GhostSvg state={state} />
      </Animated.View>
    );
  }

  const isCat = kind === 'cat';

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.root,
        {
          width: size,
          height: size,
          transform: [
            { translateY: rootY },
            { rotate: rootRotate },
            { scale: isCat ? 1.06 : 1 },
            { scaleX: facing },
          ],
        },
      ]}
    >
      {/* Хвост (позади тела) */}
      <Animated.View
        style={[
          styles.tailBox,
          isCat
            ? { left: '59%', top: '40%', width: '34%', height: '48%' }
            : { left: '45%', top: '40%', width: '53%', height: '46%' },
          { transform: [{ rotate: tailRotate }] },
        ]}
      >
        {isCat ? <CatTail /> : <DogTail />}
      </Animated.View>

      {/* Тело */}
      <Animated.View style={styles.layer}>{isCat ? <CatBody skin={skin} /> : <DogBody />}</Animated.View>

      {/* Лапки: поочерёдно переступают */}
      <Animated.View style={[styles.layer, { transform: [{ translateY: legLeftY }] }]}>
        {isCat ? <CatLegs side="left" /> : <DogLegs side="left" />}
      </Animated.View>
      <Animated.View style={[styles.layer, { transform: [{ translateY: legRightY }] }]}>
        {isCat ? <CatLegs side="right" /> : <DogLegs side="right" />}
      </Animated.View>

      {/* Голова */}
      <Animated.View
        style={[
          styles.layer,
          { transform: [{ translateY: headY }, { rotate: headRotate }] },
        ]}
      >
        <Svg width="100%" height="100%" viewBox="0 0 100 100">
          {isCat ? (
            <CatFace state={state} blinkOn={blinkOn} skin={skin} />
          ) : (
            <DogFace state={state} blinkOn={blinkOn} />
          )}
        </Svg>
      </Animated.View>

      {/* Костюмные искры вокруг кота */}
      {isCat && skin !== 'none' && (
        <CostumeAura skin={skin} reduceMotion={reduceMotion} />
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'relative',
  },
  layer: {
    position: 'absolute',
    left: 0,
    top: 0,
    right: 0,
    bottom: 0,
  },
  tailBox: {
    position: 'absolute',
  },
});

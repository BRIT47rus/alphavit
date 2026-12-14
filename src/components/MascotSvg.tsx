/**
 * MascotSvg — масштабируемый SVG-котёнок-маскот.
 *
 * Пропсы:
 *   emotion — 'idle' | 'happy' | 'thinking' (форма глаз и рта)
 *   skin    — 'default' | 'space' | 'winter' (костюм поверх базового)
 *
 * Чистый SVG + CSS, без сторонних библиотек.
 * Анимации: периодическое моргание и лёгкое покачивание (respect reduceMotion).
 */
import React, { useMemo } from 'react';

export type MascotEmotion = 'idle' | 'happy' | 'thinking';
export type MascotSkin = 'default' | 'space' | 'winter';

type MascotSvgProps = {
  emotion?: MascotEmotion;
  skin?: MascotSkin;
  /** Ширина контейнера; высота подберётся автоматически (aspect ~1:1) */
  size?: number;
  /** Отключить анимации (reduceMotion / accessibility) */
  reduceMotion?: boolean;
};

/* ─── Палитра ─────────────────────────────────────────── */
const C = {
  orange: '#E8820E',     // основной рыжий
  orangeDark: '#C96B00', // полосы, обводка хвоста
  cream: '#FDD9A0',      // мордочка, щёки, лапки
  creamLight: '#FFF0D4', // животик
  innerEar: '#F4A0A0',   // внутри ушей
  nose: '#FF8A80',       // носик
  eyeDark: '#2C1810',    // зрачок
  eyeWhite: '#FFFFFF',   // склера
  star: '#FFD93D',       // звёздочка на лбу
  helmet: 'rgba(200,230,255,0.25)', // шлем
  helmetStroke: '#7EB8E0',
  rocket: '#FF6B6B',
  hat: '#4D96FF',        // шапка
  hatDark: '#2E7BD6',
  pomPom: '#FFFFFF',
  scarf: '#FF6B6B',
  scarfDark: '#E04545',
};

/* ─── Встроенные стили (inject один раз) ──────────────── */
let styleInjected = false;
function ensureStyles() {
  if (styleInjected) return;
  styleInjected = true;
  if (typeof document === 'undefined') return;
  const id = 'mascot-svg-keyframes';
  if (document.getElementById(id)) return;
  const s = document.createElement('style');
  s.id = id;
  s.textContent = `
    @keyframes mascot-blink {
      0%, 92%, 100% { transform: scaleY(1); }
      95%           { transform: scaleY(0.08); }
    }
    @keyframes mascot-bob {
      0%, 100% { transform: translateY(0) rotate(0deg); }
      50%      { transform: translateY(-2.5px) rotate(0.6deg); }
    }
    @keyframes mascot-tail {
      0%, 100% { transform: rotate(0deg); }
      50%      { transform: rotate(4deg); }
    }
    .mascot-eye { animation: mascot-blink 4s ease-in-out infinite; transform-origin: center; }
    .mascot-body-group { animation: mascot-bob 3s ease-in-out infinite; transform-origin: 50% 100%; }
    .mascot-tail { animation: mascot-tail 2.5s ease-in-out infinite; transform-origin: 100% 85%; }
    .mascot-no-anim .mascot-eye,
    .mascot-no-anim .mascot-body-group,
    .mascot-no-anim .mascot-tail { animation: none !important; }
  `;
  document.head.appendChild(s);
}

/* ─── Глаза по эмоциям ────────────────────────────────── */
function Eyes({ emotion }: { emotion: MascotEmotion }) {
  if (emotion === 'happy') {
    // Радостные дуги ^ ^
    return (
      <>
        <path d="M 52 56 Q 62 44 72 56" fill="none" stroke={C.eyeDark} strokeWidth={3} strokeLinecap="round" />
        <path d="M 88 56 Q 98 44 108 56" fill="none" stroke={C.eyeDark} strokeWidth={3} strokeLinecap="round" />
      </>
    );
  }
  if (emotion === 'thinking') {
    // Прищуренные, с наклоном
    return (
      <g>
        <ellipse cx={62} cy={58} rx={9} ry={5} fill={C.eyeDark} />
        <ellipse cx={98} cy={56} rx={10} ry={6} fill={C.eyeDark} />
        <circle cx={65} cy={56} r={2.5} fill={C.eyeWhite} />
        <circle cx={101} cy={54} r={3} fill={C.eyeWhite} />
      </g>
    );
  }
  // idle — большие круглые глаза
  return (
    <g>
      <g className="mascot-eye">
        <circle cx={62} cy={56} r={14} fill={C.eyeDark} />
        <circle cx={57} cy={50} r={5} fill={C.eyeWhite} />
        <circle cx={67} cy={55} r={2.5} fill={C.eyeWhite} />
      </g>
      <g className="mascot-eye" style={{ animationDelay: '0.05s' }}>
        <circle cx={98} cy={56} r={14} fill={C.eyeDark} />
        <circle cx={93} cy={50} r={5} fill={C.eyeWhite} />
        <circle cx={103} cy={55} r={2.5} fill={C.eyeWhite} />
      </g>
    </g>
  );
}

/* ─── Рот по эмоциям ──────────────────────────────────── */
function Mouth({ emotion }: { emotion: MascotEmotion }) {
  if (emotion === 'happy') {
    return <path d="M 70 80 Q 80 92 90 80" fill="none" stroke={C.eyeDark} strokeWidth={2.5} strokeLinecap="round" />;
  }
  if (emotion === 'thinking') {
    return (
      <>
        <path d="M 74 82 Q 80 84 86 82" fill="none" stroke={C.eyeDark} strokeWidth={2} strokeLinecap="round" />
        <circle cx={88} cy={78} r={2} fill={C.eyeDark} />
      </>
    );
  }
  // idle — мягкая улыбка
  return (
    <>
      <path d="M 74 80 Q 80 86 86 80" fill="none" stroke={C.eyeDark} strokeWidth={2} strokeLinecap="round" />
    </>
  );
}

/* ─── Костюмы ─────────────────────────────────────────── */
function SpaceSkin() {
  return (
    <g>
      {/* Прозрачный шлем — окружность поверх головы */}
      <circle cx={80} cy={52} r={48} fill={C.helmet} stroke={C.helmetStroke} strokeWidth={2} />
      <path d="M 42 30 Q 30 52 42 74" fill="none" stroke={C.helmetStroke} strokeWidth={1.5} />
      <path d="M 118 30 Q 130 52 118 74" fill="none" stroke={C.helmetStroke} strokeWidth={1.5} />
      {/* Блик на шлеме */}
      <ellipse cx={60} cy={32} rx={14} ry={6} fill="rgba(255,255,255,0.3)" transform="rotate(-20 60 32)" />
      {/* Значок ракеты на груди */}
      <g transform="translate(72, 105)">
        <path d="M 8 0 L 12 8 L 12 18 L 8 22 L 4 18 L 4 8 Z" fill={C.rocket} stroke={C.eyeDark} strokeWidth={1} />
        <circle cx={8} cy={10} r={3} fill={C.helmet} stroke={C.eyeDark} strokeWidth={0.8} />
        <path d="M 4 18 L 2 24 M 8 22 L 8 26 M 12 18 L 14 24" stroke="#FFD93D" strokeWidth={1.5} strokeLinecap="round" />
      </g>
    </g>
  );
}

function WinterSkin() {
  return (
    <g>
      {/* Вязаная шапка */}
      <path d="M 34 30 Q 40 -8 80 -4 Q 120 -8 126 30 Q 120 18 80 16 Q 40 18 34 30 Z" fill={C.hat} stroke={C.hatDark} strokeWidth={1.5} />
      {/* Полоски на шапке */}
      <path d="M 46 12 Q 80 4 114 12" fill="none" stroke={C.hatDark} strokeWidth={1.2} />
      <path d="M 42 22 Q 80 14 118 22" fill="none" stroke={C.hatDark} strokeWidth={1.2} />
      {/* Помпон */}
      <circle cx={80} cy={-6} r={10} fill={C.pomPom} stroke={C.hatDark} strokeWidth={1} />
      {/* Шарф */}
      <path d="M 44 88 Q 50 96 80 98 Q 110 96 116 88 Q 110 84 80 82 Q 50 84 44 88 Z" fill={C.scarf} stroke={C.scarfDark} strokeWidth={1.2} />
      <path d="M 52 90 Q 80 88 108 90" fill="none" stroke={C.scarfDark} strokeWidth={1} />
      {/* Свисающий конец шарфа */}
      <path d="M 96 94 L 102 120 Q 98 122 94 118 L 90 94 Z" fill={C.scarf} stroke={C.scarfDark} strokeWidth={1} />
    </g>
  );
}

/* ─── Основной компонент ──────────────────────────────── */
export default function MascotSvg({
  emotion = 'idle',
  skin = 'default',
  size = 160,
  reduceMotion = false,
}: MascotSvgProps) {
  ensureStyles();

  const wrapStyle = useMemo(
    () => ({ width: size, height: size }),
    [size],
  );

  return (
    <div
      style={wrapStyle}
      className={reduceMotion ? 'mascot-no-anim' : ''}
      role="img"
      aria-label="Котёнок-помощник"
    >
      <svg viewBox="0 0 160 150" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
        <g className="mascot-body-group">
          {/* Хвост (слева) */}
          <g className="mascot-tail">
            <path
              d="M 30 120 Q 8 110 12 80 Q 16 68 24 72 Q 20 100 38 112"
              fill={C.orange}
              stroke={C.orangeDark}
              strokeWidth={1.5}
            />
            <path d="M 14 86 Q 18 82 22 86" fill="none" stroke={C.orangeDark} strokeWidth={2} strokeLinecap="round" />
            <path d="M 16 96 Q 20 92 24 96" fill="none" stroke={C.orangeDark} strokeWidth={2} strokeLinecap="round" />
          </g>

          {/* Тело */}
          <ellipse cx={80} cy={120} rx={36} ry={28} fill={C.orange} stroke={C.orangeDark} strokeWidth={1.5} />
          {/* Животик */}
          <ellipse cx={80} cy={124} rx={22} ry={18} fill={C.creamLight} />

          {/* Лапки */}
          <ellipse cx={58} cy={136} rx={14} ry={8} fill={C.cream} stroke={C.orangeDark} strokeWidth={1} />
          <ellipse cx={102} cy={136} rx={14} ry={8} fill={C.cream} stroke={C.orangeDark} strokeWidth={1} />

          {/* Голова */}
          <circle cx={80} cy={55} r={40} fill={C.orange} stroke={C.orangeDark} strokeWidth={1.5} />

          {/* Полоски на лбу */}
          <path d="M 70 22 L 74 38" stroke={C.orangeDark} strokeWidth={2.5} strokeLinecap="round" />
          <path d="M 80 18 L 80 36" stroke={C.orangeDark} strokeWidth={2.5} strokeLinecap="round" />
          <path d="M 90 22 L 86 38" stroke={C.orangeDark} strokeWidth={2.5} strokeLinecap="round" />

          {/* Уши */}
          <path d="M 44 30 L 38 6 L 58 22 Z" fill={C.orange} stroke={C.orangeDark} strokeWidth={1.5} strokeLinejoin="round" />
          <path d="M 48 26 L 44 12 L 56 22 Z" fill={C.innerEar} />
          <path d="M 116 30 L 122 6 L 102 22 Z" fill={C.orange} stroke={C.orangeDark} strokeWidth={1.5} strokeLinejoin="round" />
          <path d="M 112 26 L 116 12 L 104 22 Z" fill={C.innerEar} />

          {/* Щёчки */}
          <circle cx={54} cy={72} r={12} fill={C.cream} opacity={0.7} />
          <circle cx={106} cy={72} r={12} fill={C.cream} opacity={0.7} />

          {/* Мордочка (светлый овал) */}
          <ellipse cx={80} cy={74} rx={26} ry={18} fill={C.cream} />

          {/* Глаза */}
          <Eyes emotion={emotion} />

          {/* Носик */}
          <path d="M 76 74 L 80 70 L 84 74 Q 80 77 76 74 Z" fill={C.nose} />

          {/* Рот */}
          <Mouth emotion={emotion} />

          {/* Усики */}
          <line x1={42} y1={72} x2={62} y2={76} stroke={C.orangeDark} strokeWidth={1} strokeLinecap="round" opacity={0.5} />
          <line x1={42} y1={78} x2={62} y2={79} stroke={C.orangeDark} strokeWidth={1} strokeLinecap="round" opacity={0.5} />
          <line x1={118} y1={72} x2={98} y2={76} stroke={C.orangeDark} strokeWidth={1} strokeLinecap="round" opacity={0.5} />
          <line x1={118} y1={78} x2={98} y2={79} stroke={C.orangeDark} strokeWidth={1} strokeLinecap="round" opacity={0.5} />

          {/* Звёздочка на лбу */}
          <polygon
            points="80,8 82,14 88,14 83,18 85,24 80,20 75,24 77,18 72,14 78,14"
            fill={C.star}
            stroke={C.orangeDark}
            strokeWidth={0.8}
          />
        </g>

        {/* Костюмы (поверх тела) */}
        {skin === 'space' && <SpaceSkin />}
        {skin === 'winter' && <WinterSkin />}
      </svg>
    </div>
  );
}

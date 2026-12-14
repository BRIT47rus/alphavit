/**
 * Логотип «Буквоша - рисуй-ка!» — как в шапке сайта bukwosha.ru:
 * слева картинка-персонаж (public/logo-360.webp), справа цветные буквы.
 * «Буквоша» набрана Nunito 900 — та же жирность, что на сайте
 * (.logo-word { font-weight: 900 }).
 */

import { LETTER_COLORS, THEME } from '../../utils/theme';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const LETTERS = 'Буквоша'.split('');

const TITLE_SIZES = {
  sm: 'text-lg sm:text-xl',
  md: 'text-2xl sm:text-3xl',
  lg: 'text-3xl sm:text-4xl md:text-6xl',
};

const SUBTITLE_SIZES = {
  sm: 'text-xs sm:text-sm',
  md: 'text-sm sm:text-base',
  lg: 'text-base sm:text-lg md:text-2xl',
};

const IMAGE_SIZES = {
  sm: 36,
  md: 52,
  lg: 84,
} as const;

export default function Logo({ size = 'md', className = '' }: LogoProps) {
  return (
    <div
      className={`flex items-center justify-center gap-2 sm:gap-3 ${className}`}
      aria-label="Буквоша - рисуй-ка"
    >
      <img
        src="/risuika/logo-360.webp"
        width={IMAGE_SIZES[size]}
        height={IMAGE_SIZES[size]}
        alt=""
        aria-hidden="true"
        className="shrink-0 rounded-xl"
        style={{ width: IMAGE_SIZES[size], height: IMAGE_SIZES[size] }}
      />

      <span className={`flex flex-wrap items-baseline justify-center gap-x-1 ${TITLE_SIZES[size]}`}>
        <span className="font-black leading-none" aria-hidden="true">
          {LETTERS.map((letter, index) => (
            <span
              key={`${letter}-${index}`}
              style={{ color: LETTER_COLORS[index] ?? THEME.blue }}
            >
              {letter}
            </span>
          ))}
        </span>

        <span
          className={`font-black leading-none ${SUBTITLE_SIZES[size]}`}
          style={{ color: THEME.textPrimary }}
          aria-hidden="true"
        >
          - рисуй-ка!
        </span>
      </span>
    </div>
  );
}

/**
 * Логотип «БУКВОША - рисуй-ка!».
 * Буквы «БУКВОША» — каждая своего цвета, как на сайте bukwosha.ru.
 */

import { LETTER_COLORS, THEME } from '../../utils/theme';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const LETTERS = 'БУКВОША'.split('');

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

export default function Logo({ size = 'md', className = '' }: LogoProps) {
  return (
    <div
      className={`flex flex-wrap items-baseline justify-center gap-x-1 ${className}`}
      aria-label="Буквоша - рисуй-ка"
    >
      <span className={`font-display font-bold leading-none ${TITLE_SIZES[size]}`} aria-hidden="true">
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
        className={`font-display font-bold leading-none ${SUBTITLE_SIZES[size]}`}
        style={{ color: THEME.textPrimary }}
        aria-hidden="true"
      >
        - рисуй-ка!
      </span>
    </div>
  );
}

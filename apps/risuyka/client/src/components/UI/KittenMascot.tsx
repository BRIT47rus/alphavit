/**
 * Котёнок-ведущий: мордочка, настроение и облачко с подсказкой.
 */

import { THEME } from '../../utils/theme';

type Mood = 'happy' | 'thinking' | 'cheer' | 'wink';

interface KittenMascotProps {
  mood?: Mood;
  size?: 'sm' | 'md' | 'lg';
  message?: string;
  className?: string;
}

const FACES: Record<Mood, string> = {
  happy: '🐱',
  thinking: '😺',
  cheer: '😸',
  wink: '😽',
};

const SIZES = {
  sm: 'text-3xl',
  md: 'text-5xl',
  lg: 'text-7xl',
};

export default function KittenMascot({
  mood = 'happy',
  size = 'md',
  message,
  className = '',
}: KittenMascotProps) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div
        className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-[3px] shadow-md sm:h-16 sm:w-16"
        style={{
          backgroundColor: THEME.surfaceLight,
          borderColor: THEME.sand,
        }}
        aria-hidden="true"
      >
        <span className={SIZES[size]}>{FACES[mood]}</span>
      </div>

      {message && (
        <div className="relative rounded-2xl border-[3px] border-border-warm bg-white px-4 py-2 text-sm font-bold text-text-primary shadow-sm sm:text-base">
          <span
            className="absolute -left-2 top-1/2 h-4 w-4 -translate-y-1/2 rotate-45 border-b-[3px] border-l-[3px] border-border-warm bg-white"
            aria-hidden="true"
          />
          {message}
        </div>
      )}
    </div>
  );
}

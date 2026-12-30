/**
 * Котёнок-ведущий: мордочка, настроение и облачко с подсказкой.
 */

import happy from '../../art/happy.webp';
import sad from '../../art/sad.webp';
import thinking from '../../art/thinking.webp';
import cheer from '../../art/win.webp';
import wink from '../../art/wink.webp';
import { THEME } from '../../utils/theme';
import './KittenMascot.css';

const FACES = { happy, sad, thinking, cheer, wink };

interface KittenMascotProps {
  mood?: keyof typeof FACES;
  size?: 'sm' | 'md' | 'lg';
  message?: string;
  className?: string;
}

const SIZES = {
  sm: 'h-14 w-14 sm:h-16 sm:w-16',
  md: 'h-20 w-20 sm:h-24 sm:w-24',
  lg: 'h-24 w-24 sm:h-28 sm:w-28',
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
        className={`kitten-portrait shrink-0 overflow-hidden rounded-[30%] border-[3px] shadow-sm ${SIZES[size]}`}
        style={{
          background: `linear-gradient(${THEME.backgroundMid}, ${THEME.surfaceLight})`,
          borderColor: THEME.sand,
        }}
        aria-hidden="true"
      >
        <img
          key={mood}
          src={FACES[mood]}
          data-mood={mood}
          width={192}
          height={192}
          alt=""
          draggable={false}
          className="h-full w-full object-contain"
        />
      </div>

      {message && (
        <div className="relative min-w-0 break-words rounded-2xl border-[3px] border-border-warm bg-white px-4 py-2 text-sm font-bold text-text-primary shadow-sm sm:text-base">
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

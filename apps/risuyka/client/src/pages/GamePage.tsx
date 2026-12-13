/**
 * Экран игры — общая рамка и выбор режима по маршруту.
 */

import { useNavigate, useParams, Navigate } from 'react-router-dom';
import AdBanner from '../components/UI/AdBanner';
import Logo from '../components/UI/Logo';
import CompleteDrawing from '../games/CompleteDrawing';
import FamilyCrocodile from '../games/FamilyCrocodile';
import HiddenCards from '../games/HiddenCards';
import InvisibleInk from '../games/InvisibleInk';
import KittenGuesser from '../games/KittenGuesser';
import OneLine from '../games/OneLine';
import type { GameModeId } from '../types';

const MODE_INFO: Record<GameModeId, { emoji: string; title: string }> = {
  kitten: { emoji: '🎨', title: 'Котёнок рисует' },
  crocodile: { emoji: '👨‍👩‍👧', title: 'Семейный Крокодил' },
  'one-line': { emoji: '✍️', title: 'Одной линией' },
  invisible: { emoji: '🫥', title: 'Невидимые чернила' },
  complete: { emoji: '🖍️', title: 'Дорисуй за Котёнком' },
  cards: { emoji: '🔍', title: 'Угадай по 3 деталям' },
};

function ModeContent({ mode }: { mode: GameModeId }) {
  switch (mode) {
    case 'kitten':
      return <KittenGuesser />;
    case 'crocodile':
      return <FamilyCrocodile />;
    case 'one-line':
      return <OneLine />;
    case 'invisible':
      return <InvisibleInk />;
    case 'complete':
      return <CompleteDrawing />;
    case 'cards':
      return <HiddenCards />;
    default:
      return null;
  }
}

export default function GamePage() {
  const navigate = useNavigate();
  const { mode } = useParams<{ mode: string }>();
  const modeId = mode as GameModeId | undefined;
  const info = modeId ? MODE_INFO[modeId] : undefined;

  if (!modeId || !info) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden">
      <header className="flex shrink-0 items-center gap-2 border-b-[3px] border-border-warm bg-white/85 px-2 py-2 backdrop-blur sm:px-4">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="btn-tool-idle shrink-0 text-xl"
          aria-label="Вернуться к выбору игры"
          title="Назад"
        >
          ←
        </button>

        <Logo size="sm" className="hidden shrink-0 sm:flex" />

        <span className="badge-bukvosha ml-auto max-w-[55%] truncate !text-sm sm:ml-2">
          <span aria-hidden="true">{info.emoji}</span>&nbsp;{info.title}
        </span>
      </header>

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col overflow-y-auto px-2 pb-1 pt-2 sm:px-4">
        <ModeContent mode={modeId} />
      </main>

      <AdBanner />
    </div>
  );
}

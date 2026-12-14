/**
 * Экран игры — общая рамка и выбор режима по маршруту.
 *
 * По бокам и снизу — рекламные места РСЯ (как на сайте): вертикальные
 * блоки только на широких экранах, горизонтальный — от планшета. Слоты
 * раскрываются, только когда есть креатив, поэтому вёрстка не «дырявая».
 */

import { useNavigate, useParams, Navigate } from 'react-router-dom';
import AdSlot from '../components/UI/AdSlot';
import Logo from '../components/UI/Logo';
import CompleteDrawing from '../games/CompleteDrawing';
import FamilyCrocodile from '../games/FamilyCrocodile';
import HiddenCards from '../games/HiddenCards';
import InvisibleInk from '../games/InvisibleInk';
import KittenGuesser from '../games/KittenGuesser';
import OneLine from '../games/OneLine';
import type { GameModeId } from '../types';
import { RTB_BLOCK_BOTTOM, RTB_BLOCK_LEFT, RTB_BLOCK_RIGHT } from '../utils/ads';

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

      <main className="relative mx-auto flex min-h-0 w-full max-w-[1700px] flex-1 gap-2 px-2 py-2 sm:px-3">
        <AdSlot blockId={RTB_BLOCK_LEFT} variant="skyscraper" className="hidden xl:block" />

        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto">
          <ModeContent mode={modeId} />
        </div>

        <AdSlot blockId={RTB_BLOCK_RIGHT} variant="skyscraper" className="hidden xl:block" />
      </main>

      <footer className="relative hidden shrink-0 px-2 pb-1.5 md:block">
        <AdSlot
          blockId={RTB_BLOCK_BOTTOM}
          variant="horizontal"
          className="mx-auto w-full max-w-[760px]"
        />
      </footer>
    </div>
  );
}

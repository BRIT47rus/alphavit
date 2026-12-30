/**
 * Мастерская, шесть одиночных игр и комнаты друзей.
 */

import { useState } from 'react';
import { Link } from 'react-router-dom';
import AdSlot from '../components/UI/AdSlot';
import StudioBanner from '../components/UI/StudioBanner';
import GameArt from '../components/UI/GameArt';
import '../styles/drawingHome.css';
import Logo from '../components/UI/Logo';
import type { GameModeId } from '../types';
import { loadProgress, resetProgress } from '../utils/storage';
import type { Progress } from '../utils/storage';
import { RTB_BLOCK_LEFT, RTB_BLOCK_RIGHT } from '../utils/ads';

interface ModeInfo {
  id: GameModeId;
  title: string;
  description: string;
  tint: string;
  age: string;
}

const MODES: ModeInfo[] = [
  {
    id: 'kitten',
    title: 'Котёнок рисует',
    description: 'Угадай, что рисует котёнок, пока он не закончил.',
    tint: 'card-tint-blue',
    age: '2–7 лет',
  },
  {
    id: 'crocodile',
    title: 'Семейный Крокодил',
    description: 'Один рисует, остальные угадывают вслух.',
    tint: 'card-tint-green',
    age: 'Для всей семьи',
  },
  {
    id: 'one-line',
    title: 'Одной линией',
    description: 'Нарисуй предмет, не отрывая палец от экрана.',
    tint: 'card-tint-orange',
    age: 'На ловкость',
  },
  {
    id: 'invisible',
    title: 'Невидимые чернила',
    description: 'Иди по следам лапок и прояви свой рисунок.',
    tint: 'card-tint-purple',
    age: 'На память',
  },
  {
    id: 'complete',
    title: 'Дорисуй за Котёнком',
    description: 'Преврати набросок в рыбку, ёлку или мяч.',
    tint: 'card-tint-pink',
    age: 'Творчество',
  },
  {
    id: 'cards',
    title: 'Угадай по 3 деталям',
    description: 'Открывай окошки и угадывай, что за ними.',
    tint: 'card-tint-blue',
    age: '5–7 лет',
  },
];

export default function HomePage() {
  const [progress, setProgress] = useState<Progress>(() => loadProgress());
  const [askReset, setAskReset] = useState(false);

  const handleReset = () => {
    setProgress(resetProgress());
    setAskReset(false);
  };

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden">
      {/* Боковые баннеры РСЯ — как на сайте и в игровых экранах; на узких
          экранах слот скрывается, контент занимает всю ширину */}
      <main className="relative mx-auto flex min-h-0 w-full max-w-[1700px] flex-1 gap-2 px-2 py-2 sm:px-3">
        <AdSlot blockId={RTB_BLOCK_LEFT} variant="skyscraper" className="hidden xl:block" />

        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto">
          <div className="drawing-home">
            <header className="home-heading">
              <Logo size="md" />
              <div className="home-stats">
                <div className="stat-chip">
                  <span className="text-2xl" aria-hidden="true">⭐</span>
                  <span className="stat-value">{progress.stars}</span>
                  <span className="stat-label">звёзд</span>
                </div>
                <div className="stat-chip">
                  <span className="text-2xl" aria-hidden="true">🎯</span>
                  <span className="stat-value">{progress.guessed}</span>
                  <span className="stat-label">угадано</span>
                </div>
                <div className="stat-chip">
                  <span className="text-2xl" aria-hidden="true">🔥</span>
                  <span className="stat-value">{progress.bestStreak}</span>
                  <span className="stat-label">серия</span>
                </div>
                <div className="stat-chip">
                  <span className="text-2xl" aria-hidden="true">🐊</span>
                  <span className="stat-value">{progress.crocodileScore}</span>
                  <span className="stat-label">в Крокодиле</span>
                </div>
              </div>
            </header>
            <StudioBanner />

            <div className="home-modes">
              <h2 className="font-black">Игры</h2>
              <Link to="/friends" className="home-friends" aria-label="Играть с друзьями, до 4 человек">
                <span aria-hidden="true">👫</span> Играть с друзьями
                <span className="hidden text-sm font-bold sm:inline">до 4 человек</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>

            <div className="home-games">
              {MODES.map((mode) => (
                <Link
                  key={mode.id}
                  to={`/play/${mode.id}`}
                  className={`home-game ${mode.tint}`}
                  aria-label={`${mode.title}. ${mode.description}`}
                >
                  <GameArt mode={mode.id} />
                  <div className="min-w-0">
                    <span className="game-age">{mode.age}</span>
                    <h3>{mode.title}</h3>
                    <p>{mode.description}</p>
                  </div>
                </Link>
              ))}
            </div>

            <p className="mt-5 text-center text-sm font-bold text-text-secondary">
              В мастерской рисунки остаются на устройстве. Для игры с друзьями нужна ссылка на комнату.
            </p>

            <button
              type="button"
              onClick={() => setAskReset(true)}
              className="mt-3 inline-flex min-h-11 items-center gap-1 rounded-full px-4 text-sm font-bold text-text-muted underline decoration-2 underline-offset-4 transition-colors hover:text-text-secondary"
            >
              🧹 Сбросить прогресс
            </button>
          </div>
        </div>

        <AdSlot blockId={RTB_BLOCK_RIGHT} variant="skyscraper" className="hidden xl:block" />
      </main>

      {askReset && (
        <div
          className="star-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Сброс прогресса"
        >
          <div className="card-bukvosha w-full max-w-sm text-center">
            <div className="mb-2 text-4xl" aria-hidden="true">🧹</div>
            <h2 className="mb-2 text-xl font-bold text-text-primary">Сбросить прогресс?</h2>
            <p className="mb-5 text-sm font-medium text-text-secondary">
              Звёздочки и рекорды обнулятся. Это навсегда.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
              <button type="button" className="btn-warm w-full sm:w-auto" onClick={handleReset}>
                Да, сбросить
              </button>
              <button
                type="button"
                className="btn-outline w-full sm:w-auto"
                onClick={() => setAskReset(false)}
              >
                Отмена
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Главный экран — выбор одного из шести офлайн-режимов.
 */

import { useState } from 'react';
import { Link } from 'react-router-dom';
import AdSlot from '../components/UI/AdSlot';
import Logo from '../components/UI/Logo';
import type { GameModeId } from '../types';
import { loadProgress, resetProgress } from '../utils/storage';
import type { Progress } from '../utils/storage';
import { RTB_BLOCK_LEFT, RTB_BLOCK_RIGHT } from '../utils/ads';

interface ModeInfo {
  id: GameModeId;
  emoji: string;
  title: string;
  description: string;
  tint: string;
  age: string;
}

const MODES: ModeInfo[] = [
  {
    id: 'kitten',
    emoji: '🎨',
    title: 'Котёнок рисует',
    description: 'Котёнок рисует предмет — угадай, что это. Чем быстрее, тем больше звёзд!',
    tint: 'card-tint-blue',
    age: '2–7 лет',
  },
  {
    id: 'crocodile',
    emoji: '👨‍👩‍👧',
    title: 'Семейный Крокодил',
    description: 'Передай устройство: один рисует, другой угадывает вслух.',
    tint: 'card-tint-green',
    age: 'Для всей семьи',
  },
  {
    id: 'one-line',
    emoji: '✍️',
    title: 'Одной линией',
    description: 'Нарисуй слово одним росчерком, не отрывая палец от экрана!',
    tint: 'card-tint-orange',
    age: 'Весёлый челлендж',
  },
  {
    id: 'invisible',
    emoji: '🫥',
    title: 'Невидимые чернила',
    description: 'Рисуй вслепую — видны только лапки Котёнка. Потом рисунок проявится!',
    tint: 'card-tint-purple',
    age: 'Максимум смеха',
  },
  {
    id: 'complete',
    emoji: '🖍️',
    title: 'Дорисуй за Котёнком',
    description: 'Котёнок нарисовал заготовку — преврати её в рыбу, ёлку или мяч!',
    tint: 'card-tint-pink',
    age: 'Творчество',
  },
  {
    id: 'cards',
    emoji: '🔍',
    title: 'Угадай по 3 деталям',
    description: 'Рисунок спрятан за 9 карточками. Открывай по одной и угадывай!',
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
          <div className="mx-auto flex w-full max-w-5xl flex-col items-center px-1 pb-4 pt-2 sm:pt-4">
            {/* Шапка: логотип + фраза справа от него (без кота) */}
            <header className="mb-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
              <Logo size="lg" />
              <p className="max-w-[260px] rounded-2xl border-[3px] border-border-warm bg-white px-4 py-2 text-center text-sm font-bold text-text-primary shadow-sm sm:text-base">
                Рисуй, угадывай и фантазируй!
              </p>
            </header>

        {/* Статистика */}
        <div className="mb-6 grid w-full max-w-2xl grid-cols-2 gap-2 sm:grid-cols-4">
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

        {/* Режимы */}
        <h2 className="mb-3 self-start text-xl font-bold text-text-primary sm:self-center">
          Выбери игру
        </h2>

        <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {MODES.map((mode) => (
            <Link
              key={mode.id}
              to={`/play/${mode.id}`}
              className={`${mode.tint} group flex flex-col gap-2 no-underline transition-transform hover:-translate-y-1`}
              aria-label={`${mode.title}. ${mode.description}`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-4xl" aria-hidden="true">
                  {mode.emoji}
                </span>
                <span className="badge-bukvosha shrink-0">{mode.age}</span>
              </div>

              <h3 className="text-lg font-bold text-text-primary">{mode.title}</h3>
              <p className="text-sm font-medium leading-snug text-text-secondary">
                {mode.description}
              </p>

              <span className="mt-auto inline-flex items-center gap-1 text-sm font-bold text-accent-blueDark">
                Играть <span aria-hidden="true">→</span>
              </span>
            </Link>
          ))}
        </div>

        {/* Совместная игра: отличается от одиночных режимов — вынесена отдельно */}
        <Link
          to="/friends"
          className="card-bukvosha card-tint-purple mt-3 flex w-full items-center gap-3 no-underline transition-transform hover:-translate-y-1"
          aria-label="Играть с друзьями. Рисовалка и Крокодил по ссылке, до 4 человек."
        >
          <span className="text-4xl" aria-hidden="true">👫</span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-2">
              <span className="text-lg font-bold text-text-primary">Играть с друзьями</span>
              <span className="badge-bukvosha shrink-0 !bg-accent-purple/20">до 4 друзей</span>
            </span>
            <span className="mt-0.5 block text-sm font-medium leading-snug text-text-secondary">
              Создай комнату и отправь ссылку: рисуйте вместе или играйте в «Крокодила» с чатом.
            </span>
          </span>
          <span className="text-xl font-bold text-accent-blueDark" aria-hidden="true">→</span>
        </Link>

        <p className="mt-6 max-w-2xl text-center text-sm font-medium text-text-muted">
          🛡️ Без интернета, чатов и чужих людей. Только вы, Котёнок и рисунки.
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

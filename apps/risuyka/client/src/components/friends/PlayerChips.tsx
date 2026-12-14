/**
 * Игроки комнаты: цвет, имя, счёт, «в сети», корона хозяина.
 */

import type { PublicPlayer } from '../../friends/types';

interface PlayerChipsProps {
  players: PublicPlayer[];
  myId: string;
  /** Показывать счёт (в «Крокодиле»). */
  showScore?: boolean;
  /** Кто сейчас рисует (в «Крокодиле»). */
  drawerId?: string | null;
  className?: string;
}

export default function PlayerChips({
  players,
  myId,
  showScore = false,
  drawerId = null,
  className = '',
}: PlayerChipsProps) {
  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`}>
      {players.map((player) => {
        const mine = player.id === myId;
        const isDrawer = player.id === drawerId;
        return (
          <span
            key={player.id}
            className={`inline-flex max-w-full items-center gap-1.5 rounded-full border-2 px-2.5 py-1 text-xs font-bold ${
              mine ? 'border-accent-blue bg-white' : 'border-border-warm bg-white/80'
            } ${player.connected ? 'opacity-100' : 'opacity-50'} ${
              isDrawer ? 'ring-2 ring-accent-orange' : ''
            }`}
            title={
              (player.isHost ? 'Хозяин комнаты. ' : '') +
              (player.connected ? 'В сети' : 'Отключился') +
              (isDrawer ? '. Рисует' : '')
            }
          >
            <span
              className="h-3 w-3 shrink-0 rounded-full border border-black/10"
              style={{ backgroundColor: player.color }}
              aria-hidden="true"
            />
            <span className="truncate text-text-primary">
              {player.isHost && <span aria-hidden="true">👑 </span>}
              {player.name}
              {mine && <span className="text-text-muted"> (я)</span>}
            </span>
            {isDrawer && <span aria-hidden="true">🖌️</span>}
            {showScore && (
              <span className="rounded-full bg-surface-light px-1.5 text-text-primary">
                {player.score}
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
}

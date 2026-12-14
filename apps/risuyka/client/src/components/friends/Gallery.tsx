/**
 * Галерея «Общего задания»: рисунки всех участников после окончания.
 */

import { useEffect, useRef } from 'react';
import Avatar from './Avatar';
import { drawThumb } from '../../friends/thumb';
import type { GalleryItem, PublicPlayer, RoomView } from '../../friends/types';

interface GalleryProps {
  view: RoomView;
  code: string;
}

export default function Gallery({ view, code }: GalleryProps) {
  const byId = new Map<string, PublicPlayer>(view.players.map((player) => [player.id, player]));
  const items = view.gallery.filter((item) => byId.has(item.player));

  return (
    <div className="absolute inset-0 overflow-y-auto rounded-[18px] bg-white p-2.5">
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((item) => (
          <GalleryCard
            key={item.player}
            item={item}
            player={byId.get(item.player) as PublicPlayer}
            code={code}
          />
        ))}
      </div>
    </div>
  );
}

function GalleryCard({
  item,
  player,
  code,
}: {
  item: GalleryItem;
  player: PublicPlayer;
  code: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (ref.current) drawThumb(ref.current, item.strokes);
  }, [item.strokes]);

  const empty = item.strokes.length === 0;

  return (
    <figure className="flex flex-col gap-1 rounded-2xl border-2 border-border-warm bg-bg-mid/40 p-1.5">
      <canvas
        ref={ref}
        width={360}
        height={240}
        className="aspect-[3/2] w-full rounded-xl border border-black/5 bg-white"
        role="img"
        aria-label={`Рисунок: ${player.name}${empty ? ', пусто' : ''}`}
      />
      <figcaption className="flex items-center gap-1.5 px-1 text-sm font-bold text-text-primary">
        <Avatar code={code} playerId={player.id} avatar={player.avatar} color={player.color} size={22} />
        <span className="truncate">{player.name}</span>
        {empty && <span className="text-xs font-semibold text-text-muted">(пусто)</span>}
      </figcaption>
    </figure>
  );
}

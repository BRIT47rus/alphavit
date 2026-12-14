/**
 * Аватар участника: картинка с сервера, эмодзи или цветной кружок.
 */

import { avatarImageUrl, isImageAvatar } from '../../friends/avatar';

interface AvatarProps {
  code: string;
  playerId: string;
  avatar: string;
  /** Цвет игрока — если аватарки ещё нет. */
  color?: string;
  size?: number;
  className?: string;
}

export default function Avatar({
  code,
  playerId,
  avatar,
  color = '#4D96FF',
  size = 20,
  className = '',
}: AvatarProps) {
  const style = { width: size, height: size };

  // Предпросмотр только что загруженного фото (ещё не на сервере).
  if (avatar.startsWith('data:image/')) {
    return (
      <img
        src={avatar}
        alt=""
        width={size}
        height={size}
        className={`shrink-0 rounded-full border border-black/10 object-cover ${className}`}
        style={style}
        draggable={false}
      />
    );
  }

  if (isImageAvatar(avatar)) {
    const url = avatarImageUrl(code, playerId, avatar);
    return (
      <img
        src={url ?? undefined}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        className={`shrink-0 rounded-full border border-black/10 object-cover ${className}`}
        style={style}
        draggable={false}
      />
    );
  }

  if (avatar) {
    return (
      <span
        className={`flex shrink-0 items-center justify-center rounded-full bg-white/70 leading-none ${className}`}
        style={{ ...style, fontSize: Math.round(size * 0.82) }}
        aria-hidden="true"
      >
        {avatar}
      </span>
    );
  }

  return (
    <span
      className={`shrink-0 rounded-full border border-black/10 ${className}`}
      style={{ ...style, backgroundColor: color }}
      aria-hidden="true"
    />
  );
}

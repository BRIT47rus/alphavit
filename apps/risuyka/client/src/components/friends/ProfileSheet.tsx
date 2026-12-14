/**
 * Профиль участника: имя и аватар (готовый или своё фото).
 * Всё, что выбрано, остаётся на устройстве в localStorage.
 */

import { useRef, useState } from 'react';
import Avatar from './Avatar';
import { AVATAR_EMOJI, fileToAvatar, isImageAvatar } from '../../friends/avatar';

interface ProfileSheetProps {
  code: string;
  playerId: string;
  color: string;
  name: string;
  avatar: string;
  onSave: (next: { name: string; avatar: string }) => void;
  onClose: () => void;
}

export default function ProfileSheet({
  code,
  playerId,
  color,
  name,
  avatar,
  onSave,
  onClose,
}: ProfileSheetProps) {
  const [nextName, setNextName] = useState(name);
  const [nextAvatar, setNextAvatar] = useState(avatar);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const dataUrl = await fileToAvatar(file);
      setNextAvatar(dataUrl);
    } catch {
      setError('Не получилось прочитать картинку. Попробуйте другую.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="star-overlay" role="dialog" aria-modal="true" aria-label="Мой профиль">
      <div className="card-bukvosha w-full max-w-sm">
        <h2 className="mb-1 text-lg font-bold text-text-primary">Мой профиль</h2>
        <p className="mb-3 text-xs font-medium text-text-muted">
          Друзья увидят это имя и аватар в комнате.
        </p>

        <label className="mb-1 block text-xs font-bold text-text-muted" htmlFor="profile-name">
          Имя
        </label>
        <input
          id="profile-name"
          value={nextName}
          onChange={(event) => setNextName(event.target.value)}
          maxLength={14}
          className="input-bukvosha mb-3"
          placeholder="Как тебя зовут?"
        />

        <span className="mb-1 block text-xs font-bold text-text-muted">Аватар</span>
        <div className="mb-3 grid grid-cols-6 gap-1.5">
          {AVATAR_EMOJI.map((emoji) => {
            const active = nextAvatar === emoji;
            return (
              <button
                key={emoji}
                type="button"
                onClick={() => setNextAvatar(emoji)}
                className={`flex h-11 items-center justify-center rounded-full border-2 text-2xl leading-none transition-transform ${
                  active
                    ? 'scale-105 border-accent-blue bg-white ring-2 ring-accent-blue'
                    : 'border-transparent bg-bg-mid hover:border-border-warm'
                }`}
                aria-label={`Аватар ${emoji}`}
                aria-pressed={active}
              >
                {emoji}
              </button>
            );
          })}
        </div>

        <div className="mb-3 flex items-center gap-2">
          <Avatar code={code} playerId={playerId} avatar={nextAvatar} color={color} size={40} />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={busy}
            className="btn-outline flex-1 !py-2.5 text-sm"
          >
            {busy ? 'Готовим…' : '📷 Загрузить фото'}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => {
              void handleFile(event.target.files?.[0]);
              event.target.value = '';
            }}
          />
        </div>

        {isImageAvatar(nextAvatar) && (
          <p className="mb-3 text-center text-xs font-medium text-text-muted">
            Фото уменьшено до 96×96 и сохранится на этом устройстве.
          </p>
        )}

        {error && (
          <p className="mb-3 rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-danger" role="alert">
            {error}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            className="btn-letter"
            onClick={() => onSave({ name: nextName.trim() || name, avatar: nextAvatar })}
            disabled={busy}
          >
            Сохранить
          </button>
          <button type="button" className="btn-outline" onClick={onClose}>
            Отмена
          </button>
        </div>
      </div>
    </div>
  );
}

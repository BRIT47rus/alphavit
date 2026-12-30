/**
 * «Играть с друзьями» — создать комнату или войти по ссылке.
 *
 * Комната живёт 6 часов; войти можно только зная код из ссылки,
 * максимум 4 человека. Ключи игрока лежат в sessionStorage: перезагрузка
 * страницы возвращает в ту же комнату, а новая вкладка попросит имя.
 */

import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AdSlot from '../components/UI/AdSlot';
import KittenMascot from '../components/UI/KittenMascot';
import Logo from '../components/UI/Logo';
import RoomPage from './RoomPage';
import { createRoom, joinErrorMessage, joinRoom } from '../friends/api';
import { loadProfile, saveProfile } from '../friends/profile';
import type { RoomCreds, RoomMode } from '../friends/types';
import { RTB_BLOCK_BOTTOM, RTB_BLOCK_LEFT, RTB_BLOCK_RIGHT } from '../utils/ads';

const STORAGE_KEY = '@risuyka_friends';

const NAME_IDEAS = ['Котёнок', 'Зайчик', 'Лисёнок', 'Мишка', 'Пингвин', 'Ёжик'];

function loadCreds(): RoomCreds | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as RoomCreds;
    if (!parsed?.code || !parsed?.playerId || !parsed?.secret) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveCreds(creds: RoomCreds | null): void {
  try {
    if (creds) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(creds));
    else sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Приватный режим — просто без восстановления.
  }
}

function loadName(): string {
  return loadProfile().name || NAME_IDEAS[0]!;
}

function saveName(name: string): void {
  saveProfile({ name });
}

export default function FriendsPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const roomFromLink = (params.get('room') ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const [creds, setCreds] = useState<RoomCreds | null>(() => {
    const saved = loadCreds();
    if (!saved) return null;
    // Ссылка на другую комнату важнее старой сессии.
    if (roomFromLink && saved.code !== roomFromLink) return null;
    return saved;
  });

  const [name, setName] = useState(() => loadName() || NAME_IDEAS[0]!);
  const [code, setCode] = useState(roomFromLink);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (roomFromLink) setCode(roomFromLink);
  }, [roomFromLink]);

  const shareBase = useMemo(
    () => `${window.location.origin}/risuika/?room=`,
    []
  );

  const enter = (next: RoomCreds) => {
    saveCreds(next);
    saveName(next.name);
    setCreds(next);
    // Убираем ?room= из адреса: дальше живём на /friends.
    navigate('/friends', { replace: true });
  };

  const handleCreate = async (mode: RoomMode) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await createRoom(name.trim() || 'Котёнок', mode);
      enter({
        code: result.code,
        playerId: result.you.id,
        secret: result.you.secret,
        name: result.you.name,
        mode: result.mode,
      });
    } catch (e) {
      setError(joinErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const handleJoin = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const cleanCode = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (cleanCode.length < 6) {
      setError('Код из ссылки — 10 символов. Проверьте ссылку.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const saved = loadCreds();
      const result = await joinRoom(cleanCode, name.trim() || 'Друг', {
        playerId: saved?.code === cleanCode ? saved.playerId : '',
        secret: saved?.code === cleanCode ? saved.secret : '',
      } as { playerId: string; secret: string });
      enter({
        code: result.code,
        playerId: result.you.id,
        secret: result.you.secret,
        name: result.you.name,
        mode: result.mode,
      });
    } catch (e) {
      setError(joinErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const leaveRoom = () => {
    saveCreds(null);
    setCreds(null);
  };

  if (creds) {
    return <RoomPage creds={creds} onLeave={leaveRoom} shareBase={shareBase} />;
  }

  // Друг открыл ссылку: показываем только вход, без «создать игру».
  const joinView = (
    <div className="mx-auto flex min-h-full w-full max-w-md flex-col justify-center px-1 pb-4 pt-2">
        <div className="mb-3 flex items-center gap-2">
          <Link to="/friends" className="btn-tool-idle shrink-0 text-xl no-underline" aria-label="Назад">
            ←
          </Link>
          <Logo size="sm" />
        </div>

        <KittenMascot
          mood={busy ? 'thinking' : error ? 'sad' : 'cheer'}
          size="sm"
          message="Тебя позвали играть! Как тебя зовут?"
          className="mb-3"
        />

        <form onSubmit={handleJoin} className="card-bukvosha card-tint-purple flex flex-col gap-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wide text-text-muted">Комната</span>
            <p className="font-display text-xl font-bold tracking-[0.2em] text-text-primary">
              {roomFromLink}
            </p>
          </div>

          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={14}
            placeholder="Как тебя зовут?"
            aria-label="Как тебя зовут?"
            className="input-bukvosha"
          />

          {error && (
            <p className="rounded-2xl border-2 border-danger/40 bg-red-50 px-3 py-2 text-sm font-bold text-danger" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="btn-letter text-lg" disabled={busy}>
            {busy ? 'Заходим…' : '▶ Войти в игру'}
          </button>

          <p className="text-center text-xs font-medium text-text-muted">
            В комнате максимум 4 человека. Ссылку знаете только вы с друзьями.
          </p>
        </form>
    </div>
  );

  const menuView = (
    <div className="mx-auto flex w-full max-w-3xl flex-col px-1 pb-4 pt-2">
      <div className="mb-2 flex items-center gap-2">
        <Link to="/" className="btn-tool-idle shrink-0 text-xl no-underline" aria-label="Вернуться в меню">
          ←
        </Link>
        <Logo size="sm" />
      </div>

      <KittenMascot
        mood={busy ? 'thinking' : error ? 'sad' : 'happy'}
        size="sm"
        message="Играем вместе! Позови друзей по ссылке."
        className="mb-3"
      />

      <div className="mb-3">
        <label className="mb-1 block text-xs font-bold text-text-muted" htmlFor="friend-name">
          Как тебя зовут?
        </label>
        <input
          id="friend-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={14}
          placeholder="Например, Котёнок"
          className="input-bukvosha"
        />
      </div>

      {error && (
        <p className="mb-3 rounded-2xl border-2 border-danger/40 bg-red-50 px-3 py-2 text-sm font-bold text-danger" role="alert">
          {error}
        </p>
      )}

      <h2 className="mb-2 text-lg font-bold text-text-primary">Создать игру</h2>
      <div className="mb-4 grid gap-2 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => void handleCreate('draw')}
          disabled={busy}
          className="card-bukvosha card-tint-blue text-left transition-transform active:scale-[0.99] disabled:opacity-60"
        >
          <span className="text-3xl" aria-hidden="true">🎨</span>
          <span className="mt-1 block text-base font-bold text-text-primary">Рисовалка</span>
          <span className="text-sm font-medium text-text-secondary">
            Рисуйте все сразу на одном листе — у каждого свой цвет.
          </span>
        </button>

        <button
          type="button"
          onClick={() => void handleCreate('croc')}
          disabled={busy}
          className="card-bukvosha card-tint-green text-left transition-transform active:scale-[0.99] disabled:opacity-60"
        >
          <span className="text-3xl" aria-hidden="true">🐊</span>
          <span className="mt-1 block text-base font-bold text-text-primary">Крокодил</span>
          <span className="text-sm font-medium text-text-secondary">
            Один рисует слово, остальные угадывают в чате.
          </span>
        </button>

        <button
          type="button"
          onClick={() => void handleCreate('prompt')}
          disabled={busy}
          className="card-bukvosha card-tint-orange text-left transition-transform active:scale-[0.99] disabled:opacity-60"
        >
          <span className="text-3xl" aria-hidden="true">🖼️</span>
          <span className="mt-1 block text-base font-bold text-text-primary">Общее задание</span>
          <span className="text-sm font-medium text-text-secondary">
            Всем одно слово — каждый рисует свой. Время задаёт хозяин, потом галерея.
          </span>
        </button>
      </div>

      <h2 className="mb-2 text-lg font-bold text-text-primary">Войти по ссылке</h2>
      <form onSubmit={handleJoin} className="flex flex-col gap-2 sm:flex-row">
        <input
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase())}
          placeholder="Код комнаты (10 символов)"
          maxLength={16}
          autoCapitalize="characters"
          className="input-bukvosha flex-1 font-bold tracking-widest"
          aria-label="Код комнаты"
        />
        <button type="submit" className="btn-letter sm:w-auto" disabled={busy}>
          Войти
        </button>
      </form>

      <p className="mt-4 text-center text-sm font-medium text-text-muted">
        🛡️ В комнату попадут только те, кому вы отправили ссылку. Максимум 4 человека.
      </p>
    </div>
  );

  // Боковые баннеры + нижний: как в игровых экранах (на узких экранах
  // боковые слоты скрываются, нижний остаётся всегда).
  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden">
      <main className="relative mx-auto flex min-h-0 w-full max-w-[1700px] flex-1 gap-2 px-2 py-2 sm:px-3">
        <AdSlot blockId={RTB_BLOCK_LEFT} variant="skyscraper" className="hidden xl:block" />

        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto">
          {roomFromLink ? joinView : menuView}
        </div>

        <AdSlot blockId={RTB_BLOCK_RIGHT} variant="skyscraper" className="hidden xl:block" />
      </main>

      <footer className="relative shrink-0 px-2 pb-1.5">
        <AdSlot
          blockId={RTB_BLOCK_BOTTOM}
          variant="horizontal"
          className="mx-auto w-full max-w-[760px]"
        />
      </footer>
    </div>
  );
}

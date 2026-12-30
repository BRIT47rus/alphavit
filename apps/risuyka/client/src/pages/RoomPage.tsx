/**
 * Комната друзей: «Рисовалка», «Крокодил» и «Общее задание».
 *
 * Раскладка: шапка (игроки, задание, действия) → рабочая зона
 * (боковая реклама · холст · чат) → нижний баннер. На телефоне
 * рабочая зона в колонку: холст → инструменты → чат.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import Avatar from '../components/friends/Avatar';
import ChatPanel from '../components/friends/ChatPanel';
import Gallery from '../components/friends/Gallery';
import PlayerChips from '../components/friends/PlayerChips';
import PromptBar from '../components/friends/PromptBar';
import ProfileSheet from '../components/friends/ProfileSheet';
import SharedCanvas from '../components/friends/SharedCanvas';
import type { SharedCanvasHandle, SharedTool } from '../components/friends/SharedCanvas';
import AdSlot from '../components/UI/AdSlot';
import KittenMascot from '../components/UI/KittenMascot';
import { useRoom } from '../friends/useRoom';
import { loadProfile, saveProfile } from '../friends/profile';
import type { RoomCreds } from '../friends/types';
import { BRUSH_PRESETS, DRAW_COLORS } from '../constants';
import { RTB_BLOCK_BOTTOM, RTB_BLOCK_LEFT, RTB_BLOCK_RIGHT } from '../utils/ads';
import { THEME } from '../utils/theme';

interface RoomPageProps {
  creds: RoomCreds;
  onLeave: () => void;
  shareBase: string;
}

const MODE_LABEL = {
  draw: '🎨 Рисовалка',
  croc: '🐊 Крокодил',
  prompt: '🖼️ Общее задание',
} as const;

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

export default function RoomPage({ creds, onLeave, shareBase }: RoomPageProps) {
  const { view, messages, connected, fatal, session, subscribeEvents } = useRoom(creds);

  const canvasRef = useRef<SharedCanvasHandle>(null);
  const [tool, setTool] = useState<SharedTool>('brush');
  const [size, setSize] = useState(8);
  const [copied, setCopied] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [profile, setProfile] = useState(() => loadProfile());
  const [brushColor, setBrushColor] = useState(() => loadProfile().color);
  const avatarPushed = useRef(false);

  const myId = creds.playerId;
  const isHost = view?.hostId === myId;
  const mode = view?.mode ?? creds.mode;
  const isCroc = mode === 'croc';
  const isPrompt = mode === 'prompt';
  const phase = view?.phase ?? 'lobby';
  const round = view?.round ?? null;
  const prompt = view?.prompt ?? null;
  const isDrawer = !!round && round.drawer === myId;
  const iFinished = !!prompt && prompt.finished.includes(myId);

  const myColor = view?.you.color ?? THEME.blue;
  const inkColor = brushColor || (isCroc ? THEME.textPrimary : myColor);

  const canDraw =
    mode === 'draw'
      ? true
      : isCroc
        ? phase === 'playing' && isDrawer
        : phase === 'playing' && !iFinished;

  const canClear =
    mode === 'draw' ? isHost : isCroc ? isDrawer : phase === 'playing' && !iFinished;

  // Часы сервера: таймеры считаем по разнице с его временем, а не с нашим.
  const skew = view ? view.serverNow - now : 0;
  const remainingFor = (deadline: number): number =>
    Math.max(0, Math.ceil((deadline - (now + skew)) / 1000));
  const remaining = isPrompt && prompt
    ? remainingFor(prompt.deadline)
    : round
      ? remainingFor(round.deadline)
      : 0;

  // Один раз за сессию досылаем свой аватар из профиля (если он отличается).
  useEffect(() => {
    if (!view || avatarPushed.current || !profile.avatar) return;
    if (profile.avatar === view.you.avatar) {
      avatarPushed.current = true;
      return;
    }
    avatarPushed.current = true;
    void session?.send({ action: 'profile', name: profile.name, avatar: profile.avatar });
  }, [view, profile.avatar, profile.name, session]);

  // События холста (чужие штрихи/очистка).
  useEffect(() => {
    return subscribeEvents((events) => {
      canvasRef.current?.applyEvents(events);
    });
  }, [subscribeEvents]);

  // Часики: раунд «Крокодила» и задание.
  useEffect(() => {
    if (!(isCroc || isPrompt) || phase !== 'playing') return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [isCroc, isPrompt, phase]);

  // Новый раунд или задание — кисть по умолчанию.
  const roundKey = isPrompt ? prompt?.no : round?.no;
  useEffect(() => {
    if ((isCroc || isPrompt) && roundKey) setTool('brush');
  }, [isCroc, isPrompt, roundKey]);

  const shareLink = `${shareBase}${creds.code}`;

  const handleShare = useCallback(async () => {
    const ok = await copyText(shareLink);
    setCopied(ok);
    window.setTimeout(() => setCopied(false), 2200);
  }, [shareLink]);

  const handleLeave = () => {
    void session?.send({ action: 'leave' });
    onLeave();
  };

  const handleProfileSave = (next: { name: string; avatar: string }) => {
    setProfile(saveProfile({ name: next.name, avatar: next.avatar }));
    setSheetOpen(false);
    void session?.send({ action: 'profile', name: next.name, avatar: next.avatar });
  };

  const pickColor = (color: string) => {
    setBrushColor(color);
    saveProfile({ color });
    setPaletteOpen(false);
  };

  if (fatal) {
    return (
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-3 px-4 py-4 text-center">
        <KittenMascot mood="sad" size="lg" />
        <h1 className="text-xl font-bold text-text-primary">Комната закрылась</h1>
        <p className="text-sm font-medium text-text-secondary">{fatal}</p>
        <button type="button" className="btn-letter" onClick={onLeave}>
          В меню друзей
        </button>
      </div>
    );
  }

  if (!view) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-2" aria-busy="true">
        <KittenMascot mood="thinking" size="lg" />
        <p className="text-sm font-bold text-text-secondary">Заходим в комнату…</p>
      </div>
    );
  }

  const showGallery = isPrompt && phase === 'result';
  const showTools = !showGallery;
  const showCrocBanner = isCroc;

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden">
      {/* Шапка: назад · режим и код · игроки · действия */}
      <header className="shrink-0 border-b-2 border-border-warm/50 bg-white/55 px-2 py-1.5 backdrop-blur">
        <div className="mx-auto flex w-full max-w-[1700px] flex-wrap items-center gap-x-2 gap-y-1">
          <button
            type="button"
            onClick={handleLeave}
            className="btn-tool-idle !h-11 !w-11 shrink-0 text-xl"
            aria-label="Выйти из комнаты"
            title="Выйти"
          >
            ←
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-2">
              <span className="truncate text-sm font-bold text-text-secondary">{MODE_LABEL[mode]}</span>
              <span className="hidden font-display text-xs tracking-widest text-text-muted sm:inline">
                {creds.code}
              </span>
              {view.locked && (
                <span className="shrink-0 text-xs font-bold text-text-muted">🔒 заперта</span>
              )}
            </div>

            <div className="mt-1 overflow-x-auto scrollbar-hide">
              <PlayerChips
                players={view.players}
                myId={myId}
                code={creds.code}
                showScore={isCroc}
                drawerId={isCroc && phase === 'playing' ? round?.drawer : null}
                doneIds={isPrompt && phase === 'playing' ? prompt?.finished : undefined}
                className="flex-nowrap"
              />
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              className="flex h-11 w-11 items-center justify-center rounded-lg border-2 border-transparent bg-bg-mid p-0.5 transition-colors hover:bg-white"
              aria-label="Мой профиль: имя и аватар"
              title="Мой профиль"
            >
              <Avatar
                code={creds.code}
                playerId={myId}
                avatar={view.you.avatar}
                color={view.you.color}
                size={34}
              />
            </button>

            <button
              type="button"
              onClick={() => void handleShare()}
              className="btn-tool-idle !h-11 !w-11 shrink-0 text-xl"
              aria-label="Скопировать ссылку для друзей"
              title="Ссылка для друзей"
            >
              {copied ? '✅' : '🔗'}
            </button>

            {isHost && (
              <button
                type="button"
                onClick={() => void session?.send({ action: 'lock', locked: !view.locked })}
                className={`btn-tool-idle !h-11 !w-11 shrink-0 text-xl ${view.locked ? '!bg-surface-light' : ''}`}
                aria-label={view.locked ? 'Открыть комнату для новых друзей' : 'Запереть комнату: новые не войдут'}
                aria-pressed={view.locked}
                title={view.locked ? 'Комната заперта' : 'Запереть комнату'}
              >
                {view.locked ? '🔒' : '🔓'}
              </button>
            )}

            <span
              className={`h-2.5 w-2.5 shrink-0 rounded-full ${connected ? 'bg-success' : 'bg-danger'}`}
              title={connected ? 'На связи' : 'Нет связи'}
              aria-label={connected ? 'На связи' : 'Нет связи'}
            />
          </div>
        </div>

        {/* Задание: «Крокодил» или «Общее задание» */}
        {showCrocBanner && (
          <div className="mx-auto mt-1.5 flex w-full max-w-[1700px] items-center gap-2 rounded-2xl border-2 border-border-warm bg-white px-2.5 py-1">
            {phase === 'lobby' && (
              <>
                <span className="min-w-0 flex-1 text-sm font-bold text-text-primary">
                  {isHost ? 'Все собрались? Начинаем!' : 'Ждём, когда хозяин начнёт игру…'}
                </span>
                {isHost && (
                  <button
                    type="button"
                    className="btn-letter !px-4 !py-2 text-sm"
                    onClick={() => void session?.send({ action: 'start' })}
                  >
                    ▶ Начать
                  </button>
                )}
              </>
            )}

            {phase === 'playing' && (
              <>
                <span className="min-w-0 flex-1">
                  {isDrawer ? (
                    <span className="text-sm font-bold text-text-secondary">
                      Твоё слово: <span className="text-lg text-text-primary">{round?.word}</span>
                    </span>
                  ) : (
                    <span className="flex flex-wrap items-baseline gap-x-2">
                      <span className="text-sm font-bold text-text-secondary">Угадай:</span>
                      <span className="font-display text-lg font-bold tracking-[0.25em] text-text-primary">
                        {round?.mask}
                      </span>
                      <span className="text-xs font-bold text-text-muted">
                        {view.players.find((p) => p.id === round?.drawer)?.name} рисует
                      </span>
                    </span>
                  )}
                </span>
                <span
                  className={`badge-bukvosha shrink-0 ${remaining <= 10 ? '!bg-red-100 !text-danger' : ''}`}
                >
                  ⏱ {remaining} с
                </span>
              </>
            )}

            {phase === 'result' && round && (
              <>
                <span className="min-w-0 flex-1 text-sm font-bold text-text-primary">
                  {round.result === 'guessed'
                    ? `🎉 ${view.players.find((p) => p.id === round.guesser)?.name ?? 'Кто-то'} угадал: ${round.word}`
                    : round.result === 'timeout'
                      ? `⏰ Время вышло. Слово: ${round.word}`
                      : `🙈 Пропустили. Слово: ${round.word}`}
                </span>
                {isHost && (
                  <button
                    type="button"
                    className="btn-warm !px-4 !py-2 text-sm"
                    onClick={() => void session?.send({ action: 'next' })}
                  >
                    ▶ Дальше
                  </button>
                )}
              </>
            )}
          </div>
        )}

        {isPrompt && (
          <PromptBar
            view={view}
            isHost={isHost}
            myId={myId}
            remaining={remaining}
            onStart={() => void session?.send({ action: 'start' })}
            onSetTimer={(seconds) => void session?.send({ action: 'settimer', seconds })}
            onFinish={() => void session?.send({ action: 'finish' })}
            onNext={() => void session?.send({ action: 'next' })}
          />
        )}

        {copied && (
          <p
            className="mx-auto mt-1 w-full max-w-[1700px] rounded-xl bg-successBg px-3 py-1 text-center text-xs font-bold text-success"
            role="status"
          >
            Ссылка скопирована — отправьте её друзьям!
          </p>
        )}
      </header>

      {/* Рабочая зона: слева реклама (широкие экраны), холст, чат справа (или снизу на телефоне) */}
      <main className="relative mx-auto flex min-h-0 w-full max-w-[1700px] flex-1 flex-col gap-2 px-2 py-2 md:flex-row">
        <AdSlot blockId={RTB_BLOCK_LEFT} variant="skyscraper" className="hidden xl:block" />

        <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-1.5">
          {/* Холст (или галерея после задания) */}
          <div className="canvas-frame relative min-h-0 flex-1">
            {showGallery ? (
              <Gallery view={view} code={creds.code} />
            ) : (
              <>
                <SharedCanvas
                  ref={canvasRef}
                  session={session}
                  myId={myId}
                  color={inkColor}
                  tool={tool}
                  size={size}
                  canDraw={canDraw}
                  full={view.full}
                  ownOnly={isPrompt}
                  className="!rounded-[18px]"
                />

                {isCroc && phase === 'playing' && !isDrawer && (
                  <div className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center">
                    <span className="rounded-full bg-white/85 px-3 py-1 text-xs font-bold text-text-muted">
                      Смотри и угадывай в чате
                    </span>
                  </div>
                )}

                {/* Цвет: кнопка в углу, палитра — поверх холста, не сжимает его */}
                <button
                  type="button"
                  onClick={() => setPaletteOpen((open) => !open)}
                  className={`absolute left-2 top-2 z-10 flex h-11 w-11 items-center justify-center rounded-full border-2 bg-white/90 shadow-sm active:scale-95 ${
                    paletteOpen ? 'border-accent-blue' : 'border-border-warm'
                  }`}
                  aria-label="Выбрать цвет"
                  aria-expanded={paletteOpen}
                  title="Цвет"
                >
                  <span
                    className="h-6 w-6 rounded-full border border-black/10"
                    style={{ backgroundColor: inkColor }}
                  />
                </button>

                {paletteOpen && (
                  <div className="absolute inset-2 z-20 overflow-y-auto rounded-2xl border-[3px] border-border-warm bg-white p-2 pt-12 shadow-xl">
                    <button
                      type="button"
                      onClick={() => setPaletteOpen(false)}
                      className="absolute right-2 top-2 flex h-10 w-10 items-center justify-center rounded-full border-2 border-border-warm bg-bg-mid text-base font-bold text-text-primary"
                      aria-label="Закрыть палитру"
                    >
                      ✕
                    </button>
                    <div className="grid grid-cols-6 justify-items-center gap-1 sm:grid-cols-8">
                      {DRAW_COLORS.map((swatch) => {
                        const active = inkColor.toUpperCase() === swatch.toUpperCase();
                        return (
                          <button
                            key={swatch}
                            type="button"
                            onClick={() => pickColor(swatch)}
                            className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition-transform sm:h-11 sm:w-11 ${
                              active
                                ? 'scale-110 border-accent-blue ring-2 ring-accent-blue ring-offset-1'
                                : 'border-transparent'
                            }`}
                            aria-label={`Цвет ${swatch}`}
                            aria-pressed={active}
                          >
                            <span
                              className="h-7 w-7 rounded-full border border-black/10"
                              style={{ backgroundColor: swatch }}
                            />
                          </button>
                        );
                      })}

                      <label className="relative flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-border-warm">
                        <span
                          className="pointer-events-none absolute inset-1.5 rounded-full"
                          style={{ backgroundColor: inkColor }}
                          aria-hidden="true"
                        />
                        <span className="pointer-events-none relative text-sm font-bold text-white drop-shadow-[0_1px_2px_rgba(61,43,31,0.9)]">
                          ＋
                        </span>
                        <input
                          type="color"
                          value={/^#[0-9a-f]{6}$/i.test(inkColor) ? inkColor : '#3D2B1F'}
                          onChange={(event) => pickColor(event.target.value)}
                          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                          aria-label="Свой цвет"
                        />
                      </label>
                    </div>
                  </div>
                )}

                {canClear && (
                  <button
                    type="button"
                    onClick={() => void session?.send({ action: 'clear' })}
                    className="absolute right-2 top-2 z-10 flex h-11 w-11 items-center justify-center rounded-full border-2 border-border-warm bg-white/90 text-lg shadow-sm active:scale-95"
                    aria-label="Очистить холст"
                    title="Очистить холст"
                  >
                    🗑️
                  </button>
                )}
              </>
            )}
          </div>

          {/* Инструменты: на узких экранах прокручиваются */}
          {showTools && (
            <div className="flex shrink-0 items-center gap-1 overflow-x-auto rounded-2xl border-[3px] border-border-warm bg-white p-1.5 scrollbar-hide sm:gap-1.5">
              <button
                type="button"
                onClick={() => setTool('brush')}
                className={`${tool === 'brush' ? 'btn-tool-active' : 'btn-tool-idle'} !h-11 !w-11 shrink-0 text-xl`}
                aria-label="Кисть"
                aria-pressed={tool === 'brush'}
              >
                🖌️
              </button>
              <button
                type="button"
                onClick={() => setTool('eraser')}
                className={`${tool === 'eraser' ? 'btn-tool-active' : 'btn-tool-idle'} !h-11 !w-11 shrink-0 text-xl`}
                aria-label="Ластик"
                aria-pressed={tool === 'eraser'}
              >
                🧽
              </button>

              <div className="divider-warm mx-0.5 hidden h-8 sm:block" />

              {BRUSH_PRESETS.map((preset) => {
                const active = size === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setSize(preset)}
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 ${
                      active ? 'border-accent-blue bg-white' : 'border-transparent bg-bg-mid'
                    }`}
                    aria-label={`Толщина ${preset}`}
                    aria-pressed={active}
                  >
                    <span
                      className="rounded-full"
                      style={{
                        width: Math.max(4, preset * 0.7),
                        height: Math.max(4, preset * 0.7),
                        backgroundColor: inkColor,
                      }}
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Чат: снизу на телефоне, справа от холста на планшете и десктопе */}
        <ChatPanel
          messages={messages}
          myId={myId}
          players={view.players}
          code={creds.code}
          onSend={(text) => void session?.send({ action: 'chat', text })}
          placeholder={
            isCroc && phase === 'playing' && !isDrawer ? 'Твоя догадка…' : 'Напиши друзьям…'
          }
          className="h-[30%] max-h-[240px] min-h-[118px] shrink-0 md:h-auto md:max-h-none md:w-[300px] md:shrink-0 lg:w-[340px]"
        />

        <AdSlot blockId={RTB_BLOCK_RIGHT} variant="skyscraper" className="hidden xl:block" />
      </main>

      {/* Нижний баннер: пустой слот не занимает места, пока РСЯ не отдаст креатив */}
      <footer className="relative shrink-0 px-2 pb-1">
        <AdSlot blockId={RTB_BLOCK_BOTTOM} variant="horizontal" className="mx-auto w-full max-w-[760px]" />
      </footer>

      {sheetOpen && (
        <ProfileSheet
          code={creds.code}
          playerId={myId}
          color={view.you.color}
          name={view.you.name}
          avatar={view.you.avatar}
          onSave={handleProfileSave}
          onClose={() => setSheetOpen(false)}
        />
      )}
    </div>
  );
}

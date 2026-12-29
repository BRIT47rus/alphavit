import { Asset } from 'expo-asset';
import { ROOM_TOYS } from '../data/roomToys';
import { recordScene } from '../../catroom3d/src/passport';
import { APP_THEME } from './theme';
import { award, syncGameProfile, profile, saveArt } from '../../catroom3d/src/book';
import { deliver, deliverPath, deliveries, isGame, visitRoom } from '../../catroom3d/src/mailstore';
import { cardFor, roomUrl } from '../../catroom3d/src/post';
import { getLang } from '../i18n/language';

// Keep the Yandex iframe, native builds and the English edition independent.
export function petAvailable(): boolean {
  return typeof window !== 'undefined' && typeof document !== 'undefined'
    && window.top === window && isGame() && getLang() === 'ru';
}

export function petRoom() {
  if (petAvailable()) visitRoom();
}

export function petCollection(): string[] | null {
  if (!petAvailable()) return null;
  try {
    syncGameProfile();
    return deliveries();
  } catch { return null; }
}

export function petVisitGift(id: string) {
  if (petAvailable() && cardFor(id)) visitRoom(id);
}

let timeout: ReturnType<typeof setTimeout> | undefined;
/** Снимаем только своё уведомление при переходе к новому заданию. */
export function dismissPetGift(id: string) {
  if (typeof document === 'undefined') return;
  const notice = document.getElementById('pet-letter');
  if (notice?.dataset.game === id) notice.remove();
}

function notify(id: string, extra = false) {
  const item = cardFor(id);
  if (!item || !document.body) return;
  document.getElementById('pet-letter')?.remove();
  if (timeout) clearTimeout(timeout);
  const el = document.createElement('aside');
  el.id = 'pet-letter';
  el.dataset.game = id;
  el.setAttribute('role','status');
  el.style.cssText = `position:fixed;z-index:320;top:max(env(safe-area-inset-top),6px);left:50%;transform:translateX(-50%);display:flex;align-items:center;max-width:min(90vw,395px);width:max-content;background:${APP_THEME.surface};color:${APP_THEME.textPrimary};border:2px solid ${APP_THEME.accentGold};border-radius:26px;font:800 15px/1.2 system-ui`;
  // Keep the 44 px navigation controls reachable even on a 320 px screen.
  el.style.boxSizing = 'border-box';
  el.style.maxWidth = 'min(395px, calc(100vw - 120px))';
  const link = document.createElement('a');
  link.href = roomUrl(id);
  link.style.cssText = 'display:flex;align-items:center;min-height:44px;padding:4px 0 4px 8px;gap:6px;color:inherit;text-decoration:none;font-size:clamp(12px,3.8vw,15px)';
  if (!extra && ROOM_TOYS[id]) {
    const toy = document.createElement('img');
    toy.alt = '';
    toy.src = Asset.fromModule(ROOM_TOYS[id]).uri;
    toy.style.cssText = 'width:clamp(36px,11vw,56px);aspect-ratio:1;object-fit:contain;flex:none';
    link.append(toy);
  }
  link.append((extra ? '🎁 Новый подарок' : item.name) + ' · К коту →');
  const dismiss = document.createElement('button');
  dismiss.type = 'button';
  dismiss.textContent = '×';
  dismiss.setAttribute('aria-label','Закрыть уведомление о подарке');
  dismiss.style.cssText = 'min-width:44px;min-height:44px;border:0;background:transparent;color:inherit;font-size:24px;cursor:pointer';
  dismiss.onclick = () => el.remove();
  el.append(link,dismiss);
  document.body.append(el);
  if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    el.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 260 });
    link.querySelector('img')?.animate?.([
      { transform: 'scale(.65) rotate(-12deg)' }, { transform: 'scale(1.13) rotate(6deg)' },
      { transform: 'scale(1) rotate(0deg)' },
    ], { duration: 480, easing: 'ease-out' });
  }
  timeout = setTimeout(() => el.remove(), id === 'coloring' ? 14000 : 4800);
  // Экран может освободить место для следующего задания раньше таймера.
  return () => el.remove();
}

export function petReward(kind: string, value = '') {
  try {
    if (petAvailable()) { syncGameProfile(); award(kind, value); }
  } catch { /* Optional rewards must never interrupt a game. */ }
}

export function petWin(id: string, kind = 'task', value = '', firstOnly = false) {
  try {
    if (!petAvailable() || !cardFor(id)) return;
    syncGameProfile();
    const fresh = deliver(id);
    if (!fresh && firstOnly) return;
    const unlocked = award(kind, value, true);
    if (fresh || unlocked || id === 'coloring') return notify(id, !fresh);
  } catch { /* Storage restrictions must not interrupt a round. */ }
}

export function petJourney(count: number) {
  try {
    if (!petAvailable()) return;
    syncGameProfile();
    const ids = deliverPath(count);
    if (ids.length) notify(ids[ids.length - 1]);
  } catch { /* Preserve journey progress even if cookies are disabled. */ }
}

// Only completed, predefined game content is passed to the room.
export function petScene(id: string, value: string) {
  try {
    if (!petAvailable()) return;
    syncGameProfile();
    recordScene(id, value);
  } catch { /* Optional scene */ }
}

export function petArtwork(canvas: HTMLCanvasElement) {
  if (!petAvailable()) return;
  try {
    syncGameProfile();
    const mini = document.createElement('canvas');
    mini.width = mini.height = 384;
    mini.getContext('2d')?.drawImage(canvas, 0, 0, 384, 384);
    const image = mini.toDataURL('image/webp', .88);
    if (image.length > 420000) return;
    const link = document.querySelector<HTMLAnchorElement>('#pet-letter a');
    if (!link) return;
    link.textContent = '🖼 В рамку к котёнку →';
    const target = new URL(roomUrl('coloring'));
    target.search = '?drawing';
    link.href = target.href;
    link.onclick = event => {
      event.preventDefault();
      if (target.origin === location.origin) {
        saveArt(image);
        location.assign(target.href);
        return;
      }
      const child = window.open(target.href, '_blank');
      if (!child) return;
      const send = (e: MessageEvent) => {
        if (e.source !== child || e.origin !== target.origin || e.data !== 'bukwosha-art-ready') return;
        child.postMessage({ type: 'bukwosha-art', image, profile }, target.origin);
        window.removeEventListener('message', send);
      };
      window.addEventListener('message', send);
      setTimeout(() => window.removeEventListener('message', send), 30000);
    };
  } catch { /* Artwork export continues independently */ }
}


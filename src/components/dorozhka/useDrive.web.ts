import { useCallback, useRef, useState, type PointerEvent } from 'react';
import { useFocusEffect } from 'expo-router';
import { playSyllableSound } from '../../utils/sounds';
import { startRoadVoice } from './roadVoice.web';

type Ride = {
  lane: HTMLButtonElement;
  pointer: number | null;
  down: number;
  start: number;
  distance: number;
  stars: HTMLElement[];
  voice?: ReturnType<typeof startRoadVoice>;
  frame?: number;
};

function advance(ride: Ride, progress: number) {
  ride.lane.style.setProperty('--ride', String(progress));
  for (const star of ride.stars) {
    star.toggleAttribute('data-taken', progress >= Number(star.dataset.at));
  }
}

// У всех дорожек один активный указатель. Движение пальца меняет только
// положение машинки. Звук принадлежит поездке и не зависит от числа событий.
export function useDrive(still: boolean, slow: boolean, quiet: () => void, finish: (vowel: string) => void) {
  const active = useRef<Ride | null>(null);
  const [busy, setBusy] = useState(false);

  const cancel = useCallback(() => {
    const ride = active.current;
    if (!ride) return;
    active.current = null;
    if (ride.frame !== undefined) cancelAnimationFrame(ride.frame);
    ride.voice?.cancel();
    ride.lane.removeAttribute('data-driving');
    advance(ride, 0);
    setBusy(false);
  }, []);

  useFocusEffect(useCallback(() => {
    const hide = () => { if (document.hidden) cancel(); };
    window.addEventListener('blur', cancel);
    window.addEventListener('resize', cancel);
    document.addEventListener('visibilitychange', hide);
    return () => {
      window.removeEventListener('blur', cancel);
      window.removeEventListener('resize', cancel);
      document.removeEventListener('visibilitychange', hide);
      cancel();
    };
  }, [cancel]));

  function bind(syllable: string, key: number, car: number) {
    function begin(lane: HTMLButtonElement, pointer: number | null, down: number) {
      if (active.current) return;
      quiet();
      const bounds = lane.getBoundingClientRect();
      const inset = key + car / 2;
      const ride: Ride = {
        lane, pointer, down, start: Math.max(bounds.left + inset, Math.min(down, bounds.left + key + car)),
        distance: Math.max(1, bounds.width - 2 * inset),
        stars: Array.from(lane.querySelectorAll<HTMLElement>('[data-at]')),
      };
      active.current = ride;
      lane.setAttribute('data-driving', '');
      setBusy(true);
      return ride;
    }

    function arrive(ride: Ride) {
      active.current = null;
      advance(ride, 1);
      if (ride.voice) ride.voice.finish();
      else void playSyllableSound(syllable);
      finish(syllable[1]);
      setBusy(false);
    }

    function automatic(ride: Ride) {
      ride.pointer = null;
      if (still) return arrive(ride);
      ride.voice = startRoadVoice(syllable);
      const start = performance.now();
      const duration = slow ? 1800 : 980;
      function frame(now: number) {
        if (active.current !== ride) return;
        const p = Math.max(0, (now - start) / duration);
        if (p >= 1) return arrive(ride);
        advance(ride, p);
        ride.frame = requestAnimationFrame(frame);
      }
      frame(start);
    }

    function move(e: PointerEvent<HTMLButtonElement>) {
      const ride = active.current;
      if (!ride || ride.pointer !== e.pointerId || ride.lane !== e.currentTarget) return;
      if (!ride.voice && Math.abs(e.clientX - ride.down) < 6) return;
      const p = Math.max(0, (e.clientX - ride.start) / ride.distance);
      if (p === 0 && !ride.voice) return;
      ride.voice ??= startRoadVoice(syllable);
      if (p >= 0.86) arrive(ride);
      else advance(ride, p);
    }

    function lost(e: PointerEvent<HTMLButtonElement>) {
      if (active.current?.pointer === e.pointerId) cancel();
    }

    return {
      onPointerDown(e: PointerEvent<HTMLButtonElement>) {
        if (!e.isPrimary || e.button !== 0 || active.current) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        begin(e.currentTarget, e.pointerId, e.clientX);
      },
      onPointerMove: move,
      onPointerUp(e: PointerEvent<HTMLButtonElement>) {
        move(e);
        const ride = active.current;
        if (!ride || ride.pointer !== e.pointerId) return;
        if (ride.voice || Math.abs(e.clientX - ride.down) >= 6) cancel();
        else automatic(ride);
      },
      onPointerCancel: lost,
      onLostPointerCapture: lost,
      onClick(e: React.MouseEvent<HTMLButtonElement>) {
        if (e.detail !== 0) return; // мышь и касание уже обработаны в pointerup
        const ride = begin(e.currentTarget, null, 0);
        if (ride) automatic(ride);
      },
    };
  }

  return { busy, bind, cancel };
}

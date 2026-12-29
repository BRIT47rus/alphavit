import React, { useCallback, useEffect, useRef } from 'react';
import { StyleSheet, View, type ScrollView } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { APP_THEME } from '../../utils/theme';
import { acquireNightTheme } from '../../utils/themeMode';

type Props = {
  card: React.RefObject<View | null>;
  scrollRef: React.RefObject<ScrollView | null>;
  onHighlight: (id: string | null) => void;
  playingSyl: string | null;
};

/** Веб. Ищем слог только в строке под лучом, включая переносы длинных слов. */
function syllableAt(card: HTMLElement, x: number, y: number) {
  const row = document.elementFromPoint(x, y)?.closest('[id^="skz-sent-"]');
  if (!row || !card.contains(row)) return null;
  let best: string | null = null;
  let distance = 24 * 24;
  for (const el of row.querySelectorAll('[id^="skz-"]')) {
    for (const r of el.getClientRects()) {
      const dx = Math.max(0, r.left - x, x - r.right);
      const dy = Math.max(0, r.top - y, y - r.bottom);
      const d = dx * dx + dy * dy;
      if (d === 0) return el.id;
      if (d < distance) {
        best = el.id;
        distance = d;
      }
    }
  }
  return best;
}

function positionBeam(light: HTMLElement, x: number, y: number) {
  const rect = light.getBoundingClientRect();
  light.style.setProperty('--beam-x', Math.max(0, Math.min(rect.width, x - rect.left)) + 'px');
  light.style.setProperty('--beam-y', Math.max(0, Math.min(rect.height, y - rect.top)) + 'px');
}

export default function ReadingLight({ card, scrollRef, onHighlight, playingSyl }: Props) {
  const layer = useRef<View>(null);
  const held = useRef(false);
  const following = useRef(false);
  useEffect(() => {
    following.current = !!playingSyl;
    if (!playingSyl || held.current) return;
    const light = layer.current as unknown as HTMLElement;
    const syllable = document.getElementById(playingSyl);
    if (!light || !syllable) return;
    const r = syllable.getBoundingClientRect();
    positionBeam(light, r.left + r.width / 2, r.top + r.height / 2);
    onHighlight(null);
  }, [playingSyl, onHighlight]);

  useFocusEffect(useCallback(() => {
    const node = card.current as unknown as HTMLElement;
    const light = layer.current as unknown as HTMLElement;
    const scroller = scrollRef.current as unknown as HTMLElement;
    if (!node || !light) return;
    const release = acquireNightTheme();
    let start: { x: number; y: number } | null = null;
    let dragged = false;
    let frame = 0;
    // При прокрутке за правый край луч остаётся на видимой части страницы.
    const center = () => {
      if (!scroller || following.current || held.current) return;
      const rect = scroller.getBoundingClientRect();
      positionBeam(light, rect.left + rect.width * 0.4, rect.top + rect.height / 2 + 20);
      onHighlight(null);
    };
    center();
    const paint = (x: number, y: number) => {
      const id = syllableAt(node, x, y);
      positionBeam(light, x, y);
      onHighlight(id);
    };
    const onPointer = (e: PointerEvent) => {
      if (!e.isPrimary) return;
      const { clientX: x, clientY: y } = e;
      if (e.type === 'pointerdown') {
        held.current = true;
        dragged = false;
        start = { x, y };
      }
      if (start && Math.hypot(x - start.x, y - start.y) > 8) dragged = true;
      // Касание подсвечивает выбранный слог. При ведении луч чуть выше пальца.
      const lift = e.pointerType === 'touch' && dragged ? 26 : 0;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => paint(x, y - lift));
    };
    const end = () => {
      start = null;
      held.current = false;
    };
    const guardClick = (event: MouseEvent) => {
      if (dragged && event.detail) event.stopPropagation();
    };
    node.addEventListener('pointerdown', onPointer);
    node.addEventListener('pointermove', onPointer);
    scroller?.addEventListener('scroll', center, { passive: true });
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    node.addEventListener('click', guardClick, true);
    return () => {
      cancelAnimationFrame(frame);
      node.removeEventListener('pointerdown', onPointer);
      node.removeEventListener('pointermove', onPointer);
      scroller?.removeEventListener('scroll', center);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      end();
      node.removeEventListener('click', guardClick, true);
      release();
    };
  }, [card, scrollRef, onHighlight]));

  return <View ref={layer} pointerEvents="none" style={[StyleSheet.absoluteFill, {
    zIndex: 4,
    backgroundImage: `radial-gradient(circle clamp(96px, 16vw, 152px) at var(--beam-x, 45%) var(--beam-y, 90px), ${APP_THEME.beamCenter}, transparent 55%, ${APP_THEME.beamEdge} 100%)`,
  }]} />;
}

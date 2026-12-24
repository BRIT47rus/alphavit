/**
 * Поле «Обведи букву» (2026-12-22) для тренажёра по буквам (web-only).
 * Перенос логики витрины (showcase/src/scripts/bukvy-zadaniya.js): маска
 * буквы строится по шрифту на offscreen-canvas, засчитываются закрашенные
 * клетки маски (сетка 6 px, порог 80%). Canvas создаётся императивно поверх
 * View-контейнера (react-native-web), поэтому работает без WebView.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';
import { useResponsive } from '../../utils/responsive';
import { playSfx } from '../../utils/sounds';
import { playVoiceSequence } from '../../utils/voiceSequence';

const TR_SIZE = 360;
const TR_CELL = 6;
const TR_GRID = TR_SIZE / TR_CELL;
const TR_DONE_AT = 0.8;

type Props = {
  letter: string;
  brushColor: string;
  reduceMotion: boolean;
  onDone: () => void;
  onClose: () => void;
};

export default function TracePad({ letter, brushColor, reduceMotion, onDone, onClose }: Props) {
  const r = useResponsive();
  const hostRef = useRef<View>(null);
  const [status, setStatus] = useState('Начни водить по пунктирной букве.');
  const [pct, setPct] = useState(0);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    const h = playVoiceSequence([{ kind: 'action', key: 'logopediya-bukvy-tracepad-hint' }], { gapMs: 0 });
    return () => h.cancel();
  }, []);

  // Размеры поля: на телефоне/низком ландшафте вписываем в экран.
  const shortHeight = r.height < 460;
  const padSize = Math.max(
    110,
    Math.min(340, r.width - 64, r.height - (shortHeight ? 184 : 190)),
  );

  const drawGuide = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      pos: { x: number; y: number },
      guideFill: string,
      guideStroke: string,
    ) => {
      ctx.clearRect(0, 0, TR_SIZE, TR_SIZE);
      ctx.fillStyle = guideFill;
      ctx.fillText(letter, pos.x, pos.y);
      ctx.setLineDash([14, 12]);
      ctx.lineWidth = 4;
      ctx.strokeStyle = guideStroke;
      ctx.strokeText(letter, pos.x, pos.y);
      ctx.setLineDash([]);
    },
    [letter],
  );

  useEffect(() => {
    const host = hostRef.current as unknown as HTMLElement | null;
    if (!host || typeof document === 'undefined') return;

    const canvas = document.createElement('canvas');
    canvas.width = TR_SIZE;
    canvas.height = TR_SIZE;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.touchAction = 'none';
    canvas.style.cursor = 'crosshair';
    canvas.style.borderRadius = `${SIZES.radiusLg}px`;
    canvas.setAttribute('aria-label', `Поле для обводки буквы ${letter}`);
    host.appendChild(canvas);
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      host.removeChild(canvas);
      return;
    }

    const family =
      (typeof window !== 'undefined' && window.getComputedStyle(host).fontFamily) ||
      'sans-serif';

    const setFont = (target: CanvasRenderingContext2D) => {
      target.font = `900 ${Math.round(TR_SIZE * 0.72)}px ${family}`;
      target.textAlign = 'center';
      target.textBaseline = 'alphabetic';
    };

    const layout = (target: CanvasRenderingContext2D) => {
      setFont(target);
      const m = target.measureText(letter);
      const asc = m.actualBoundingBoxAscent || 0;
      const desc = m.actualBoundingBoxDescent || 0;
      return { x: TR_SIZE / 2, y: (TR_SIZE + asc - desc) / 2 };
    };

    const pos = layout(ctx);

    // Маска буквы (offscreen): клетки, попавшие в глиф.
    const off = document.createElement('canvas');
    off.width = TR_SIZE;
    off.height = TR_SIZE;
    const offCtx = off.getContext('2d');
    const mask = new Uint8Array(TR_GRID * TR_GRID);
    let letterCells = 0;
    if (offCtx) {
      const offPos = layout(offCtx);
      offCtx.fillStyle = APP_THEME.playerBg;
      offCtx.fillText(letter, offPos.x, offPos.y);
      const pixels = offCtx.getImageData(0, 0, TR_SIZE, TR_SIZE).data;
      for (let gy = 0; gy < TR_GRID; gy += 1) {
        for (let gx = 0; gx < TR_GRID; gx += 1) {
          const x = gx * TR_CELL + TR_CELL / 2;
          const y = gy * TR_CELL + TR_CELL / 2;
          if (pixels[(y * TR_SIZE + x) * 4 + 3] > 127) {
            mask[gy * TR_GRID + gx] = 1;
            letterCells += 1;
          }
        }
      }
    }

    let touched = new Uint8Array(TR_GRID * TR_GRID);
    let hit = 0;
    let last: { x: number; y: number } | null = null;
    let drawing = false;
    let done = false;
    let warm = false;
    let lastPct = 0;

    const draw = () => drawGuide(ctx, pos, APP_THEME.surfaceMuted, APP_THEME.textMuted);

    const meter = () => {
      const ratio = letterCells ? hit / letterCells : 0;
      const next = Math.min(100, Math.round((ratio / TR_DONE_AT) * 100));
      if (next !== lastPct) {
        lastPct = next;
        setPct(next);
      }
      if (!warm && ratio >= TR_DONE_AT * 0.5) {
        warm = true;
        setStatus('Здорово! Так держать, продолжай.');
      }
      return ratio;
    };

    const mark = (x: number, y: number) => {
      const gx = Math.floor(x / TR_CELL);
      const gy = Math.floor(y / TR_CELL);
      for (let dy = -3; dy <= 3; dy += 1) {
        for (let dx = -3; dx <= 3; dx += 1) {
          const cx = gx + dx;
          const cy = gy + dy;
          if (cx < 0 || cy < 0 || cx >= TR_GRID || cy >= TR_GRID) continue;
          const idx = cy * TR_GRID + cx;
          if (touched[idx]) continue;
          touched[idx] = 1;
          if (mask[idx]) hit += 1;
        }
      }
    };

    const finish = () => {
      if (done) return;
      done = true;
      drawing = false;
      setPct(100);
      setStatus(`Ура! Буква ${letter} обведена!`);
      playSfx('correct');
      onDoneRef.current();
    };

    const paint = (p: { x: number; y: number }) => {
      if (!ctx || done) return;
      const from = last || p;
      ctx.strokeStyle = brushColor;
      ctx.lineWidth = 34;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      const steps = Math.max(1, Math.ceil(Math.hypot(p.x - from.x, p.y - from.y) / 3));
      for (let i = 1; i <= steps; i += 1) {
        const t = i / steps;
        mark(from.x + (p.x - from.x) * t, from.y + (p.y - from.y) * t);
      }
      last = p;
      if (meter() >= TR_DONE_AT) finish();
    };

    const getPos = (ev: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: (ev.clientX - rect.left) * (TR_SIZE / rect.width),
        y: (ev.clientY - rect.top) * (TR_SIZE / rect.height),
      };
    };

    const onDown = (ev: PointerEvent) => {
      if (done) return;
      ev.preventDefault();
      drawing = true;
      try {
        canvas.setPointerCapture(ev.pointerId);
      } catch {
        // ок - синтетическое событие без capture
      }
      const p = getPos(ev);
      last = null;
      paint(p);
    };
    const onMove = (ev: PointerEvent) => {
      if (!drawing || done) return;
      ev.preventDefault();
      paint(getPos(ev));
    };
    const onUp = () => {
      drawing = false;
      last = null;
    };

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);

    draw();

    // Сброс состояния при новом открытии/смене буквы.
    const resetRef = {
      reset: () => {
        touched = new Uint8Array(TR_GRID * TR_GRID);
        hit = 0;
        last = null;
        drawing = false;
        done = false;
        warm = false;
        lastPct = 0;
        setPct(0);
        setStatus('Чисто! Начни снова.');
        draw();
      },
    };
    (canvas as unknown as { __bzReset?: () => void }).__bzReset = resetRef.reset;

    return () => {
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      if (canvas.parentNode === host) host.removeChild(canvas);
    };
  }, [letter, brushColor, drawGuide]);

  const clearPad = () => {
    const host = hostRef.current as unknown as HTMLElement | null;
    const canvas = host?.querySelector('canvas') as (HTMLCanvasElement & { __bzReset?: () => void }) | null;
    canvas?.__bzReset?.();
  };

  return (
    <Modal visible transparent animationType={reduceMotion ? 'none' : 'fade'} onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.panel, { width: padSize + 32 }]}>
          <View style={styles.top}>
            <Text style={styles.title}>Обведи букву {letter}</Text>
            <Pressable
              onPress={onClose}
              style={styles.close}
              accessibilityRole="button"
              accessibilityLabel="Закрыть поле обводки"
              hitSlop={8}
            >
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
          </View>
          {!shortHeight && (
            <Text style={styles.hint}>Води пальцем или мышкой по пунктирному контуру. Заполни букву целиком!</Text>
          )}
          <View
            ref={hostRef}
            style={[styles.pad, { width: padSize, height: padSize }]}
          />
          <View style={styles.meter}>
            <View style={[styles.meterFill, { width: `${pct}%`, backgroundColor: brushColor }]} />
          </View>
          <Text
            style={[
              styles.status,
              status.startsWith('Ура') && { color: APP_THEME.greenTextDark, fontWeight: 'bold' },
            ]}
            accessibilityLiveRegion="polite"
          >
            {status}
          </Text>
          <Pressable
            onPress={clearPad}
            style={({ pressed }) => [styles.clearBtn, pressed && { opacity: 0.75 }]}
            accessibilityRole="button"
            accessibilityLabel="Стереть и начать обводку заново"
          >
            <Text style={styles.clearText}>🧽 Стереть</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: APP_THEME.overlaySoft,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
  },
  panel: {
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusXl,
    padding: SIZES.paddingMd,
    alignItems: 'center',
    ...SIZES.shadowXl,
  },
  top: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    color: APP_THEME.textPrimary,
    flexShrink: 1,
  },
  close: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surfaceMuted,
  },
  closeText: {
    fontSize: 20,
    fontWeight: '800',
    color: APP_THEME.textPrimary,
  },
  hint: {
    fontSize: 13,
    lineHeight: 18,
    color: APP_THEME.textSecondary,
    textAlign: 'center',
    marginBottom: 8,
  },
  pad: {
    backgroundColor: APP_THEME.surfaceLight,
    borderRadius: SIZES.radiusLg,
    overflow: 'hidden',
  },
  meter: {
    width: '100%',
    height: 10,
    borderRadius: 5,
    backgroundColor: APP_THEME.surfaceMuted,
    overflow: 'hidden',
    marginTop: 10,
  },
  meterFill: {
    height: '100%',
    borderRadius: 5,
  },
  status: {
    fontSize: 14,
    fontWeight: '600',
    color: APP_THEME.textSecondary,
    textAlign: 'center',
    marginTop: 8,
    minHeight: 20,
  },
  clearBtn: {
    marginTop: 8,
    minHeight: 44,
    paddingHorizontal: 20,
    borderRadius: SIZES.radiusRound,
    borderWidth: 2,
    borderColor: APP_THEME.accentBlueDark,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: APP_THEME.surface,
  },
  clearText: {
    fontSize: 15,
    fontWeight: '700',
    color: APP_THEME.accentBlueDark,
  },
});

import React, { Component, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { APP_THEME } from '../../utils/theme';
import { SIZES } from '../../utils/sharedStyles';

type Props = {
  children: ReactNode;
  /** Своя заглушка вместо стандартной (например, SVG-режим экрана). */
  fallback?: ReactNode;
};

type State = { failed: boolean; attempt: number };

/**
 * Карточка «не получилось» - общий вид сбоя Skia (и для пойманной ошибки
 * рендера, и для неудачной загрузки wasm в гейте). Кнопка «Ещё раз»
 * перезагружает страницу: CanvasKit после сбоя инициализации не
 * восстанавливается чистым сбросом состояния.
 */
export function SkiaFallbackCard() {
  return (
    <View style={styles.root}>
      <View style={styles.card}>
        <Text style={styles.emoji} accessibilityRole="image" accessibilityLabel="Грустный смайлик">
          😿
        </Text>
        <Text style={styles.title}>Волшебный экран не открылся</Text>
        <Text style={styles.subtitle}>Попробуйте ещё раз - обычно это помогает.</Text>
        <Pressable
          onPress={() => {
            if (typeof window !== 'undefined') window.location.reload();
          }}
          style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
          accessibilityRole="button"
          accessibilityLabel="Попробовать ещё раз"
        >
          <Text style={styles.buttonText}>Ещё раз</Text>
        </Pressable>
      </View>
    </View>
  );
}

/**
 * Страховка вокруг Skia-сцены: если CanvasKit загрузился, но рендер упал
 * (старый браузер без WebGL, отключённый WebAssembly, гонка выгрузки
 * страницы) - ребёнок видит дружелюбную карточку с кнопкой «Ещё раз»,
 * а не чёрный/белый экран. Сброс attempt перемонтирует детей.
 *
 * Классовый компонент сознательно: getDerivedStateFromError есть только у
 * классов, и он одинаково работает на web и native.
 */
export default class SkiaErrorBoundary extends Component<Props, State> {
  state: State = { failed: false, attempt: 0 };

  static getDerivedStateFromError(): Partial<State> {
    return { failed: true };
  }

  componentDidCatch(error: unknown): void {
    // Не молчим: в консоль уходит причина (диагностика на устройствах родителей).
    console.warn('[Skia] ошибка рендера сцены:', error);
  }

  render(): ReactNode {
    if (this.state.failed) {
      if (this.props.fallback) return this.props.fallback;
      return <SkiaFallbackCard />;
    }
    // key=attempt: после сброса сцена монтируется с нуля
    return <React.Fragment key={this.state.attempt}>{this.props.children}</React.Fragment>;
  }
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: APP_THEME.backgroundGradient.colors[0],
  },
  card: {
    alignItems: 'center',
    gap: 10,
    backgroundColor: APP_THEME.surface,
    borderRadius: SIZES.radiusLg,
    paddingVertical: 28,
    paddingHorizontal: 32,
    ...SIZES.shadowLg,
  },
  emoji: { fontSize: 48 },
  title: {
    fontSize: 19,
    fontWeight: '700',
    color: APP_THEME.textPrimary,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    color: APP_THEME.textSecondary,
    textAlign: 'center',
  },
  button: {
    marginTop: 8,
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: SIZES.radiusRound,
    backgroundColor: APP_THEME.accentBlue,
  },
  buttonPressed: { opacity: 0.8 },
  buttonText: {
    fontSize: 17,
    fontWeight: '700',
    color: APP_THEME.surface,
  },
});

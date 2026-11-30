/**
 * Обёртка ленивых Skia-компонентов: Suspense (пока чанк грузится) +
 * локальный error boundary (если чанк/WASM не догрузился - например,
 * при офлайне). Вместо падения всего экрана показывается fallback -
 * обычная графика без Skia.
 */
import React, { Component, Suspense } from 'react';

type Props = {
  children: React.ReactNode;
  /** Что показывать при загрузке чанка и при его ошибке (null - ничего). */
  fallback?: React.ReactNode;
};

class SkiaErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export default function SkiaSuspense({ children, fallback = null }: Props) {
  return (
    <SkiaErrorBoundary fallback={fallback}>
      <Suspense fallback={fallback}>{children}</Suspense>
    </SkiaErrorBoundary>
  );
}

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { isMusicEnabled, onMusicEnabledChange, setMusicEnabled } from '../utils/musicPlayer';

// ─────────────────────────────────────────────────────────
// React-контекст поверх musicPlayer: кнопка 🎵 в шапках и тумблер
// «Фоновая музыка» в родительской зоне читают одно и то же состояние
// и всегда синхронны между собой.
//
// Единственный вход изменения - setEnabled (он же зовёт musicPlayer,
// который сохраняет выбор в AsyncStorage).
// ─────────────────────────────────────────────────────────

type MusicContextValue = {
  enabled: boolean;
  setEnabled: (v: boolean) => void;
};

const MusicContext = createContext<MusicContextValue>({
  enabled: true,
  setEnabled: () => {},
});

export function MusicProvider({ children }: { children: React.ReactNode }) {
  // Начальное значение - из модуля-плеера. Подписка догоняет загрузку
  // настройки из AsyncStorage (провайдер монтируется раньше её чтения)
  // и любые смены состояния самим модулем.
  const [enabled, setEnabledState] = useState(isMusicEnabled());

  useEffect(
    () =>
      onMusicEnabledChange((v) => {
        setEnabledState(v);
      }),
    [],
  );

  const setEnabled = useCallback((v: boolean) => {
    setMusicEnabled(v);
  }, []);

  const value = useMemo(() => ({ enabled, setEnabled }), [enabled, setEnabled]);

  return <MusicContext.Provider value={value}>{children}</MusicContext.Provider>;
}

export function useMusic(): MusicContextValue {
  return useContext(MusicContext);
}

/**
 * RiveMascot - маскот из mascot.riv (Rive, data binding).
 * Нативный путь. Импортируется в Mascot.tsx только вне веба: react-native-nitro-modules
 * на вебе не работает, поэтому веб всегда получает эмодзи.
 *
 * Состояния: Idle (цикл) и Happy (прыжок, однократно). Переключение - bool isHappy
 * у view model: true → Happy, сброс в false через HAPPY_HOLD_MS (без сброса повторный happy не сработает).
 */
import React, { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Fit,
  RiveView,
  useRiveBoolean,
  useRiveFile,
  useViewModelInstance,
} from '@rive-app/react-native';
import { reportError } from '../utils/errors';
import type { MascotPose } from './Mascot';

const HAPPY_HOLD_MS = 600;

export type RiveMascotStatus = 'ready' | 'failed';

type Props = {
  pose: MascotPose;
  size: number;
  onStatus: (status: RiveMascotStatus) => void;
};

export default function RiveMascot({ pose, size, onStatus }: Props) {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- ассет .riv, как в audioEngine/actionAudio
  const { riveFile, error: fileError } = useRiveFile(require('../../assets/rive/mascot.riv'));
  const { instance, error: vmError } = useViewModelInstance(riveFile, { async: true });
  const { setValue: setHappy } = useRiveBoolean('isHappy', instance ?? null);

  const setHappyRef = useRef(setHappy);
  useEffect(() => {
    setHappyRef.current = setHappy;
  });

  useEffect(() => {
    if (fileError || vmError) {
      reportError({
        message: 'Не удалось загрузить Rive-маскота',
        code: 'rive',
        severity: 'error',
        context: { error: (fileError ?? vmError)?.message },
      });
      onStatus('failed');
    }
  }, [fileError, vmError, onStatus]);

  useEffect(() => {
    if (!riveFile || !instance) return;
    onStatus('ready');
  }, [riveFile, instance, onStatus]);

  useEffect(() => {
    if (!instance) return;
    if (pose !== 'happy' && pose !== 'win') {
      setHappyRef.current(false);
      return;
    }
    setHappyRef.current(true);
    const timer = setTimeout(() => setHappyRef.current(false), HAPPY_HOLD_MS);
    return () => clearTimeout(timer);
  }, [pose, instance]);

  if (!riveFile || !instance) return null;

  return (
    <View
      pointerEvents="none"
      accessibilityRole="image"
      accessibilityLabel="Котёнок-помощник"
      style={[styles.container, { width: size, height: size }]}
    >
      <RiveView
        file={riveFile}
        dataBind={instance}
        artboardName="Mascot"
        stateMachineName="MascotStates"
        autoPlay
        fit={Fit.Contain}
        style={StyleSheet.absoluteFill}
        onError={(e) =>
          reportError({ message: e.message, code: 'rive', severity: 'error' })
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});

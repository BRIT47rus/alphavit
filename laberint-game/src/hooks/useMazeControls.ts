import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CONTROL_KEY, defaultControls, readControls, type Controls } from '../utils/catControl';
import { ymReachGoal } from '../utils/metrikaGame';

export function useMazeControls() {
  const [controls, setControls] = useState(defaultControls);
  const changed = useRef(false);
  useEffect(() => {
    let alive = true;
    void AsyncStorage.getItem(CONTROL_KEY).then(raw => {
      if (alive && !changed.current) setControls(readControls(raw));
    }).catch(() => {});
    return () => { alive = false; };
  }, []);
  const chooseControls = useCallback((next: Controls) => {
    changed.current = true;
    setControls(next);
    void AsyncStorage.setItem(CONTROL_KEY, JSON.stringify(next)).catch(() => {});
    ymReachGoal('cat_controls', { mode: next.mode, sensitivity: next.sensitivity });
  }, []);
  return { controls, chooseControls };
}

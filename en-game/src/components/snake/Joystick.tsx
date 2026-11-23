import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, View } from 'react-native';
import { APP_THEME } from '../../utils/theme';

/**
 * Этап 2, правка B: экранный джойстик — полупрозрачный круг с движущейся
 * «ручкой». Ведёшь пальцем от точки касания — змейке уходит НЕПРЕРЫВНЫЙ
 * УГОЛ (atan2(dx, dy) радианы, полный 360°); отпускаешь — змейка продолжает
 * ехать (команда `null` игнорируется). Работает независимо от PanResponder
 * холста: тапы мимо круга проходят сквозь контейнер (pointerEvents="box-none").
 */
export default function Joystick({
  size,
  onChange,
  disabled,
  reduceMotion,
  themeColor,
}: {
  size: number;
  /** Угол (радианы) по ходу ведения; null — мёртвая зона или палец отпущен */
  onChange: (angle: number | null) => void;
  disabled: boolean;
  /** «Уменьшить движение»: только внешний круг, без движущейся ручки */
  reduceMotion: boolean;
  themeColor: string;
}) {
  const [innerOffset, setInnerOffset] = useState({ x: 0, y: 0 });
  const outerR = size / 2;
  const innerR = outerR * 0.4;
  const maxOffset = outerR - innerR;
  const centerRef = useRef({ x: 0, y: 0 });

  // Свежий колбэк через ref (правило AGENTS): PanResponder мемоизирован
  // по disabled/size — его замыкания не должны зависеть от identity onChange
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  });

  // Шаг рулёжки: вектор «центр → палец» непрерывным углом (atan2).
  // Мёртвая зона — 30 % радиуса: лёгкий тап в центре команды не даёт.
  const handleMove = useCallback(
    (pageX: number, pageY: number) => {
      const dx = pageX - centerRef.current.x;
      const dy = pageY - centerRef.current.y;
      const dist = Math.hypot(dx, dy);
      const clampedDist = Math.min(dist, maxOffset);
      const angle = Math.atan2(dy, dx);
      setInnerOffset({
        x: Math.cos(angle) * clampedDist,
        y: Math.sin(angle) * clampedDist,
      });
      if (dist < maxOffset * 0.3) {
        onChangeRef.current(null);
        return;
      }
      onChangeRef.current(dist < maxOffset * 0.4 ? null : angle);
    },
    [maxOffset],
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponderCapture: () => !disabled,
        onMoveShouldSetPanResponderCapture: () => !disabled,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (evt) => {
          // Центр = точка касания («плавающее» руление в пределах круга)
          const { pageX, pageY } = evt.nativeEvent;
          if (pageX === undefined || pageY === undefined) return;
          centerRef.current = { x: pageX, y: pageY };
          handleMove(pageX, pageY);
        },
        onPanResponderMove: (evt) => {
          const { pageX, pageY } = evt.nativeEvent;
          if (pageX === undefined || pageY === undefined) return;
          handleMove(pageX, pageY);
        },
        onPanResponderRelease: () => {
          setInnerOffset({ x: 0, y: 0 }); // ручка пружинит в центр
          onChangeRef.current(null);
        },
        onPanResponderTerminate: () => {
          setInnerOffset({ x: 0, y: 0 });
          onChangeRef.current(null);
        },
      }),
    [disabled, handleMove],
  );

  return (
    <View
      {...panResponder.panHandlers}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: APP_THEME.glassSoft, // токен вместо «rgba(255,255,255,0.35)»
        borderWidth: 2,
        borderColor: themeColor,
        alignItems: 'center',
        justifyContent: 'center',
      }}
      accessibilityRole="adjustable"
      accessibilityLabel="Джойстик. Веди пальцем, чтобы управлять змейкой"
    >
      {!reduceMotion && (
        <View
          style={{
            width: innerR * 2,
            height: innerR * 2,
            borderRadius: innerR,
            backgroundColor: themeColor,
            opacity: 0.7,
            transform: [
              { translateX: innerOffset.x },
              { translateY: innerOffset.y },
            ],
          }}
        />
      )}
    </View>
  );
}

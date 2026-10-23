import { View } from 'react-native';
import { useResponsive } from '../../utils/responsive';
import { APP_THEME } from '../../utils/theme';
import { SNAKE_STYLES as styles } from './snakeStyles';
import GameButtons from './GameButtons';
import LightningCube from './LightningCube';
import Joystick from './Joystick';

/**
 * Управление змейкой:
 * — широкие экраны (hasSideRoom): зелёная панель справа от холста —
 *   джойстик в центре, кнопки и молния внизу;
 * — узкие: floating-колонка кнопок+молнии у правого края и джойстик в углу
 *   (сдвинут левее, чтобы соседствовать с колонкой).
 */
export default function SnakeControls({
  hasSideRoom,
  panelW,
  panelPad,
  panelJoystick,
  eventZoneSize,
  topBarH,
  lightningCubeVisible,
  disabled,
  reduceMotion,
  onAngle,
  onShuffle,
  onSkip,
  onLightning,
}: {
  hasSideRoom: boolean;
  panelW: number;
  panelPad: number;
  panelJoystick: number;
  eventZoneSize: number;
  topBarH: number;
  lightningCubeVisible: boolean;
  /** Игра не в 'playing'/не в фокусе/открыта карточка — джойстик неактивен */
  disabled: boolean;
  reduceMotion: boolean;
  onAngle: (dir: number) => void;
  onShuffle: () => void;
  onSkip: () => void;
  onLightning: () => void;
}) {
  const r = useResponsive();

  return (
    <>
      {hasSideRoom && (
        <View
          style={[
            styles.controlPanel,
            {
              right: r.s(8),
              width: panelW,
              padding: panelPad,
              borderRadius: r.s(20),
            },
          ]}
        >
          {/* Правка A: в панели остался центр (джойстик) и низ (кнопки + молния) */}
          <View style={[styles.controlPanelBody, { gap: r.s(12) }]}>
            <Joystick
              size={panelJoystick}
              onChange={onAngle}
              disabled={disabled}
              reduceMotion={reduceMotion}
              themeColor={APP_THEME.accentBlue}
            />
          </View>

          {/* Правка A: нижняя группа панели — кнопки (44px) и молния */}
          <View style={[styles.controlPanelBottom, { gap: r.s(10) }]}>
            <GameButtons size={r.s(44)} onShuffle={onShuffle} onSkip={onSkip} />

            {/* Правка C + 2.5: кубик-молния ⚡ — СИНИЙ РОМБ (под кнопками,
                тап = ускорение ×2 на 5 с), скрывается, когда израсходован */}
            {lightningCubeVisible && (
              <LightningCube
                size={eventZoneSize}
                diamond={eventZoneSize * 0.72}
                radius={eventZoneSize * 0.17}
                emojiSize={r.s(r.isSmall ? 28 : 34)}
                reduceMotion={reduceMotion}
                onPress={onLightning}
              />
            )}
          </View>
        </View>
      )}

      {/* Правка A: на узких экранах — floating-колонка справа; кнопки
          и молния прижаты к НИЗУ правого края */}
      {!hasSideRoom && (
        <View
          style={{
            position: 'absolute',
            top: topBarH + r.s(30),
            bottom: r.s(20),
            right: r.s(6),
            justifyContent: 'flex-end',
            alignItems: 'center',
            gap: r.s(8),
            zIndex: 50,
          }}
        >
          <GameButtons size={r.s(44)} onShuffle={onShuffle} onSkip={onSkip} />
          {/* Правка C + 2.5: молния ⚡ — синий РОМБ, под кнопками в колонке */}
          {lightningCubeVisible && (
            <LightningCube
              size={r.s(52)}
              diamond={r.s(38)}
              radius={r.s(9)}
              emojiSize={r.s(24)}
              reduceMotion={reduceMotion}
              onPress={onLightning}
            />
          )}
        </View>
      )}

      {/* Джойстик в углу — только на узких экранах (на широких он в панели);
          right сдвинут на ширину кнопочной колонки, чтобы соседствовать */}
      {!hasSideRoom && (
        <View
          pointerEvents="box-none"
          style={{
            position: 'absolute',
            right: r.padding + r.s(56),
            bottom: r.padding + r.s(20),
            alignItems: 'flex-end',
            zIndex: 50,
          }}
        >
          <Joystick
            size={r.s(r.isSmall ? 110 : 140)}
            onChange={onAngle}
            disabled={disabled}
            reduceMotion={reduceMotion}
            themeColor={APP_THEME.accentBlue}
          />
        </View>
      )}
    </>
  );
}

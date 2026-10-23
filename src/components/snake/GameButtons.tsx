import { Text, TouchableOpacity } from 'react-native';
import { SNAKE_STYLES } from './snakeStyles';

/**
 * Игровые кнопки змейки («Другое слово» / «Пропустить»).
 * Рендерятся либо в зелёной панели (широкие экраны), либо во floating-колонке
 * справа (узкие), поэтому размер приходит снаружи.
 */
export default function GameButtons({
  size,
  onShuffle,
  onSkip,
}: {
  size: number;
  onShuffle: () => void;
  onSkip: () => void;
}) {
  return (
    <>
      {/* «Перемешать» — новое слово */}
      <TouchableOpacity
        onPress={onShuffle}
        activeOpacity={0.75}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        style={[
          SNAKE_STYLES.shuffleButton,
          { width: size, height: size, borderRadius: size / 2 },
        ]}
        accessibilityRole="button"
        accessibilityLabel="Другое слово"
        accessibilityHint="Перемешать и начать новое слово"
      >
        <Text style={{ fontSize: size * 0.5 }}>🔄</Text>
      </TouchableOpacity>

      {/* 6.1 «Пропустить слово» — новое слово без наград */}
      <TouchableOpacity
        onPress={onSkip}
        activeOpacity={0.75}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        style={[
          SNAKE_STYLES.shuffleButton,
          { width: size, height: size, borderRadius: size / 2 },
        ]}
        accessibilityRole="button"
        accessibilityLabel="Пропустить слово"
        accessibilityHint="Начать другое слово без награды"
      >
        <Text style={{ fontSize: size * 0.5 }}>⏭️</Text>
      </TouchableOpacity>

      {/* 2.7: кнопка скина 🎨 убрана из панели — скин выбирается в
          родительской зоне (этап 4.3), ребёнку он выдаётся за достижения */}
    </>
  );
}

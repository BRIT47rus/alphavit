import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { DEEP_LETTER_COLORS } from '../../utils/studyColors';
import { APP_THEME } from '../../utils/theme';
import type { Scene } from '../../data/spotItData';

type Props = {
  letter: string;
  scene: Scene;
  found: number;
  targetCount: number;
};

export default function SpotTaskBar({ letter, scene, found, targetCount }: Props) {
  const letterColor = DEEP_LETTER_COLORS[letter] ?? APP_THEME.textPrimary;

  return (
    <View style={styles.container}>
      <Text style={styles.task}>
        Найди всё на букву{' '}
        <Text style={[styles.letter, { color: letterColor }]}>{letter}</Text>
      </Text>
      <View style={styles.sceneRow}>
        <Text style={styles.sceneEmoji}>{scene.emoji}</Text>
        <Text style={styles.sceneTitle}>{scene.title}</Text>
        <Text style={styles.counter}>
          ✅ {found}/{targetCount}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  task: {
    fontSize: 18,
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    textAlign: 'center',
  },
  letter: {
    fontSize: 26,
    fontWeight: 'bold',
  },
  sceneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  sceneEmoji: {
    fontSize: 16,
    marginRight: 4,
  },
  sceneTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: APP_THEME.textSecondary,
    marginRight: 10,
  },
  counter: {
    fontSize: 14,
    fontWeight: 'bold',
    color: APP_THEME.accentBlue,
  },
});

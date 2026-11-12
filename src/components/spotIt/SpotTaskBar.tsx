import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { APP_THEME } from '../../utils/theme';

type Props = {
  letter: string;
};

export default function SpotTaskBar({ letter }: Props) {
  return (
    <View
      style={styles.container}
      accessible
      accessibilityRole="text"
      accessibilityLabel={`Найди картинку на букву ${letter}`}
    >
      <Text style={styles.task}>
        Найди картинку на букву{' '}
        <Text style={styles.letter}>{letter}</Text>
      </Text>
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
    color: APP_THEME.sloganWarm,
    textAlign: 'center',
  },
  letter: {
    fontSize: 26,
    fontWeight: 'bold',
    color: APP_THEME.letterHighlightWarm,
  },
});

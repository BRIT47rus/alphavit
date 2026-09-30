import * as Speech from 'expo-speech';
import GradientBackground from '../components/GradientBackground';
import React, { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { useResponsive } from '../utils/responsive';
import { playSfx, refreshSoundSettings } from '../utils/sounds';
import { APP_THEME } from '../utils/theme';

import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView } from 'react-native';

const ALPHABET = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ'.split('');

const LETTER_DATA: { [key: string]: { sound: string; word: string; emoji: string } } = {
  А: { sound: 'а', word: 'Арбуз', emoji: '🍉' },
  Б: { sound: 'бэ', word: 'Банан', emoji: '🍌' },
  В: { sound: 'вэ', word: 'Виноград', emoji: '🍇' },
  Г: { sound: 'гэ', word: 'Гриб', emoji: '🍄' },
  Д: { sound: 'дэ', word: 'Дом', emoji: '🏠' },
  Е: { sound: 'е', word: 'Ель', emoji: '🌲' },
  Ё: { sound: 'ё', word: 'Ёжик', emoji: '🦔' },
  Ж: { sound: 'жэ', word: 'Жираф', emoji: '🦒' },
  З: { sound: 'зэ', word: 'Зебра', emoji: '🦓' },
  И: { sound: 'и', word: 'Игрушка', emoji: '🧸' },
  Й: { sound: 'й', word: 'Йогурт', emoji: '🥛' },
  К: { sound: 'ка', word: 'Кот', emoji: '🐱' },
  Л: { sound: 'эль', word: 'Лев', emoji: '🦁' },
  М: { sound: 'эм', word: 'Мышка', emoji: '🐭' },
  Н: { sound: 'эн', word: 'Нос', emoji: '👃' },
  О: { sound: 'о', word: 'Облако', emoji: '☁️' },
  П: { sound: 'пэ', word: 'Пингвин', emoji: '🐧' },
  Р: { sound: 'эр', word: 'Рыба', emoji: '🐟' },
  С: { sound: 'эс', word: 'Солнце', emoji: '☀️' },
  Т: { sound: 'тэ', word: 'Тигр', emoji: '🐯' },
  У: { sound: 'у', word: 'Утка', emoji: '🦆' },
  Ф: { sound: 'эф', word: 'Футбол', emoji: '⚽' },
  Х: { sound: 'ха', word: 'Хлеб', emoji: '🍞' },
  Ц: { sound: 'цэ', word: 'Цветок', emoji: '🌸' },
  Ч: { sound: 'че', word: 'Часы', emoji: '⏰' },
  Ш: { sound: 'ша', word: 'Шапка', emoji: '🧢' },
  Щ: { sound: 'ща', word: 'Щенок', emoji: '🐶' },
  Ъ: { sound: 'твёрдый знак', word: 'Подъезд', emoji: '🏢' },
  Ы: { sound: 'ы', word: 'Сыр', emoji: '🧀' },
  Ь: { sound: 'мягкий знак', word: 'Медведь', emoji: '🐻' },
  Э: { sound: 'э', word: 'Эскимо', emoji: '🍦' },
  Ю: { sound: 'ю', word: 'Юбка', emoji: '👗' },
  Я: { sound: 'я', word: 'Яблоко', emoji: '🍎' },
};

const VOWELS = 'АЕЁИОУЫЭЮЯ'.split('');

export default function StudyScreen() {
  const router = useRouter();
  const r = useResponsive();
  const [activeLetter, setActiveLetter] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      refreshSoundSettings();
      return () => {
        Speech.stop();
      };
    }, []),
  );

  const handleLetterPress = (letter: string) => {
    playSfx('click');
    Speech.stop();
    setActiveLetter(letter);
    const data = LETTER_DATA[letter];
    const phrase = data ? `${data.sound}, ${data.word}` : letter;
    Speech.speak(phrase, { language: 'ru-RU', pitch: 1.1, rate: 0.85 });
  };

  const activeData = activeLetter ? LETTER_DATA[activeLetter] : null;

  const topBarH = r.s(r.isSmall ? 38 : 44);
  const paddingH = r.padding;
  const paddingV = r.padding / 2;

  const lettersPerRow = r.isTablet ? 11 : r.isSmall ? 7 : 9;
  const rows = Math.ceil(ALPHABET.length / lettersPerRow);
  const gap = r.isSmall ? 2 : r.s(3);

  const contentW = r.width - paddingH * 2;
  const gapBetweenCols = r.s(10);
  const rightColW = contentW * 0.75 - gapBetweenCols;
  const gridH = r.height - topBarH - paddingV * 2;

  const cellByW = (rightColW - lettersPerRow * gap) / lettersPerRow;
  const cellByH = (gridH - rows * gap) / rows;
  const cellSize = Math.max(28, Math.floor(Math.min(cellByW, cellByH)));
  const cellFont = Math.floor(cellSize * 0.55);

  const emojiSize = r.s(r.isSmall ? 50 : r.isTablet ? 130 : 90);
  const wordSize = r.s(r.isSmall ? 16 : r.isTablet ? 28 : 22);
  const placeholderEmojiSize = r.s(r.isSmall ? 40 : 60);
  const placeholderTextSize = r.s(r.isSmall ? 12 : 14);
  const backBtnSize = r.s(r.isSmall ? 26 : 34);
  const topTitleSize = r.s(r.isSmall ? 14 : 17);

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safeArea}>
        <View style={[styles.topBar, { height: topBarH, paddingHorizontal: paddingH }]}>
          <TouchableOpacity
            style={{
              width: r.s(56),
              height: topBarH,
              alignItems: 'center',
              justifyContent: 'center',
            }}
            onPress={() => {
              playSfx('click');
              router.back();
            }}
          >
            <Text
              style={{
                fontSize: backBtnSize,
                color: APP_THEME.accentBlue,
                fontWeight: 'bold',
                lineHeight: backBtnSize + 2,
              }}
            >
              ←
            </Text>
          </TouchableOpacity>
          <Text style={[styles.topTitle, { fontSize: topTitleSize }]}>Изучаем буквы</Text>
          <View style={{ width: r.s(56) }} />
        </View>

        <View
          style={[
            styles.content,
            {
              paddingHorizontal: paddingH,
              paddingBottom: paddingV,
            },
          ]}
        >
          <View
            style={[
              styles.displayColumn,
              {
                marginRight: gapBetweenCols,
                padding: r.s(8),
                borderRadius: r.s(20),
              },
            ]}
          >
            {activeData ? (
              <>
                <Text style={{ fontSize: emojiSize, marginBottom: r.s(4) }}>
                  {activeData.emoji}
                </Text>
                <Text style={[styles.wordText, { fontSize: wordSize }]} numberOfLines={2}>
                  {activeLetter} — {activeData.word}
                </Text>
              </>
            ) : (
              <>
                <Text
                  style={{
                    fontSize: placeholderEmojiSize,
                    marginBottom: r.s(4),
                  }}
                >
                  👆
                </Text>
                <Text
                  style={{
                    fontSize: placeholderTextSize,
                    color: APP_THEME.textSecondary,
                    textAlign: 'center',
                  }}
                >
                  Нажми на букву
                </Text>
              </>
            )}
          </View>

          <View style={styles.lettersColumn}>
            <View style={styles.grid}>
              {ALPHABET.map((letter, index) => {
                const isVowel = VOWELS.includes(letter);
                const isActive = activeLetter === letter;
                return (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.letterButton,
                      {
                        width: cellSize,
                        height: cellSize,
                        borderRadius: cellSize * 0.28,
                        margin: gap / 2,
                        backgroundColor: isVowel ? APP_THEME.accentRed : APP_THEME.accentBlue,
                      },
                      isActive && styles.letterButtonActive,
                    ]}
                    onPress={() => handleLetterPress(letter)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={{
                        fontSize: cellFont,
                        fontWeight: 'bold',
                        color: APP_THEME.surface,
                      }}
                    >
                      {letter}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },

  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topTitle: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
  },

  content: {
    flex: 1,
    flexDirection: 'row',
  },

  displayColumn: {
    flex: 0.6,
    backgroundColor: APP_THEME.surface,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  wordText: {
    fontWeight: 'bold',
    color: APP_THEME.textPrimary,
    textAlign: 'center',
  },

  lettersColumn: {
    flex: 2.6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
  },
  letterButton: {
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },
  letterButtonActive: {
    transform: [{ scale: 1.12 }],
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
});

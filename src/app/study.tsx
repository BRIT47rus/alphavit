import * as Speech from 'expo-speech';
import React, { useState } from 'react';
import { useRouter } from 'expo-router';
import { Dimensions, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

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

// ─── Расчёт размеров ───────────────────────────────────────────────
const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

const TOP_BAR_HEIGHT = 44;
const CONTENT_PADDING = 8;
const GAP = 2;

// 9 букв в ряду → 33 буквы = 4 ряда (9+9+9+6)
const LETTERS_PER_ROW = 9;
const ROWS = Math.ceil(33 / LETTERS_PER_ROW); // 4

// Правая колонка — ~75% ширины экрана (левая — 25%)
const RIGHT_COL_W = SCREEN_W * 0.75;

// Размер буквы, ограниченный шириной
const sizeByWidth = Math.floor((RIGHT_COL_W - (LETTERS_PER_ROW + 1) * GAP) / LETTERS_PER_ROW);

// Размер буквы, ограниченный высотой
const GRID_H = SCREEN_H - TOP_BAR_HEIGHT - CONTENT_PADDING * 2;
const sizeByHeight = Math.floor(GRID_H / ROWS) - GAP * 2;

// Итоговый размер: что меньше, с верхним лимитом 96 (для планшетов)
const LETTER_SIZE = Math.min(sizeByWidth, sizeByHeight, 96);
const LETTER_FONT = Math.floor(LETTER_SIZE * 0.58);

export default function StudyScreen() {
  const router = useRouter();
  const [activeLetter, setActiveLetter] = useState<string | null>(null);

  const handleLetterPress = (letter: string) => {
    Speech.stop();
    setActiveLetter(letter);
    const data = LETTER_DATA[letter];
    const phrase = data ? `${data.sound}, ${data.word}` : letter;
    Speech.speak(phrase, { language: 'ru-RU', pitch: 1.1, rate: 0.85 });
  };

  const activeData = activeLetter ? LETTER_DATA[activeLetter] : null;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.topTitle}>Изучаем буквы</Text>
        <View style={{ width: 50 }} />
      </View>

      <View style={styles.content}>
        {/* Левая колонка — карточка (стала ещё уже) */}
        <View style={styles.displayColumn}>
          {activeData ? (
            <>
              <Text style={styles.emoji}>{activeData.emoji}</Text>
              <Text style={styles.wordText}>
                {activeLetter} — {activeData.word}
              </Text>
            </>
          ) : (
            <>
              <Text style={styles.placeholderEmoji}>👆</Text>
              <Text style={styles.placeholderText}>Нажми на букву</Text>
            </>
          )}
        </View>

        {/* Правая колонка — крупная сетка букв */}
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
                      width: LETTER_SIZE,
                      height: LETTER_SIZE,
                      borderRadius: LETTER_SIZE * 0.28,
                      backgroundColor: isVowel ? '#FF6B6B' : '#4D96FF',
                    },
                    isActive && styles.letterButtonActive,
                  ]}
                  onPress={() => handleLetterPress(letter)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.letterText, { fontSize: LETTER_FONT }]}>{letter}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF8E7' },

  topBar: {
    height: TOP_BAR_HEIGHT,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  backButton: {
    padding: 10,
    width: 70,
    height: 70,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonText: {
    fontSize: 44,
    color: '#4D96FF',
    fontWeight: 'bold',
    lineHeight: 46,
  },
  topTitle: { fontSize: 18, fontWeight: 'bold', color: '#4A4A4A' },

  content: {
    flex: 1,
    flexDirection: 'row',
    paddingHorizontal: CONTENT_PADDING,
    paddingBottom: CONTENT_PADDING,
  },

  // Левая колонка — уже (0.6 вместо 0.7)
  displayColumn: {
    flex: 0.6,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    marginRight: 8,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  emoji: { fontSize: 64, marginBottom: 2 },
  wordText: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#4A4A4A',
    textAlign: 'center',
  },
  placeholderEmoji: { fontSize: 48, marginBottom: 2 },
  placeholderText: {
    fontSize: 13,
    color: '#8A8A8A',
    textAlign: 'center',
  },

  // Правая колонка — ещё шире (2.6 вместо 2.3)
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
    margin: GAP,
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
  letterText: {
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
});

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'expo-router';

import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Switch,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {
  getSettings,
  saveSettings,
  resetAllProgress,
  getStars,
  Settings,
  LetterRange,
  SyllableCount,
} from '../utils/storage';

type Gate = 'question' | 'unlocked';

const RANGE_OPTIONS: { value: LetterRange; label: string; hint: string }[] = [
  { value: 'all', label: 'Все буквы', hint: '33 буквы — полный алфавит' },
  { value: 'simple', label: 'Простые буквы', hint: 'Печатные без «хвостиков»: А–Ф' },
  { value: 'first_half', label: 'Первая половина', hint: 'А–Р' },
  { value: 'vowels', label: 'Только гласные', hint: 'А, Е, Ё, И, О, У, Ы, Э, Ю, Я' },
];

const SYLLABLE_OPTIONS: { value: SyllableCount; label: string }[] = [
  { value: 2, label: '2 слога (МА-МА)' },
  { value: 3, label: '3 слога (МА-ШИ-НА)' },
  { value: 4, label: '4 слога (ЧЕ-РЕ-ПА-ХА)' },
];

export default function ParentsScreen() {
  const router = useRouter();

  const [gate, setGate] = useState<Gate>('question');
  const [answer, setAnswer] = useState('');
  const [question, setQuestion] = useState({ a: 0, b: 0 });
  const [settings, setSettings] = useState<Settings | null>(null);
  const [stars, setStars] = useState(0);

  // Генерируем вопрос при монтировании
  useEffect(() => {
    generateQuestion();
  }, []);

  useEffect(() => {
    if (gate === 'unlocked') {
      (async () => {
        const s = await getSettings();
        setSettings(s);
        const st = await getStars();
        setStars(st);
      })();
    }
  }, [gate]);

  const generateQuestion = () => {
    const a = Math.floor(Math.random() * 8) + 2;
    const b = Math.floor(Math.random() * 8) + 2;
    setQuestion({ a, b });
    setAnswer('');
  };

  const checkAnswer = () => {
    const num = parseInt(answer.trim(), 10);
    if (num === question.a * question.b) {
      setGate('unlocked');
    } else {
      Alert.alert('Неверно', 'Попробуй ещё раз');
      generateQuestion();
    }
  };

  const updateSetting = useCallback(
    async (patch: Partial<Settings>) => {
      if (!settings) return;
      const next = { ...settings, ...patch };
      setSettings(next);
      await saveSettings(next);
    },
    [settings],
  );

  const toggleSyllable = (value: SyllableCount) => {
    if (!settings) return;
    const has = settings.syllableCounts.includes(value);
    let next: SyllableCount[];
    if (has) {
      if (settings.syllableCounts.length === 1) return; // минимум 1
      next = settings.syllableCounts.filter((v) => v !== value);
    } else {
      next = [...settings.syllableCounts, value].sort();
    }
    updateSetting({ syllableCounts: next });
  };

  const handleResetProgress = () => {
    Alert.alert(
      'Сбросить прогресс?',
      'Все звёзды, стрики и достижения будут удалены. Настройки сохранятся.',
      [
        { text: 'Отмена', style: 'cancel' },
        {
          text: 'Сбросить',
          style: 'destructive',
          onPress: async () => {
            await resetAllProgress();
            setStars(0);
            Alert.alert('Готово', 'Прогресс сброшен');
          },
        },
      ],
    );
  };

  // ─── Экран с вопросом ──────────────────────────────────
  if (gate === 'question') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>←</Text>
          </TouchableOpacity>
          <Text style={styles.topTitle}>Для родителей</Text>
          <View style={{ width: 56 }} />
        </View>

        <KeyboardAvoidingView
          style={styles.gateContent}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <Text style={styles.gateEmoji}>🔒</Text>
          <Text style={styles.gateTitle}>Реши пример</Text>
          <Text style={styles.gateSubtitle}>Только для взрослых</Text>

          <View style={styles.questionBox}>
            <Text style={styles.questionText}>
              {question.a} × {question.b} = ?
            </Text>
          </View>

          <TextInput
            style={styles.answerInput}
            value={answer}
            onChangeText={setAnswer}
            keyboardType="number-pad"
            placeholder="?"
            placeholderTextColor="#B0A088"
            maxLength={3}
            autoFocus
          />

          <TouchableOpacity style={styles.submitButton} onPress={checkAnswer} activeOpacity={0.8}>
            <Text style={styles.submitText}>Войти</Text>
          </TouchableOpacity>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  // ─── Настройки ─────────────────────────────────────────
  if (!settings) return null;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.topTitle}>Настройки</Text>
        <View style={{ width: 56 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Секция: диапазон букв */}
        <Text style={styles.sectionTitle}>📚 Диапазон букв</Text>
        <Text style={styles.sectionHint}>Какие буквы показывать в играх</Text>
        <View style={styles.card}>
          {RANGE_OPTIONS.map((opt) => {
            const isSelected = settings.letterRange === opt.value;
            return (
              <TouchableOpacity
                key={opt.value}
                style={[styles.radioRow, isSelected && styles.radioRowSelected]}
                onPress={() => updateSetting({ letterRange: opt.value })}
                activeOpacity={0.8}
              >
                <View style={[styles.radio, isSelected && styles.radioSelected]}>
                  {isSelected && <View style={styles.radioInner} />}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.radioLabel, isSelected && styles.radioLabelSelected]}>
                    {opt.label}
                  </Text>
                  <Text style={styles.radioHint}>{opt.hint}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Секция: звук */}
        <Text style={styles.sectionTitle}>🔊 Звук</Text>
        <View style={styles.card}>
          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.switchLabel}>Включить озвучку</Text>
              <Text style={styles.switchHint}>Голос читает буквы и слова</Text>
            </View>
            <Switch
              value={settings.soundEnabled}
              onValueChange={(v) => updateSetting({ soundEnabled: v })}
              trackColor={{ false: '#D9CDB4', true: '#6BCB77' }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        {/* Секция: количество слогов */}
        <Text style={styles.sectionTitle}>📖 Сложность слов</Text>
        <Text style={styles.sectionHint}>Какие слова использовать в играх со слогами</Text>
        <View style={styles.card}>
          {SYLLABLE_OPTIONS.map((opt) => {
            const isSelected = settings.syllableCounts.includes(opt.value);
            return (
              <TouchableOpacity
                key={opt.value}
                style={[styles.radioRow, isSelected && styles.radioRowSelected]}
                onPress={() => toggleSyllable(opt.value)}
                activeOpacity={0.8}
              >
                <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
                  {isSelected && <Text style={styles.checkboxMark}>✓</Text>}
                </View>
                <Text style={[styles.radioLabel, isSelected && styles.radioLabelSelected]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Секция: прогресс */}
        <Text style={styles.sectionTitle}>🎯 Прогресс</Text>
        <View style={styles.card}>
          <View style={styles.progressInfo}>
            <Text style={styles.progressLabel}>Собрано звёзд:</Text>
            <Text style={styles.progressValue}>⭐ {stars}</Text>
          </View>
          <TouchableOpacity
            style={styles.dangerButton}
            onPress={handleResetProgress}
            activeOpacity={0.8}
          >
            <Text style={styles.dangerButtonText}>🗑️ Сбросить весь прогресс</Text>
          </TouchableOpacity>
        </View>

        {/* Информация о приложении */}
        <Text style={styles.aboutText}>
          Азбука · v1.0{'\n'}
          Обучение детей чтению в игровой форме
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF8E7' },

  topBar: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
  },
  backButton: { padding: 8, width: 56, alignItems: 'center' },
  backButtonText: { fontSize: 38, color: '#4D96FF', fontWeight: 'bold', lineHeight: 40 },
  topTitle: { fontSize: 20, fontWeight: 'bold', color: '#4A4A4A' },

  // ─── Gate ───
  gateContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
  },
  gateEmoji: { fontSize: 80, marginBottom: 8 },
  gateTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#4A4A4A',
    marginBottom: 4,
  },
  gateSubtitle: {
    fontSize: 14,
    color: '#8A8A8A',
    marginBottom: 30,
  },
  questionBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 40,
    paddingVertical: 24,
    marginBottom: 20,
    borderWidth: 3,
    borderColor: '#4D96FF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  questionText: {
    fontSize: 42,
    fontWeight: 'bold',
    color: '#4D96FF',
  },
  answerInput: {
    width: 140,
    height: 70,
    fontSize: 34,
    fontWeight: 'bold',
    color: '#4A4A4A',
    textAlign: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 3,
    borderColor: '#D9CDB4',
    marginBottom: 20,
  },
  submitButton: {
    paddingHorizontal: 50,
    paddingVertical: 14,
    backgroundColor: '#6BCB77',
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 5,
  },
  submitText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },

  // ─── Настройки ───
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#4A4A4A',
    marginTop: 16,
    marginBottom: 2,
  },
  sectionHint: {
    fontSize: 12,
    color: '#8A8A8A',
    marginBottom: 8,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },

  radioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginBottom: 4,
  },
  radioRowSelected: {
    backgroundColor: '#EAF6EC',
  },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#B0A088',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  radioSelected: {
    borderColor: '#6BCB77',
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#6BCB77',
  },
  radioLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4A4A4A',
  },
  radioLabelSelected: {
    color: '#4CAF50',
  },
  radioHint: {
    fontSize: 11,
    color: '#8A8A8A',
    marginTop: 2,
  },

  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#B0A088',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  checkboxSelected: {
    backgroundColor: '#6BCB77',
    borderColor: '#6BCB77',
  },
  checkboxMark: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },

  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  switchLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4A4A4A',
  },
  switchHint: {
    fontSize: 11,
    color: '#8A8A8A',
    marginTop: 2,
  },

  progressInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#EFE7D6',
  },
  progressLabel: {
    fontSize: 15,
    color: '#4A4A4A',
  },
  progressValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#B8860B',
  },
  dangerButton: {
    paddingVertical: 14,
    alignItems: 'center',
  },
  dangerButtonText: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#E74C3C',
  },

  aboutText: {
    fontSize: 11,
    color: '#B0A088',
    textAlign: 'center',
    marginTop: 30,
    lineHeight: 16,
  },
});

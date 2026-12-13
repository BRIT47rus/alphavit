/**
 * Игровой движок для режима "Рисуй и угадывай"
 */

import type { Player, Room, Stroke } from '@shared/types';
import { 
  POINTS_FOR_DRAWING, 
  POINTS_FOR_GUESSING, 
  POINTS_BONUS_FIRST_GUESS,
  WORDS_LIST 
} from '../utils/wordList.js';

export interface DrawAndGuessState {
  currentRound: number;
  totalRounds: number;
  currentDrawerId: string | null;
  currentWord: string | null;
  wordChoices: string[];
  timeLeft: number;
  totalTime: number;
  guessedPlayers: Set<string>;
  drawerOrder: string[];
  roundActive: boolean;
  wordChosen: boolean;
}

export class DrawAndGuessGame {
  private state: DrawAndGuessState;
  private roundTimer: NodeJS.Timeout | null = null;
  private onStateChange: (state: Partial<DrawAndGuessState>) => void;
  private onRoundEnd: (word: string, scores: Record<string, number>) => void;
  private onGameEnd: (finalScores: Record<string, number>) => void;

  constructor(
    totalRounds: number,
    roundTime: number,
    callbacks: {
      onStateChange: (state: Partial<DrawAndGuessState>) => void;
      onRoundEnd: (word: string, scores: Record<string, number>) => void;
      onGameEnd: (finalScores: Record<string, number>) => void;
    }
  ) {
    this.state = {
      currentRound: 0,
      totalRounds,
      currentDrawerId: null,
      currentWord: null,
      wordChoices: [],
      timeLeft: roundTime,
      totalTime: roundTime,
      guessedPlayers: new Set(),
      drawerOrder: [],
      roundActive: false,
      wordChosen: false,
    };

    this.onStateChange = callbacks.onStateChange;
    this.onRoundEnd = callbacks.onRoundEnd;
    this.onGameEnd = callbacks.onGameEnd;
  }

  /**
   * Начало игры — определяем порядок художников
   */
  startGame(players: Player[]): void {
    // Перемешиваем игроков для определения порядка
    const shuffled = [...players].sort(() => Math.random() - 0.5);
    this.state.drawerOrder = shuffled.map((p) => p.id);
    this.state.currentRound = 0;

    // Начинаем первый раунд
    this.startNextRound();
  }

  /**
   * Начало следующего раунда
   */
  private startNextRound(): void {
    if (this.state.currentRound >= this.state.totalRounds * this.state.drawerOrder.length) {
      // Игра окончена
      this.endGame();
      return;
    }

    // Определяем текущего художника
    const drawerIndex = this.state.currentRound % this.state.drawerOrder.length;
    this.state.currentDrawerId = this.state.drawerOrder[drawerIndex]!;
    this.state.currentWord = null;
    this.state.wordChosen = false;
    this.state.guessedPlayers = new Set();
    this.state.timeLeft = this.state.totalTime;
    this.state.roundActive = false; // Ждём выбора слова

    // Выбираем 3 случайных слова
    this.state.wordChoices = this.getRandomWords(3);

    this.state.currentRound++;
    this.onStateChange({
      currentRound: this.state.currentRound,
      currentDrawerId: this.state.currentDrawerId,
      wordChoices: this.state.wordChoices,
      wordChosen: false,
      roundActive: false,
    });
  }

  /**
   * Художник выбрал слово
   */
  chooseWord(wordIndex: number): string | null {
    if (this.state.wordChosen || wordIndex < 0 || wordIndex >= this.state.wordChoices.length) {
      return null;
    }

    const word = this.state.wordChoices[wordIndex]!;
    this.state.currentWord = word;
    this.state.wordChosen = true;
    this.state.roundActive = true;

    // Запускаем таймер
    this.startTimer();

    this.onStateChange({
      currentWord: word,
      wordChosen: true,
      roundActive: true,
    });

    return word;
  }

  /**
   * Игрок пытается угадать слово
   */
  submitGuess(playerId: string, guess: string): { correct: boolean; points: number } {
    if (!this.state.roundActive || !this.state.currentWord) {
      return { correct: false, points: 0 };
    }

    if (this.state.guessedPlayers.has(playerId)) {
      return { correct: false, points: 0 };
    }

    const isCorrect = guess.toLowerCase().trim() === this.state.currentWord.toLowerCase();

    if (isCorrect) {
      this.state.guessedPlayers.add(playerId);

      // Подсчёт очков
      const isFirstGuess = this.state.guessedPlayers.size === 1;
      let points = POINTS_FOR_GUESSING(this.state.timeLeft, this.state.totalTime);
      if (isFirstGuess) {
        points += POINTS_BONUS_FIRST_GUESS;
      }

      // Если все угадали — завершаем раунд
      // (проверяется в вызывающем коде, т.к. нужно знать общее количество игроков)

      return { correct: true, points };
    }

    return { correct: false, points: 0 };
  }

  /**
   * Завершение раунда
   */
  endRound(scores: Record<string, number>): void {
    if (this.roundTimer) {
      clearInterval(this.roundTimer);
      this.roundTimer = null;
    }

    const word = this.state.currentWord || '';
    this.state.roundActive = false;

    this.onRoundEnd(word, scores);

    // Через 3 секунды начинаем следующий раунд
    setTimeout(() => {
      this.startNextRound();
    }, 3000);
  }

  /**
   * Завершение игры
   */
  private endGame(): void {
    this.onGameEnd({}); // Очки передаются из Room
  }

  /**
   * Запуск таймера
   */
  private startTimer(): void {
    if (this.roundTimer) {
      clearInterval(this.roundTimer);
    }

    this.roundTimer = setInterval(() => {
      this.state.timeLeft--;
      this.onStateChange({ timeLeft: this.state.timeLeft });

      if (this.state.timeLeft <= 0) {
        this.endRound({}); // Время вышло
      }
    }, 1000);
  }

  /**
   * Получение случайных слов
   */
  private getRandomWords(count: number): string[] {
    const shuffled = [...WORDS_LIST].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, count);
  }

  /**
   * Получение состояния
   */
  getState(): DrawAndGuessState {
    return { ...this.state };
  }

  /**
   * Получение подсказки (длина слова с открытыми буквами)
   */
  getWordHint(): string {
    if (!this.state.currentWord) return '';
    
    const word = this.state.currentWord;
    const revealCount = Math.ceil(word.length * 0.2); // 20% букв
    
    // Показываем первые буквы
    let hint = '';
    for (let i = 0; i < word.length; i++) {
      if (i < revealCount || word[i] === ' ') {
        hint += word[i];
      } else {
        hint += '_';
      }
    }
    
    return hint;
  }

  /**
   * Очистка
   */
  destroy(): void {
    if (this.roundTimer) {
      clearInterval(this.roundTimer);
    }
  }
}

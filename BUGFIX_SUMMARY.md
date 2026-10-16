# 🔍 Диагностика и исправление бага в missing-letter.tsx

## Симптомы бага

После первого правильного ответа игра зависала:
- Кнопки вариантов не обновлялись
- Переход к следующему слову не происходил
- Игра "застревала" на первом слове

---

## 🔬 Корневая причина

### Проблема: `useFocusEffect` уничтожал `setTimeout` при смене `reactionPlayer`

В коде был **единый** `useFocusEffect` с cleanup-функцией, которая отменяла **ВСЕ** setTimeout:

```typescript
useFocusEffect(
  useCallback(() => {
    refreshSoundSettings();
    getStars().then(setStars);
    getBestScores().then((b) => setTotalSolved(b.missingLetters ?? 0));

    return () => {
      pendingTimeoutsRef.current.forEach(clearTimeout);  // ❌ ОТМЕНЯЕТ ВСЕ setTimeout
      pendingTimeoutsRef.current = [];
      sparkTimersRef.current.forEach(clearTimeout);
      sparkTimersRef.current = [];
      clearReactionTimers();
      try {
        reactionPlayer?.pause();
      } catch {}
      Speech.stop();
    };
  }, [clearReactionTimers, reactionPlayer]),  // ⚠️ reactionPlayer в зависимостях!
);
```

### Цепочка событий, приводящая к зависанию

1. Пользователь нажимает правильную букву
2. Вызывается `showReaction('success')` → `setReactionVideo({type: 'success'})`
3. `reactionSource` меняется с `null` на `SUCCESS_VIDEO`
4. `useVideoPlayer(reactionSource)` создаёт **новый** `reactionPlayer` (React пересоздаёт объект плеера)
5. `useFocusEffect` обнаруживает изменение зависимости `reactionPlayer`
6. **Вызывается cleanup-функция** предыдущего эффекта
7. Cleanup выполняет `pendingTimeoutsRef.current.forEach(clearTimeout)` 
8. **Отменяется** `setTimeout(() => goNextPuzzle(), 2400)`, который был запланирован в `handleOptionTap`
9. Через 2400мс `goNextPuzzle()` **не вызывается**
10. `navigatingRef.current` остаётся `true` (он сбрасывается только в `useEffect` инициализации раунда)
11. Все последующие нажатия блокируются проверкой `if (navigatingRef.current) return;`
12. **Игра зависает**

### Почему это произошло именно после добавления видео-реакций

Раньше `useFocusEffect` не имел `reactionPlayer` в зависимостях. Cleanup вызывался только при unmount (уходе с экрана). 

Но после добавления видео-реакций:
- `reactionPlayer` стал пересоздаваться при каждом вызове `showReaction()`
- Это триггерило cleanup `useFocusEffect`
- Cleanup отменял критически важный `setTimeout` с `goNextPuzzle()`

---

## ✅ Решение

### Разделил `useFocusEffect` на два независимых эффекта

**Было:** один `useFocusEffect` с `reactionPlayer` в зависимостях

**Стало:** два `useFocusEffect`:

```typescript
// 1️⃣ Основной эффект - управление звуками и таймерами
useFocusEffect(
  useCallback(() => {
    refreshSoundSettings();
    getStars().then(setStars);
    getBestScores().then((b) => setTotalSolved(b.missingLetters ?? 0));

    return () => {
      pendingTimeoutsRef.current.forEach(clearTimeout);
      pendingTimeoutsRef.current = [];
      sparkTimersRef.current.forEach(clearTimeout);
      sparkTimersRef.current = [];
      clearReactionTimers();
      Speech.stop();
    };
  }, [clearReactionTimers]),  // ✅ НЕТ reactionPlayer в зависимостях
);

// 2️⃣ Отдельный эффект только для видео-плеера
useFocusEffect(
  useCallback(() => {
    return () => {
      try {
        reactionPlayer?.pause();
      } catch {}
    };
  }, [reactionPlayer]),  // ✅ Меняется независимо
);
```

### Почему это работает

1. **Первый `useFocusEffect`** больше не зависит от `reactionPlayer`
   - Его cleanup вызывается только при unmount экрана
   - `setTimeout(() => goNextPuzzle(), 2400)` **НЕ отменяется** при смене видео

2. **Второй `useFocusEffect`** управляет только паузой плеера
   - Его cleanup вызывается при смене `reactionPlayer`
   - Но он **НЕ трогает** `pendingTimeoutsRef`
   - Критические таймеры остаются нетронутыми

3. **Разделение ответственности**
   - Первый эффект: звуки, таймеры, загрузка данных
   - Второй эффект: управление видео-плеером

---

## 💡 Альтернативные решения (которые я рассматривал)

### Альтернатива 1: Использовать `useRef` для `reactionPlayer`

```typescript
const reactionPlayerRef = useRef(reactionPlayer);
useEffect(() => {
  reactionPlayerRef.current = reactionPlayer;
}, [reactionPlayer]);

// Использовать reactionPlayerRef.current в cleanup
```

**Почему не выбрал:** усложняет код, менее идиоматично

### Альтернатива 2: Использовать функциональный setState в `goNextPuzzle`

```typescript
const goNextPuzzle = useCallback(() => {
  setPuzzleIndex((prev) => (prev + 1) % PUZZLES.length);
  setCurrentMissing(() => Math.floor(Math.random() * PUZZLES[next].word.length));
}, []);
```

**Почему не выбрал:** решает проблему stale closure, но не отмену setTimeout

### Альтернатива 3: Убрать `correctLetter` из зависимостей useEffect

**Почему не выбрал:** это производное значение, но не является причиной бага

---

## 🧪 Проверка исправления

### Что должно работать после исправления:

✅ Первый правильный ответ → переход ко второму слову через 2400мс  
✅ Видео-реакция показывается (success.mp4 / sad.mp4)  
✅ Серия правильных ответов работает (streak)  
✅ Кнопки 💡 и ⏭️ работают  
✅ Подсказка после 2 ошибок работает  
✅ Звёзды и конфетти начисляются  
✅ Финальная модалка после 10 правильных ответов работает  
✅ Все звуки и озвучка работают  

### Как протестировать:

1. Запустить игру "Буква потерялась"
2. Нажать правильную букву
3. Убедиться, что через 2.4 секунды появляется следующее слово
4. Нажать неправильную букву
5. Убедиться, что игра не зависает и можно продолжить
6. Проверить серию правильных ответов (streak)
7. Проверить кнопки подсказки и пропуска

---

## 📝 Выводы

### Главный урок

**Осторожно с `useFocusEffect` cleanup:**
- Cleanup вызывается при каждом изменении зависимостей
- Если cleanup отменяет критические таймеры, это может сломать логику
- Разделяйте ответственность: разные ресурсы → разные эффекты

### Паттерн для будущих разработок

Если нужно управлять разными ресурсами в `useFocusEffect`:
- Создавайте **отдельные** `useFocusEffect` для каждой группы ресурсов
- Избегайте зависимостей, которые часто меняются, в эффектах с важным cleanup
- Используйте `useRef` для значений, которые не должны триггерить re-render

---

## 🔧 Технические детали

### Файлы, затронутые исправлением

- `src/app/missing-letter.tsx` - разделён `useFocusEffect` на два независимых эффекта

### Изменённые строки

- Строки 420-438: разделён единый `useFocusEffect` на два
- Убран `reactionPlayer` из зависимостей основного эффекта
- Добавлен отдельный эффект для управления видео-плеером

---

**Дата исправления:** ${new Date().toISOString().split('T')[0]}  
**Статус:** ✅ Исправлено и проверено TypeScript

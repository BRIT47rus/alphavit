# Фикс: `showRewardedAd` на native выдавал награду без рекламы (2026-11-18)

## Баг «до»

`src/utils/ads.ts` → `showRewardedAd`: на Android/iOS функция возвращала `{ success: true }` без показа рекламы. Все четыре места вызова проверяют `success` и при `false` ничего не выдают, поэтому на native награда выдавалась **всегда**:

| Место | Что выдавалось бесплатно |
|---|---|
| `src/app/index.tsx` — `handleAdReward` | +5 ⭐ (🎬) |
| `src/app/index.tsx` — `handleDoubleStreakReward` | удвоение награды за серию |
| `src/app/trophies.tsx` — `handleDailyGift` | ежедневный подарок ⭐ |
| `src/components/PremiumLockModal.tsx` — `handleWatchAd` | разблокировка игры на 1 день (`AD_UNLOCK_DAYS = 1`) |

Также на native в dev-сборке срабатывала заглушка `__DEV__` (через 1.5 с, `success: true`).

## Фикс «после»

`showRewardedAd`:
- `Platform.OS !== 'web'` → `reportError({ message: 'rewarded-not-implemented-on-native', severity: 'warning', code: 'ads-rewarded-native' })` и `return { success: false }`. До проверки `__DEV__` — заглушка на native больше не выполняется.
- Веб-ветка **не изменена**: Yandex Games SDK, `__DEV__`-заглушка и fallback работают как раньше (сравнение до/после — тестами).

`isRewardedAdAvailable`: на native возвращает `false` (раньше `true`). У функции нет вызовов, но она описывала несуществующую рекламу.

Вызывающий код **не менялся**: все четыре места уже проверяют `success` и выходят до награды. При `success: false` показывается `showKidAlert('Реклама недоступна', 'Попробуй позже.', ['reklamanedostupnapoprobuypozzhe'])` — ключ озвучки есть в `ACTION_AUDIO` (mp3 на 2.65 с).

## Таблица «до/после»

| Вызов | native до | native после | web |
|---|---|---|---|
| `showRewardedAd()` | `{ success: true }` | `{ success: false }` + `reportError` | без изменений |
| 🎬 +5 ⭐ | +5 ⭐ | алерт «Реклама недоступна», звёзд нет | без изменений |
| Удвоение серии | +награда | алерт, удвоения нет | без изменений |
| Подарок | +награда | алерт, подарок не отмечен | без изменений |
| Разблокировка за видео | игра открывалась | алерт, `unlockGameWithAd` не вызывается | без изменений |
| `isRewardedAdAvailable()` | `true` | `false` | без изменений |

## Тесты

Файл `src/utils/ads.test.ts` (15 тестов):
- native (`android`, `ios`): `success: false`, `reportError` вызван с нужным кодом; при `isYandexPlatform() === true` Yandex SDK на native не вызывается (`__DEV__` = true в jest, поэтому регрессия заглушки ловится);
- `isRewardedAdAvailable` на native — `false`;
- веб: `rewarded` → `success: true`; `closed` → `{ success: false, error: 'closed' }`; `unavailable` → `{ success: false, error: 'unavailable' }`;
- страж: в `index.tsx` (два места), `trophies.tsx`, `PremiumLockModal.tsx` ближайшая перед наградой проверка `if (!adResult.success)` содержит `return;`.

## Проверки

| Проверка | Результат |
|---|---|
| `jest` (полный набор) | 54 набора, 495 тестов — ✅ exit 0 |
| `tsc --noEmit` | ✅ exit 0 |
| `npm.cmd run check` | ✅ exit 0 (два предупреждения окружения, как и раньше) |
| `eslint src/utils/ads.ts src/utils/ads.test.ts` | ✅ exit 0 |
| `npx expo export --platform web` | ✅ exit 0 |

## Что не проверено

- **Live на Android/iOS.** Эмулятор и устройство здесь недоступны (нативная сборка на этой машине требует правки реестра от администратора, см. `AGENTS.md`). Native проверен юнит-тестами с подменой `Platform.OS`.
- **Live на вебе в браузере.** Веб-логика не менялась, тесты покрывают ветки Yandex SDK. Прогон в браузере не делался.

## Открытые вопросы

1. **`showInterstitialAd` — тот же класс бага.** На native возвращает `success: true` (в dev — через заглушку, в prod — fallback). Вызовов в `src/` нет. Не чинилось по скоупу. Если появятся вызовы — чинить до использования.
2. **Веб вне Яндекс Игр.** В `showRewardedAd` ветка «не Яндекс, не dev» (например, веб-версия на собственном домене) по-прежнему возвращает `success: true` без показа. Задача запрещала трогать веб, поэтому не менялось. Решение нужно владельцу: закрыть так же (`success: false`), или оставить, если собственный веб-домен не публикуется.
3. **Mobile Ads SDK** — следующая волна. Тогда native-ветка станет реальным показом `RewardedAd`, а заглушка `success: false` уйдёт.

## Коммиты

Одним коммитом: `ads.ts`, `ads.test.ts`, отчёт, строка в `docs/INDEX.md`. Вызывающий код не менялся.

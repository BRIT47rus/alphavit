# Модели `.glb` для комнаты котёнка

- `kitten.glb` — **основная модель котёнка** (2,2 МБ): загружается автоматически и тихо при старте
  (`src/main.js` → `autoLoadCatModel()`), рост нормализуется до 1.7 юнита, лапы на `y = 0`,
  смотрит в `+Z`. Риггована в Blender (`../blender/kitten.blend`): 23 кости и 7 клипов
  `Idle` / `Walk` / `Eat` / `Happy` / `Sleep` / `Sad`, которые `src/cat.js` переключает по состоянию;
  узлы `Slot_Head` / `Slot_Neck` держат наряды на анимированной голове и шее, а `Eye_L` / `Eye_R` служат
  якорями век для моргания и сна. Текстуры — WebP 1024×1024 (`EXT_texture_webp`); если файла нет,
  остаётся процедурный табби (догрузившаяся позже модель подменяет его сама).
- `accessories/cap.glb` — кепка (слот `head`, низ на `y = 0`, смотрит в `+Z`).
- `accessories/crown.glb` — корона (слот `head`, низ на `y = 0`, смотрит в `+Z`).
- `accessories/bow.glb` — бантик (слот `neck`, центр в `(0, 0, 0)`, смотрит в `+Z`).

Аксессуары (пока процедурные) подключаются из консоли браузера после загрузки страницы:

```js
await BukwoshaCatRoom.loadAccessoryModels({
  cap: 'assets/models/accessories/cap.glb',
  crown: 'assets/models/accessories/crown.glb',
  bow: 'assets/models/accessories/bow.glb',
});
```

Заменить кота на другую модель вручную (с облачком/искрами/тостом):

```js
await BukwoshaCatRoom.loadCatModel('assets/models/kitten.glb');
```

Подробности — в `../../README.md`.

Исходная пара cat_rigged.blend и cat.glb сохранена отдельно. В kitten.blend доступны ключи формы Smile, Cheeks, Concern и Chew. Игра смешивает их в Cat.update поверх скелетных клипов. При экспорте включайте Shape Keys.


Поза сна в kitten.blend состоит из однократного Curl (1,8 с) и зацикленного Sleep (4 с). Кнопка «Спать» перемещает камеру к лежанке, «Встать» возвращает общий план. Модель панамы — blender/daisy.blend, экспорт — assets/models/daisy.glb. Климат, обстановка, альбом и первый полив сохраняются отдельно для каждого профиля.

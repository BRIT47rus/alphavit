import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GARDEN_KEY, MEALS, YARD_AREAS, canCook, gardenStep, restoreGarden, type Garden, type GardenAction, type YardArea } from '../../data/garden';
import type { CatSkinId } from '../../data/catSkins';
import { SIZES } from '../../utils/sharedStyles';
import { APP_THEME as t } from '../../utils/theme';
import { playSfx, type SoundName } from '../../utils/sounds';
import { ymReachGoal } from '../../utils/metrikaGame';
import { useReduceMotion } from '../../utils/motion';
import AdventureSprite from '../maze/AdventureSprite';
import RoomIcon from './RoomIcon';
import { YardBackdrop, YardIcon, type YardIconKind } from './YardArt';
import { GardenScene, KitchenScene, PondScene } from './YardScenes';
import LoftScene from './LoftScene';

export async function readGarden() {
  try {
    const raw = await AsyncStorage.getItem(GARDEN_KEY);
    return restoreGarden(raw ? JSON.parse(raw) : null);
  } catch { return restoreGarden(null); }
}

export async function saveGarden(garden: Garden) {
  try { await AsyncStorage.setItem(GARDEN_KEY, JSON.stringify(garden)); } catch {}
}

function Button({ kind, title, action, label, gold = false }: {
  kind: YardIconKind; title: string; label?: string; gold?: boolean; action: () => void;
}) {
  return <Pressable onPress={action} accessibilityRole="button" accessibilityLabel={label ?? title}
    style={({ pressed }) => [s.action, gold && s.gold, pressed && s.pressed]}>
    <YardIcon kind={kind} size={28} /><Text numberOfLines={1} adjustsFontSizeToFit style={s.label}>{title}</Text>
  </Pressable>;
}

type Props = {
  garden: Garden;
  onSave: (g: Garden) => void;
  skin: CatSkinId;
  width: number;
  height: number;
};

export default function Yard({ garden, onSave, skin, width, height }: Props) {
  const [area, setArea] = useState<YardArea>('garden');
  const [hook, setHook] = useState<number | null>(null);
  const [bite, setBite] = useState(false);
  const [hint, setHint] = useState('');
  const [served, setServed] = useState(false);
  const reduced = useReduceMotion();
  const fade = useRef(new Animated.Value(1)).current;
  const live = useRef(garden);
  const { fish, veg, fed, pan, beds } = garden;
  const wide = width >= 720 || (width >= 490 && width > height);
  const size = Math.floor(Math.max(222, Math.min(
    width - (wide ? Math.max(248, width * 0.39) : 24),
    (height - (wide ? 130 : 292)) / 0.7,
    wide ? 570 : 490,
  )));
  const panel = Math.min(wide ? width - size - 34 : width - 18, wide ? 335 : 480);
  const loft = area === 'bedroom' || area === 'playroom';
  const characterSize = size * (loft ? 0.185 : area === 'kitchen' ? 0.324 : 0.265);
  const characterLeft = area === 'pond' ? size * 0.028 : (size - characterSize) / 2;
  const characterTop = size * (area === 'kitchen' ? 0.063 : area === 'pond' ? 0.047 : 0.012);

  useEffect(() => {
    if (reduced) { fade.setValue(1); return; }
    fade.setValue(0.35);
    const show = Animated.timing(fade, { toValue: 1, duration: 230, useNativeDriver: true });
    show.start();
    return () => show.stop();
  }, [fade, area, reduced]);

  useEffect(() => {
    if (hook === null) return;
    const timeout = setTimeout(() => setBite(true), 760);
    return () => clearTimeout(timeout);
  }, [hook]);

  const open = (id: YardArea) => {
    setHint('');
    if (area === id) return;
    setArea(id);
    setServed(false);
    setHook(null);
    setBite(false);
    playSfx('click');
    ymReachGoal('house_area', { area: id });
  };

  function update(action: GardenAction, sound: SoundName) {
    const before = live.current;
    const next = gardenStep(before, action);
    if (next === before) return false;
    live.current = next;
    onSave(next);
    playSfx(sound);
    const stage = action.kind === 'tend' ? before.beds[action.bed] : undefined;
    const goal = stage === undefined ? action.kind : ['plant', 'water', 'water', 'harvest'][stage];
    ymReachGoal('house_' + goal, { area });
    return true;
  }
  function tend(bed: number) {
    const stage = beds[bed]!;
    if (!update({ kind: 'tend', bed }, stage === 3 ? 'bonus' : stage === 0 ? 'click' : 'correct')) {
      setHint('Корзинка полна. На кухню!');
      return;
    }
    setHint(['Полей росток', 'Полей цветок ещё раз', 'Урожай созрел! Собери его', 'Овощ в корзинке!'][stage]!);
  }
  function cast(n: number) {
    if (fish >= 99) { setHint('Корзинка полна. На кухню!'); return; }
    if (hook !== null) return;
    setHint('');
    setHook(n);
    setBite(false);
    playSfx('whoosh');
    ymReachGoal('house_cast');
  }
  function pull() {
    if (hook === null || !bite) return;
    update({ kind: 'catch' }, 'bonus');
    setHook(null);
    setBite(false);
    setHint('Ура, рыбка! Можно готовить');
  }
  function cook(recipe: number) {
    if (!canCook(garden, recipe)) {
      open(veg < MEALS[recipe]!.veg ? 'garden' : 'pond');
      return;
    }
    setServed(false);
    setHint('');
    update({ kind: 'recipe', recipe }, 'click');
  }
  function stir() {
    if (pan?.stirred === 2) {
      if (update({ kind: 'serve' }, 'chomp')) setServed(true);
    } else update({ kind: 'stir' }, 'correct');
  }
  const clue = hint || (loft ? 'Перетащи мебель или выбери место' :
    area === 'garden' ? 'Нажми на грядку' :
    area === 'pond' ? hook === null ? 'Выбери рыбку' : bite ? 'Клюёт!' : 'Следи за поплавком' :
    pan ? pan.stirred === 2 ? 'Угощение готово!' : MEALS[pan.recipe]!.title + ' · помешай ложкой' :
    served ? 'Мур-р! Спасибо!' : 'Что приготовим?');

  return <View style={s.page}>
    <View style={[s.tabs, { width: Math.min(width - 14, 640) }]}>
      {YARD_AREAS.map(place => <Pressable key={place.id} accessibilityRole="button"
        accessibilityLabel={place.title} accessibilityState={{ selected: area === place.id }} onPress={() => open(place.id)}
        style={({ pressed }) => [s.tab, area === place.id && s.gold, pressed && s.pressed]}>
        <YardIcon kind={place.id} size={28} />
        <Text style={[s.tabLabel, width < 360 && { fontSize: 11 }]} numberOfLines={1}>{place.title}</Text>
      </Pressable>)}
    </View>
    <View style={[s.body, wide && s.wide]}>
      <Animated.View style={[s.frame, { opacity: fade }]}>
        <View style={{ width: size, height: size * 0.7 }}>
          <YardBackdrop area={area} fed={fed} />
          <View pointerEvents="none" style={{ position: 'absolute', top: characterTop, left: characterLeft }}>
            <AdventureSprite kind="cat" skin={skin} size={characterSize}
              state={served || bite ? 'happy' : area === 'bedroom' ? 'rest' : 'idle'} reduceMotion={reduced}
              lookY={loft ? 0 : 1} lookX={area === 'pond' ? 1 : 0} />
          </View>
          {area === 'garden' && <GardenScene width={size} beds={beds} tend={tend} />}
          {area === 'pond' && <PondScene width={size} hook={hook} bite={bite} cast={cast} pull={pull} />}
          {area === 'kitchen' && <KitchenScene width={size} pan={pan} served={served} onStir={stir} />}
          {loft && <LoftScene key={area} width={size} room={area} slots={garden[area]}
            onMove={(item, slot) => {
              if (update({ kind: 'move', room: area, item, slot }, 'correct')) setHint('Красиво получилось!');
            }} />}
        </View>
      </Animated.View>
      <View style={[s.panel, { width: panel }]}>
        <View style={s.stock}>
          <View style={s.score} accessible accessibilityLabel={'Овощей ' + veg}>
            <YardIcon kind="veggie" size={27} /><Text style={s.number}>{veg}</Text>
          </View>
          <View style={s.score} accessible accessibilityLabel={'Рыбок ' + fish}>
            <YardIcon kind="fish" size={27} /><Text style={s.number}>{fish}</Text>
          </View>
          <View style={s.score} accessible accessibilityLabel={'Приготовлено угощений ' + fed}>
            <RoomIcon kind="heart" size={24} /><Text style={s.number}>{fed}</Text>
          </View>
        </View>
        <Text style={s.clue} accessibilityLiveRegion="polite">{clue}</Text>
        {area === 'garden' && <View style={s.row}>
          <Button title="На пруд" kind="fish" action={() => open('pond')} />
          <Button title="Готовить" kind="kitchen" gold={veg > 0} action={() => open('kitchen')} />
        </View>}
        {area === 'pond' && <View style={s.row}>
          {hook === null
            ? <Button title="Забросить" kind="bobber" action={() => cast(fish % 3)} />
            : bite ? <Button title="Тяни!" kind="bobber" gold action={pull} />
              : <View style={s.action}><YardIcon kind="bobber" size={25} /><Text style={s.label}>Жди…</Text></View>}
          <Button title="Готовить" kind="kitchen" gold={hook === null && fish > 0} action={() => open('kitchen')} />
        </View>}
        {area === 'kitchen' && (!pan
          ? <View style={s.row}>
            {MEALS.map((meal, i) => {
              const available = canCook(garden, i);
              const collect = veg < meal.veg ? 'В сад' : 'На пруд';
              return <Pressable key={meal.title} accessibilityRole="button" onPress={() => cook(i)}
                accessibilityLabel={`${available ? 'Готовить' : collect}. ${meal.title}`}
                style={({ pressed }) => [s.recipe, available && s.gold, pressed && s.pressed]}>
                <Text numberOfLines={1} style={s.label}>{meal.title}</Text>
                <View style={s.row}>
                  {meal.veg > 0 && <YardIcon kind="veggie" size={24} />}
                  {meal.fish > 0 && <YardIcon kind="fish" size={24} />}
                </View>
                <Text style={s.tabLabel}>{available ? 'Готовить' : collect}</Text>
              </Pressable>;
            })}
          </View>
          : <View style={s.row}>
            <Pressable accessibilityLabel="Отложить рецепт" accessibilityRole="button"
              style={s.cancel} onPress={() => update({ kind: 'cancel' }, 'click')}>
              <Text style={s.number}>×</Text>
            </Pressable>
            <Button action={stir} title={pan.stirred === 2 ? 'Угостить' : 'Помешать'}
              label={pan.stirred === 2 ? 'Покормить котёнка' : 'Помешать'} gold kind="dish" />
          </View>)}
        {loft && <>
          <Text style={s.tabLabel}>{fed >= 6 ? 'Все звёзды горят!' : 'Угости котика и зажги звезду'}</Text>
          <View style={s.row}>
            <Button title="Как было" kind={area} action={() => {
              update({ kind: 'reset', room: area }, 'click');
              setHint('');
            }} />
            <Button title="На кухню" kind="kitchen" action={() => open('kitchen')} />
          </View>
        </>}
      </View>
    </View>
  </View>;
}

const s = StyleSheet.create({
  page: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, maxWidth: 960, alignSelf: 'center' },
  body: { alignItems: 'center', gap: 10 },
  wide: { flexDirection: 'row' },
  frame: { borderWidth: 4, borderColor: t.parchment, backgroundColor: t.parchment,
    borderRadius: SIZES.radiusXl, overflow: 'hidden', ...SIZES.shadowMd },
  tabs: { flexDirection: 'row', gap: 4 },
  tab: { flex: 1, minHeight: 52, borderRadius: SIZES.radiusMd, backgroundColor: t.parchment, borderWidth: 2,
    borderBottomWidth: 4, borderColor: t.biscuit, justifyContent: 'center', alignItems: 'center', ...SIZES.shadowSm },
  tabLabel: { textAlign: 'center', fontWeight: '800', color: t.lagoonEdge, fontSize: 12 },
  panel: { padding: 8, borderRadius: SIZES.radiusLg, backgroundColor: t.parchment, gap: 6, ...SIZES.shadowMd },
  stock: { flexDirection: 'row', justifyContent: 'space-evenly', gap: 4 },
  score: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3, minWidth: 50 },
  number: { color: t.lagoonEdge, fontWeight: '900', fontSize: 18 },
  clue: { textAlign: 'center', fontWeight: '900', color: t.lagoonEdge, fontSize: 16 },
  row: { flexDirection: 'row', gap: 4, justifyContent: 'center', alignItems: 'center' },
  recipe: { flex: 1, minHeight: 66, justifyContent: 'center', alignItems: 'center', paddingVertical: 2,
    borderRadius: SIZES.radiusMd, borderWidth: 2, borderBottomWidth: 4, backgroundColor: t.shell, borderColor: t.iceBlue },
  action: { flex: 1, minHeight: 48, borderRadius: SIZES.radiusMd, backgroundColor: t.shell, borderColor: t.iceBlue,
    borderWidth: 2, borderBottomWidth: 4, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 2 },
  cancel: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center', backgroundColor: t.shell, borderRadius: SIZES.radiusRound },
  label: { color: t.cocoa, fontWeight: '800', fontSize: 14 },
  gold: { backgroundColor: t.brightGold, borderColor: t.toffee },
  pressed: { opacity: 0.7 },
});

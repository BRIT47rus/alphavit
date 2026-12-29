import { useCallback, useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { rewardAvailable, showRewardedAd } from '../utils/ads';
import { ymReachGoal } from '../utils/metrikaGame';
import { isRsyEnabled, previewBanners } from '../utils/rsyBanner';
import { SIZES } from '../utils/sharedStyles';
import { APP_THEME as t } from '../utils/theme';
import { Balloon } from './Balloon';

export type ContinueActions = {
  onContinue: (bonus: boolean) => void;
  onRestart: () => void;
  onExit: () => void;
};

type Props = ContinueActions & {
  mode: 'maze' | 'run' | 'expedition';
  canReward?: boolean;
};

function Choice({ title, onPress, main = false }: { title: string; onPress: () => void; main?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress}
      style={({ pressed }) => [s.option, main && s.primary, pressed && { opacity: 0.8 }]}>
      <Text style={[s.label, main && s.mainText]}>{title}</Text>
    </Pressable>
  );
}

export default function ContinueModal({ mode, onContinue, onRestart, onExit, canReward = true }: Props) {
  const { height } = useWindowDimensions();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const pending = useRef(false);
  const active = useRef(true);
  const bonus = mode === 'expedition' ? 'ещё одно сердечко' : 'щит от одного удара';
  const hints = {
    maze: 'Буквы на месте. У котика снова три сердечка!',
    run: 'От флажка сохраним слоги и монетки. За финиш получишь одну звезду.',
    expedition: 'Котик отдохнул и готов идти дальше.',
  };
  useFocusEffect(useCallback(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []));
  useEffect(() => { ymReachGoal('continue_open', { mode }); }, [mode]);

  const choose = (option: 'free' | 'restart' | 'exit') => {
    if (pending.current) return;
    pending.current = true;
    ymReachGoal('continue_choice', { mode, option });
    if (option === 'free') onContinue(false);
    else if (option === 'restart') onRestart();
    else onExit();
  };
  const watch = async () => {
    if (pending.current || !active.current) return;
    pending.current = true;
    setBusy(true);
    ymReachGoal('continue_choice', { mode, option: 'rewarded' });
    const result = await showRewardedAd();
    if (!active.current) return;
    ymReachGoal('rewarded_result', { mode, result: result.success ? 'earned' : result.error ?? 'unavailable' });
    if (result.success) { onContinue(true); return; }
    pending.current = false;
    setBusy(false);
    setConfirm(false);
    setNotice(result.error === 'closed' ? 'Видео закрыто. Можно продолжить бесплатно.' :
      'Видео недоступно. Можно продолжить бесплатно.');
  };
  // Пока открыт плеер, не удерживаем фокус внутри веб-модалки.
  if (busy) return (
    <View style={[StyleSheet.absoluteFill, s.wait]}>
      <Text accessibilityLiveRegion="polite" style={s.waitText}>Загружаем видео…</Text>
    </View>
  );
  return (
    <Modal transparent visible onRequestClose={() => confirm ? setConfirm(false) : choose('exit')}>
      <ScrollView style={s.bg} contentContainerStyle={s.center} bounces={false}>
        <View style={s.card} accessibilityViewIsModal>
          {height >= 450 && <Balloon size={56} />}
          <Text style={s.title}>{confirm ? 'Для взрослых' : 'Как продолжим?'}</Text>
          <Text accessibilityLiveRegion="polite" style={s.hint}>
            {confirm ? 'После полного просмотра рекламы котик получит ' + bonus + '.'
              : notice || hints[mode]}
          </Text>
          <Choice title={mode === 'run' ? 'От флажка бесплатно' : 'Продолжить бесплатно'}
            main onPress={() => choose('free')} />
          {confirm ? (
            <>
              <Choice title="Смотреть рекламу" onPress={watch} />
              <Choice title="Назад" onPress={() => setConfirm(false)} />
            </>
          ) : (
            <>
              <View style={s.row}>
                <Choice title="↻ Заново" onPress={() => choose('restart')} />
                <Choice title={mode === 'expedition' ? 'К мирам' : 'В меню'} onPress={() => choose('exit')} />
              </View>
              {canReward && rewardAvailable() && (isRsyEnabled() || previewBanners) && (
                <Choice title={(mode === 'expedition' ? 'Сердечко' : 'Щит') + ' за рекламу · для взрослых'}
                  onPress={() => setConfirm(true)} />
              )}
            </>
          )}
        </View>
      </ScrollView>
    </Modal>
  );
}

const s = StyleSheet.create({
  bg: { flex: 1, backgroundColor: t.overlayDeep },
  wait: { backgroundColor: t.overlayDeep, alignItems: 'center', justifyContent: 'center' },
  waitText: { color: t.surface, fontSize: 20, fontWeight: '800' },
  center: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 10 },
  card: { width: '100%', maxWidth: 380, alignItems: 'center', padding: 12, gap: 8,
    backgroundColor: t.parchment, borderRadius: SIZES.radiusXl, borderWidth: 3, borderColor: t.surface, ...SIZES.shadowLg },
  title: { fontWeight: '900', fontSize: 24, textAlign: 'center', color: t.lagoonEdge },
  hint: { fontWeight: '600', fontSize: 15, color: t.cocoa, textAlign: 'center' },
  row: { flexDirection: 'row', gap: 8, width: '100%' },
  option: { flexGrow: 1, flexShrink: 1, minHeight: 46, justifyContent: 'center', alignSelf: 'stretch',
    paddingHorizontal: 6, backgroundColor: t.shell, borderRadius: SIZES.radiusMd,
    borderBottomWidth: 3, borderBottomColor: t.lagoon },
  primary: { backgroundColor: t.brightGold, borderBottomColor: t.toffee, minHeight: 52 },
  label: { fontSize: 15, fontWeight: '800', textAlign: 'center', color: t.lagoonEdge },
  mainText: { color: t.cocoa, fontWeight: '900', fontSize: 18 },
});

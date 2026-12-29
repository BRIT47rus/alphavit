import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Expedition from '../components/expedition/Expedition';
import ContinueModal, { type ContinueActions } from '../components/ContinueModal';

export default function ExpeditionScreen() {
  const router = useRouter();
  const { episode } = useLocalSearchParams<{ episode?: string }>();
  const initialEpisode = typeof episode === 'string' && /^([1-9]|[12]\d|30)$/.test(episode) ? Number(episode) : undefined;
  const [choices, setChoices] = useState<ContinueActions | null>(null);
  return (
    <>
      <Expedition
        initialEpisode={initialEpisode}
        onExit={() => router.canGoBack() ? router.back() : router.replace('/menu')}
        onDefeat={(resume, restart, leave) => setChoices({
          onContinue: bonus => { setChoices(null); resume(bonus); },
          onRestart: () => { setChoices(null); restart(); },
          onExit: () => { setChoices(null); leave(); },
        })}
      />
      {choices && <ContinueModal mode="expedition" {...choices} />}
    </>
  );
}

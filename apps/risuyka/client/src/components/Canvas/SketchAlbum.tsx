import { useEffect, useState } from 'react';
import { listSketches, loadSketch, removeSketch, type Sketch, type SketchCover } from '../../utils/sketchbook';
import ArtIcon from './ArtIcon';
import StudioDialog from './StudioDialog';

interface Props {
  currentId: string;
  onClose: () => void;
  onOpen: (sketch?: Sketch) => void;
  onDeleteCurrent: () => void;
}

const format = new Intl.DateTimeFormat('ru', {
  day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
});

export default function SketchAlbum({ currentId, onClose, onOpen, onDeleteCurrent }: Props) {
  const [covers, setCovers] = useState<SketchCover[]>([]);
  const [deleting, setDeleting] = useState<SketchCover>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(true);

  useEffect(() => {
    let active = true;
    listSketches()
      .then((items) => { if (active) setCovers(items); })
      .catch(() => { if (active) setError('Альбом недоступен. Рисунок можно скачать на устройство.'); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, []);

  const open = async (id: string) => {
    if (id === currentId) return onClose();
    setBusy(true);
    try {
      const sketch = await loadSketch(id);
      if (sketch) onOpen(sketch);
      else setError('Рисунок уже удалён.');
    } catch {
      setError('Не удалось открыть этот рисунок.');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    setBusy(true);
    try {
      await removeSketch(id);
      setCovers((items) => items.filter((item) => item.id !== id));
      if (id === currentId) onDeleteCurrent();
    } catch {
      setError('Не удалось удалить рисунок.');
    } finally {
      setDeleting(undefined);
      setBusy(false);
    }
  };

  return (
    <StudioDialog title={deleting ? 'Удалить рисунок?' : 'Мой альбом'} wide={!deleting}
      onDismiss={() => { if (!busy) deleting ? setDeleting(undefined) : onClose(); }}>
      {deleting ? (
        <div className="text-center">
          <img className="mx-auto max-h-36 rounded-md border" src={deleting.thumbnail} alt="Рисунок для удаления" />
          <p className="my-3 font-bold">Вернуть его не получится.</p>
          <div className="flex justify-center gap-3">
            <button type="button" className="studio-btn px-4" disabled={busy}
              onClick={() => setDeleting(undefined)}>Оставить</button>
            <button type="button" className="studio-btn bg-accent-red/30 px-4" disabled={busy}
              onClick={() => remove(deleting.id)}>Удалить</button>
          </div>
        </div>
      ) : (
        <>
          <p className="mb-4 text-sm font-bold text-text-secondary">
            Рисунки хранятся в этом браузере. Нажми на любой, чтобы продолжить.
          </p>
          {error && <p className="mb-3 font-bold" role="alert">{error}</p>}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <button type="button" className="flex min-h-32 flex-col items-center justify-center gap-2 rounded-lg
              border-2 border-dashed border-accent-blue bg-bg-mid p-2 font-black" disabled={busy}
              onClick={() => onOpen()}>
              <ArtIcon name="new" size={40} /> Новый лист
            </button>
            {covers.map((cover) => (
              <div key={cover.id} className={`overflow-hidden rounded-lg border-2 ${cover.id === currentId
                ? 'border-accent-blue' : 'border-border-warm'}`}>
                <button type="button" className="block w-full" disabled={busy} onClick={() => open(cover.id)}
                  aria-label={`Открыть рисунок от ${format.format(cover.updatedAt)}`}>
                  <img className="aspect-[3/2] w-full object-contain" src={cover.thumbnail} alt="" />
                </button>
                <div className="flex items-center justify-between bg-bg-mid pl-2">
                  <span className="text-xs font-bold">{format.format(cover.updatedAt)}</span>
                  <button type="button" aria-label="Удалить рисунок" disabled={busy}
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-white"
                    onClick={() => { setError(''); setDeleting(cover); }}>
                    <ArtIcon name="trash" size={24} />
                  </button>
                </div>
              </div>
            ))}
          </div>
          {!busy && !error && !covers.length && (
            <p className="mt-4 font-bold">Пока здесь пусто. Первый штрих сохранит рисунок в альбоме.</p>
          )}
        </>
      )}
    </StudioDialog>
  );
}

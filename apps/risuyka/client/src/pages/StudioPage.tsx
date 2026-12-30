import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { DrawingEngine } from '../canvas/DrawingEngine';
import ArtIcon from '../components/Canvas/ArtIcon';
import DrawingCanvas, { type DrawingCanvasHandle } from '../components/Canvas/DrawingCanvas';
import SketchAlbum from '../components/Canvas/SketchAlbum';
import StudioDialog from '../components/Canvas/StudioDialog';
import StudioTools from '../components/Canvas/StudioTools';
import AdSlot from '../components/UI/AdSlot';
import { resetCanvasTool } from '../store/useCanvasStore';
import { RTB_BLOCK_BOTTOM, RTB_BLOCK_LEFT, RTB_BLOCK_RIGHT } from '../utils/ads';
import { listSketches, loadSketch, removeSketch, saveSketch, type Sketch } from '../utils/sketchbook';
import happy from '../art/happy.webp';
import '../styles/studio.css';

type Paper = Pick<Sketch, 'id' | 'width' | 'height' | 'strokes'>;
type Destination = 'home' | 'album' | 'new';
type Status = 'blank' | 'saving' | 'saved' | 'failed';

function paperSize(area: HTMLDivElement) {
  const ratio = Math.max(0.65, Math.min(1.85, area.clientWidth / (area.clientHeight || 1)));
  const width = Math.round(1440 * Math.min(1, ratio));
  const height = Math.round(1440 / Math.max(1, ratio));
  return { width, height };
}

export default function StudioPage() {
  const navigate = useNavigate();
  const entry = useRef<{ sheetId?: string; album?: boolean } | null>(useLocation().state);
  const area = useRef<HTMLDivElement>(null);
  const canvas = useRef<DrawingCanvasHandle>(null);
  const revision = useRef(0);
  const started = useRef(false);
  const [paper, setPaper] = useState<Paper>();
  const [status, setStatus] = useState<Status>('blank');
  const [undo, setUndo] = useState(false);
  const [redo, setRedo] = useState(false);
  const [rainbow, setRainbow] = useState(false);
  const [album, setAlbum] = useState(!!entry.current?.album);
  const [warning, setWarning] = useState<Destination>();

  const showPaper = (sketch?: Sketch) => {
    const next = sketch ?? {
      id: crypto.getRandomValues(new Uint32Array(4)).join('-'),
      ...paperSize(area.current!), strokes: [],
    };
    started.current = !!sketch;
    revision.current++;
    setPaper(next);
    setUndo(next.strokes.length > 0);
    setRedo(false);
    setStatus(next.strokes.length ? 'saved' : 'blank');
    resetCanvasTool();
    setRainbow(false);
    // В истории вкладки сохраняем только идентификатор, без точек и миниатюр.
    navigate('/play/free', { replace: true, state: { sheetId: next.id } });
  };

  useEffect(() => {
    let active = true;
    async function resume() {
      try {
        const id = entry.current?.sheetId ?? (await listSketches())[0]?.id;
        const sketch = id ? await loadSketch(id) : undefined;
        if (active) showPaper(sketch);
      } catch {
        if (active) {
          showPaper();
          setStatus('failed');
        }
      }
    }
    void resume();
    return () => { active = false; };
  }, []);

  // Пока лист пустой, он занимает всё доступное место, даже если баннер
  // появился позже. С первого касания меняется только экранный масштаб.
  useEffect(() => {
    const space = area.current!;
    const observer = new ResizeObserver(() => {
      if (started.current || !space.clientWidth || !space.clientHeight) return;
      const { width, height } = paperSize(space);
      setPaper(current => current && !started.current && (current.width !== width || current.height !== height)
        ? { ...current, width, height } : current);
    });
    observer.observe(space);
    return () => observer.disconnect();
  }, []);

  const changed = async (engine: DrawingEngine) => {
    if (!paper) return;
    const version = ++revision.current;
    const empty = engine.isEmpty();
    setUndo(!empty);
    setRedo(engine.canRedo());
    setStatus('saving');
    try {
      if (empty) {
        await removeSketch(paper.id);
      } else {
        await saveSketch({
          id: paper.id, width: paper.width, height: paper.height,
          updatedAt: Date.now(), thumbnail: engine.thumbnail(), strokes: engine.getStrokes(),
        });
      }
      if (revision.current === version) setStatus(empty ? 'blank' : 'saved');
    } catch {
      if (revision.current === version) setStatus('failed');
    }
  };

  const go = (to: Destination, confirmed = false) => {
    if (!confirmed && status === 'failed' && (undo || redo)) return setWarning(to);
    setWarning(undefined);
    if (to === 'home') navigate('/');
    if (to === 'new') showPaper();
    if (to === 'album') setAlbum(true);
  };

  const download = () => {
    if (!canvas.current) return;
    const link = document.createElement('a');
    link.href = canvas.current.save();
    link.download = `risuyka-${Date.now()}.png`;
    link.click();
  };

  const pending = !paper || status === 'saving';
  return (
    <div className="studio">
      <header className="studio-head">
        <button type="button" className="studio-btn" aria-label="Вернуться к выбору игры"
          title="Назад" disabled={pending} onClick={() => go('home')}><ArtIcon name="back" /></button>
        <div className="studio-title">
          <img width={48} height={48} src={happy} alt="" />
          <div>
            <h1 className="font-black">Мастерская</h1>
            <span className="text-xs font-bold text-text-secondary" role="status">
              {status === 'saved' ? '✓ В альбоме' : status === 'saving' ? 'Сохраняю…' :
                status === 'blank' ? 'Чистый лист' : 'Без автосохранения'}
            </span>
          </div>
        </div>
        <div className="studio-history">
          <button type="button" className="studio-btn" aria-label="Отменить" title="Отменить"
            disabled={!undo} onClick={() => canvas.current?.undo()}><ArtIcon name="undo" /></button>
          <button type="button" className="studio-btn" aria-label="Вернуть" title="Вернуть"
            disabled={!redo} onClick={() => canvas.current?.redo()}><ArtIcon name="redo" /></button>
        </div>
        <button type="button" className="studio-btn" aria-label="Новый лист" title="Новый лист"
          disabled={pending} onClick={() => go('new')}><ArtIcon name="new" /><span>Новый лист</span></button>
        <button type="button" className="studio-btn relative" aria-label="Мой альбом" title="Мой альбом"
          disabled={pending} onClick={() => go('album')}>
          <ArtIcon name="book" /><span>Мой альбом</span>
          {status === 'saved' && <i aria-hidden="true" className="absolute -bottom-1 -right-1
            rounded-full bg-accent-green px-1 text-xs not-italic min-[890px]:hidden">✓</i>}
        </button>
        <button type="button" className="studio-btn studio-download" aria-label="Скачать PNG" title="Скачать PNG"
          disabled={!undo} onClick={download}><ArtIcon name="save" size={26} /><span>Скачать</span></button>
      </header>

      {status === 'failed' && <p className="bg-surfaceLight px-2 text-center text-sm font-bold" role="alert">
        Не удалось сохранить в альбом. Скачай рисунок на устройство.
      </p>}
      <main className="studio-workspace">
        <AdSlot blockId={RTB_BLOCK_LEFT} variant="skyscraper" className="hidden xl:block" />
        <div className="studio-desk">
          <div className="paper-space" ref={area}>
            {paper && (
              <div className="studio-sheet" onPointerDownCapture={() => { started.current = true; }} style={{
                aspectRatio: `${paper.width} / ${paper.height}`,
                width: `min(100%, ${100 * paper.width / paper.height}cqh)`,
              }}>
                <DrawingCanvas key={paper.id} ref={canvas} paper={paper} rainbow={rainbow}
                  onChange={changed} className="absolute inset-0" />
              </div>
            )}
          </div>
          <StudioTools rainbow={rainbow} onRainbow={setRainbow} />
        </div>
        <AdSlot blockId={RTB_BLOCK_RIGHT} variant="skyscraper" className="hidden xl:block" />
      </main>
      <footer className="relative hidden min-[760px]:block">
        <AdSlot blockId={RTB_BLOCK_BOTTOM} variant="horizontal" className="mx-auto max-w-[760px]" />
      </footer>

      {paper && album && (
        <SketchAlbum currentId={paper.id} onClose={() => setAlbum(false)}
          onOpen={(sketch) => { showPaper(sketch); setAlbum(false); }}
          onDeleteCurrent={() => showPaper()} />
      )}
      {warning && (
        <StudioDialog title="Рисунок не сохранён" onDismiss={() => setWarning(undefined)}>
          <p>Если сменить лист или выйти, изменения пропадут. Сначала можно скачать рисунок.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" className="studio-btn studio-download px-4" onClick={() => setWarning(undefined)}>
              Остаться
            </button>
            <button type="button" className="studio-btn px-4" onClick={() => go(warning, true)}>
              Продолжить
            </button>
          </div>
        </StudioDialog>
      )}
    </div>
  );
}

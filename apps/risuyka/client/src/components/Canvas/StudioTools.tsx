import { useState } from 'react';
import { BRUSH_PRESETS, DRAW_COLORS, STAMPS } from '../../constants';
import { useCanvasStore } from '../../store/useCanvasStore';
import ArtIcon from './ArtIcon';
import StudioDialog from './StudioDialog';

const names = [
  'Шоколадный', 'Коричневый', 'Красный', 'Коралловый', 'Розовый', 'Малиновый',
  'Фиолетовый', 'Индиго', 'Синий', 'Голубой', 'Бирюзовый', 'Тёмно-зелёный',
  'Зелёный', 'Салатовый', 'Жёлтый', 'Золотой', 'Оранжевый', 'Мандариновый',
  'Рыжий', 'Ореховый', 'Бежевый', 'Серый', 'Белый', 'Серо-голубой',
];

const tools = [
  ['brush', 'Кисть'], ['fill', 'Заливка'], ['eraser', 'Ластик'], ['stamp', 'Штампы'],
] as const;
const quickColors = [0, 2, 8, 14, 12, 16, 6, 4, 9, 19, 21, 22];
const stampNames = ['Звезда', 'Сердце', 'Цветок', 'Лапки', 'Радуга', 'Солнце'];

interface Props {
  rainbow: boolean;
  onRainbow: (active: boolean) => void;
}

export default function StudioTools({ rainbow, onRainbow }: Props) {
  const { tool, setTool, color, setColor, size, setSize, stamp, setStamp } = useCanvasStore();
  const [dialog, setDialog] = useState<'size' | 'colors'>();
  const close = () => setDialog(undefined);
  const pick = (value: string) => {
    onRainbow(false);
    setColor(value);
    if (tool !== 'fill') setTool('brush');
    close();
  };

  const swatch = (i: number) => {
    const value = DRAW_COLORS[i]!;
    return (
      <button key={i} type="button" className="paint-option" title={names[i]}
        aria-label={names[i]} aria-pressed={!rainbow && tool !== 'eraser' && value === color.toUpperCase()}
        onClick={() => pick(value)}>
        <span style={{ backgroundColor: value }} />
      </button>
    );
  };

  const thickness = BRUSH_PRESETS.map((value) => (
    <button key={value} type="button" className="paint-option" aria-label={`Толщина ${value}`}
      aria-pressed={value === size} disabled={tool === 'fill'} onClick={() => { setSize(value); close(); }}>
      <i className="rounded-full bg-text-primary" style={{ width: value, height: value }} />
    </button>
  ));

  const stamps = STAMPS.map((emoji, i) => (
    <button key={emoji} type="button" className="paint-option text-3xl" aria-label={`Штамп «${stampNames[i]}»`}
      aria-pressed={emoji === stamp} onClick={() => { setStamp(emoji); close(); }}>
      {emoji}
    </button>
  ));

  return (
    <>
      <div className="studio-tools paint-tray" role="group" aria-label="Инструменты">
        {tools.map(([id, label]) => (
          <button key={id} type="button" aria-label={label} title={label} className="paint-option"
            aria-pressed={tool === id} onClick={() => {
              setTool(id);
              onRainbow(false);
            }}>
            <ArtIcon name={id} size={34} />
          </button>
        ))}
        <button type="button" className="paint-option size-picker" aria-label="Выбрать толщину"
          title="Толщина" onClick={() => setDialog('size')} disabled={tool === 'fill'}>
          {BRUSH_PRESETS.map(value => (
            <i key={value} className={`rounded-full ${value === size ? 'bg-accent-blue' : 'bg-text-primary'}`}
              style={{ width: 3 + value / 2, height: 3 + value / 2 }} />
          ))}
        </button>
        <div className="studio-sizes" role="group" aria-label="Толщина" aria-disabled={tool === 'fill'}>
          {thickness}
        </div>
      </div>

      <div className="studio-inks paint-tray" role="group" aria-label={tool === 'stamp' ? 'Штампы' : 'Краски'}>
        {tool === 'stamp' ? <div className="studio-stamps">{stamps}</div> : (
          <>
            <button type="button" className="paint-option" aria-label="Радужная кисть" title="Радужная кисть"
              aria-pressed={rainbow} onClick={() => { setTool('brush'); onRainbow(true); }}>
              <span className="rainbow-paint" />
            </button>
            {quickColors.map(swatch)}
            <button type="button" aria-label="Все цвета" title="Все цвета" className="paint-option all-colors"
              onClick={() => setDialog('colors')}>
              <ArtIcon name="palette" size={34} />
              {!rainbow && <i className="absolute bottom-0 right-0 h-4 w-4 rounded-full border border-text-primary"
                style={{ backgroundColor: color }} />}
            </button>
          </>
        )}
      </div>

      {dialog && (
        <StudioDialog title={dialog === 'colors' ? 'Все цвета' : 'Толщина'} onDismiss={close}>
          {dialog === 'size' && <div className="flex justify-evenly">{thickness}</div>}
          {dialog === 'colors' && (
            <>
              <div className="grid grid-cols-6 justify-items-center gap-y-1">
                {DRAW_COLORS.map((_, i) => swatch(i))}
              </div>
              <label className="studio-btn relative mt-3 w-full cursor-pointer">
                <span className="rainbow-paint h-6 w-6 rounded-full" /> Свой цвет
                <input type="color" aria-label="Свой цвет" value={color}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  onChange={(event) => { setColor(event.target.value); onRainbow(false); }} />
              </label>
            </>
          )}
        </StudioDialog>
      )}
    </>
  );
}

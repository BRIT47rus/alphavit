import { useEffect, useRef, type ReactNode } from 'react';
import ArtIcon from './ArtIcon';

interface Props {
  title: string;
  onDismiss: () => void;
  wide?: boolean;
  children: ReactNode;
}

/** Нативный dialog удерживает фокус и не пропускает касания на лист. */
export default function StudioDialog({ title, onDismiss, wide, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={`studio-dialog ${wide ? 'max-w-3xl' : 'max-w-sm'}`}
      onCancel={(event) => { event.preventDefault(); onDismiss(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onDismiss(); }}
    >
      <div className="p-3 sm:p-5">
        <header className="mb-2 flex items-center justify-between gap-2">
          <h2 className="text-xl font-bold">{title}</h2>
          <button type="button" className="studio-btn shrink-0" aria-label="Закрыть" onClick={onDismiss}>
            <ArtIcon name="close" size={23} />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

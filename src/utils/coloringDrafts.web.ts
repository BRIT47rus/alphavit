// Локальные рисунки не входят в лимит облачного прогресса Яндекса.
// Храним действия, а не полноразмерный PNG. Координата кодируется одним числом.
export const PAPER = 1024;
export type PaintTool = 'bucket' | 'brush' | 'rainbow' | 'eraser';
export type PaintAction = { tool: PaintTool; color: number; width: number; points: number[] };
type Draft = { preview: string; actions: PaintAction[] };
const session = new Map<string, Draft>();
const key = (id: string) => 'bukwosha:paint:v1:' + id;

function read(id: string): Draft | null {
  const cached = session.get(id);
  if (cached) return cached;
  try {
    const raw = localStorage.getItem(key(id));
    if (!raw) return null;
    const saved: Draft = JSON.parse(raw);
    if (!/^data:image\/(webp|png);base64,/.test(saved.preview) || !Array.isArray(saved.actions)) return null;
    return saved;
  } catch {
    return null;
  }
}

export function coloringPreview(id: string): string | null {
  return read(id)?.preview || null;
}

export function loadColoring(id: string): PaintAction[] {
  return (read(id)?.actions ?? []).filter(a =>
    a && ['bucket', 'brush', 'rainbow', 'eraser'].includes(a.tool) &&
    Number.isInteger(a.color) && a.color >= 0 && a.color < 10 &&
    a.width > 0 && a.width <= PAPER && Array.isArray(a.points) && a.points.length &&
    a.points.every(p => Number.isInteger(p) && p >= 0 && p < PAPER * PAPER));
}

export function saveColoring(id: string, actions: PaintAction[], preview: string): boolean {
  const draft = { actions:actions.slice(), preview };
  session.set(id, draft);
  try {
    if (actions.length) localStorage.setItem(key(id), JSON.stringify(draft));
    else localStorage.removeItem(key(id));
    return true;
  } catch {
    // Например, при запрете хранилища можно вернуться к работе до закрытия страницы.
    return false;
  }
}

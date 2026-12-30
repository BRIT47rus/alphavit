/**
 * Zustand-хранилище текущего инструмента рисования.
 */

import { create } from 'zustand';
import type { ToolType } from '../types';
import { BRUSH_DEFAULT_COLOR, BRUSH_DEFAULT_SIZE, DEFAULT_STAMP } from '../constants';

interface CanvasState {
  tool: ToolType;
  color: string;
  size: number;
  stamp: string;
  setTool: (tool: ToolType) => void;
  setColor: (color: string) => void;
  setSize: (size: number) => void;
  setStamp: (stamp: string) => void;
}

export const useCanvasStore = create<CanvasState>((set) => ({
  tool: 'brush',
  color: BRUSH_DEFAULT_COLOR,
  size: BRUSH_DEFAULT_SIZE,
  stamp: DEFAULT_STAMP,
  setTool: (tool) => set({ tool }),
  setColor: (color) => set(({ tool }) => ({ color, tool: tool === 'eraser' ? 'brush' : tool })),
  setSize: (size) => set({ size }),
  setStamp: (stamp) => set({ stamp }),
}));

/** Сбросить инструмент к кисти (для новых раундов). */
export function resetCanvasTool(): void {
  useCanvasStore.setState({ tool: 'brush' });
}

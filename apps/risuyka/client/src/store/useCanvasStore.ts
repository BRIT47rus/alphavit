/**
 * Zustand-хранилище текущего инструмента рисования.
 */

import { create } from 'zustand';
import type { ToolType } from '../types';
import { BRUSH_DEFAULT_COLOR, BRUSH_DEFAULT_SIZE } from '../constants';

interface CanvasState {
  tool: ToolType;
  color: string;
  size: number;
  setTool: (tool: ToolType) => void;
  setColor: (color: string) => void;
  setSize: (size: number) => void;
}

export const useCanvasStore = create<CanvasState>((set) => ({
  tool: 'brush',
  color: BRUSH_DEFAULT_COLOR,
  size: BRUSH_DEFAULT_SIZE,
  setTool: (tool) => set({ tool }),
  setColor: (color) => set({ color }),
  setSize: (size) => set({ size }),
}));

/** Сбросить инструмент к кисти (для новых раундов). */
export function resetCanvasTool(): void {
  useCanvasStore.setState({ tool: 'brush' });
}

/**
 * Состояние холста и инструментов
 */

import { create } from 'zustand';
import type { ToolType, Stroke } from '@shared/types';
import { BRUSH_DEFAULT_COLOR, BRUSH_DEFAULT_SIZE, DEFAULT_COLORS } from '@shared/constants';

interface CanvasStore {
  // Инструменты
  tool: ToolType;
  color: string;
  size: number;
  opacity: number;
  colors: string[];

  // Действия
  setTool: (tool: ToolType) => void;
  setColor: (color: string) => void;
  setSize: (size: number) => void;
  setOpacity: (opacity: number) => void;
}

export const useCanvasStore = create<CanvasStore>((set) => ({
  // Начальные значения
  tool: 'brush',
  color: BRUSH_DEFAULT_COLOR,
  size: BRUSH_DEFAULT_SIZE,
  opacity: 1,
  colors: DEFAULT_COLORS,

  // Действия
  setTool: (tool) => set({ tool }),
  setColor: (color) => set({ color }),
  setSize: (size) => set({ size }),
  setOpacity: (opacity) => set({ opacity }),
}));

import type { MazeThemeId } from '../utils/theme';

export type Landscape = MazeThemeId | 'meadow';

// Только выбранная иллюстрация монтируется в Image.
export const LANDSCAPES: Record<Landscape, number> = {
  meadow: require('../../assets/images/meadow.webp'),
  forest: require('../../assets/images/forest.webp'),
  candy: require('../../assets/images/candy.webp'),
  space: require('../../assets/images/space.webp'),
  castle: require('../../assets/images/castle.webp'),
  winter: require('../../assets/images/winter.webp'),
};

export const GAME_ART = {
  hero: require('../../assets/images/laberint-hero.webp'),
  cat: require('../../assets/images/cat.webp'),
} as const;

/**
 * Обработанные растровые текстуры поля и стен (WebP, поля 1024×1024,
 * стены 512×512 с прозрачным фоном). Сгенерированы по сезонам и уменьшены
 * для веса; используются как второй слой поверх SVG-паттернов в
 * MazeSurfacePatterns.
 *
 * Стены с цифрами - альтернативные варианты одной сезонной текстуры:
 * в паттерне они чередуются и слегка нахлёстываются друг на друга, чтобы
 * не было заметно повторов и швов.
 */
export const SURFACE_TEXTURES = {
  field: {
    winter: require('../../assets/images/textures/field_winter.webp') as number,
    spring: require('../../assets/images/textures/field_spring.webp') as number,
    summer: require('../../assets/images/textures/field_summer.webp') as number,
    autumn: require('../../assets/images/textures/field_autumn.webp') as number,
  },
  wall: {
    bush: [
      require('../../assets/images/textures/wall_bush-1.webp') as number,
      require('../../assets/images/textures/wall_bush-2.webp') as number,
    ],
    leaves: [
      require('../../assets/images/textures/wall_leaves-1.webp') as number,
      require('../../assets/images/textures/wall_leaves-2.webp') as number,
      require('../../assets/images/textures/wall_leaves-3.webp') as number,
    ],
    snow: [
      require('../../assets/images/textures/wall_snow-1.webp') as number,
      require('../../assets/images/textures/wall_snow-2.webp') as number,
      require('../../assets/images/textures/wall_snow-3.webp') as number,
    ],
  },
} as const;

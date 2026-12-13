/**
 * Логотип БУКВОША - рисуй-ка!
 * 
 * Буквы «БУКВОША» — каждая своего цвета (как на сайте bukwosha.ru),
 * далее « - рисуй-ка!» тёмным шоколадным текстом.
 */

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export default function Logo({ size = 'md', className = '' }: LogoProps) {
  const sizeClasses = {
    sm: 'text-2xl',
    md: 'text-4xl',
    lg: 'text-6xl',
  };

  const subtitleSizes = {
    sm: 'text-sm',
    md: 'text-lg',
    lg: 'text-2xl',
  };

  // Цвета букв БУКВОША — из дизайн-системы AlphabetKids
  const letterColors = [
    '#4D96FF', // Б — синий
    '#3BC9DB', // У — циан
    '#6BCB77', // К — зелёный
    '#3BC9DB', // В — циан
    '#FFA726', // О — оранжевый
    '#F472B6', // Ш — розовый
    '#4D96FF', // А — синий
  ];

  const letters = 'БУКВОША'.split('');

  return (
    <div className={`flex items-baseline gap-1 ${className}`}>
      {/* Буквы БУКВОША — каждая своего цвета */}
      <div className={`${sizeClasses[size]} font-bold font-display flex`} aria-label="Буквоша - рисуй-ка">
        {letters.map((letter, i) => (
          <span
            key={i}
            style={{
              color: letterColors[i],
              textShadow: '1px 1px 2px rgba(0,0,0,0.1)',
            }}
          >
            {letter}
          </span>
        ))}
      </div>

      {/* «- рисуй-ка!» */}
      <span className={`${subtitleSizes[size]} font-bold text-[#3D2B1F] font-display`}>
        {' '}- рисуй-ка!
      </span>
    </div>
  );
}

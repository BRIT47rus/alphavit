import type { Config } from 'tailwindcss';

/**
 * Tailwind-тема Рисуй-ка — в стилистике сайта bukwosha.ru.
 * Все цвета — из дизайн-системы AlphabetKids (theme.ts).
 */
const config: Config = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // ─── Фон сайта (графдиент Буквоши) ─────────────
        bg: {
          top: '#A8D8FF',     // голубой верх
          mid: '#E8F4FF',     // белый центр
          bottom: '#FFF3C4',  // жёлтый низ
        },

        // ─── Поверхности ───────────────────────────────
        surface: '#FFFFFF',
        surfaceLight: '#FFF3C4',  // светлые бейджи
        surfaceMuted: '#EFE7D6',  // нейтральные подложки

        // ─── Текст (тёплый шоколад, как на сайте) ──────
        text: {
          primary: '#3D2B1F',     // основной текст
          secondary: '#7A5C4A',   // вторичный текст
          muted: '#7D6B52',       // приглушённый
          onLetter: '#3D2B1F',    // текст на градиентных кнопках
          slogan: '#8B4513',      // тёплый коричневый (слоган)
        },

        // ─── Акценты ──────────────────────────────────
        accent: {
          blue: '#4D96FF',
          blueDark: '#1F6FD6',     // тёмная пара для текста на белом
          cyan: '#3BC9DB',
          green: '#6BCB77',
          red: '#FF6B6B',
          yellow: '#FFD93D',
          orange: '#FFA726',
          purple: '#A66DD4',
          pink: '#F472B6',
          gold: '#FFB800',
        },

        // ─── Границы и состояния ──────────────────────
        border: {
          warm: '#D9CDB4',        // песочная граница
        },
        success: '#4CAF50',
        successBg: '#EAF6EC',
        danger: '#E74C3C',
      },

      // ─── Шрифты (Comfortaa для заголовков, Nunito для текста) ──
      fontFamily: {
        display: ['Comfortaa', 'system-ui', 'sans-serif'],
        body: ['Nunito', 'system-ui', 'sans-serif'],
      },

      // ─── Скругления (детский стиль) ─────────────────
      borderRadius: {
        'sm': '12px',
        'md': '16px',
        'lg': '20px',
        'xl': '24px',
        '2xl': '28px',
        '3xl': '32px',
        'pill': '999px',
      },

      // ─── Тени (мягкие, тёплые) ──────────────────────
      boxShadow: {
        'sm': '0 2px 4px rgba(61, 43, 31, 0.10)',
        'md': '0 3px 6px rgba(61, 43, 31, 0.15)',
        'lg': '0 4px 8px rgba(61, 43, 31, 0.20)',
        'xl': '0 6px 16px rgba(61, 43, 31, 0.20)',
        // Цветные тени — в цвет карточки
        'blue': '0 4px 12px rgba(77, 150, 255, 0.35)',
        'green': '0 4px 12px rgba(107, 203, 119, 0.35)',
        'orange': '0 4px 12px rgba(255, 167, 38, 0.35)',
        'pink': '0 4px 12px rgba(244, 114, 182, 0.35)',
        'gold': '0 4px 12px rgba(255, 184, 0, 0.35)',
        'purple': '0 4px 12px rgba(166, 109, 212, 0.35)',
      },

      // ─── Анимации ───────────────────────────────────
      animation: {
        'bounce-slow': 'bounce 2s infinite',
        'pulse-soft': 'pulse 3s ease-in-out infinite',
        'wiggle': 'wiggle 1s ease-in-out infinite',
        'flow': 'flow 3s linear infinite',
        'float': 'float 3s ease-in-out infinite',
      },
      keyframes: {
        wiggle: {
          '0%, 100%': { transform: 'rotate(-3deg)' },
          '50%': { transform: 'rotate(3deg)' },
        },
        flow: {
          '0%': { backgroundPosition: '0% 50%' },
          '100%': { backgroundPosition: '200% 50%' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
      },
    },
  },
  plugins: [],
};

export default config;

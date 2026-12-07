import type { Habit } from '../types';
import { resolveColor } from '../utils/colors';
import { habitSymbol, symbolTextClass } from '../utils/habitSymbol';

interface HabitGlyphProps {
  habit: Habit;
  className?: string;
  large?: boolean;
}

/** Colored habit badge with a custom glyph or the app mark as the default. */
export function HabitGlyph({ habit, className = '', large = false }: HabitGlyphProps) {
  const palette = resolveColor(habit.color);
  const brandIcon = `${import.meta.env.BASE_URL}brand-icon.png`;
  const useBrandIcon = habit.icon === 'brand' && !habit.symbol?.trim();
  const glyph = habitSymbol(habit);

  return (
    <div
      className={`flex items-center justify-center font-bold ring-1 ring-black/5 dark:ring-white/10 ${className}`}
      style={{ backgroundColor: palette.bg, color: palette.text }}
    >
      {useBrandIcon ? (
        <img
          src={brandIcon}
          alt=""
          draggable={false}
          className="h-[72%] w-[72%] rounded-[28%] object-cover shadow-sm ring-1 ring-black/10 dark:ring-white/20"
        />
      ) : (
        <span className={symbolTextClass(glyph, large)}>{glyph}</span>
      )}
    </div>
  );
}

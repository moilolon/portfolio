import type { Technology } from '@/types/technologies';
import { tint } from '@/lib/colors';

const variantClasses = {
  regular: 'px-3 py-1 rounded-full text-sm transition-colors',
  compact: 'px-2 py-1 rounded-full text-xs transition-colors',
  // Shares the width of its row with the chips beside it
  stretched: 'flex items-center justify-center px-3 py-1 rounded-full text-xs leading-tight text-center transition-colors sm:flex-1 sm:basis-0 sm:min-w-fit sm:whitespace-nowrap',
};

interface TechnologyChipProps {
  technology: Pick<Technology, 'name' | 'color'>;
  variant: keyof typeof variantClasses;
}

// The name of a technology in its color, over a translucent version of it
export default function TechnologyChip({ technology: { name, color }, variant }: TechnologyChipProps) {
  return (
    <span
      title={variant === 'stretched' ? name : undefined}
      className={variantClasses[variant]}
      style={{
        backgroundColor: tint(color),
        color,
      }}
    >
      {name}
    </span>
  );
}

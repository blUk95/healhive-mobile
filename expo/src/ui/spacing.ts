import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Edge } from 'react-native-safe-area-context';

/**
 * Spacing scale for consistent UI spacing
 * Values in points (pt)
 */
export const SPACING = {
  XS: 4,
  SM: 8,
  MD: 16,
  LG: 24,
  XL: 32,
  XXL: 48,
  XXXL: 64,
} as const;

/**
 * Get spacing value adjusted for safe area insets
 * @param insets - Safe area insets from useSafeAreaInsets()
 * @param baseSpacing - Base spacing value from SPACING scale
 * @param edges - Edges to apply safe area padding (default: ['top', 'bottom'])
 * @returns Adjusted spacing value
 */
export const getSafeSpacing = (
  insets: ReturnType<typeof useSafeAreaInsets>,
  baseSpacing: number,
  edges: Edge[] = ['top', 'bottom']
): number => {
  let adjustment = 0;
  if (edges.includes('top')) adjustment += insets.top;
  if (edges.includes('bottom')) adjustment += insets.bottom;
  if (edges.includes('left')) adjustment += insets.left;
  if (edges.includes('right')) adjustment += insets.right;
  
  return baseSpacing + adjustment;
};

/**
 * Hook to get safe spacing values
 * @returns Object with spacing values adjusted for safe areas
 */
export const useSafeSpacing = () => {
  const insets = useSafeAreaInsets();
  
  return {
    spacing: SPACING,
    getSafeSpacing: (baseSpacing: number, edges?: Edge[]) =>
      getSafeSpacing(insets, baseSpacing, edges),
    insets,
  };
};


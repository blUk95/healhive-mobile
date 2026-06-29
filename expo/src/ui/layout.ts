import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Edge } from 'react-native-safe-area-context';
import { Dimensions, PixelRatio } from 'react-native';

/**
 * Minimum tap target size (iOS HIG: 44pt)
 */
export const MIN_TAP_TARGET = 44;

/**
 * Base design dimensions (iPhone 13/14)
 */
const BASE_WIDTH = 390;
const BASE_HEIGHT = 844;

/**
 * Get safe area padding for specified edges
 * @param insets - Safe area insets from useSafeAreaInsets()
 * @param edges - Edges to apply padding (default: ['top', 'bottom'])
 * @returns Object with padding values
 */
export const getSafeAreaPadding = (
  insets: ReturnType<typeof useSafeAreaInsets>,
  edges: Edge[] = ['top', 'bottom']
): {
  paddingTop: number;
  paddingBottom: number;
  paddingLeft: number;
  paddingRight: number;
} => {
  return {
    paddingTop: edges.includes('top') ? insets.top : 0,
    paddingBottom: edges.includes('bottom') ? insets.bottom : 0,
    paddingLeft: edges.includes('left') ? insets.left : 0,
    paddingRight: edges.includes('right') ? insets.right : 0,
  };
};

/**
 * Hook to get safe layout values
 * @returns Object with safe area padding and layout helpers
 */
export const useSafeLayout = () => {
  const insets = useSafeAreaInsets();
  
  return {
    insets,
    getSafeAreaPadding: (edges?: Edge[]) => getSafeAreaPadding(insets, edges),
    paddingTop: insets.top,
    paddingBottom: insets.bottom,
    paddingLeft: insets.left,
    paddingRight: insets.right,
  };
};

/**
 * Get hit slop for touch targets
 * Ensures minimum 44pt tap target
 * @param size - Size of the element
 * @returns Hit slop object
 */
export const getHitSlop = (size: number = MIN_TAP_TARGET): {
  top: number;
  bottom: number;
  left: number;
  right: number;
} => {
  const minSize = Math.max(size, MIN_TAP_TARGET);
  const padding = Math.max(0, (minSize - size) / 2);
  
  return {
    top: Math.max(padding, 10),
    bottom: Math.max(padding, 10),
    left: Math.max(padding, 10),
    right: Math.max(padding, 10),
  };
};

/**
 * Scale width based on screen width
 * @param size - Size to scale
 * @returns Scaled size
 */
export const scaleWidth = (size: number): number => {
  const { width } = Dimensions.get('window');
  const scaled = (width / BASE_WIDTH) * size;
  return PixelRatio.roundToNearestPixel(scaled);
};

/**
 * Scale height based on screen height
 * @param size - Size to scale
 * @returns Scaled size
 */
export const scaleHeight = (size: number): number => {
  const { height } = Dimensions.get('window');
  const scaled = (height / BASE_HEIGHT) * size;
  return PixelRatio.roundToNearestPixel(scaled);
};

/**
 * Get aspect ratio style helper
 * @param ratio - Aspect ratio (width/height)
 * @returns Style object with width and aspectRatio
 */
export const aspectRatio = (ratio: number) => ({
  width: '100%',
  aspectRatio: ratio,
});

/**
 * Common aspect ratios
 */
export const ASPECT_RATIOS = {
  square: 1,
  landscape: 16 / 9,
  portrait: 9 / 16,
  card: 4 / 3,
} as const;


import { Dimensions, Platform, PixelRatio, useWindowDimensions } from 'react-native';

// Base design size (iPhone 13/14)
const BASE_WIDTH = 390; // points
const BASE_HEIGHT = 844; // points

export const getScreenSize = () => Dimensions.get('window');

export const vw = (percentage: number) => {
  const { width } = getScreenSize();
  return (width * percentage) / 100;
};

export const vh = (percentage: number) => {
  const { height } = getScreenSize();
  return (height * percentage) / 100;
};

export const scale = (size: number) => {
  const { width } = getScreenSize();
  return (width / BASE_WIDTH) * size;
};

export const verticalScale = (size: number) => {
  const { height } = getScreenSize();
  return (height / BASE_HEIGHT) * size;
};

export const moderateScale = (size: number, factor = 0.5) => {
  const scaled = scale(size);
  return size + (scaled - size) * factor;
};

// Round to nearest pixel for crisp rendering on low-density screens
export const toDp = (size: number) => PixelRatio.roundToNearestPixel(size);

export const useResponsive = () => {
  const { width, height, scale: pixelScale, fontScale } = useWindowDimensions();
  return {
    width,
    height,
    vw: (p: number) => (width * p) / 100,
    vh: (p: number) => (height * p) / 100,
    scale: (s: number) => (width / BASE_WIDTH) * s,
    verticalScale: (s: number) => (height / BASE_HEIGHT) * s,
    moderateScale: (s: number, f = 0.5) => {
      const scaled = (width / BASE_WIDTH) * s;
      return s + (scaled - s) * f;
    },
    toDp: (s: number) => PixelRatio.roundToNearestPixel(s),
    pixelScale,
    fontScale,
    isSmallPhone: width < 360,
    isLargePhone: width >= 414,
  } as const;
};



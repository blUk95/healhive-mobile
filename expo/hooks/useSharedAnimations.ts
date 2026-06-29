import { useRef, useEffect } from 'react';
import { Animated, Easing } from 'react-native';

export interface SharedAnimationValues {
  fadeAnim: Animated.Value;
  slideAnim: Animated.Value;
  iconGlow: Animated.Value;
  heartBeat: Animated.Value;
}

export interface SharedAnimationInterpolations {
  // reserved for future interpolations
}

export const useSharedAnimations = (autoStart = true) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const iconGlow = useRef(new Animated.Value(1)).current;
  const heartBeat = useRef(new Animated.Value(1)).current;

  const startEntranceAnimation = () => {
    return Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);
  };

  const startIconGlow = () => {
    return Animated.loop(
      Animated.sequence([
        Animated.timing(iconGlow, {
          toValue: 1.1,
          duration: 2000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(iconGlow, {
          toValue: 1,
          duration: 2000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
  };

  const startHeartBeat = () => {
    return Animated.loop(
      Animated.sequence([
        Animated.timing(heartBeat, {
          toValue: 1.1,
          duration: 2000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(heartBeat, {
          toValue: 1,
          duration: 2000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
  };

  useEffect(() => {
    if (autoStart) {
      const entranceAnimation = startEntranceAnimation();
      const glowAnimation = startIconGlow();

      entranceAnimation.start();
      glowAnimation.start();

      return () => {
        glowAnimation.stop();
      };
    }
  }, [autoStart]);

  return {
    values: {
      fadeAnim,
      slideAnim,
      iconGlow,
      heartBeat,
    },
    interpolations: {},
    animations: {
      startEntranceAnimation,
      startIconGlow,
      startHeartBeat,
    },
  };
}; 
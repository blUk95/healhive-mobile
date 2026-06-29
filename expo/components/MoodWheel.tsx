import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDecay,
  runOnJS,
  Easing as ReanimatedEasing
} from 'react-native-reanimated';
import Svg, { Path, Defs, RadialGradient, Stop } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { useResponsive } from '@/utils/responsive';
import { COLORS } from '@/constants/colors';
// Provide a minimal fallback typing for tinycolor2 if types are missing
// eslint-disable-next-line @typescript-eslint/no-var-requires
const tinycolor: { mix: (a: string, b: string, p: number) => { toHexString(): string } } = require('tinycolor2');

// Dimensions are computed responsively within the component

const DEFAULT_MOOD_SEGMENTS = [
  {
    name: "Frustrated",
    color: "Red-Orange",
    hex: "#E85C4D",
    message: "Frustration is temporary. You're making progress.",
  },
  {
    name: "Sad",
    color: "Lavender",
    hex: "#BFA8FF",
    message: "It's okay to have tough days. You're not alone.",
  },
  {
    name: "Anxious",
    color: "Misty Grey",
    hex: "#B0BEC5",
    message: "Breathe deeply. This moment will pass.",
  },
  {
    name: "Tired",
    color: "Blue-Grey",
    hex: "#9CB2C5",
    message: "Rest is not a sign of weakness. Take care of yourself.",
  },
  {
    name: "Calm",
    color: "Soft Blue",
    hex: "#7EC8E3",
    message: "Peace comes from within. You're doing great.",
  },
  {
    name: "Grateful",
    color: "Teal",
    hex: "#90E0D5",
    message: "Gratitude opens the door to healing.",
  },
  {
    name: "Confident",
    color: "Green",
    hex: "#A9E190",
    message: "You have the strength within you.",
  },
];


const FIXED_SEGMENT_DEG = 270 / DEFAULT_MOOD_SEGMENTS.length;

const ARC_START_DEG = 0;

interface MoodSegment {
  id?: number;
  name: string;
  color: string;
  hex: string;
  message: string;
}

interface MoodWheelProps {
  moods?: MoodSegment[];
  onMoodChange?: (mood: MoodSegment) => void;
  onMoodConfirm?: (mood: MoodSegment) => void;
  initialMood?: MoodSegment;
}

const degToRad = (deg: number): number => deg * (Math.PI / 180);

export const MoodWheel: React.FC<MoodWheelProps> = ({
  moods = DEFAULT_MOOD_SEGMENTS,
  onMoodChange,
  onMoodConfirm,
  initialMood,
}) => {
  const { width, height, verticalScale } = useResponsive();
  const ARC_RADIUS = width * 1.2;
  const SVG_WIDTH = ARC_RADIUS * 2 + 40;
  const SVG_HEIGHT = ARC_RADIUS * 2 + 40;
  const CENTER_X = SVG_WIDTH / 2;
  const CENTER_Y = SVG_HEIGHT / 2;

  // Extend the arc endpoints beyond the visible range to eliminate gaps
  const ARC_EXTENSION_DEG = 25; // Extend 25 degrees on each side
  const VISUAL_ARC_START_DEG = ARC_START_DEG - ARC_EXTENSION_DEG;
  const VISUAL_ARC_SWEEP_DEG = FIXED_SEGMENT_DEG * moods.length + (ARC_EXTENSION_DEG * 2);
  const VISUAL_ARC_END_DEG = VISUAL_ARC_START_DEG + VISUAL_ARC_SWEEP_DEG;
  
  // Keep interaction bounds within the original arc range
  const ARC_SWEEP_DEG = FIXED_SEGMENT_DEG * moods.length;
  const ARC_END_DEG = ARC_START_DEG + ARC_SWEEP_DEG;
  const DEG_PER_SEGMENT = FIXED_SEGMENT_DEG;

  // Define bounds for rotation in degrees (same as before - limited to visible mood range)
  const MIN_ROTATION = ARC_START_DEG + (FIXED_SEGMENT_DEG / 2);
  const MAX_ROTATION = ARC_END_DEG - (FIXED_SEGMENT_DEG / 2);


  // Calculate initial rotation based on initialMood
  const getInitialRotation = () => {
    if (!initialMood) return MIN_ROTATION;
    
    const initialMoodIndex = moods.findIndex(m => m.name === initialMood.name || m.hex === initialMood.hex);
    if (initialMoodIndex === -1) return MIN_ROTATION;
    
    // Map mood index to segment index (reverse mapping)
    const segmentIndex = (moods.length - 1) - initialMoodIndex;
    // Calculate rotation for center of that segment
    const initialRotation = ARC_START_DEG + (segmentIndex + 0.5) * DEG_PER_SEGMENT;
    return Math.max(MIN_ROTATION, Math.min(MAX_ROTATION, initialRotation));
  };

  // Reanimated shared values
  const rotation = useSharedValue(getInitialRotation());
  const centerEmojiScale = useSharedValue(1);
  const messageOpacity = useSharedValue(0);
  const arcOpacity = useSharedValue(0);
  const centerDisplayOpacity = useSharedValue(1);
  const centerDisplayScale = useSharedValue(1);
  const textOpacity = useSharedValue(1);
  const selectedPulse = useSharedValue(1);
  const startRotation = useSharedValue(0);

  // Initialize selectedIndex and selectedMood based on initialMood
  const getInitialMoodIndex = () => {
    if (!initialMood) return 0;
    const index = moods.findIndex(m => m.name === initialMood.name || m.hex === initialMood.hex);
    return index >= 0 ? index : 0;
  };

  const [selectedIndex, setSelectedIndex] = useState(() => {
    const moodIndex = getInitialMoodIndex();
    // Map to segment index (reverse)
    return (moods.length - 1) - moodIndex;
  });
  const [selectedMood, setSelectedMood] = useState(initialMood || moods[0]);
  const [isMessageVisible, setIsMessageVisible] = useState(false);

  const lastPreviewArcSegmentRef = useRef<number | null>(null);

  // Gesture handler

  const triggerHaptic = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

  const updateDisplayOnly = useCallback((arcSegmentIndex: number) => {
    if (lastPreviewArcSegmentRef.current === arcSegmentIndex) return;
    lastPreviewArcSegmentRef.current = arcSegmentIndex;
    let updatedIndex = (moods.length - 1) - arcSegmentIndex;
    if (updatedIndex > moods.length) {
      updatedIndex = arcSegmentIndex;
    }
    setSelectedIndex(updatedIndex);
    setSelectedMood(moods[updatedIndex]);
  }, [moods]);

  const updateMood = (index: number) => {
    let updatedIndex = (moods.length - 1) - index;
    if (updatedIndex > moods.length) {
      updatedIndex = index;
    }
    setSelectedIndex(updatedIndex);
    setSelectedMood(moods[updatedIndex]);
    onMoodChange?.(moods[updatedIndex]);
    onMoodConfirm?.(moods[updatedIndex]);

    // Start pulse animation for new selection
    selectedPulse.value = withTiming(1.1, { duration: 200 }, () => {
      selectedPulse.value = withTiming(1, { duration: 200 });
    });
  };

  const panGesture = Gesture.Pan()
    .onBegin(() => {
      startRotation.value = rotation.value;
    })
    .onUpdate((e) => {
      const newRotation = startRotation.value + e.translationX / 2;

      // Clamp rotation between MIN and MAX
      const clamped = Math.max(MIN_ROTATION, Math.min(MAX_ROTATION, newRotation));
      rotation.value = clamped;

      const previewSeg = Math.floor((clamped - ARC_START_DEG) / DEG_PER_SEGMENT);
      const previewIndex = Math.min(moods.length - 1, Math.max(0, previewSeg));
      runOnJS(updateDisplayOnly)(previewIndex);
    })
    .onEnd((e) => {
      const destination = rotation.value + (e.velocityX / 10);

      const relativeDeg = destination - ARC_START_DEG;
      const segmentIndex = Math.round(relativeDeg / DEG_PER_SEGMENT);

      // Snap to center of the nearest segment
      let snapped = ARC_START_DEG + (segmentIndex + 0.5) * DEG_PER_SEGMENT;

      // Clamp
      snapped = Math.max(MIN_ROTATION, Math.min(MAX_ROTATION, snapped));

      rotation.value = withTiming(
        snapped,
        { duration: 500, easing: ReanimatedEasing.out(ReanimatedEasing.ease) },
        () => {
          const finalIndex = Math.min(
            moods.length - 1,
            Math.floor((snapped - ARC_START_DEG) / DEG_PER_SEGMENT)
          );
          runOnJS(updateMood)(finalIndex);
          runOnJS(triggerHaptic)();

          // Animations
          centerDisplayOpacity.value = withTiming(0.7, { duration: 150 }, () => {
            centerDisplayOpacity.value = withTiming(1, { duration: 200 });
          });
          centerDisplayScale.value = withTiming(0.95, { duration: 150 }, () => {
            centerDisplayScale.value = withTiming(1, { duration: 200 });
          });
          textOpacity.value = withTiming(0.8, { duration: 150 }, () => {
            textOpacity.value = withTiming(1, { duration: 200 });
          });
        }
      );
    })



  // Animated styles
  const messageContainerStyle = useAnimatedStyle(() => ({ opacity: messageOpacity.value }));
  const centerEmojiStyle = useAnimatedStyle(() => ({ transform: [{ scale: centerEmojiScale.value }] }));
  const centerDisplayStyle = useAnimatedStyle(() => ({ opacity: centerDisplayOpacity.value, transform: [{ scale: centerDisplayScale.value }] }));
  const textStyle = useAnimatedStyle(() => ({ opacity: textOpacity.value }));
  const arcContainerStyle = useAnimatedStyle(() => ({ opacity: arcOpacity.value }));
  const rotationStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
    width: SVG_WIDTH,
    height: SVG_HEIGHT,
  }));
  const selectedPulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: selectedPulse.value }],
  }));

  const gradientSegments = useMemo(() => {
    const steps = 80;
    const allSegments = [];

    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1);
      const totalAngle = VISUAL_ARC_SWEEP_DEG;
      const stepAngle = totalAngle / steps;

      const segStart = VISUAL_ARC_START_DEG + i * stepAngle;
      const segEnd = segStart + stepAngle;

      // Map visual arc position to mood color
      // For extended portions, use first/last mood colors
      const arcPos = t * VISUAL_ARC_SWEEP_DEG;
      let moodIndex: number;
      let nextMoodIndex: number;
      let localT: number;
      
      if (arcPos < ARC_EXTENSION_DEG) {
        // Extended start portion - use first mood color
        moodIndex = 0;
        nextMoodIndex = 0;
        localT = 0;
      } else if (arcPos > VISUAL_ARC_SWEEP_DEG - ARC_EXTENSION_DEG) {
        // Extended end portion - use last mood color
        moodIndex = moods.length - 1;
        nextMoodIndex = moods.length - 1;
        localT = 0;
      } else {
        // Visible mood range - map to mood colors
        const visibleT = (arcPos - ARC_EXTENSION_DEG) / ARC_SWEEP_DEG;
        const moodPos = visibleT * (moods.length - 1);
        moodIndex = Math.floor(Math.max(0, Math.min(moods.length - 1, moodPos)));
        nextMoodIndex = Math.min(moodIndex + 1, moods.length - 1);
        localT = Math.max(0, Math.min(1, moodPos - moodIndex));
      }

      const color = interpolateColor(
        moods[moodIndex].hex,
        moods[nextMoodIndex].hex,
        localT
      );

      function interpolateColor(start: string, end: string, t: number) {
        return tinycolor.mix(start, end, t * 100).toHexString();
      }

      const startRad = degToRad(segStart);
      const endRad = degToRad(segEnd);
      const INNER_RADIUS = ARC_RADIUS * 0.6;

      const x1 = CENTER_X + ARC_RADIUS * Math.cos(startRad);
      const y1 = CENTER_Y + ARC_RADIUS * Math.sin(startRad);
      const x2 = CENTER_X + ARC_RADIUS * Math.cos(endRad);
      const y2 = CENTER_Y + ARC_RADIUS * Math.sin(endRad);
      const x3 = CENTER_X + INNER_RADIUS * Math.cos(endRad);
      const y3 = CENTER_Y + INNER_RADIUS * Math.sin(endRad);
      const x4 = CENTER_X + INNER_RADIUS * Math.cos(startRad);
      const y4 = CENTER_Y + INNER_RADIUS * Math.sin(startRad);
      const largeArcFlag = stepAngle > 180 ? 1 : 0;

      const path = [
        `M ${x1} ${y1}`,
        `A ${ARC_RADIUS} ${ARC_RADIUS} 0 ${largeArcFlag} 1 ${x2} ${y2}`,
        `L ${x3} ${y3}`,
        `A ${INNER_RADIUS} ${INNER_RADIUS} 0 ${largeArcFlag} 0 ${x4} ${y4}`,
        `Z`,
      ].join(' ');

      allSegments.push({ path, color });
    }

    return allSegments;
  }, [moods, VISUAL_ARC_START_DEG, VISUAL_ARC_SWEEP_DEG, ARC_SWEEP_DEG, ARC_EXTENSION_DEG, ARC_RADIUS, CENTER_X, CENTER_Y]);

  useEffect(() => {
    arcOpacity.value = withTiming(1, { duration: 800 });
    messageOpacity.value = withTiming(1, { duration: 300 });
    setIsMessageVisible(true);
    
    // Sync initial mood state
    if (initialMood) {
      const moodIndex = moods.findIndex(m => m.name === initialMood.name || m.hex === initialMood.hex);
      if (moodIndex >= 0) {
        onMoodChange?.(moods[moodIndex]);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.centerDisplay}>
        <Animated.View style={[styles.messageContainer, messageContainerStyle, centerDisplayStyle]}>
          <Animated.Text style={[styles.selectedMoodName, textStyle]}>{selectedMood.name}</Animated.Text>
        </Animated.View>
      </View>
      <View style={[styles.arrowContainer, { top: verticalScale(220) }]}>
        <View style={styles.arrowCircle}>
          <Text style={styles.arrowText}>▼</Text>
        </View>
      </View>
      <GestureDetector gesture={panGesture}>
        <Animated.View style={[
          styles.arcContainer,
          { height: SVG_HEIGHT, transform: [{ translateY: verticalScale(700) }] },
          arcContainerStyle
        ]}>
          <Animated.View style={rotationStyle}>
            <Svg width={SVG_WIDTH} height={SVG_HEIGHT} style={styles.svg}>

              {gradientSegments.map((segment, index) => (
                <Path
                  key={`gradient-${index}`}
                  d={segment.path}
                  fill={segment.color}
                  opacity={ 0.8}
                />
              ))}
            </Svg>
          </Animated.View>
        </Animated.View>
      </GestureDetector>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  centerDisplay: {
    position: 'absolute',
    top: '10%',
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },

  messageContainer: {
    alignItems: 'center',
    borderRadius: 24,
    padding: 16,
    width: '100%',
    maxWidth: 320,
    minWidth: 250,
  },

  centerEmoji: {
    marginBottom: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerEmojiText: {
    fontSize: 60,
    textAlign: 'center',
    includeFontPadding: false,
    textAlignVertical: 'center',
    color: '#5D4E37',
  },
  selectedMoodName: {
    fontSize: 28,
    fontWeight: '700',
    color: '#5D4E37',
    marginBottom: 16,
    textAlign: 'center',
  },
  messageText: {
    fontSize: 18,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 26,
    fontWeight: '500',
  },
  arcContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'visible',
    alignItems: 'center',
    justifyContent: 'center',
  },
  svg: {
    overflow: 'visible',
  },
  arrowContainer: {
    position: 'absolute',
    top: 220,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
  },
  arrowCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#5D4E37',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  arrowText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: 'bold',
  }
}); 
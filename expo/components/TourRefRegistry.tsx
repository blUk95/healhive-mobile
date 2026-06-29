import React, { createContext, useContext, useRef, ReactNode, useCallback } from 'react';
import { View, TouchableOpacity } from 'react-native';

interface TourRefs {
  targetButtonRef?: React.RefObject<React.ElementRef<typeof TouchableOpacity> | null>;
  greetingRef?: React.RefObject<React.ElementRef<typeof View> | null>;
  summaryRef?: React.RefObject<React.ElementRef<typeof View> | null>;
  greetingAndSummaryRef?: React.RefObject<React.ElementRef<typeof View> | null>;
  moodTabRef?: React.RefObject<React.ElementRef<typeof TouchableOpacity> | null>;
  moodChartRef?: React.RefObject<React.ElementRef<typeof View> | null>;
  moodDistributionRef?: React.RefObject<React.ElementRef<typeof View> | null>;
  communityRef?: React.RefObject<React.ElementRef<typeof TouchableOpacity> | null>;
  milestonesWidgetRef?: React.RefObject<React.ElementRef<typeof View> | null>;
  breathingRef?: React.RefObject<React.ElementRef<typeof TouchableOpacity> | null>;
  calmKitRef?: React.RefObject<React.ElementRef<typeof View> | null>;
  insightsRef?: React.RefObject<React.ElementRef<typeof View> | null>;
  profileRef?: React.RefObject<React.ElementRef<typeof View> | null>;
  getStartedRef?: React.RefObject<React.ElementRef<typeof TouchableOpacity> | null>;
}

const TourRefContext = createContext<{
  refs: React.MutableRefObject<TourRefs>;
  setRefs: (refs: Partial<TourRefs>) => void;
} | null>(null);

export const TourRefProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const refsRef = useRef<TourRefs>({});

  const setRefs = useCallback((newRefs: Partial<TourRefs>) => {
    Object.assign(refsRef.current, newRefs);
  }, []);

  return (
    <TourRefContext.Provider value={{ refs: refsRef, setRefs }}>
      {children}
    </TourRefContext.Provider>
  );
};

export const useTourRefs = () => {
  const context = useContext(TourRefContext);
  if (!context) {
    return { refs: { current: {} }, setRefs: () => {} };
  }
  return context;
};


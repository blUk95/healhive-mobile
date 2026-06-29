import { useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { useStore } from '@/store';
import { handleForegroundNotificationMaintenance } from '@/utils/notifications';
import { logger } from '@/utils/logger';

export const useAppFocus = () => {
  const resetModalState = useStore((state) => state.resetModalState);
  const wasInBackground = useRef(false);

  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'background' || nextAppState === 'inactive') {
        // Track that app went to background
        wasInBackground.current = true;
      } else if (nextAppState === 'active' && wasInBackground.current) {
        // Only reset modal state if app was actually in background
        // This prevents resetting on tab navigation within the app
        logger.info('App came back from background, resetting modal state');
        resetModalState();
        // Notification maintenance on foreground
        try { handleForegroundNotificationMaintenance(); } catch {}
        wasInBackground.current = false;
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      subscription?.remove();
    };
  }, [resetModalState]);
}; 
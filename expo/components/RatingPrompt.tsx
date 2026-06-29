import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from 'react-native';
import { BlurView } from 'expo-blur';
import * as StoreReview from 'expo-store-review';
import { useStore } from '@/store';
import { Star, Heart } from 'lucide-react-native';
import { APP_COLORS, APP_FONTS } from '@/constants/appTheme';
import { logger } from '@/utils/logger';

interface RatingPromptProps {
  visible: boolean;
  onClose: () => void;
  onChoice?: (choice: 'rate' | 'later' | 'never') => void;
}

export const RatingPrompt: React.FC<RatingPromptProps> = ({ visible, onClose, onChoice }) => {
  const { setHasPromptedForReview, setLastRatingPromptDate } = useStore();

  const handleLoveIt = async () => {
    try {
      setHasPromptedForReview(true);
      setLastRatingPromptDate(new Date().toISOString());
      onChoice?.('rate');
      onClose();
      if (await StoreReview.isAvailableAsync()) {
        await StoreReview.requestReview();
      } else {
        logger.info('Store review not available - would open app store in production');
      }
    } catch (error) {
      logger.error('Error requesting review', error as any);
    }
  };

  const handleNotReally = () => {
    setHasPromptedForReview(true);
    setLastRatingPromptDate(new Date().toISOString());
    onChoice?.('never');
    onClose();
  };

  const handleMaybeLater = () => {
    onChoice?.('later');
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        {Platform.OS !== 'web' ? (
          <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />
        ) : (
          <View style={[StyleSheet.absoluteFill, styles.webBlur]} />
        )}
        <View style={styles.scrim} />
        <View style={styles.container}>
          <View style={styles.card}>
            <View style={styles.iconCircle}>
              <Heart size={30} color={APP_COLORS.tealDeep} fill={APP_COLORS.tealDeep} strokeWidth={1.5} />
            </View>
            <Text style={styles.title}>
              If HealHive has helped, even a little — a rating means a lot.
            </Text>
            <Text style={styles.subtitle}>
              It helps other people recovering find us. No pressure either way.
            </Text>
            <TouchableOpacity style={styles.primaryButton} onPress={handleLoveIt} activeOpacity={0.85}>
              <Star size={18} color="#FFFFFF" fill="#FFFFFF" strokeWidth={1.5} />
              <Text style={styles.primaryButtonText}>Yes, I&rsquo;d be glad to</Text>
            </TouchableOpacity>
            <View style={styles.secondaryRow}>
              <TouchableOpacity style={styles.secondaryButton} onPress={handleNotReally} activeOpacity={0.8}>
                <Text style={styles.secondaryButtonText}>Not really</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.secondaryButton} onPress={handleMaybeLater} activeOpacity={0.8}>
                <Text style={styles.secondaryButtonText}>Maybe later</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(16, 44, 62, 0.45)',
  },
  webBlur: {
    backgroundColor: 'rgba(16, 44, 62, 0.45)',
  },
  container: {
    width: '100%',
    maxWidth: 360,
    paddingHorizontal: 30,
  },
  card: {
    backgroundColor: APP_COLORS.paper,
    borderRadius: 26,
    paddingVertical: 30,
    paddingHorizontal: 26,
    alignItems: 'center',
    shadowColor: '#102C3E',
    shadowOffset: { width: 0, height: 24 },
    shadowOpacity: 0.4,
    shadowRadius: 44,
    elevation: 12,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: APP_COLORS.mintWash,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontFamily: APP_FONTS.serif,
    fontSize: 24,
    lineHeight: 30,
    color: APP_COLORS.ink,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: APP_FONTS.sans,
    fontSize: 14.5,
    lineHeight: 22,
    color: APP_COLORS.inkMuted,
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 26,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    width: '100%',
    height: 54,
    borderRadius: 16,
    backgroundColor: APP_COLORS.tealDeep,
  },
  primaryButtonText: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 16,
    color: '#FFFFFF',
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: 11,
    marginTop: 11,
    width: '100%',
  },
  secondaryButton: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#F1EADF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    fontFamily: APP_FONTS.sansBold,
    fontSize: 14,
    color: APP_COLORS.inkMuted,
  },
});

import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Modal, ScrollView } from 'react-native';
import { COLORS, getThemedColors } from '@/constants/colors';
import { APP_COLORS, APP_FONTS } from '@/constants/appTheme';
import { Info, X, Shield, Lock, Eye, ShieldCheck } from 'lucide-react-native';

export const PrivacyDisclaimer: React.FC = () => {
  const themedColors = getThemedColors();
  const [showModal, setShowModal] = useState(false);

  // Debug fallback - if component fails to render properly
  if (!themedColors) {
    return (
      <View style={{ padding: 16, backgroundColor: '#f0f0f0', borderRadius: 8, margin: 8 }}>
        <Text style={{ color: 'red', textAlign: 'center' }}>
          Privacy Disclaimer. Your recovery data stays on your device
        </Text>
      </View>
    );
  }

  const CompactDisclaimer = () => (
    <TouchableOpacity
      style={styles.compactContainer}
      onPress={() => setShowModal(true)}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel="Everything you log lives on this phone. Learn more about privacy"
    >
      <ShieldCheck size={22} color={APP_COLORS.success} strokeWidth={2} />
      <Text style={styles.compactText}>
        Everything you log lives on this phone. Nothing is synced or shared.
      </Text>
    </TouchableOpacity>
  );

  const PrivacyModal = () => (
    <Modal
      visible={showModal}
      transparent={true}
      animationType="fade"
      onRequestClose={() => setShowModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: COLORS.cardBackground }]}>
          <View style={styles.modalHeader}>
            <View style={styles.modalTitleContainer}>
              <Shield size={24} color={COLORS.primary} />
              <Text style={styles.modalTitle}>Privacy & Data Protection</Text>
            </View>
            <TouchableOpacity onPress={() => setShowModal(false)} style={styles.closeButton}>
              <X size={24} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
            <View style={styles.modalSection}>
              <View style={styles.modalSectionHeader}>
                <Lock size={20} color={COLORS.primary} />
                <Text style={styles.modalSectionTitle}>Local Storage Only</Text>
              </View>
              <Text style={styles.modalSectionText}>
                Your recovery data, including surgery details, is stored on your device and is not transmitted to us. We never receive it and cannot recover it if your device is lost or reset.
              </Text>
            </View>

            <View style={styles.modalSection}>
              <View style={styles.modalSectionHeader}>
                <Eye size={20} color={COLORS.primary} />
                <Text style={styles.modalSectionTitle}>No Data Sharing</Text>
              </View>
              <Text style={styles.modalSectionText}>
                We do not sell your data. Your recovery data never leaves your device. The app downloads content to work and sends anonymous, non-identifying usage stats you can turn off in Settings.
              </Text>
            </View>

            <View style={styles.modalSection}>
              <View style={styles.modalSectionHeader}>
                <Info size={20} color={COLORS.primary} />
                <Text style={styles.modalSectionTitle}>Purpose of Data</Text>
              </View>
              <Text style={styles.modalSectionText}>
                Your surgery date is used solely to:
                {'\n'}• Calculate recovery milestones
                {'\n'}• Provide personalized tips based on your recovery stage
                {'\n'}• Show relevant content for your recovery
              </Text>
            </View>

            <View style={styles.modalSection}>
              <View style={styles.modalSectionHeader}>
                <Shield size={20} color={COLORS.warning} />
                <Text style={[styles.modalSectionTitle, { color: COLORS.warning }]}>Not Medical Advice</Text>
              </View>
              <Text style={styles.modalSectionText}>
                This app provides general recovery support and motivation. It is not a substitute for professional medical advice. Always consult with your healthcare provider for medical decisions.
              </Text>
            </View>

            <View style={styles.modalSection}>
              <View style={styles.modalSectionHeader}>
                <Lock size={20} color={COLORS.primary} />
                <Text style={styles.modalSectionTitle}>Data Control</Text>
              </View>
              <Text style={styles.modalSectionText}>
                You have complete control over your data. You can delete all data at any time through the app settings, and it will be permanently removed from your device.
              </Text>
            </View>
          </ScrollView>

          <TouchableOpacity
            style={[styles.modalButton, { backgroundColor: COLORS.primary }]}
            onPress={() => setShowModal(false)}
          >
            <Text style={[styles.modalButtonText, { color: COLORS.white }]}>
              Got it
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  return (
    <>
      <CompactDisclaimer />
      <PrivacyModal />
    </>
  );
};

const styles = StyleSheet.create({
  compactContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    backgroundColor: APP_COLORS.mintWash, // #DAF0EC
    borderRadius: 18,
    paddingVertical: 13,
    paddingHorizontal: 16,
    marginVertical: 14,
  },
  compactText: {
    flex: 1,
    fontFamily: APP_FONTS.sansMedium,
    fontSize: 13.5,
    lineHeight: 20,
    color: APP_COLORS.ink,
  },

  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 400,
    maxHeight: '80%',
    borderRadius: 16,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
  },
  closeButton: {
    padding: 4,
  },
  modalBody: {
    padding: 20,
  },
  modalSection: {
    marginBottom: 24,
  },
  modalSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  modalSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
  },
  modalSectionText: {
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.textSecondary,
  },
  modalButton: {
    margin: 20,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});

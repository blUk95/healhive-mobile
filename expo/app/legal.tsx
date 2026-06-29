import React, { useState } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import { APP_COLORS, APP_FONTS } from '@/constants/appTheme';
import { AppBackground } from '@/components/app/AppBackground';
import { ChevronLeft, ChevronRight, ShieldCheck, Lock, FileText, AlertTriangle, Star, type LucideIcon } from 'lucide-react-native';

type PolicyKey = 'privacy' | 'terms' | 'disclaimer' | 'acknowledgements' | 'cookies';

type LegalRow = {
  key: PolicyKey;
  label: string;
  subline?: string;
  Icon: LucideIcon;
  tint: 'teal' | 'apricot';
};

const ROWS: LegalRow[] = [
  { key: 'privacy', label: 'Privacy policy', Icon: Lock, tint: 'teal' },
  { key: 'terms', label: 'Terms of use', Icon: FileText, tint: 'teal' },
  { key: 'disclaimer', label: 'Medical disclaimer', subline: "HealHive isn't medical advice", Icon: AlertTriangle, tint: 'apricot' },
  { key: 'acknowledgements', label: 'Acknowledgements', Icon: Star, tint: 'teal' },
];

const appVersion = Constants.expoConfig?.version ?? '1.0';

export default function LegalScreen() {
  const router = useRouter();
  const [selectedPolicy, setSelectedPolicy] = useState<PolicyKey | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  const handlePolicyPress = (policy: PolicyKey) => {
    setSelectedPolicy(policy);
    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
    setSelectedPolicy(null);
  };

  const getPolicyContent = (policy: PolicyKey) => {
    switch (policy) {
      case 'disclaimer':
        return {
          title: 'Medical Disclaimer and Terms of Use',
          content: `Important notice
HealHive is a supportive wellness tool and does not replace professional medical care. It is designed for adults recovering from surgery or injury. If you are under 18, please use it with the involvement of a parent or guardian.

By downloading or using the HealHive mobile app ("App"), you agree to the terms below. If you do not accept these terms, do not use the App and uninstall it from your device.

1. No medical advice or clinical relationship
The App is designed to help you self-monitor rehabilitation progress, reflect on your wellbeing, and access general support content. It is not a substitute for in-person medical advice, diagnosis, treatment or rehabilitation plans.

Seek approval from your treating physician, physiotherapist or surgeon before performing any activities or exercises, or making recovery decisions, based on content in this App. No doctor-patient relationship is created by your use of the App. The App does not offer personalised recommendations based on your medical condition. Always consult a qualified healthcare provider before making any health-related decisions.

Breathing exercises safety
The App includes optional guided breathing exercises intended solely for relaxation and general wellbeing. They are not therapy or treatment. By using these features you agree to:

Practise only when seated or lying down in a safe, quiet environment. Do not use while driving, operating machinery, in the bath or shower, or during any activity requiring attention.

Stop immediately if you feel dizzy, lightheaded, short of breath, faint, nauseous, anxious, uncomfortable or overexerted. Resume only after you feel fully recovered, and consult a healthcare professional if symptoms persist.

Avoid breath-holds or techniques that feel strenuous unless specifically cleared by your clinician.

Be especially cautious if you are pregnant, have cardiovascular, respiratory, neurological or psychiatric conditions, or a history of fainting. Obtain medical clearance first.

Supervise use for anyone who may be more vulnerable to adverse effects.

2. Use at your own risk
By using the App, you acknowledge and accept that:

Wellness and rehabilitation activities carry inherent risks, including pain, injury, delayed healing or complications.

HealHive does not guarantee recovery timelines, specific outcomes, or success in returning to physical activity.

Milestones or progress markers shown in the App are informational only and are not indicators of medical clearance or recovery readiness.

If you feel pain, swelling, instability or unexpected symptoms, you should stop and contact your healthcare provider.

3. Limitation of liability
To the fullest extent permitted by law:

HealHive Ltd and its developers are not liable for any injury, medical complication, loss or damage resulting from your use or misuse of the App.

The App and its content are provided "as is" without warranties of any kind, express or implied, including fitness for purpose, accuracy or non-infringement.

No guarantee is made about App availability, functionality, accuracy or suitability to your specific recovery.

You assume full responsibility for using the App and for any decisions or actions you take based on the information it provides.

4. Your data
HealHive is local-first. The recovery information you enter, including surgery details, milestones and notes, is stored on your device and is not transmitted to us. We do not hold a copy and cannot recover it if your device is lost, reset or damaged, so you are responsible for managing access to your device.

To deliver guided audio, video and articles, the App downloads that content over the internet. The App also sends anonymous, non-identifying usage statistics that contain no health data and which you can switch off in Settings. Full detail is in the HealHive Privacy Policy, which forms part of these terms.

5. Intellectual property
The HealHive name, logo, app interface and all original content are owned by or licensed to HealHive Ltd and protected by intellectual property laws. You may not copy, modify, reverse-engineer, resell or redistribute the App or its contents, and you may not use the App for commercial purposes without written permission. You are granted a limited, non-exclusive, non-transferable licence to use the App for personal wellness tracking only.

6. Your responsibilities
By using the App you confirm that you have obtained medical clearance from a healthcare provider to engage in rehabilitation activities, that you understand the App provides general support tools rather than individualised medical guidance, and that you accept full personal responsibility for any risks or outcomes from your use. If you are under 18, a parent or guardian should be involved in your use of the App.

7. Changes to the App or these terms
HealHive may update the App or these terms from time to time. Updated terms will be reflected in the App or in associated documentation. Continued use after changes are published means you accept the revised terms.

8. Governing law
These terms are governed by the laws of England and Wales. Any disputes will be handled exclusively in the courts of London, United Kingdom.

9. Contact
For questions or feedback, contact contact@healhiveapp.com.

By using the App, you confirm you understand and agree to these terms.`,
        };
      case 'terms':
        return {
          title: 'Terms and Conditions',
          content: `Welcome to the HealHive mobile app (the "App"), a local-first tool designed to support people recovering from surgery or injury. The App lets you log recovery details, track progress, monitor mood and pain, and reflect on milestones.

By installing or using the App, you agree to these Terms and Conditions ("Terms"). If you do not agree, do not use the App. The App is designed for adults; if you are under 18, please use it with the involvement of a parent or guardian.

1. About HealHive
HealHive Ltd ("HealHive", "we", "us" or "our") is a UK-based health technology company. The recovery information you enter in the App is stored on your device and is not sent to us. The App does download content such as audio, video and articles over the internet, and sends anonymous usage analytics, as described in section 6 and in the Privacy Policy.

For questions or support, contact contact@healhiveapp.com.

2. Who the App is for
HealHive is designed for adults recovering from surgery or injury. If you are under 18, please use it with the involvement of a parent or guardian.

3. About the App
The App helps people recovering from injury or surgery to track daily pain and symptoms, log rehabilitation tasks, monitor emotional wellbeing, and visualise general recovery progress.

The recovery information you enter is stored on your device. The App does not require an account or login. It connects to the internet to download guided audio, video and article content, and to send the anonymous analytics described in section 6. It does not transmit the recovery information you enter to us or to third parties.

4. No medical advice
HealHive does not provide medical advice, diagnosis or treatment. Seek professional medical guidance before acting on anything in the App. The App is for general informational and wellness tracking purposes only. Consult your doctor, surgeon or physiotherapist before doing any physical activity or interpreting recovery milestones. If you experience unexpected pain, swelling or any urgent symptom, stop using the App and consult a medical professional immediately.

5. Personal responsibility and risk
By using the App you acknowledge that every recovery is different and varies in pace and outcome, that use of the App does not guarantee recovery success or replace formal medical care, that physical activity and rehabilitation carry inherent risks including re-injury, setbacks or complications, and that you accept full responsibility for how you interpret and use any information shown in the App.

6. Data, privacy and analytics
Local storage. The recovery information you enter is saved on your device only. We do not store, sync or recover it. If your device is lost, reset or damaged, that information may be permanently lost.

Content downloads. To provide guided audio, video and articles, the App downloads that content over the internet from our content delivery provider.

Anonymous analytics. The App sends anonymous, non-identifying usage statistics that contain no health data and nothing that identifies you. You can turn this off in Settings. Full detail is in the Privacy Policy.

Security. We recommend securing your phone with a passcode or biometric lock to protect the information stored on it.

The HealHive Privacy Policy forms part of these Terms.

7. Intellectual property
All content, designs, code, branding and materials in the App are the property of HealHive Ltd. You may not modify, distribute, resell, reverse-engineer or commercially exploit the App or its contents, and you may not use the HealHive name, logo or trademarks without written permission. You are granted a personal, non-commercial, non-transferable licence to use the App solely for your individual recovery support.

8. Limitation of liability
To the fullest extent permitted by law, HealHive Ltd, its developers and affiliates are not liable for any injury, loss or damage resulting from your use of the App, including medical complications, delayed recovery, re-injury, lost data or device issues. You use the App at your own risk and are responsible for consulting your healthcare provider when making medical decisions.

9. Updates and changes
We may issue updates to improve functionality or security. HealHive reserves the right to update these Terms. Continued use after updates means you accept the new Terms.

10. Community (Discord)
From time to time HealHive may link you to an optional community chat hosted on Discord. That community is a third-party service operated by Discord Inc., not by HealHive. We do not operate or control Discord and are not responsible for content posted by community members or for interactions between members.

Nothing shared in the HealHive Discord community is medical advice from HealHive or its team. Always speak to a qualified healthcare professional about your health and treatment. If you join, you must follow Discord's Terms of Service and Community Guidelines. Participation is voluntary and at your own discretion.

11. Governing law
These Terms are governed by the laws of England and Wales. Disputes will be handled in the courts of London, United Kingdom.

12. Contact
For questions, feedback or help, contact contact@healhiveapp.com.

By using the App, you confirm you have read and accepted these Terms and Conditions.`,
        };
      case 'privacy':
        return {
          title: 'Privacy Policy',
          content: `1. Introduction
This Privacy Policy explains how the HealHive mobile app (the "App"), developed by HealHive Ltd ("HealHive", "we", "us" or "our"), handles information when you use it.

HealHive is built to be local-first. The recovery information you enter stays on your device. The App does not create an account for you and does not keep a central record of your health data. To work, the App downloads content such as audio, video and articles over the internet, and it sends anonymous, non-identifying usage statistics that you can turn off. This policy explains all of that plainly.

By using the App, you confirm you have read and understood this Privacy Policy.

2. The short version
Everything you type in (surgery details, mood, pain, notes, milestones) stays on your device. We never receive it.

We have no accounts and no login. There is nothing for us to hold about you centrally.

The App downloads content (guided audio, breathing videos, articles) from our content delivery provider so the features work.

The App sends anonymous usage statistics that contain no health data and nothing that identifies you. You can switch this off in Settings.

3. Information that stays on your device
The following is stored only on your device and is never transmitted to us or to any third party:

Surgery or injury details, such as type and date

Daily pain, mood and progress logs

Personal notes, journal entries and milestone tracking

This information powers the charts, reminders and recovery summaries you see inside the App. Because it never leaves your device, we cannot see it, cannot recover it, and cannot share it. If you delete the App or reset your device, this information is erased and cannot be restored by us. We recommend you secure your device with a passcode or biometric lock.

4. Content the App downloads
To provide guided meditations, breathing exercises and articles, the App downloads this content over the internet from our content delivery provider (Cloudflare). This is a one-way download of content to your device. It does not send your recovery information anywhere. Standard technical information needed to deliver content over the internet, such as your device's IP address, is processed by the content delivery provider in the ordinary course of serving files, and is not used by us to identify you or linked to your in-app data.

5. Anonymous analytics
HealHive uses PostHog, a third-party analytics service, to understand how the App is used so we can improve it. Analytics are anonymous and contain no health data and nothing that identifies you.

What we collect

Which screens you open

Which features you use, such as breathing, articles or mood logging

Whether you complete onboarding

What we never collect through analytics

Your mood notes, journal entries or any free text you write

Your surgery date, surgery type or any health detail

Your name or anything that identifies you personally

Your precise location

Each installation is given a random identifier that is not linked to you and is not linked across devices. No account is created. Analytics are processed by PostHog Inc., 2261 Market Street, Suite 5381, San Francisco, CA 94114, on EU-based infrastructure.

You can turn analytics off at any time in Settings → Anonymous Analytics. If you turn it off, the App stops sending these events.

6. Who we share information with
We do not sell your information and we do not share your recovery data, because we never receive it. The only external services involved in running the App are:

Our content delivery provider (Cloudflare), which serves the audio, video and article content the App downloads.

Our analytics provider (PostHog), which receives the anonymous, non-identifying usage events described above, only while analytics are enabled.

If you choose to join the optional HealHive community on Discord, that is a separate third-party service operated by Discord Inc., governed by Discord's own terms and privacy policy. Joining is voluntary.

7. Storage and security
Your recovery information is stored locally on your device and is protected by your device's own security, including the passcode or biometric lock you set. Because we do not hold this information, we cannot restore it if it is deleted or lost. We recommend keeping your device secured and your operating system up to date.

8. Your rights
Because we do not collect or hold your recovery information, there is no account with us to access, export or delete. You remain in control of the information on your device and can delete all App data at any time through the App's settings, which removes it permanently from your device.

In relation to the anonymous analytics described above, you can stop collection at any time using the Settings toggle. If you have questions about your rights under applicable data protection law, contact us using the details below.

9. Children's privacy
HealHive is designed for adults recovering from surgery or injury. If you are under 18, please use it with the involvement of a parent or guardian, and always follow your healthcare provider's guidance. The App does not collect personal data, and the anonymous analytics described above contain no information that identifies any user, of any age.

10. Changes to this policy
If the App changes in a way that affects this policy, for example the introduction of accounts or cloud backup, we will update this policy and make the new version available in the App and on our website.

11. Contact
Questions about this Privacy Policy or your data can be sent to privacy@healhiveapp.com.`,
        };
      case 'acknowledgements':
        return {
          title: 'Acknowledgements',
          content: `HealHive is built with open-source software.

The app is made with React Native and the Expo framework, along with many community-maintained libraries for navigation, storage, charts, animation and more. Guided content is delivered through Cloudflare, and anonymous, non-identifying usage analytics are handled by PostHog.

We're grateful to the people who build and maintain these projects.

Each library is used under its own open-source licence. For questions about the software HealHive uses, contact contact@healhiveapp.com.`,
        };
      case 'cookies':
        return {
          title: 'Cookie Policy',
          content: `HealHive is a mobile app and does not use browser cookies.

The App uses PostHog for anonymous analytics. Each installation is given a random identifier that is not linked to you and is not linked across devices. This identifier is stored on your device, is not a cookie, and is not used for advertising or behavioural targeting. It is used only to understand, in aggregate and anonymously, how the App is used.

You can turn analytics off at any time in Settings → Anonymous Analytics.`,
        };
      default:
        return { title: '', content: '' };
    }
  };

  return (
    <AppBackground glowOpacity={0}>
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn} accessibilityRole="button" accessibilityLabel="Go back">
            <ChevronLeft size={22} color={APP_COLORS.ink} strokeWidth={2.2} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Legal</Text>
          <View style={styles.iconBtn} />
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {/* on-device privacy summary */}
          <View style={styles.privacyCard}>
            <ShieldCheck size={24} color="#4A6B52" strokeWidth={2} />
            <Text style={styles.privacyText}>
              HealHive keeps your recovery data on your device. No accounts, no servers, no sign-in.
            </Text>
          </View>

          {/* grouped rows */}
          <View style={styles.group}>
            {ROWS.map((row, index) => {
              const { Icon } = row;
              const teal = row.tint === 'teal';
              return (
                <View key={row.key}>
                  {index > 0 && <View style={styles.divider} />}
                  <TouchableOpacity style={styles.row} onPress={() => handlePolicyPress(row.key)} activeOpacity={0.8} accessibilityRole="button" accessibilityLabel={row.label}>
                    <View style={[styles.rowTile, { backgroundColor: teal ? APP_COLORS.mintWash : '#FBEEDF' }]}>
                      <Icon size={18} color={teal ? APP_COLORS.tealDeep : '#C07A45'} strokeWidth={2} />
                    </View>
                    <View style={styles.rowBody}>
                      <Text style={styles.rowLabel}>{row.label}</Text>
                      {row.subline ? <Text style={styles.rowSub}>{row.subline}</Text> : null}
                    </View>
                    <ChevronRight size={18} color={APP_COLORS.inkFaint} strokeWidth={2.2} />
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>

          <Text style={styles.version}>HealHive · Version {appVersion}</Text>
        </ScrollView>

        <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet" onRequestClose={closeModal}>
          <SafeAreaView style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={closeModal} style={styles.closeButton}>
                <Text style={styles.closeButtonText}>Close</Text>
              </TouchableOpacity>
              <Text style={styles.modalTitle} numberOfLines={1}>
                {selectedPolicy ? getPolicyContent(selectedPolicy).title : ''}
              </Text>
              <View style={styles.modalHeaderSpacer} />
            </View>
            <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
              <Text style={styles.policyText}>
                {selectedPolicy ? getPolicyContent(selectedPolicy).content : ''}
              </Text>
            </ScrollView>
          </SafeAreaView>
        </Modal>
      </SafeAreaView>
    </AppBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'transparent' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 8,
  },
  iconBtn: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontFamily: APP_FONTS.serif,
    fontSize: 26,
    color: APP_COLORS.ink,
  },
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32 },
  privacyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    backgroundColor: APP_COLORS.mintWash,
    borderRadius: 18,
    padding: 16,
    marginBottom: 18,
  },
  privacyText: {
    flex: 1,
    fontFamily: APP_FONTS.sans,
    fontSize: 13.5,
    lineHeight: 19,
    color: APP_COLORS.ink,
  },
  group: {
    backgroundColor: APP_COLORS.paper,
    borderWidth: 1,
    borderColor: APP_COLORS.hairline,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#102C3E',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 13,
    elevation: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    paddingVertical: 15,
    paddingHorizontal: 16,
  },
  rowTile: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBody: { flex: 1 },
  rowLabel: { fontFamily: APP_FONTS.sansSemiBold, fontSize: 15, color: APP_COLORS.ink },
  rowSub: { fontFamily: APP_FONTS.sans, fontSize: 12, color: APP_COLORS.inkMuted, marginTop: 1 },
  divider: { height: 1, backgroundColor: '#EDE4D8', marginLeft: 62 },
  version: {
    fontFamily: APP_FONTS.sans,
    fontSize: 12,
    color: APP_COLORS.inkFaint,
    textAlign: 'center',
    marginTop: 20,
  },
  modalContainer: { flex: 1, backgroundColor: APP_COLORS.cream },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: APP_COLORS.hairline,
  },
  closeButton: { padding: 4, minWidth: 56 },
  closeButtonText: { fontFamily: APP_FONTS.sansSemiBold, fontSize: 16, color: APP_COLORS.tealDeep },
  modalTitle: { flex: 1, fontFamily: APP_FONTS.serif, fontSize: 18, color: APP_COLORS.ink, textAlign: 'center' },
  modalHeaderSpacer: { width: 56 },
  modalContent: { flex: 1, paddingHorizontal: 20, paddingTop: 16 },
  policyText: { fontFamily: APP_FONTS.sans, fontSize: 14, lineHeight: 22, color: APP_COLORS.inkSecondary, paddingBottom: 40 },
});

import React, { useLayoutEffect, useRef, useState } from "react";
import { LayoutAnimation, Platform, UIManager, View, TouchableOpacity, StyleSheet } from "react-native";
import { Redirect, Tabs } from "expo-router";
import { APP_COLORS } from "@/constants/appTheme";
import { Home, BarChart2, Lightbulb, Waves, Plus } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTabBarVisibility } from '@/hooks/useTabBarVisibility';
import { useStore } from '@/store';
import { LogTodaySheet } from '@/components/LogTodaySheet';

if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

/**
 * Raised terracotta "+" button that occupies the centre tab slot. It does NOT
 * navigate — pressing it opens the LogTodaySheet via the onPress handler passed
 * from TabLayout. Used as the log-today screen's tabBarButton.
 */
function LogTodayTabButton({ onPress }: { onPress: () => void }) {
  return (
    <View style={styles.logButtonWrap} pointerEvents="box-none">
      <TouchableOpacity
        style={styles.logButton}
        onPress={onPress}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel="Log today"
      >
        <Plus size={30} color={APP_COLORS.white} strokeWidth={2.6} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  logButtonWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logButton: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: APP_COLORS.terracotta,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -10,
    shadowColor: APP_COLORS.ink,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 6,
  },
});

export default function TabLayout() {
  const isOnboardingComplete = useStore((s) => s.isOnboardingComplete);
  const [showLogSheet, setShowLogSheet] = useState(false);
  const insets = useSafeAreaInsets();
  const tabBarVisible = useTabBarVisibility();
  const tabBarHeight = 90 + Math.max(insets.bottom, 16);
  const prevTabBarVisibleRef = useRef<boolean | null>(null);

  useLayoutEffect(() => {
    if (prevTabBarVisibleRef.current === null) {
      prevTabBarVisibleRef.current = tabBarVisible;
      return;
    }
    if (prevTabBarVisibleRef.current === tabBarVisible) return;
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    prevTabBarVisibleRef.current = tabBarVisible;
  }, [tabBarVisible]);

  const tabBarStyle = tabBarVisible
    ? {
        backgroundColor: APP_COLORS.cream,
        borderTopColor: APP_COLORS.hairline,
        elevation: 0,
        shadowOpacity: 0,
        paddingBottom: Math.max(insets.bottom, 16),
        height: tabBarHeight,
        paddingTop: 16,
      }
    : {
        height: 0,
        minHeight: 0,
        overflow: "hidden" as const,
        paddingBottom: 0,
        paddingTop: 0,
        borderTopWidth: 0,
        opacity: 0,
        pointerEvents: "none" as const,
      };

  if (!isOnboardingComplete) {
    return <Redirect href="/welcome" />;
  }

  return (
    <>
    <Tabs
      detachInactiveScreens={false}
      screenOptions={{
        tabBarActiveTintColor: APP_COLORS.ink,
        tabBarInactiveTintColor: APP_COLORS.inkFaint,
        tabBarStyle,
        headerShown: false,
        animation: 'fade',
        tabBarLabelStyle: {
          fontSize: 12,
          marginBottom: 8,
          marginTop: 4,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ color, size }) => (
            <Home
              size={size}
              color={color}
              fill="none"
            />
          ),
        }}
      />
      <Tabs.Screen
        name="calm-kit"
        options={{
          title: "Calm kit",
          tabBarIcon: ({ color, size, focused }) => (
            <Waves
              size={size}
              color={color}
              fill={focused ? color : 'none'}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="log-today"
        options={{
          title: "",
          tabBarShowLabel: false,
          tabBarButton: () => <LogTodayTabButton onPress={() => setShowLogSheet(true)} />,
        }}
      />
      <Tabs.Screen
        name="mood"
        options={{
          title: "Track",
          tabBarIcon: ({ color, size, focused }) => (
            <BarChart2
              size={size}
              color={color}
              fill={focused ? color : 'none'}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="articles"
        options={{
          title: "Insights",
          tabBarIcon: ({ color, size, focused }) => (
            <Lightbulb 
              size={size} 
              color={color} 
              fill={focused ? color : 'none'}
            />
          ),
        }}
      />
    </Tabs>
    {/* Log-today bottom sheet, opened by the centre + button. Rendered as a
        sibling of <Tabs> (not a child) because a navigator only accepts
        Screen/Group children — a Modal here would throw. */}
    <LogTodaySheet visible={showLogSheet} onClose={() => setShowLogSheet(false)} />
    </>
  );
}
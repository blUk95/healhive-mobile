import { useLocalSearchParams, useNavigation } from "expo-router";
import { useEffect, useRef } from "react";
import { DailyPrompt } from "@/components/DailyPrompt";
import { useStore } from "@/store";
import { SafeAreaView } from "react-native-safe-area-context";

export default function DailyPromptRoute() {
  const params = useLocalSearchParams<{
    period?: "morning" | "evening";
    firstCheckInFlow?: string;
  }>();

  const navigation = useNavigation();
  const period = params.period === "evening" ? "evening" : "morning";
  const isFirstCheckInAfterOnboarding = params.firstCheckInFlow === "1";
  const firstCheckInHandledRef = useRef(false);

  useEffect(() => {
    if (!isFirstCheckInAfterOnboarding) return;
    const unsub = navigation.addListener("beforeRemove", () => {
      if (firstCheckInHandledRef.current) return;
      const { setLastDailyPromptDate, markDailyPromptShown } =
        useStore.getState();
      setLastDailyPromptDate(new Date().toISOString());
      const hour = new Date().getHours();
      const inMorning = hour >= 5 && hour < 12;
      const inEvening = hour >= 18 && hour <= 23;
      if (period === "morning" && inMorning) markDailyPromptShown("morning");
      else if (period === "evening" && inEvening) markDailyPromptShown("evening");
      useStore.setState({
        hasCompletedFirstCheckIn: true,
        isFirstOpenAfterOnboarding: false,
      });
    });
    return unsub;
  }, [navigation, isFirstCheckInAfterOnboarding, period]);

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
      <DailyPrompt
        period={period}
        isFirstCheckInAfterOnboarding={isFirstCheckInAfterOnboarding}
        onFirstCheckInFlowHandled={() => {
          firstCheckInHandledRef.current = true;
        }}
      />
    </SafeAreaView>
  );
}

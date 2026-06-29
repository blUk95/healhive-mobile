import { View } from "react-native";
import { LowMoodPrompt } from "@/components/LowMoodPrompt";

export default function LowMoodPromptRoute() {
  // Full-bleed: the wash + glow extend behind the status bar; LowMoodPrompt
  // applies safe-area insets to its content internally.
  return (
    <View style={{ flex: 1 }}>
      <LowMoodPrompt />
    </View>
  );
}

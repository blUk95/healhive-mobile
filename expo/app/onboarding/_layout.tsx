import { Stack } from "expo-router";

export default function OnboardingLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen
        name="founder"
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen 
        name="step3-privacy" 
        options={{ 
          headerShown: false
        }} 
      />
      <Stack.Screen 
        name="step4" 
        options={{ 
          headerShown: false
        }} 
      />
      <Stack.Screen 
        name="step5" 
        options={{ 
          headerShown: false
        }} 
      />

      <Stack.Screen 
        name="step7" 
        options={{ 
          headerShown: false
        }} 
      />

      <Stack.Screen 
        name="step12" 
        options={{ 
          headerShown: false
        }} 
      />
    </Stack>
  );
}
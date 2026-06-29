// Placeholder route for the centre "+" tab. Its tab button is overridden in
// (tabs)/_layout.tsx (LogTodayTabButton) and never navigates here, so this
// screen is never shown — it exists only to satisfy Expo Router's route table.
export default function LogTodayPlaceholder() {
  return null;
}

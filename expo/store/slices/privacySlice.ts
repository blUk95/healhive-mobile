export const createPrivacySlice = (set: any) => ({
  analyticsEnabled: true,
  setAnalyticsEnabled: (value: boolean) => set({ analyticsEnabled: value }),
})

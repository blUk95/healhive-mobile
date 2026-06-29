# Tour Steps Reference

Complete reference of all tour steps in the GlobalTourOverlay component.

## Step 0: Your Personalized Welcome 🌟
- **ID**: `summary`
- **Index**: 0
- **Title**: "Your Personalized Welcome 🌟"
- **Description**: "This is your daily personalized greeting and summary that adapts to your recovery journey and shows your progress."
- **Target Ref**: `greetingAndSummaryRef`
- **Screen**: `home`
- **Navigation**: Stays on home screen
- **Overlay Type**: Cutout (spotlight around target, darkened areas around it)
- **Tooltip Position**: Default (below target with arrow up)
- **Arrow Direction**: Up (arrowDown = false)

---

## Step 1: Welcome to your recovery journey! 🌟
- **ID**: `activity`
- **Index**: 1
- **Title**: "Welcome to your recovery journey! 🌟"
- **Description**: "Feeling stuck? This button gives you personalized activities to keep moving forward."
- **Target Ref**: `targetButtonRef` (activity button)
- **Screen**: `home`
- **Navigation**: Stays on home screen
- **Overlay Type**: Cutout (spotlight around target, darkened areas around it)
- **Tooltip Position**: Default (below target with arrow up)
- **Arrow Direction**: Up (arrowDown = false)

---

## Step 2: Join Our Community 💬
- **ID**: `community`
- **Index**: 2
- **Title**: "Join Our Community 💬"
- **Description**: "Connect with others on similar recovery journeys. Share experiences and get support from our community."
- **Target Ref**: `communityRef` (Join the chat button)
- **Screen**: `home`
- **Navigation**: Stays on home screen
- **Overlay Type**: Cutout (spotlight around target, darkened areas around it) ✅ Fixed to not darken button
- **Tooltip Position**: Above target (special positioning)
- **Arrow Direction**: Down (arrowDown = true)

---

## Step 3: Track Your Milestones 📋
- **ID**: `milestones-widget`
- **Index**: 3
- **Title**: "Track Your Milestones 📋"
- **Description**: "Check out your milestones and add new ones here. Celebrate your recovery progress!"
- **Target Ref**: `milestonesWidgetRef`
- **Screen**: `home`
- **Navigation**: Stays on home screen
- **Overlay Type**: Cutout (spotlight around target, darkened areas around it)
- **Tooltip Position**: Below target (with fallback to above if too low)
- **Arrow Direction**: Down (arrowDown = true)

---

## Step 4: Navigate to Mood Tracking 📱
- **ID**: `mood-navigation`
- **Index**: 4
- **Title**: "Navigate to Mood Tracking 📱"
- **Description**: "Tap the Mood tab to access your emotional journey tracking and mood history."
- **Target Ref**: `moodTabRef` (bottom tab bar mood icon)
- **Screen**: `mood` (navigates to /mood)
- **Navigation**: Navigates to `/mood` screen
- **Overlay Type**: Full dark overlay with spotlight ✅ Fixed positioning
- **Tooltip Position**: Fixed at 65% down screen (screenHeight * 0.65)
- **Arrow Direction**: Down (arrowDown = true)

---

## Step 5: Track Your Emotional Journey 📊
- **ID**: `mood-tracking`
- **Index**: 5
- **Title**: "Track Your Emotional Journey 📊"
- **Description**: "See your mood trends and patterns over time. This helps you understand your emotional recovery and celebrate progress."
- **Target Ref**: `moodChartRef`
- **Screen**: `mood`
- **Navigation**: Stays on mood screen
- **Overlay Type**: Full dark overlay (no spotlight)
- **Tooltip Position**: Below target (with fallback to above if too low)
- **Arrow Direction**: None (no arrow shown)
- **Special**: Extra prominence styling (shadowOpacity, shadowRadius, elevation)

---

## Step 6: Breathing Exercises 🌿
- **ID**: `breathing`
- **Index**: 6
- **Title**: "Breathing Exercises 🌿"
- **Description**: "Access guided breathing exercises to help with pain management and relaxation during your recovery."
- **Target Ref**: `breathingRef` (bottom tab bar calm kit icon)
- **Screen**: `breathing` (navigates to /breathing)
- **Navigation**: Navigates to `/breathing` screen
- **Overlay Type**: Cutout (spotlight around target, darkened areas around it)
- **Tooltip Position**: Default (below target with arrow up)
- **Arrow Direction**: Up (arrowDown = false)

---

## Step 7: Personalized Insights 📚
- **ID**: `insights`
- **Index**: 7
- **Title**: "Personalized Insights 📚"
- **Description**: "Check back here for tailored articles and insights specific to your recovery journey."
- **Target Ref**: `insightsRef` (bottom tab bar insights icon)
- **Screen**: `articles` (navigates to /articles)
- **Navigation**: Navigates to `/articles` screen
- **Overlay Type**: Full dark overlay (no spotlight)
- **Tooltip Position**: Fixed at 40% down screen (screenHeight * 0.4)
- **Arrow Direction**: None (no arrow shown)

---

## Step 8: Your Recovery Profile 👤
- **ID**: `profile`
- **Index**: 8
- **Title**: "Your Recovery Profile 👤"
- **Description**: "Manage your personal recovery profile, settings, and preferences here."
- **Target Ref**: `profileRef` (bottom tab bar profile icon)
- **Screen**: `settings` (navigates to /settings)
- **Navigation**: Navigates to `/settings` screen
- **Overlay Type**: Full dark overlay (no spotlight)
- **Tooltip Position**: Fixed at 40% down screen (screenHeight * 0.4)
- **Arrow Direction**: None (no arrow shown)

---

## Step 9: You're All Set! 🎉
- **ID**: `get-started`
- **Index**: 9
- **Title**: "You're All Set! 🎉"
- **Description**: "You now have everything you need to track your recovery journey. Tap 'Get Started' to begin!"
- **Target Ref**: `getStartedRef`
- **Screen**: `home` (navigates back to /)
- **Navigation**: Navigates back to `/` (home screen)
- **Overlay Type**: Cutout (spotlight around target, darkened areas around it)
- **Tooltip Position**: Fixed at 30% down screen (screenHeight * 0.3)
- **Arrow Direction**: Up (arrowDown = false)

---

## Overlay Types Summary

- **Cutout Overlay**: Dark sections around the target, leaving the target visible with a spotlight ring
  - Used for: Steps 0, 1, 2, 3, 6, 9
  
- **Full Dark Overlay with Spotlight**: Entire screen darkened except spotlight ring around target
  - Used for: Step 4
  
- **Full Dark Overlay (No Spotlight)**: Entire screen darkened, no spotlight
  - Used for: Steps 5, 7, 8

## Arrow Directions Summary

- **Arrow Up**: Steps 0, 1, 6, 9
- **Arrow Down**: Steps 2, 3, 4
- **No Arrow**: Steps 5, 7, 8

## Notes

- Step 4 (mood navigation) should point to the bottom tab bar mood icon
- Step 2 (community) should NOT have the button darkened (fixed)
- Step 4 uses full dark overlay even though it has a ref (might need review)
